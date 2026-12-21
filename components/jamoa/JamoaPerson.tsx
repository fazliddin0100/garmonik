'use client';

/** Жамоа — Ходим саҳифаси (ТЗ 7.4): Бугун / Ҳафта / Ҳисоботлар / Режа / Савол-жавоб (+KPI, Жамоаси), «Ҳозир сўраш мумкин», буйруқлар панели. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { Command, PersonPage, Task } from '@/lib/jamoa/types';
import { Face, Pill, TIMES15, WD, WD_SHORT, api, colorPill, dm, firstName, human, livePill, liveLabel, pc, timeOf, toastUndo } from '@/components/jamoa/shared';

type Props = { id: string; today: string; initialCommand?: Command | null; onBack: () => void; onOpen: (id: string) => void };
type Pick = { kind: 'question' | 'task'; text: string; params: string[]; vals: Record<string, string>; key?: string };

const parseParams = (text: string) => [...text.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]);
const fill = (text: string, vals: Record<string, string>) => text.replace(/\{([^}]+)\}/g, (_, k: string) => vals[k] || `{${k}}`);
const addDays = (d: string, n: number) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

export default function JamoaPerson({ id, today, initialCommand, onBack, onOpen }: Props) {
  const [p, setP] = useState<PersonPage | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('bugun');
  const [pick, setPick] = useState<Pick | null>(initialCommand ? { ...initialCommand, vals: {} } : null);
  const [cq, setCq] = useState('');
  const [copen, setCopen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setP(await api<PersonPage>(`/api/jamoa/employees/${id}`)); setError(''); } catch (e) { setError(e instanceof Error ? e.message : 'Хато'); }
  }, [id]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (initialCommand) setPick({ ...initialCommand, vals: {} }); }, [initialCommand]);

  const cats = useMemo(() => {
    if (!p) return [];
    const q = cq.toLowerCase();
    const m = new Map<string, { name: string; items: Command[] }>();
    for (const c of p.commands) {
      if (q && !c.text.toLowerCase().includes(q)) continue;
      const g = m.get(c.category) ?? { name: c.categoryName, items: [] };
      g.items.push(c);
      m.set(c.category, g);
    }
    return [...m.entries()];
  }, [p, cq]);

  if (error) return <p className="text-sm text-destructive" role="alert">{error}</p>;
  if (!p) return <div className="grid gap-3"><Skeleton className="h-10 w-72" /><Skeleton className="h-40" /></div>;
  const e = p.employee;

  const setStatus = async (t: Task, status: 'DONE' | 'PARTIAL' | 'NOT_DONE') => {
    setBusy(true);
    try {
      const r = await api<{ auditId: string }>(`/api/jamoa/tasks/${t.id}/status`, { method: 'POST', json: { status: t.status === status ? 'PENDING' : status } });
      toastUndo(`${firstName(e.fullName)}: «${t.title}» — ${status === 'DONE' ? 'бажарилди' : status === 'PARTIAL' ? 'қисман' : 'бажарилмади'}.`, r.auditId, load);
      await load();
    } catch (err) { toastUndo(err instanceof Error ? err.message : 'Хато', null); } finally { setBusy(false); }
  };
  const send = async (payload: Record<string, unknown>) => {
    setBusy(true);
    try {
      const r = await api<{ delivered: boolean }>('/api/jamoa/questions', { method: 'POST', json: { toId: e.id, ...payload } });
      toastUndo(payload.kind === 'task' ? `Топшириқ ${firstName(e.fullName)}га юборилди.` : `${firstName(e.fullName)}дан сўралди.${r.delivered ? '' : ' (Telegram уланмаган — саҳифада кўринади)'}`, null);
      setPick(null);
      setTab(payload.kind === 'task' ? 'bugun' : 'savol');
      await load();
    } catch (err) { toastUndo(err instanceof Error ? err.message : 'Хато', null); } finally { setBusy(false); }
  };
  const planAdd = async (form: HTMLFormElement) => {
    const fd = new FormData(form);
    const title = String(fd.get('pn') ?? '').trim();
    if (!title) return;
    try {
      const r = await api<{ auditId: string }>('/api/jamoa/plan-items', { method: 'POST', json: { employeeId: e.id, title, time: String(fd.get('pt')), freq: String(fd.get('pf') || 'DAILY'), weekday: Number(fd.get('pw') ?? 0), monthday: Number(fd.get('pm') ?? 1), critical: fd.get('pc') === 'on' } });
      toastUndo(`Режага қўшилди: ${title}`, r.auditId, load);
      form.reset();
      await load();
    } catch (err) { toastUndo(err instanceof Error ? err.message : 'Хато', null); }
  };
  const planTime = async (pid: string, time: string) => {
    const r = await api<{ auditId: string }>(`/api/jamoa/plan-items/${pid}`, { method: 'PATCH', json: { time } });
    toastUndo('Вақт ўзгартирилди.', r.auditId, load);
    await load();
  };
  const planDel = async (pid: string, title: string) => {
    const r = await api<{ auditId: string }>(`/api/jamoa/plan-items/${pid}`, { method: 'DELETE' });
    toastUndo(`Режадан олинди: ${title}`, r.auditId, load);
    await load();
  };
  const recDel = async (rid: string) => {
    const r = await api<{ auditId: string }>(`/api/jamoa/recurring/${rid}`, { method: 'DELETE' });
    toastUndo('Доимий савол ўчирилди.', r.auditId, load);
    await load();
  };

  const qaCount = p.questions.length;
  const todayTone = colorPill[p.todayColor];

  return (
    <div className="grid gap-4">
      <button type="button" onClick={onBack} className="flex w-fit items-center gap-1 text-sm text-primary hover:underline"><ArrowLeft className="size-4" /> Жамоа</button>
      <div className="flex flex-wrap items-center gap-4">
        <Face name={e.fullName} color={p.todayColor} size="lg" className="size-20 text-xl" />
        <div className="grid flex-1 gap-0.5">
          <h1 className="text-2xl font-extrabold sm:text-3xl">{e.fullName}</h1>
          <p className="text-muted-foreground">{e.role}{p.branch ? ` · ${p.branch.name}` : ''}{p.manager ? ` · раҳбари: ${p.manager.fullName}` : ''}{e.telegramLinked ? '' : ' · Telegram уланмаган'}</p>
        </div>
        <div className="flex gap-2">
          <span className={cn('rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ring-inset', todayTone)}>Бугун {pc(p.todayPct)}</span>
          <span className="rounded-full bg-muted px-3 py-1.5 text-sm font-semibold">Ҳафта {pc(p.weekAvg)}</span>
        </div>
      </div>
      <p className="max-w-3xl text-base leading-relaxed sm:text-lg">{p.note}</p>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <Tabs value={tab} onValueChange={setTab} className="grid gap-4">
            <TabsList className="w-fit flex-wrap">
              <TabsTrigger value="bugun">Бугун</TabsTrigger>
              <TabsTrigger value="hafta">Ҳафта</TabsTrigger>
              <TabsTrigger value="hisobot">Ҳисоботлар</TabsTrigger>
              <TabsTrigger value="reja">Режа</TabsTrigger>
              <TabsTrigger value="savol">Савол-жавоб{qaCount ? ` (${qaCount})` : ''}</TabsTrigger>
              {e.isLeader && <TabsTrigger value="kpi">KPI</TabsTrigger>}
              {e.isLeader && p.team.length > 0 && <TabsTrigger value="jamoasi">Жамоаси</TabsTrigger>}
            </TabsList>

            <TabsContent value="bugun" className="grid gap-4">
              <Card>
                <CardHeader><CardTitle>Бугун · ҳозирги ҳолат</CardTitle></CardHeader>
                <CardContent className="grid divide-y">
                  {p.today.length ? p.today.map((t) => (
                    <div key={t.id} className="flex flex-wrap items-center gap-3 py-2.5">
                      <span className="w-12 text-sm text-muted-foreground">{t.dueTime}</span>
                      <div className="grid flex-1 gap-0.5">
                        <span className="font-semibold">{t.title}{t.critical && <Pill tone="r" className="ml-2">муҳим</Pill>}{t.kind === 'ADHOC' && <Pill tone="n" className="ml-2">топшириқ</Pill>}</span>
                        {(t.value || t.comment) && <span className="text-xs text-muted-foreground">{t.value ? <>{t.metricLabel || 'Рақам'}: <b>{t.value}</b>. </> : null}{t.comment ? `«${t.comment}»` : ''}</span>}
                      </div>
                      <Pill tone={livePill[t.live] as 'g'}>{liveLabel[t.live]}</Pill>
                      <div className="flex overflow-hidden rounded-lg border">
                        {(['DONE', 'PARTIAL', 'NOT_DONE'] as const).map((s, i) => (
                          <button key={s} type="button" disabled={busy} onClick={() => setStatus(t, s)} aria-label={liveLabel[s.toLowerCase() as 'done']}
                            className={cn('px-2.5 py-1 text-sm', i > 0 && 'border-l', t.status === s && t.live !== 'ahead' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted')}>
                            {s === 'DONE' ? '✓' : s === 'PARTIAL' ? '½' : '✕'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )) : <p className="py-3 text-sm text-muted-foreground">Бугун вазифа йўқ.</p>}
                </CardContent>
              </Card>
              {p.openAdhoc.length > 0 && (
                <Card>
                  <CardHeader><CardTitle>Очиқ топшириқлар</CardTitle></CardHeader>
                  <CardContent className="grid divide-y">
                    {p.openAdhoc.map((t) => (
                      <div key={t.id} className="flex items-center gap-3 py-2.5">
                        <span className="w-12 text-sm text-muted-foreground">{dm(t.dueDate)}</span>
                        <div className="grid flex-1 gap-0.5"><b>{t.title}</b><span className="text-xs text-muted-foreground">муддат {dm(t.dueDate)} {t.dueTime}{t.dueDate < today && <span className="text-red-700"> — ўтиб кетган</span>}</span></div>
                        <Button size="sm" variant="outline" disabled={busy} onClick={() => setStatus(t, 'DONE')}>Бажарилди</Button>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="hafta">
              <Card>
                <CardHeader><CardTitle>Охирги 7 кун</CardTitle></CardHeader>
                <CardContent className="grid divide-y">
                  {p.week.length ? p.week.map((d) => (
                    <div key={d.date} className="flex items-center gap-3 py-2.5">
                      <span className="w-14 text-sm text-muted-foreground">{WD_SHORT[(new Date(d.date + 'T12:00:00Z').getUTCDay() + 6) % 7]} {Number(d.date.slice(8))}</span>
                      <div className="grid flex-1 gap-1">
                        <div className="h-2 overflow-hidden rounded-full bg-muted"><div className={cn('h-full', d.color === 'green' ? 'bg-emerald-500' : d.color === 'yellow' ? 'bg-amber-400' : d.color === 'red' ? 'bg-red-500' : 'bg-muted-foreground/30')} style={{ width: `${Math.round((d.pct ?? 0) * 100)}%` }} /></div>
                        <span className="text-xs text-muted-foreground">{d.done}/{d.total} бажарилди{d.bad.length ? ` · қолганлари: ${d.bad.join(', ')}` : ''}</span>
                      </div>
                      <Pill tone={d.color}>{pc(d.pct)}</Pill>
                    </div>
                  )) : <p className="py-3 text-sm text-muted-foreground">Маълумот йўқ.</p>}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="hisobot">
              <Card>
                <CardHeader><CardTitle>Берган ҳисоботлари (2 ҳафта)</CardTitle></CardHeader>
                <CardContent className="grid divide-y">
                  {p.reports.length ? p.reports.map((r) => (
                    <div key={r.date} className="flex gap-3 py-2.5">
                      <span className="w-14 shrink-0 text-sm text-muted-foreground">{dm(r.date)}</span>
                      <div className="grid gap-1 text-sm">
                        {r.report?.submittedAt ? <b>Ҳисобот {timeOf(r.report.submittedAt)}{r.late && <Pill tone="y" className="ml-2">кечикди</Pill>}</b> : <b className="text-red-700">Ҳисобот берилмаган</b>}
                        {r.items.length > 0 && <div>{r.items.map((x, i) => <div key={i}>{x}</div>)}</div>}
                        {r.report && Object.keys(r.report.numbers).length > 0 && <div className="text-muted-foreground">{Object.entries(r.report.numbers).map(([k, v]) => `${k}: ${v}`).join(' · ')}</div>}
                        {r.report?.morningTop3?.length ? <div className="text-muted-foreground">☀️ {r.report.morningTop3.join(' · ')}</div> : null}
                        {r.report?.win && <div>🏆 {r.report.win}</div>}
                        {r.report?.problem && <div className="text-amber-800">⚠️ {r.report.problem}</div>}
                        {r.report?.note && <div className="text-muted-foreground">💬 {r.report.note}</div>}
                      </div>
                    </div>
                  )) : <p className="py-3 text-sm text-muted-foreground">Ҳали ҳисобот йўқ.</p>}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="reja" className="grid gap-4">
              <Card>
                <CardHeader><CardTitle>Доимий иш режаси</CardTitle><p className="text-sm text-muted-foreground">Бот ҳар бир вазифа вақтида ходимдан ўзи сўрайди. Вақтни истаган дақиқага қўйиш мумкин.</p></CardHeader>
                <CardContent className="grid gap-2">
                  {p.plan.map((it) => (
                    <div key={it.id} className="flex items-center gap-2">
                      <NativeSelect value={it.time} onChange={(ev) => planTime(it.id, ev.target.value)} className="w-24" aria-label="Вақт">{TIMES15.map((h) => <NativeSelectOption key={h} value={h}>{h}</NativeSelectOption>)}</NativeSelect>
                      <span className="flex-1 text-sm">{it.title}{it.critical && <Pill tone="r" className="ml-2">муҳим</Pill>}{it.freq !== 'DAILY' && <Pill tone="n" className="ml-2">{it.freq === 'WEEKLY' ? WD[it.weekday ?? 0] : `ойнинг ${it.monthday}-куни`}</Pill>}{it.metricLabel && <span className="ml-2 text-xs text-muted-foreground">рақам: {it.metricLabel}</span>}</span>
                      <Button size="icon-sm" variant="ghost" aria-label="Ўчириш" onClick={() => planDel(it.id, it.title)}><X /></Button>
                    </div>
                  ))}
                  <form className="mt-2 grid gap-2 rounded-lg border p-3 sm:grid-cols-[6rem_1fr_7rem_auto]" onSubmit={(ev) => { ev.preventDefault(); void planAdd(ev.currentTarget); }}>
                    <NativeSelect name="pt" defaultValue="15:00" aria-label="Вақт">{TIMES15.map((h) => <NativeSelectOption key={h} value={h}>{h}</NativeSelectOption>)}</NativeSelect>
                    <Input name="pn" placeholder="Янги доимий вазифа" required />
                    <NativeSelect name="pf" defaultValue="DAILY" aria-label="Такрор"><NativeSelectOption value="DAILY">ҳар куни</NativeSelectOption><NativeSelectOption value="WEEKLY">ҳафтада</NativeSelectOption><NativeSelectOption value="MONTHLY">ойда</NativeSelectOption></NativeSelect>
                    <Button type="submit" size="sm">Қўшиш</Button>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground sm:col-span-4">
                      <label className="flex items-center gap-1">ҳафта куни <NativeSelect name="pw" defaultValue="0" className="h-7 w-28 text-xs">{WD.map((w, i) => <NativeSelectOption key={w} value={String(i)}>{w}</NativeSelectOption>)}</NativeSelect></label>
                      <label className="flex items-center gap-1">ой куни <Input name="pm" type="number" min={1} max={31} defaultValue={1} className="h-7 w-16 text-xs" /></label>
                      <label className="flex items-center gap-1"><Checkbox name="pc" /> муҳим</label>
                    </div>
                  </form>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Доимий саволлар</CardTitle><p className="text-sm text-muted-foreground">Ҳар куни белгиланган вақтда ботдан ўзи сўралади. Ўнгдаги рўйхатда «Ҳар куни сўраш» белгиси билан қўшилади.</p></CardHeader>
                <CardContent className="grid gap-2">
                  {p.recurring.length ? p.recurring.map((r) => (
                    <div key={r.id} className="flex items-center gap-3 text-sm"><b>{r.time}</b><span className="flex-1">{r.text}</span><Button size="icon-sm" variant="ghost" aria-label="Ўчириш" onClick={() => recDel(r.id)}><X /></Button></div>
                  )) : <p className="text-sm text-muted-foreground">Ҳозирча йўқ.</p>}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="savol">
              <Card>
                <CardHeader><CardTitle>Савол-жавоб ва топшириқлар</CardTitle></CardHeader>
                <CardContent className="grid divide-y">
                  {p.questions.length ? p.questions.map((q) => (
                    <div key={q.id} className="flex gap-3 py-2.5 text-sm">
                      <span className="w-14 shrink-0 text-muted-foreground">{dm(q.createdAt.slice(0, 10))} {timeOf(q.createdAt)}</span>
                      <div className="grid gap-1">
                        <b>{q.kind === 'TASK' ? 'Топшириқ: ' : ''}{q.text}</b>
                        {q.kind === 'TASK' ? <span className="text-xs text-muted-foreground">муддат {q.dueDate ? dm(q.dueDate) : ''} {q.dueTime ?? ''} · бот муддатда ўзи текширади</span>
                          : q.answer ? <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-900">{q.answer}</span> : <span className="text-xs text-muted-foreground">Жавоб кутилмоқда…</span>}
                      </div>
                    </div>
                  )) : <p className="py-3 text-sm text-muted-foreground">Ҳали савол берилмаган. Ўнгдаги рўйхатдан танланг.</p>}
                </CardContent>
              </Card>
            </TabsContent>

            {e.isLeader && (
              <TabsContent value="kpi">
                <Card>
                  <CardHeader><CardTitle>KPI</CardTitle></CardHeader>
                  <CardContent className="grid divide-y">
                    {p.kpis.length ? p.kpis.map((k) => (
                      <div key={k.id} className="flex items-center gap-3 py-2.5 text-sm">
                        <div className="grid flex-1"><b>{k.name}</b><span className="text-xs text-muted-foreground">{k.period === 'DAY' ? 'кунлик' : k.period === 'WEEK' ? 'ҳафталик' : 'ойлик'} · {k.unit}{k.target != null ? ` · режа ${k.target}` : ' · режа киритилмаган'}</span></div>
                        <span className="font-semibold">{k.last ? `${k.last.raw ?? k.last.value ?? '—'}` : '—'}</span>
                        <span className="w-14 text-xs text-muted-foreground">{k.last ? dm(k.last.date) : ''}</span>
                      </div>
                    )) : <p className="py-3 text-sm text-muted-foreground">KPI йўқ. Созламаларда қўшинг.</p>}
                  </CardContent>
                </Card>
              </TabsContent>
            )}
            {e.isLeader && (
              <TabsContent value="jamoasi">
                <Card>
                  <CardHeader><CardTitle>Жамоаси</CardTitle></CardHeader>
                  <CardContent className="grid divide-y">
                    {p.team.map((m) => (
                      <button key={m.id} type="button" onClick={() => onOpen(m.id)} className="flex items-center gap-3 py-2.5 text-left hover:bg-muted/40">
                        <Face name={m.fullName} color={m.color} size="sm" /><span className="flex-1"><b>{m.fullName}</b><br /><span className="text-xs text-muted-foreground">{m.role}</span></span><Pill tone={m.color}>{pc(m.pct)}</Pill>
                      </button>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>
            )}
          </Tabs>
        </section>

        <aside className="grid gap-4 content-start">
          {pick ? (
            <Card className="border-primary/40">
              <CardContent className="grid gap-3 pt-5">
                <span className="text-xs text-muted-foreground">{pick.kind === 'question' ? 'Савол' : 'Топшириқ'}</span>
                <b>{fill(pick.text, pick.vals)}</b>
                {pick.params.map((k) => (
                  <div key={k} className="grid gap-1"><Label className="text-xs text-muted-foreground">{k[0].toUpperCase() + k.slice(1)}{k === 'бемор' ? ' (палата рақами ёки исмнинг бош ҳарфлари)' : ''}</Label><Input value={pick.vals[k] ?? ''} onChange={(ev) => setPick({ ...pick, vals: { ...pick.vals, [k]: ev.target.value } })} /></div>
                ))}
                <Composer pick={pick} today={today} busy={busy} onSend={send} onCancel={() => setPick(null)} />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader><CardTitle className="text-sm">Ҳозир сўраш мумкин</CardTitle></CardHeader>
              <CardContent className="grid gap-2">
                {p.suggestions.map((s, i) => (
                  <button key={i} type="button" onClick={() => setPick({ kind: s.kind, text: s.text, params: parseParams(s.text), vals: {} })} className="grid gap-0.5 rounded-xl border px-3 py-2 text-left text-sm hover:border-primary hover:bg-muted/40">
                    <span className={cn('text-xs font-semibold', s.kind === 'question' ? 'text-primary' : 'text-amber-700')}>{s.kind === 'question' ? 'Савол' : 'Топшириқ'}</span>{s.text}
                  </button>
                ))}
              </CardContent>
            </Card>
          )}
          <Collapsible>
            <Card>
              <CollapsibleTrigger asChild><button type="button" className="w-full px-6 py-4 text-left font-semibold">▸ Барча буйруқлар ({p.commands.length})</button></CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="grid gap-3">
                  <p className="text-sm text-muted-foreground">{firstName(e.fullName)}дан сўраш ёки топшириш. Босинг — Telegram орқали ўзи юборилади.</p>
                  <Input placeholder="Излаш: бемор, койка, касса…" value={cq} onChange={(ev) => setCq(ev.target.value)} aria-label="Буйруқ излаш" />
                  {cats.map(([k, g], idx) => {
                    const op = !!cq || copen === k || (!copen && idx === 0);
                    return (
                      <div key={k} className="grid gap-1">
                        <button type="button" onClick={() => setCopen(op ? '-' : k)} className="flex justify-between py-1 text-sm font-semibold" aria-expanded={op}><span>{g.name}</span><span className="text-xs text-muted-foreground">{g.items.length} {op ? '▾' : '▸'}</span></button>
                        {op && g.items.map((c) => (
                          <button key={c.key} type="button" onClick={() => setPick({ kind: c.kind, text: c.text, params: c.params, vals: {}, key: c.key })} className="grid gap-0.5 rounded-lg border px-3 py-1.5 text-left text-sm hover:border-primary">
                            <span className={cn('text-[11px] font-semibold', c.kind === 'question' ? 'text-primary' : 'text-amber-700')}>{c.kind === 'question' ? 'Савол' : 'Топшириқ'}</span>{c.text}
                          </button>
                        ))}
                      </div>
                    );
                  })}
                  {!cats.length && <p className="text-sm text-muted-foreground">Топилмади. Пастга ўзингиз ёзинг.</p>}
                  <FreeForm onPick={(k, text) => setPick({ kind: k, text, params: [], vals: {} })} />
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>
        </aside>
      </div>
    </div>
  );
}

function FreeForm({ onPick }: { onPick: (kind: 'question' | 'task', text: string) => void }) {
  const [t, setT] = useState('');
  return (
    <div className="grid gap-2">
      <Label className="text-xs text-muted-foreground">Ёки ўзингиз ёзинг</Label>
      <Textarea rows={2} placeholder="Савол ёки топшириқ матни" value={t} onChange={(ev) => setT(ev.target.value)} />
      <div className="flex gap-2"><Button size="sm" onClick={() => { if (t.trim().length < 3) { toast('Матн ёзинг'); return; } onPick('question', t.trim()); setT(''); }}>Савол бериш</Button><Button size="sm" variant="outline" onClick={() => { if (t.trim().length < 3) { toast('Матн ёзинг'); return; } onPick('task', t.trim()); setT(''); }}>Топшириқ қилиш</Button></div>
    </div>
  );
}

function Composer({ pick, today, busy, onSend, onCancel }: { pick: Pick; today: string; busy: boolean; onSend: (p: Record<string, unknown>) => void; onCancel: () => void }) {
  const [due, setDue] = useState(addDays(today, 1));
  const [time, setTime] = useState('17:00');
  const [rec, setRec] = useState(false);
  const [recTime, setRecTime] = useState('18:00');
  const [critical, setCritical] = useState(false);
  const text = fill(pick.text, pick.vals);
  const ready = !/\{[^}]+\}/.test(text);
  return (
    <>
      {pick.kind === 'task' ? (
        <div className="grid grid-cols-2 gap-2">
          <div className="grid gap-1"><Label className="text-xs text-muted-foreground">Муддат куни</Label>
            <NativeSelect value={due} onChange={(ev) => setDue(ev.target.value)}>{[0, 1, 2, 3, 7].map((n) => <NativeSelectOption key={n} value={addDays(today, n)}>{n === 0 ? 'Бугун' : n === 1 ? 'Эртага' : n === 7 ? '1 ҳафтада' : `${n} кунда`} · {dm(addDays(today, n))}</NativeSelectOption>)}</NativeSelect></div>
          <div className="grid gap-1"><Label className="text-xs text-muted-foreground">Соат</Label><NativeSelect value={time} onChange={(ev) => setTime(ev.target.value)}>{TIMES15.map((h) => <NativeSelectOption key={h} value={h}>{h}</NativeSelectOption>)}</NativeSelect></div>
          <label className="col-span-2 flex items-center gap-2 text-sm"><Checkbox checked={critical} onCheckedChange={(v) => setCritical(v === true)} /> муҳим</label>
        </div>
      ) : (
        <label className="flex flex-wrap items-center gap-2 text-sm"><Checkbox checked={rec} onCheckedChange={(v) => setRec(v === true)} /> Ҳар куни сўраш, соат <NativeSelect value={recTime} onChange={(ev) => setRecTime(ev.target.value)} className="h-8 w-24 text-sm">{TIMES15.map((h) => <NativeSelectOption key={h} value={h}>{h}</NativeSelectOption>)}</NativeSelect></label>
      )}
      <div className="flex gap-2">
        <Button size="sm" disabled={busy || !ready} onClick={() => onSend(pick.kind === 'task' ? { kind: 'task', text, dueDate: due, dueTime: time, critical } : { kind: 'question', text, commandKey: pick.key, recurringTime: rec ? recTime : null })}>{pick.kind === 'question' ? 'Сўраш' : 'Топшириш'}</Button>
        <Button size="sm" variant="outline" onClick={onCancel}>Бекор</Button>
      </div>
      {!ready && <p className="text-xs text-muted-foreground">Бўш жойни тўлдиринг.</p>}
      <p className="sr-only">{human(today)}</p>
    </>
  );
}
