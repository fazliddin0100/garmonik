'use client';

/** Жамоа — Раҳбарлар (ТЗ 7.2): ҳар бир раҳбар карточкаси — KPI, очиқ масалалар, зинапоя. */
import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { LeaderCard } from '@/lib/jamoa/types';
import { Face, Hero, Pill, api, dm, pc } from '@/components/jamoa/shared';

const REC: Record<LeaderCard['recommendation'], { t: string; tone: 'g' | 'y' | 'r' | 'n' }> = {
  NONE: { t: 'Жойида', tone: 'n' }, BONUS: { t: 'Премияга тавсия', tone: 'g' }, TALK: { t: 'Суҳбат керак', tone: 'y' }, PLAN: { t: 'Тузатиш режаси', tone: 'r' }, REPLACE: { t: 'Алмаштириш масаласи', tone: 'r' },
};

export default function JamoaRahbarlar({ onOpen }: { onOpen: (id: string) => void }) {
  const [list, setList] = useState<LeaderCard[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setList((await api<{ leaders: LeaderCard[] }>('/api/jamoa/leaders')).leaders); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Хато'); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  if (error) return <p className="text-sm text-destructive" role="alert">{error}</p>;
  if (!list) return <div className="grid gap-3 md:grid-cols-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-40" />)}</div>;
  return (
    <div className="grid gap-5">
      <Hero sub="Раҳбарлар орқали бошқаринг: ҳар бирининг KPI, очиқ масалалари ва охирги 3 ҳафта ранги.">Раҳбарлар</Hero>
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((l) => {
          const r = REC[l.recommendation];
          const color = l.weekAvg == null ? 'wait' : l.weekAvg >= 0.9 ? 'green' : l.weekAvg >= 0.7 ? 'yellow' : 'red';
          return (
            <Card key={l.employee.id} className="cursor-pointer hover:border-primary/50" onClick={() => onOpen(l.employee.id)}>
              <CardHeader className="flex-row items-center gap-3">
                <Face name={l.employee.fullName} color={color} size="lg" />
                <div className="grid flex-1"><CardTitle>{l.employee.fullName}</CardTitle><span className="text-xs text-muted-foreground">{l.employee.role}{l.branch ? ` · ${l.branch.name}` : ''} · жамоаси {l.teamSize} киши</span></div>
                <Pill tone={r.tone}>{r.t}</Pill>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm">
                <div className="flex flex-wrap items-center gap-3">
                  <span>Ҳафта: <b>{pc(l.weekAvg)}</b></span>
                  <span>Очиқ масала: <b className={cn(l.overdueIssues && 'text-red-700')}>{l.openIssues}</b>{l.overdueIssues ? ` (${l.overdueIssues} муддати ўтган)` : ''}</span>
                  <span className="flex items-center gap-1">3 ҳафта: {l.ladder.map((x, i) => <span key={i} className={cn('inline-block size-3 rounded-full', x === 'green' ? 'bg-emerald-500' : x === 'yellow' ? 'bg-amber-400' : 'bg-red-500')} />)}{!l.ladder.length && <span className="text-muted-foreground">—</span>}</span>
                </div>
                {l.kpis.length ? (
                  <div className="grid gap-1">
                    {l.kpis.slice(0, 4).map((k) => (
                      <div key={k.id} className="flex items-center justify-between gap-2 border-t pt-1 text-xs"><span className="text-muted-foreground">{k.name}</span><span><b>{k.last?.raw ?? '—'}</b>{k.target != null ? <span className="text-muted-foreground"> / {k.target} {k.unit}</span> : <span className="text-muted-foreground"> · режа йўқ</span>}{k.last ? <span className="text-muted-foreground"> · {dm(k.last.date)}</span> : null}</span></div>
                    ))}
                  </div>
                ) : <p className="text-xs text-muted-foreground">KPI йўқ — Созламаларда қўшинг.</p>}
              </CardContent>
            </Card>
          );
        })}
        {!list.length && <p className="text-sm text-muted-foreground">Раҳбарлар йўқ. Созламалар → Бошланғич маълумотни юкланг.</p>}
      </div>
    </div>
  );
}
