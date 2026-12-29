'use client';

/**
 * «Лаборатория тизимидан олиш»: клиника лабораторияси киритган натижаларни (бемор ЖШШИР,
 * телефон ёки Ф.И.Ш. бўйича) топиб, «Ташхис ва даво» майдонларига ўзи тўлдиради
 * (AI бирликларни ўгиради, сариқ майдонларни шифокор текширади).
 */

import { useState } from 'react';
import type { TashxisHub } from '@/lib/gormonik-tashxis/bridge';
import { fetchClinicResource } from '@/lib/clinic-data/client';
import { buildUrineRows } from '@/lib/gormonik-tashxis/urine-rows';
import { loadLabCatalog } from '@/lib/laboratory/catalog-storage';
import { loadMergedClinicalPatients } from '@/lib/patients/merge-clinical-patients';
import { resolveLabOrders } from '@/lib/patients/resolve-order-labels';
import type { ServicePriceRow } from '@/lib/services/pricing-data';

const digits = (s: string) => (s || '').replace(/\D/g, '');
const norm = (s: string) => (s || '').toLowerCase().replace(/[^a-zа-яёўқғҳ0-9]+/gi, ' ').trim();

export default function LabSystemImport({ hub }: { hub: TashxisHub }) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function run() {
    const b = hub.bridge;
    if (!b) return;
    if (b.isBusy()) {
      setMsg('Дастур банд — бир оздан кейин қайта босинг.');
      return;
    }
    const name = norm(b.val('name')), phone = digits(b.val('phone')).slice(-9), jsh = digits(b.val('jshshir'));
    if (!name && !phone && !jsh) {
      setMsg('Аввал бемор Ф.И.Ш., телефон ёки ЖШШИР ни киритинг.');
      return;
    }
    setBusy(true);
    setMsg('Лаборатория натижалари қидирилмоқда…');
    try {
      const [patients, prices, catalog] = await Promise.all([
        loadMergedClinicalPatients(),
        fetchClinicResource<ServicePriceRow[]>('service-prices').catch(() => [] as ServicePriceRow[]),
        loadLabCatalog().catch(() => []),
      ]);
      const found =
        (jsh.length === 14 && patients.find((p) => digits(p.jshshir) === jsh)) ||
        (phone.length >= 7 && patients.find((p) => digits(p.contact).slice(-9) === phone && (!name || norm(p.fullName).includes(name.split(' ')[0])))) ||
        (name && patients.find((p) => norm(p.fullName) === name)) ||
        null;
      if (!found) {
        setMsg('Лаборатория тизимида бу бемор топилмади (ЖШШИР ёки телефонни текширинг).');
        return;
      }
      const filled = (found.laboratoryResults ?? []).filter((r) => r.value?.trim());
      if (!filled.length) {
        setMsg(`${found.fullName}: лаборатория натижалари ҳали киритилмаган.`);
        return;
      }
      const orders = resolveLabOrders(filled.map((r) => r.orderKey), catalog, Array.isArray(prices) ? prices : []);
      const lines = filled.map((r) => {
        const o = orders.find((x) => x.key === r.orderKey);
        const when = r.enteredAt ? ` [${new Date(r.enteredAt).toLocaleDateString('ru-RU')}]` : '';
        return `${o?.label ?? r.orderKey}: ${r.value}${o?.unit ? ' ' + o.unit : ''}${o?.norm ? ` (норма: ${o.norm})` : ''}${when}`;
      });
      // Сийдик қаторлари AI дан ўтмайди: «-» / «manfiy» натижалар ҳам бланкага тушиши шарт
      const urine = buildUrineRows(filled, orders);
      const text = `Лаборатория натижалари — ${found.fullName}\n${lines.join('\n')}`;
      setMsg(`${lines.length} та натижа топилди — майдонларга киритилмоқда…`);
      await b.processFiles([new File([text], 'laboratoriya-natijalari.txt', { type: 'text/plain' })]);
      if (urine.length) b.setUrine(urine);
      setMsg(`${lines.length} та натижа лаборатория тизимидан олинди — сариқ майдонларни текширинг.`);
    } catch (error) {
      setMsg(`Лабораторияга уланиб бўлмади${error instanceof Error && error.message ? `: ${error.message}` : ''}.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="actions mt-2">
      <button type="button" disabled={busy} onClick={() => void run()}>🧪 Лаборатория тизимидан олиш</button>
      <span className="hint">{msg || 'ёки натижани қўлда киритинг, PDF / расм ташланг'}</span>
    </div>
  );
}
