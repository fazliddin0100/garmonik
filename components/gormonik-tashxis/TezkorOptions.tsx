'use client';

/**
 * Тезкор 5.16 / 5.19.2: клиника бўйича умумий танловлар (settings/tezkor_opts → базада).
 *  - dx_raqam     — ташхис матнида таҳлил рақамлари (HbA1c, Hb, ТТГ …) ёзилсинми;
 *  - ai_tekshiruv — «🤖 СИ билан текшириш» тугмаси (Тезкор режасини сунъий интеллект текширади) ишласинми.
 * Вендор буларни браузерда (localStorage) сақлайди — garmonik да клиника созламасида, фақат бош шифокор ўзгартиради.
 */
import { useEffect, useId, useState } from 'react';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

const API = '/api/doctor/gormonik-tashxis';

type Opts = { dx_raqam: boolean; ai_tekshiruv: boolean };
const DEFAULTS: Opts = { dx_raqam: false, ai_tekshiruv: true };

declare global {
  interface Window {
    TEZ_DX_RAQAM?: boolean;
  }
}

const ROWS: { key: keyof Opts; title: string; hint: string }[] = [
  { key: 'dx_raqam', title: 'Ташхисда таҳлил рақамларини ёзиш (HbA1c, Hb, ТТГ …)', hint: 'Тезкор ташхис матнига кўрсаткич қийматлари қўшилади' },
  { key: 'ai_tekshiruv', title: 'Тезкор режасини сунъий интеллект билан текшириш', hint: '«🤖 СИ билан текшириш» тугмаси — 8 тагача эҳтимолий хато, қарор шифокорники' },
];

export default function TezkorOptions() {
  const id = useId();
  const [canEdit, setCanEdit] = useState(false);
  const [opts, setOpts] = useState<Opts>(DEFAULTS);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [me, st] = await Promise.all([
          fetch(`${API}/me`, { credentials: 'include', cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
          fetch(`${API}/settings/tezkor_opts`, { credentials: 'include', cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
        ]);
        if (!alive) return;
        setCanEdit(!!me?.canEdit);
        const d = (st?.data ?? {}) as Partial<Opts>;
        const next: Opts = { dx_raqam: !!d.dx_raqam, ai_tekshiruv: d.ai_tekshiruv !== false };
        setOpts(next);
        window.TEZ_DX_RAQAM = next.dx_raqam;
      } catch {
        /* тармоқ хатоси — одатий қолади */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!canEdit) return null;

  const change = async (key: keyof Opts, v: boolean) => {
    const next = { ...opts, [key]: v };
    setBusy(true);
    setMsg('');
    try {
      const r = await fetch(`${API}/settings/tezkor_opts`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(next),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j?.error || `HTTP ${r.status}`);
      }
      setOpts(next);
      window.TEZ_DX_RAQAM = next.dx_raqam;
      setMsg('Сақланди — Тезкорни қайта босинг');
    } catch (e) {
      setMsg(`Сақланмади: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-md border border-gt-line bg-white p-3" data-gt-tezopts>
      <div className="text-sm font-medium">Тезкор — клиника созламалари</div>
      {ROWS.map((row) => {
        const rid = `${id}-${row.key}`;
        return (
          <div key={row.key} className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor={rid} className="cursor-pointer text-sm font-normal">{row.title}</Label>
              <span className="text-xs text-muted-foreground">{row.hint}</span>
            </div>
            <Switch
              id={rid}
              checked={opts[row.key]}
              disabled={busy}
              onCheckedChange={(v) => void change(row.key, v)}
              aria-describedby={`${id}-msg`}
              className="tezopt-sw"
            />
          </div>
        );
      })}
      <span className="text-xs text-muted-foreground" id={`${id}-msg`} role="status">
        {msg || 'клиника учун умумий, фақат бош шифокор ўзгартиради'}
      </span>
    </div>
  );
}
