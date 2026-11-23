'use client';

import { Activity, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { chiefSwitch } from '@/components/chief/ChiefBar';

/** Bir martalik kirish (dev Strict Mode effektni ikki marta ishlatadi — so'rov takrorlanmasin). */
let entering: Promise<string> | null = null;

async function enter(): Promise<string> {
  const r = await fetch('/api/chief/targets', { credentials: 'include', cache: 'no-store' });
  const j = (await r.json().catch(() => ({}))) as { targets?: { key: string; kind: string }[]; error?: string };
  if (!r.ok || !j.targets?.length) throw new Error(j.error || 'Ochiladigan bo‘lim yo‘q');
  // «Bosh shifokor paneli» tugmasi (?tab=kassa) — filial buxgalteriyasi ochiladi;
  // aks holda (masalan, kassa sessiyasi tugab qaytganda) — oxirgi ochilgan bo'lim.
  const tab = new URLSearchParams(window.location.search).get('tab');
  const wantKassa = tab === 'kassa';
  const doctor = tab === 'doctor' ? j.targets.find((t) => t.kind === 'doctor') : undefined;
  if (doctor) return chiefSwitch(doctor.key);
  let saved = '';
  try { saved = sessionStorage.getItem('gp_chief_tab') || ''; } catch { /* ignore */ }
  const kassa = j.targets.filter((t) => t.kind === 'kassa');
  const first =
    wantKassa ? (kassa.find((t) => t.key === saved) ?? kassa[0] ?? j.targets[0])
    : (j.targets.find((t) => t.key === saved) ?? j.targets[0]);
  return chiefSwitch(first.key);
}

/**
 * Bosh shifokor rejimiga kirish: navbar oynalarini oladi va birinchisini
 * (yoki oxirgi tanlanganini) ochadi. Keyin har bir sahifa tepasida navbar turadi.
 */
export default function BoshShifokorPage() {
  const [error, setError] = useState('');

  useEffect(() => {
    let off = false;
    entering ??= enter();
    entering.then(
      (path) => { if (!off) window.location.replace(path); },
      (e: unknown) => { entering = null; if (!off) setError(e instanceof Error ? e.message : 'Xato'); },
    );
    return () => { off = true; };
  }, []);

  return (
    <div className="workspace-atmosphere grid min-h-dvh place-items-center p-6" data-workspace="office">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-[var(--shadow-md)]">
        <span className="grid size-14 place-items-center rounded-2xl bg-linear-to-br from-teal-600 to-cyan-600 text-white shadow-lg">
          <Activity className="size-7" />
        </span>
        <h1 className="text-xl font-bold text-slate-900">Bosh shifokor rejimi</h1>
        {error ? (
          <>
            <p className="text-sm text-rose-700">{error}</p>
            <a href="/auth/login" className="text-sm font-semibold text-teal-700 underline">Qaytadan kirish</a>
          </>
        ) : (
          <p className="inline-flex items-center gap-2 text-sm text-slate-600"><Loader2 className="size-4 animate-spin" /> Bo‘limlar ochilmoqda…</p>
        )}
      </div>
    </div>
  );
}
