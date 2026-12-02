'use client';

/**
 * Тезкор 5.16: клиника бўйича умумий танловлар (settings/tezkor_opts → базада).
 * Ҳозир битта танлов: ташхис матнида таҳлил рақамлари (HbA1c, Hb, ТТГ …) ёзилсинми.
 * Вендор буни браузерда (localStorage) сақлайди — garmonik да клиника созламасида, фақат бош шифокор ўзгартиради.
 */
import { useEffect, useId, useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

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

  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm" data-gt-tezopts>
      <Switch id={id} checked={on} disabled={busy} onCheckedChange={change} />
      <Label htmlFor={id} className="cursor-pointer font-normal">
        Тезкор: ташхисда таҳлил рақамларини ёзиш (HbA1c, Hb, ТТГ …)
      </Label>
      <span className="text-xs text-muted-foreground" role="status">
        {msg || 'клиника учун умумий, фақат бош шифокор ўзгартиради'}
      </span>
    </div>
  );
}
