'use client';

/**
 * Тезкор 5.16: клиника бўйича умумий танловлар (settings/tezkor_opts → базада).
 * Ҳозир битта танлов: ташхис матнида таҳлил рақамлари (HbA1c, Hb, ТТГ …) ёзилсинми.
 * Вендор буни браузерда (localStorage) сақлайди — garmonik да клиника созламасида, фақат бош шифокор ўзгартиради.
 */
import { useEffect, useId, useState } from 'react';

const API = '/api/doctor/gormonik-tashxis';

declare global {
  interface Window {
    TEZ_DX_RAQAM?: boolean;
  }
}

export default function TezkorOptions() {
  const id = useId();
  const [canEdit, setCanEdit] = useState(false);
  const [on, setOn] = useState(false);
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
        const v = !!st?.data?.dx_raqam;
        setOn(v);
        window.TEZ_DX_RAQAM = v;
      } catch {
        /* тармоқ хатоси — одатий (рақамсиз) қолади */
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!canEdit) return null;

  const change = async (v: boolean) => {
    setBusy(true);
    setMsg('');
    try {
      const r = await fetch(`${API}/settings/tezkor_opts`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ dx_raqam: v }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        throw new Error(j?.error || `HTTP ${r.status}`);
      }
      setOn(v);
      window.TEZ_DX_RAQAM = v;
      setMsg('Сақланди — Тезкорни қайта босинг');
    } catch (e) {
      setMsg(`Сақланмади: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  // Кўриниш — саҳифадаги мавжуд белгилаш катакчаси («Инсулин титрлаш жадвалини қўшиш») билан бир хил; янги ранг/стил йўқ.
  // name/id берилмайди — катакча бемор формаси маълумотига (снапшот) қўшилмайди.
  return (
    <label className="flex-row items-center gap-2 text-gt-ink" data-gt-tezopts>
      <input
        type="checkbox"
        className="w-auto"
        aria-describedby={id}
        checked={on}
        disabled={busy}
        onChange={(e) => void change(e.target.checked)}
      />{' '}
      Тезкор: ташхисда таҳлил рақамларини ёзиш (HbA1c, Hb, ТТГ …)
      <span className="hint" id={id} role="status">
        {msg || 'клиника учун умумий, фақат бош шифокор ўзгартиради'}
      </span>
    </label>
  );
}
