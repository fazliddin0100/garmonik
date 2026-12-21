'use client';

/**
 * Жамоа — бош шифокорнинг жамоа бошқаруви (Gormonik Jamoa, prototip.html нинг Next.js кўриниши).
 * Чап менюдаги «Жамоа» бўлими: Бош · Жамоа · Ҳафта якуни · Раҳбарлар · Бот · Созламалар,
 * қидирув (клавиатура билан, Ctrl+K), фокус филиал. Ҳар 60 сонияда янгиланади. Ҳеч нарса браузерда сақланмайди.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { Command as JamoaCommand, Overview } from '@/lib/jamoa/types';
import type { SearchHit } from '@/lib/jamoa/service';
import JamoaBosh from '@/components/jamoa/JamoaBosh';
import JamoaBot from '@/components/jamoa/JamoaBot';
import JamoaPerson from '@/components/jamoa/JamoaPerson';
import JamoaRahbarlar from '@/components/jamoa/JamoaRahbarlar';
import JamoaSettings from '@/components/jamoa/JamoaSettings';
import JamoaTeam from '@/components/jamoa/JamoaTeam';
import JamoaWeek from '@/components/jamoa/JamoaWeek';
import { api, firstName } from '@/components/jamoa/shared';

type View = 'bosh' | 'jamoa' | 'hafta' | 'rahbarlar' | 'bot' | 'sozlamalar';
const NAV: { id: View; label: string }[] = [
  { id: 'bosh', label: 'Бош' }, { id: 'jamoa', label: 'Жамоа' }, { id: 'hafta', label: 'Ҳафта якуни' },
  { id: 'rahbarlar', label: 'Раҳбарлар' }, { id: 'bot', label: 'Бот' }, { id: 'sozlamalar', label: 'Созламалар' },
];

export default function JamoaPanel() {
  const [view, setView] = useState<View>('bosh');
  const [person, setPerson] = useState<{ id: string; command?: JamoaCommand | null } | null>(null);
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [sel, setSel] = useState(0);
  const [open, setOpen] = useState(false);
  const timer = useRef<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try { setData(await api<Overview>('/api/jamoa/overview')); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Хато'); }
  }, []);
  useEffect(() => { void load(); }, [load, tick]);
  useEffect(() => { const id = window.setInterval(() => setTick((t) => t + 1), 60_000); return () => window.clearInterval(id); }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); } };
    const onClick = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('keydown', onKey); document.addEventListener('click', onClick);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick); };
  }, []);
  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
    if (!q.trim()) { setHits([]); return; }
    timer.current = window.setTimeout(async () => {
      try { setHits((await api<{ hits: SearchHit[] }>(`/api/jamoa/search?q=${encodeURIComponent(q.trim())}`)).hits); setSel(0); } catch { setHits([]); }
    }, 180);
  }, [q]);

  const refresh = () => setTick((t) => t + 1);
  const openPerson = (id: string, command?: JamoaCommand | null) => { setPerson({ id, command: command ?? null }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const go = (v: View) => { setPerson(null); setView(v); window.scrollTo({ top: 0 }); };
  const closeQ = () => { setQ(''); setHits([]); setOpen(false); };
  const pick = (h: SearchHit) => {
    closeQ();
    if (h.go.kind === 'person') openPerson(h.go.id);
    else if (h.go.kind === 'command') openPerson(h.go.id, h.go.cmd);
    else go('hafta');
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { setSel((s) => Math.min(s + 1, hits.length - 1)); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { setSel((s) => Math.max(s - 1, 0)); e.preventDefault(); }
    else if (e.key === 'Enter' && hits[sel]) pick(hits[sel]);
    else if (e.key === 'Escape') closeQ();
  };
  const toggleFocus = async () => {
    if (!data) return;
    const next = data.branches.find((b) => b.id === data.other)?.name ?? '';
    const stay = data.branches.find((b) => b.id === data.focus)?.name ?? '';
    try {
      await api('/api/jamoa/focus', { method: 'POST', json: { branch: data.other } });
      toast(`Энди сиз ${next}дасиз. ${stay}ни ${data.focusDeputy ?? 'ўринбосар'} юритади — сизга фақат жиддийлари келади`);
      refresh();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Хато'); }
  };

  const focusName = data?.branches.find((b) => b.id === data.focus)?.name ?? '';
  const decisions = data?.decisions.length ?? 0;
  const activeNav: View | null = person ? 'jamoa' : view;

  return (
    <div className="grid gap-5">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-2xl border bg-card/95 px-3 py-2 backdrop-blur">
        <span className="flex items-center gap-2 pr-1 text-lg font-extrabold"><span className="grid size-8 place-items-center rounded-lg bg-primary text-xs text-primary-foreground">G+</span>Жамоа</span>
        <div ref={box} className="relative min-w-56 flex-1 sm:max-w-lg">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown}
            placeholder="Ким ёки нима? Масалан: Чарос койка" aria-label="Қидирув" autoComplete="off"
            className="h-10 w-full rounded-xl border bg-muted/50 pl-9 pr-3 text-sm outline-none focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/20" />
          {open && q.trim() && (
            <div role="listbox" className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 max-h-[420px] overflow-auto rounded-xl border bg-card p-1.5 shadow-xl">
              {hits.length ? hits.map((h, i) => (
                <button key={i} type="button" role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)} onClick={() => pick(h)}
                  className={cn('block w-full rounded-lg px-3 py-2 text-left text-sm', i === sel && 'bg-emerald-50')}>
                  {h.label}<small className="block text-xs text-muted-foreground">{h.sub}</small>
                </button>
              )) : <div className="px-3 py-2.5 text-xs text-muted-foreground">Топилмади. Исм ва сўз ёзинг: «Чарос койка», «Самандар касса».</div>}
            </div>
          )}
        </div>
        <nav className="flex flex-wrap gap-0.5" aria-label="Жамоа бўлимлари">
          {NAV.map((n) => (
            <button key={n.id} type="button" onClick={() => go(n.id)} className={cn('rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground', activeNav === n.id && 'bg-emerald-50 text-primary')}>
              {n.label}{n.id === 'bosh' && decisions > 0 && <span className="ml-1 rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">{decisions}</span>}
            </button>
          ))}
        </nav>
        {data && (
          <button type="button" onClick={toggleFocus} title="Бугун қаердасиз" className={cn('min-h-10 rounded-full border bg-card px-3.5 text-sm font-semibold hover:border-primary', data.focusOverride && 'border-primary')}>
            Сиз: <b className="text-primary">{focusName}да</b>
          </button>
        )}
      </div>

      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      {!data && !error && <div className="grid gap-3"><Skeleton className="h-12 w-96" /><Skeleton className="h-40" /></div>}

      {person && data ? (
        <JamoaPerson id={person.id} today={data.today} initialCommand={person.command} onBack={() => setPerson(null)} onOpen={(id) => openPerson(id)} />
      ) : data ? (
        <>
          {view === 'bosh' && <JamoaBosh data={data} onOpen={openPerson} refresh={refresh} />}
          {view === 'jamoa' && <JamoaTeam data={data} onOpen={openPerson} />}
          {view === 'hafta' && <JamoaWeek today={data.today} onOpen={openPerson} />}
          {view === 'rahbarlar' && <JamoaRahbarlar onOpen={openPerson} />}
          {view === 'bot' && <JamoaBot onOpen={openPerson} />}
          {view === 'sozlamalar' && <JamoaSettings onChanged={refresh} />}
        </>
      ) : null}
      <p className="sr-only">{data ? firstName('Жамоа тизими') : ''}</p>
    </div>
  );
}
