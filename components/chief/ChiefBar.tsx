'use client';

import { Activity, Landmark, Loader2, LogOut } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

/* =====================================================================
 *  Bosh shifokor navbari — faqat bosh shifokor rejimida (garmonik_chief_ui cookie) ko'rinadi.
 *  Tugma bosilganda server sessiyani kerakli filialga almashtiradi va sahifaning O'ZI
 *  (/doctor yoki filial /kassa-admin) navbar ostida ochiladi. Sahifalar o'zgarmaydi.
 * ===================================================================== */

type Target = { key: string; label: string; path: string; kind: 'doctor' | 'kassa' };
const TAB_KEY = 'gp_chief_tab';
const hasUiCookie = () => typeof document !== 'undefined' && /(?:^|;\s*)garmonik_chief_ui=1(?:;|$)/.test(document.cookie);

export async function chiefSwitch(target: string): Promise<string> {
  const r = await fetch('/api/chief/switch', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ target }),
  });
  const j = (await r.json().catch(() => ({}))) as { path?: string; error?: string };
  if (!r.ok || !j.path) throw new Error(j.error || `Xato (${r.status})`);
  try { sessionStorage.setItem(TAB_KEY, target); } catch { /* ignore */ }
  return j.path;
}

export default function ChiefBar() {
  const pathname = usePathname() || '';
  const [targets, setTargets] = useState<Target[] | null>(null);
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const [busy, setBusy] = useState<string>('');
  const [error, setError] = useState('');
  const [active, setActive] = useState('');

  useEffect(() => {
    if (!hasUiCookie() || pathname.startsWith('/bosh-shifokor') || pathname.startsWith('/auth')) {
      setTargets(null);
      return;
    }
    let off = false;
    fetch('/api/chief/targets', { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { targets: Target[]; user: { name: string; role: string } } | null) => {
        if (off) return;
        if (!j) { setTargets(null); return; }
        setTargets(j.targets);
        setUser(j.user);
      })
      .catch(() => {});
    return () => { off = true; };
  }, [pathname]);

  useEffect(() => {
    if (!targets) return;
    let saved = '';
    try { saved = sessionStorage.getItem(TAB_KEY) || ''; } catch { /* ignore */ }
    const byPath = targets.find((t) => pathname.startsWith(t.path) && (t.kind === 'doctor' || t.key === saved));
    setActive(byPath?.key || saved);
  }, [targets, pathname]);

  const visible = Boolean(targets && targets.length);
  useEffect(() => {
    const el = document.documentElement;
    if (visible) el.classList.add('chief-mode');
    else el.classList.remove('chief-mode');
    return () => el.classList.remove('chief-mode');
  }, [visible]);

  const open = useCallback(async (t: Target) => {
    if (busy) return;
    setBusy(t.key);
    setError('');
    try {
      const path = await chiefSwitch(t.key);
      window.location.assign(path);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Xato');
      setBusy('');
    }
  }, [busy]);

  const exit = useCallback(async () => {
    try { await fetch('/api/chief/exit', { method: 'POST', credentials: 'include' }); } catch { /* ignore */ }
    try { sessionStorage.removeItem(TAB_KEY); } catch { /* ignore */ }
    window.location.assign('/auth/login');
  }, []);

  if (!visible) return null;

  return (
    <div
      role="navigation"
      aria-label="Bosh shifokor navbari"
      className="fixed inset-x-0 top-0 z-[70] flex h-11 items-center gap-2 border-b border-white/10 px-2 text-white shadow-[0_6px_20px_-10px_rgba(0,0,0,0.5)] sm:px-3"
      style={{ background: 'linear-gradient(90deg, #061620 0%, #0b3a40 60%, #0b8379 100%)' }}>
      <span className="hidden shrink-0 items-center gap-1.5 pr-1 text-xs font-bold tracking-wide text-[#5eead4] sm:inline-flex">
        <Activity className="size-4" /> Bosh shifokor
      </span>
      <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
        {targets!.map((t, i) => {
          const on = active === t.key;
          // Filiallar — buxgalteriya (kassa boshqaruvi); birinchi filial oldida sarlavha.
          const firstKassa = t.kind === 'kassa' && targets!.findIndex((x) => x.kind === 'kassa') === i;
          return (
            <span key={t.key} className="inline-flex shrink-0 items-center gap-1">
            {firstKassa ? (
              <span className="ml-1 inline-flex items-center gap-1 border-l border-white/15 pl-2 text-[11px] font-semibold text-white/60">
                <Landmark className="size-3.5" aria-hidden /> Buxgalteriya:
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => void open(t)}
              aria-current={on ? 'page' : undefined}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold whitespace-nowrap transition ${
                on ? 'bg-white text-[#0b5f58] shadow' : 'text-white/85 hover:bg-white/10 hover:text-white'
              }`}>
              {busy === t.key ? <Loader2 className="size-3.5 animate-spin" /> : null}
              {t.label}
            </button>
            </span>
          );
        })}
      </div>
      {error ? <span className="max-w-[40%] truncate rounded-md bg-rose-500/90 px-2 py-1 text-xs font-semibold">{error}</span> : null}
      {user ? <span className="hidden max-w-[12rem] truncate text-xs text-white/70 lg:inline">{user.name}</span> : null}
      <button type="button" onClick={() => void exit()} title="Chiqish"
        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white">
        <LogOut className="size-3.5" /> <span className="hidden sm:inline">Chiqish</span>
      </button>
    </div>
  );
}
