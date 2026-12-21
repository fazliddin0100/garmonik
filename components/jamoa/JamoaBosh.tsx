'use client';

/** Жамоа — Бош экран (ТЗ 7.1): қарорлар навбати, жамоа ранглари, ваъдалар, соатма-соат жадвал. */
import { useState } from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { Overview, TeamFace } from '@/lib/jamoa/types';
import { Face, Hero, Pill, api, firstName, human, lastName, liveCell, pc, toastUndo } from '@/components/jamoa/shared';

type Props = { data: Overview; onOpen: (id: string) => void; refresh: () => void };

function Faces({ list, onOpen }: { list: TeamFace[]; onOpen: (id: string) => void }) {
  return (
    <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
      {list.map((e) => (
        <button key={e.id} type="button" onClick={() => onOpen(e.id)} className={cn('grid justify-items-center gap-1 rounded-xl p-1 text-center hover:bg-muted', (e.color === 'green' || e.color === 'wait') && 'opacity-80')}>
          <Face name={e.fullName} color={e.color} size="lg" />
          <span className="text-xs leading-tight"><b className="font-semibold">{firstName(e.fullName)}</b><br /><span className="text-muted-foreground">{lastName(e.fullName)}</span></span>
        </button>
      ))}
    </div>
  );
}

