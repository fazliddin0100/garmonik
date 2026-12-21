'use client';

/** Жамоа — Ҳафта якуни (ТЗ 7.5): премияга тавсия, суҳбат керак, батафсил жадвал. Қарор директорники. */
import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { WeekPage, WeekRow } from '@/lib/jamoa/types';
import { Face, Hero, MONTHS, Pill, WD_SHORT, api, firstName, pc, toastUndo } from '@/components/jamoa/shared';

const addDays = (d: string, n: number) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const day = (d: string) => Number(d.slice(8));
const tone = (c: string) => (c === 'green' ? 'text-emerald-700' : c === 'yellow' ? 'text-amber-700' : c === 'red' ? 'text-red-700' : 'text-muted-foreground');

export default function JamoaWeek({ today, onOpen }: { today: string; onOpen: (id: string) => void }) {
  const [start, setStart] = useState<string | null>(null);
  const [w, setW] = useState<WeekPage | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (s: string | null) => {
    try { setW(await api<WeekPage>(`/api/jamoa/week${s ? `?start=${s}` : ''}`)); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Хато'); }
  }, []);
  useEffect(() => { void load(start); }, [start, load]);

  const decide = async (r: WeekRow, decision: 'BONUS' | 'TALK' | 'NONE') => {
    if (!w) return;
    setBusy(r.employee.id);
    try {
      const res = await api<{ label: string; auditId: string }>('/api/jamoa/week', { method: 'POST', json: { employeeId: r.employee.id, weekStart: w.weekStart, decision } });
      toastUndo(res.label, res.auditId, () => load(start));
      await load(start);
    } catch (e) { toastUndo(e instanceof Error ? e.message : 'Хато', null); } finally { setBusy(null); }
  };

  if (error) return <p className="text-sm text-destructive" role="alert">{error}</p>;
  if (!w) return <div className="grid gap-3"><Skeleton className="h-10 w-72" /><Skeleton className="h-48" /></div>;
  const bonus = w.rows.filter((r) => r.bonus || r.recommendation === 'BONUS');
  const ctrl = w.rows.filter((r) => r.control || r.recommendation === 'TALK' || r.recommendation === 'PLAN' || r.recommendation === 'REPLACE');
  const isCurrent = w.weekStart > addDays(today, -7);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Hero sub={`${day(w.weekStart)}–${day(w.weekEnd)} ${MONTHS[new Date(w.weekEnd + 'T12:00:00Z').getUTCMonth()]} · ${bonus.length} киши премияга, ${ctrl.length} киши суҳбатга тавсия қилинди. Қарор сизники.`}>
          {isCurrent ? 'Жорий ҳафта' : 'Ўтган ҳафта якуни'}
        </Hero>
        <div className="flex gap-1"><Button size="icon-sm" variant="outline" aria-label="Олдинги ҳафта" onClick={() => setStart(addDays(w.weekStart, -7))}><ChevronLeft /></Button><Button size="icon-sm" variant="outline" aria-label="Кейинги ҳафта" disabled={isCurrent} onClick={() => setStart(addDays(w.weekStart, 7))}><ChevronRight /></Button></div>
      </div>
      {w.summary && <Card><CardContent className="whitespace-pre-wrap pt-5 text-sm">{w.summary}</CardContent></Card>}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-baseline justify-between"><CardTitle className="text-sm">Премияга тавсия</CardTitle><span className="text-xs text-muted-foreground">{bonus.length}</span></CardHeader>
          <CardContent className="grid divide-y">
            {bonus.length ? bonus.map((r) => (
              <div key={r.employee.id} className="flex items-center gap-3 py-2.5">
                <Face name={r.employee.fullName} color={r.days.at(-1)?.color ?? 'green'} size="sm" />
                <button type="button" onClick={() => onOpen(r.employee.id)} className="flex-1 text-left text-sm hover:underline"><b>{r.employee.fullName}</b><br /><span className="text-xs text-muted-foreground">ўртача {pc(r.avg)}, бирорта ҳам ёмон кун йўқ</span></button>
                {r.approved && r.decision === 'BONUS' ? <Pill tone="g">Тасдиқланди</Pill> : <Button size="sm" disabled={busy === r.employee.id} onClick={() => decide(r, 'BONUS')}>Тасдиқлайман</Button>}
              </div>
            )) : <p className="py-3 text-sm text-muted-foreground">Йўқ.</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-baseline justify-between"><CardTitle className="text-sm">Суҳбат керак</CardTitle><span className="text-xs text-muted-foreground">{ctrl.length}</span></CardHeader>
          <CardContent className="grid divide-y">
            {ctrl.length ? ctrl.map((r) => (
              <div key={r.employee.id} className="flex items-center gap-3 py-2.5">
                <Face name={r.employee.fullName} color={r.red >= 2 ? 'red' : 'yellow'} size="sm" />
                <button type="button" onClick={() => onOpen(r.employee.id)} className="flex-1 text-left text-sm hover:underline"><b>{r.employee.fullName}</b><br /><span className="text-xs text-muted-foreground">{r.red} кун ёмон, ўртача {pc(r.avg)}{r.recommendation === 'PLAN' ? ' · 3 ҳафта қизил — тузатиш режаси' : r.recommendation === 'REPLACE' ? ' · режа бажарилмади' : ''}</span></button>
                {r.approved && r.decision === 'TALK' ? <Pill tone="y">Чақирилди</Pill> : <Button size="sm" variant="outline" disabled={busy === r.employee.id} onClick={() => decide(r, 'TALK')}>Суҳбатга чақир</Button>}
              </div>
            )) : <p className="py-3 text-sm text-muted-foreground">Йўқ.</p>}
          </CardContent>
        </Card>
      </div>
      <Collapsible>
        <Card>
          <CollapsibleTrigger asChild><button type="button" className="w-full px-6 py-4 text-left font-semibold">▸ Батафсил жадвал</button></CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Ходим</TableHead>{w.rows[0]?.days.map((d) => <TableHead key={d.date} className="text-center">{WD_SHORT[(new Date(d.date + 'T12:00:00Z').getUTCDay() + 6) % 7]} {day(d.date)}</TableHead>)}<TableHead className="text-center">Ўртача</TableHead><TableHead>Ўзи баҳолади</TableHead></TableRow></TableHeader>
                <TableBody>
                  {w.rows.map((r) => (
                    <TableRow key={r.employee.id} className="cursor-pointer" onClick={() => onOpen(r.employee.id)}>
                      <TableCell className="font-medium">{r.employee.fullName}</TableCell>
                      {r.days.map((d) => <TableCell key={d.date} className={cn('text-center font-bold', tone(d.color))}>{d.pct == null ? '·' : Math.round(d.pct * 100)}</TableCell>)}
                      <TableCell className="text-center font-bold">{pc(r.avg)}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.selfAssessment ? `${r.selfAssessment}/5` : ''}{r.nextWeekPlan ? ` · ${r.nextWeekPlan.slice(0, 60)}` : ''}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p className="mt-2 text-xs text-muted-foreground">Рақам — куннинг бажарилиш фоизи. {firstName('Жамоа тизими')}: ≥90 яшил, 70–89 сариқ, &lt;70 қизил.</p>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
}
