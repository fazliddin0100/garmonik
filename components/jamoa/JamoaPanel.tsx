'use client';

/**
 * Жамоа — бош шифокорнинг жамоа бошқаруви (Gormonik Jamoa ТЗ).
 * Кунлик ҳисоботлар → «Жамоа» ичида: Бош · Раҳбарлар · Жамоа · Ҳафта якуни · Созламалар, қидирув (Ctrl+K), фокус филиал.
 * Ҳар 60 сонияда янгиланади. Ҳеч нарса браузерда сақланмайди.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { Command as JamoaCommand, Overview } from '@/lib/jamoa/types';
import type { SearchHit } from '@/lib/jamoa/service';
import JamoaBosh from '@/components/jamoa/JamoaBosh';
import JamoaPerson from '@/components/jamoa/JamoaPerson';
import JamoaRahbarlar from '@/components/jamoa/JamoaRahbarlar';
import JamoaSettings from '@/components/jamoa/JamoaSettings';
import JamoaTeam from '@/components/jamoa/JamoaTeam';
import JamoaWeek from '@/components/jamoa/JamoaWeek';
import { api } from '@/components/jamoa/shared';

type View = 'bosh' | 'rahbarlar' | 'jamoa' | 'hafta' | 'sozlamalar';
const NAV: { id: View; label: string }[] = [
  { id: 'bosh', label: 'Бош' }, { id: 'rahbarlar', label: 'Раҳбарлар' }, { id: 'jamoa', label: 'Жамоа' }, { id: 'hafta', label: 'Ҳафта якуни' }, { id: 'sozlamalar', label: 'Созламалар' },
];

export default function JamoaPanel() {
  const [view, setView] = useState<View>('bosh');
  const [person, setPerson] = useState<{ id: string; command?: JamoaCommand | null } | null>(null);
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [open, setOpen] = useState(false);
  const timer = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<Overview>('/api/jamoa/overview'));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Хато');
    }
  }, []);
  useEffect(() => { void load(); }, [load, tick]);
  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 60_000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(true); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
    if (!q.trim()) { setHits([]); return; }
    timer.current = window.setTimeout(async () => {
      try { setHits((await api<{ hits: SearchHit[] }>(`/api/jamoa/search?q=${encodeURIComponent(q.trim())}`)).hits); } catch { setHits([]); }
    }, 200);
  }, [q]);

  const refresh = () => setTick((t) => t + 1);
  const openPerson = (id: string, command?: JamoaCommand | null) => { setPerson({ id, command: command ?? null }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const go = (v: View) => { setPerson(null); setView(v); };
  const toggleFocus = async () => {
    if (!data) return;
    try {
      await api('/api/jamoa/focus', { method: 'POST', json: { branch: data.other } });
      toast.success(`Фокус: ${data.branches.find((b) => b.id === data.other)?.name ?? ''}`);
      refresh();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Хато'); }
  };
  const pick = (h: SearchHit) => {
    setOpen(false); setQ('');
    if (h.go.kind === 'person') openPerson(h.go.id);
    else if (h.go.kind === 'command') openPerson(h.go.id, h.go.cmd);
    else go('hafta');
  };

  const focusName = data?.branches.find((b) => b.id === data.focus)?.name ?? '';
  const decisions = data?.decisions.length ?? 0;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card px-3 py-2">
        <nav className="flex flex-wrap gap-1" aria-label="Жамоа бўлимлари">
          {NAV.map((n) => (
            <Button key={n.id} size="sm" variant={!person && view === n.id ? 'default' : 'ghost'} onClick={() => go(n.id)} className="relative">
              {n.label}{n.id === 'bosh' && decisions > 0 && <span className="ml-1 rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">{decisions}</span>}
            </Button>
          ))}
        </nav>
        <button type="button" onClick={() => setOpen(true)} className="ml-auto flex min-w-56 flex-1 items-center gap-2 rounded-xl border px-3 py-1.5 text-left text-sm text-muted-foreground hover:bg-muted sm:max-w-sm">
          <Search className="size-4" /> Ким ёки нима? Масалан: Чарос койка <kbd className="ml-auto hidden rounded border px-1 text-[10px] sm:inline">Ctrl K</kbd>
        </button>
        {data && (
          <button type="button" onClick={toggleFocus} className={cn('rounded-full border px-3 py-1 text-xs font-semibold hover:bg-muted', data.focusOverride && 'border-primary text-primary')} title="Бугун қайси филиалдасиз? Босинг — алмашади">
            Сиз: {focusName}да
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
          {view === 'rahbarlar' && <JamoaRahbarlar onOpen={openPerson} />}
          {view === 'jamoa' && <JamoaTeam data={data} onOpen={openPerson} />}
          {view === 'hafta' && <JamoaWeek today={data.today} onOpen={openPerson} />}
          {view === 'sozlamalar' && <JamoaSettings onChanged={refresh} />}
        </>
      ) : null}

      <CommandDialog open={open} onOpenChange={setOpen} title="Қидирув" description="Ходим ёки буйруқ">
        <Command shouldFilter={false}>
          <CommandInput placeholder="Ким ёки нима? Масалан: Чарос койка" value={q} onValueChange={setQ} />
          <CommandList>
            <CommandEmpty>{q.trim() ? 'Топилмади' : 'Исм ёки буйруқ ёзинг'}</CommandEmpty>
            {hits.some((h) => h.go.kind === 'person') && (
              <CommandGroup heading="Ходимлар">
                {hits.filter((h) => h.go.kind === 'person').map((h, i) => <CommandItem key={`p${i}`} value={`p${i}`} onSelect={() => pick(h)}>{h.label}<span className="ml-auto text-xs text-muted-foreground">{h.sub}</span></CommandItem>)}
              </CommandGroup>
            )}
            {hits.some((h) => h.go.kind !== 'person') && (
              <CommandGroup heading="Буйруқлар">
                {hits.filter((h) => h.go.kind !== 'person').map((h, i) => <CommandItem key={`c${i}`} value={`c${i}`} onSelect={() => pick(h)}>{h.label}<span className="ml-auto text-xs text-muted-foreground">{h.sub}</span></CommandItem>)}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </div>
  );
}