export default function JamoaBosh({ data, onOpen, refresh }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const curHour = Number(data.nowHM.slice(0, 2));
  const n = data.decisions.length;
  const bName = (id: string | null) => data.branches.find((b) => b.id === id)?.name ?? 'Иккала филиал';
  const focusName = bName(data.focus);
  const otherName = bName(data.other);
  const mine = data.team.filter((e) => e.branchId === data.focus || e.branchId === null);
  const oth = data.team.filter((e) => e.branchId === data.other);

  const act = async (issueId: string, kind: 'do' | 'self' | 'later') => {
    setBusy(issueId + kind);
    try {
      const r = await api<{ label: string; auditId: string }>(`/api/jamoa/decisions/${issueId}`, { method: 'POST', json: { kind } });
      toastUndo(r.label, r.auditId, refresh);
      refresh();
    } catch (e) {
      toastUndo(e instanceof Error ? e.message : 'Хато', null);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-5">
      <Hero sub={`${human(data.today)} · ${data.nowHM} · ${data.doneCount}/${data.allCount} вазифа вақтида бажарилди${data.awayCount ? ` · ${otherName}даги ${data.awayCount} та кичик масалани ${data.awayDeputy ?? 'ўринбосар'} ҳал қиляпти` : ''}`}>
        {n ? <>Бугун сиздан {n} та қарор керак.<br /><span className="text-primary">Қолгани жойида.</span></> : <><span className="text-primary">Ҳаммаси жойида.</span><br />Бугун сиздан қарор керак эмас.</>}
      </Hero>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="grid gap-4 content-start">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-muted-foreground"><span>Қарорлар навбати</span>{n ? <span>{n}</span> : null}</div>
          {n ? data.decisions.map((d) => (
            <Card key={d.issueId} className={cn('border', d.severity >= 3 && 'border-red-200 bg-red-50/30')}>
              <CardContent className="flex gap-3 pt-5">
                <Face name={d.employee.fullName} color={d.severity >= 3 ? 'red' : 'yellow'} />
                <div className="grid flex-1 gap-2">
                  <p className={cn('text-base leading-snug', d.severity >= 3 && 'text-red-800')}><b>{firstName(d.employee.fullName)}</b>: {d.what.replace(/^[^:]*:\s*/, '')}</p>
                  <p className="rounded-lg bg-muted/60 px-3 py-2 text-sm"><b className="text-primary">Фикрим:</b> {d.advice}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" disabled={!!busy} onClick={() => act(d.issueId, 'do')}>{d.actionLabel}</Button>
                    <Button size="sm" variant="outline" disabled={!!busy} onClick={() => act(d.issueId, 'self')}>Ўзим ҳал қиламан</Button>
                    <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => act(d.issueId, 'later')}>1 соатдан кейин</Button>
                    <Button size="sm" variant="ghost" onClick={() => onOpen(d.employee.id)}>{firstName(d.employee.fullName)} саҳифаси</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )) : (
            <Card><CardContent className="grid justify-items-center gap-2 py-10 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-emerald-50 text-primary"><Check className="size-7" strokeWidth={2.6} /></span>
              <b className="text-lg">Бугунги ишингиз тугади</b>
              <p className="text-sm text-muted-foreground">Ёрдамчи кузатишда давом этади. Янги масала чиқса, шу ерда пайдо бўлади.</p>
            </CardContent></Card>
          )}
          {data.summary && (
            <Card><CardHeader><CardTitle className="text-sm">Кечаги кун якуни</CardTitle></CardHeader><CardContent><p className="whitespace-pre-wrap text-sm">{data.summary}</p></CardContent></Card>
          )}
          {data.feed.length > 0 && (
            <Card><CardHeader><CardTitle className="text-sm">Сиз қилган ишлар</CardTitle></CardHeader>
              <CardContent className="grid gap-2 text-sm">
                {data.feed.map((f) => <div key={f.id} className="flex gap-3"><span className="w-12 shrink-0 text-muted-foreground">{new Date(f.at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' })}</span><span>{f.label}</span></div>)}
              </CardContent></Card>
          )}
        </section>

        <aside className="grid gap-4 content-start">
          <Card>
            <CardHeader className="flex-row items-baseline justify-between"><CardTitle className="text-sm">Жамоа</CardTitle><span className="text-xs text-muted-foreground">ранг — бугунги ҳолат</span></CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                <p className="text-xs font-semibold text-muted-foreground">{focusName} · сиз шу ердасиз <Pill tone={data.verdicts[data.focus]?.level ?? 'g'} className="ml-1">{data.verdicts[data.focus]?.word}</Pill></p>
                <Faces list={mine} onOpen={onOpen} />
              </div>
              <div className="grid gap-2">
                <p className="text-xs font-semibold text-muted-foreground">{otherName} · {data.awayDeputy ?? 'ўринбосар'} юритяпти <Pill tone={data.verdicts[data.other]?.level ?? 'g'} className="ml-1">{data.verdicts[data.other]?.word}</Pill></p>
                <p className="text-xs text-muted-foreground">{data.verdicts[data.other]?.line}</p>
                <Faces list={oth} onOpen={onOpen} />
              </div>
            </CardContent>
          </Card>
          {data.promises.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-sm">Ёрдамчи кузатаётган ваъдалар</CardTitle></CardHeader>
              <CardContent className="grid divide-y">
                {data.promises.slice(0, 6).map((p) => (
                  <button key={p.id} type="button" onClick={() => onOpen(p.employee.id)} className="flex gap-3 py-2.5 text-left hover:bg-muted/40">
                    <Face name={p.employee.fullName} color={p.late ? 'red' : 'green'} size="sm" />
                    <span className="grid gap-0.5 text-sm"><span><b>{firstName(p.employee.fullName)}:</b> {p.text}</span><span className={cn('text-xs', p.late ? 'text-red-700' : 'text-muted-foreground')}>{p.when}</span></span>
                  </button>
                ))}
              </CardContent>
            </Card>
          )}
        </aside>
      </div>

      <Collapsible>
        <Card>
          <CollapsibleTrigger asChild><button type="button" className="w-full px-6 py-4 text-left font-semibold">▸ Батафсил: ким соатма-соат нима қиляпти</button></CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 pr-3 font-medium">Ходим</th>{Array.from({ length: 11 }, (_, i) => <th key={i} className={cn('py-1 text-center font-medium', 8 + i === curHour && 'font-extrabold text-foreground')}>{8 + i}</th>)}<th className="py-1 text-right font-medium">Бугун</th></tr></thead>
                <tbody>
                  {data.hourly.map((row) => (
                    <tr key={row.employee.id} className="border-t">
                      <td className="py-1.5 pr-3"><button type="button" className="hover:underline" onClick={() => onOpen(row.employee.id)}>{row.employee.fullName}</button></td>
                      {row.cells.map((c) => (
                        <td key={c.hour} className="py-1.5 text-center">
                          <Tooltip><TooltipTrigger asChild><span className={cn('inline-block size-4 rounded-sm', liveCell[c.status], c.status === 'ahead' && 'border border-border bg-transparent')} /></TooltipTrigger>{c.titles.length > 0 && <TooltipContent>{c.titles.join('; ')}</TooltipContent>}</Tooltip>
                        </td>
                      ))}
                      <td className={cn('py-1.5 text-right font-bold', row.color === 'green' ? 'text-emerald-700' : row.color === 'yellow' ? 'text-amber-700' : row.color === 'red' ? 'text-red-700' : 'text-muted-foreground')}>{pc(row.pct)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-muted-foreground">Яшил — бажарилди · сариқ — қисман ёки кечикяпти · қизил — бажарилмади · кўк — ҳозир · бўш — олдинда</p>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>
    </div>
  );
}
