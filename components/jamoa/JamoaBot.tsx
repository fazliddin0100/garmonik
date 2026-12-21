'use client';

/** Жамоа — Telegram бот: ҳолат, ходимлар сессиялари, қўлда юбориш ва ботнинг барча имкониятлари (ҳақиқий матнлар билан). */
import { useCallback, useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { DemoScenario } from '@/lib/jamoa/bot-demo';
import { Face, Hero, Pill, api, firstName } from '@/components/jamoa/shared';

type BotEmp = { id: string; fullName: string; role: string; branchId: string | null; isLeader: boolean; telegramLinked: boolean; inviteCode: string | null; step: string; askedToday: number; openQuestions: number; reportedToday: boolean };
type Data = {
  today: string; nowHM: string; botUsername: string | null; webhookSecret: boolean; cronSecret: boolean; ai: boolean; heartbeat: string | null;
  buttons: Record<string, string>;
  stats: { asked: number; reminded: number; done: number; pending: number; questionsOpen: number; promisesOpen: number; issuesOpen: number };
  employees: BotEmp[]; scenarios: DemoScenario[];
};
const STEP: Record<string, string> = {
  idle: 'кутмоқда', value: 'рақам сўралган', comment: 'сабаб сўралган', answer: 'жавоб кутилмоқда', 'evening-note': 'кечки ҳисобот',
  'leader-morning': 'эрталабки 3 иш', 'leader-evening': 'кечки KPI', 'leader-weekly': 'ҳафта баҳоси', assign: 'топшириқ беряпти', clarify: 'аниқлаштириш',
};

export default function JamoaBot({ onOpen }: { onOpen: (id: string) => void }) {
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [to, setTo] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [sc, setSc] = useState('link');

  const load = useCallback(async () => {
    try { const r = await api<Data>('/api/jamoa/bot'); setD(r); setError(''); if (!to) setTo(r.employees.find((e) => e.telegramLinked)?.id ?? ''); } catch (e) { setError(e instanceof Error ? e.message : 'Хато'); }
  }, [to]);
  useEffect(() => { void load(); }, [load]);

  const act = async (action: string, employeeId: string, extra: Record<string, unknown> = {}) => {
    setBusy(true);
    try {
      const r = await api<{ label?: string }>('/api/jamoa/bot', { method: 'POST', json: { action, employeeId, ...extra } });
      toast.success(r.label ?? 'Юборилди');
      if (action === 'send') setText('');
      await load();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Хато'); } finally { setBusy(false); }
  };

  if (error) return <p className="text-sm text-destructive" role="alert">{error}</p>;
  if (!d) return <div className="grid gap-3"><Skeleton className="h-10 w-72" /><Skeleton className="h-40" /></div>;
  const linked = d.employees.filter((e) => e.telegramLinked);
  const heartbeatOk = d.heartbeat && Date.now() - new Date(d.heartbeat).getTime() < 5 * 60e3;
  const scenario = d.scenarios.find((s) => s.key === sc) ?? d.scenarios[0];

  return (
    <div className="grid gap-5">
      <Hero sub="Бот Garmonik'нинг мавжуд Telegram боти ичида ишлайди: ходим вазифаларини ботдан белгилайди, сиз панелда кўрасиз. Пастда ботнинг ҳар бир имконияти ҳақиқий матнлар билан кўрсатилган.">Telegram бот</Hero>

      <div className="flex flex-wrap gap-2 text-xs">
        <Pill tone={d.botUsername ? 'g' : 'y'}>Бот: {d.botUsername ? '@' + d.botUsername : 'TELEGRAM_BOT_USERNAME йўқ'}</Pill>
        <Pill tone={d.webhookSecret ? 'g' : 'r'}>Webhook: {d.webhookSecret ? 'созланган' : 'TELEGRAM_WEBHOOK_SECRET йўқ'}</Pill>
        <Pill tone={heartbeatOk ? 'g' : 'r'}>Worker (cron): {heartbeatOk ? 'ишлаяпти' : d.cronSecret ? 'ҳали чақирилмаган' : 'JAMOA_CRON_SECRET йўқ'}</Pill>
        <Pill tone={d.ai ? 'g' : 'y'}>AI ёрдамчи: {d.ai ? 'уланган' : 'калит йўқ — тугмалар режими'}</Pill>
        <Pill tone={linked.length ? 'g' : 'y'}>Уланган ходимлар: {linked.length}/{d.employees.length}</Pill>
      </div>

      <div className="grid gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {[['Бугун сўралди', d.stats.asked], ['Эслатма', d.stats.reminded], ['Бажарилди', d.stats.done], ['Жавоб кутмоқда', d.stats.pending], ['Очиқ саволлар', d.stats.questionsOpen], ['Ваъдалар', d.stats.promisesOpen], ['Масалалар', d.stats.issuesOpen]].map(([l, v]) => (
          <Card key={String(l)}><CardContent className="pt-4"><div className="text-2xl font-extrabold">{v}</div><div className="text-xs text-muted-foreground">{l}</div></CardContent></Card>
        ))}
      </div>

      <Tabs defaultValue="imkon" className="grid gap-4">
        <TabsList className="w-fit flex-wrap"><TabsTrigger value="imkon">Имкониятлар ({d.scenarios.length})</TabsTrigger><TabsTrigger value="xodim">Ходимлар сессияси</TabsTrigger><TabsTrigger value="yubor">Қўлда юбориш</TabsTrigger><TabsTrigger value="jadval">Жадвал</TabsTrigger></TabsList>

        <TabsContent value="imkon">
          <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
            <Card className="h-fit">
              <CardContent className="grid gap-1 pt-4">
                {d.scenarios.map((s, i) => (
                  <button key={s.key} type="button" onClick={() => setSc(s.key)} className={cn('rounded-lg px-3 py-2 text-left text-sm hover:bg-muted', sc === s.key && 'bg-primary text-primary-foreground hover:bg-primary')}>
                    <span className="mr-2 text-xs opacity-70">{i + 1}.</span>{s.title}
                  </button>
                ))}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{scenario.title}</CardTitle>
                <CardDescription>{scenario.what}</CardDescription>
                <div className="flex flex-wrap gap-2 text-xs"><Pill tone="n">Ким: {scenario.who}</Pill><Pill tone="n">Қачон: {scenario.when}</Pill></div>
              </CardHeader>
              <CardContent>
                <div className="mx-auto grid max-w-md gap-2 rounded-2xl bg-[#e7ebe9] p-3">
                  {scenario.messages.map((m, i) => (
                    <div key={i} className={cn('grid gap-1', m.from === 'user' ? 'justify-items-end' : 'justify-items-start')}>
                      <div className={cn('max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm shadow-sm', m.from === 'user' ? 'rounded-br-sm bg-[#d9fdd3]' : 'rounded-bl-sm bg-white')}>{m.text}</div>
                      {m.inline && <div className="grid max-w-[85%] gap-1">{m.inline.map((row, r) => <div key={r} className="flex gap-1">{row.map((b) => <span key={b} className="flex-1 rounded-lg bg-white/80 px-2 py-1 text-center text-xs font-medium text-sky-800 ring-1 ring-sky-200">{b}</span>)}</div>)}</div>}
                      {m.keyboard && <div className="grid w-full gap-1 rounded-xl bg-[#dfe3e1] p-1.5">{m.keyboard.map((row, r) => <div key={r} className="flex gap-1">{row.map((b) => <span key={b} className="flex-1 rounded-md bg-white px-2 py-1.5 text-center text-xs font-medium">{b}</span>)}</div>)}</div>}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">Яшил — ходим ёзгани, оқ — бот. Пастки кулранг панел — доимий меню тугмалари ({Object.values(d.buttons).join(' · ')}).</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="xodim">
          <Card>
            <CardHeader><CardTitle>Ходимлар бот ҳолати · {d.nowHM}</CardTitle><CardDescription>Ҳар бир ходим ботда ҳозир қайси қадамда, бугун нечта вазифа сўралди, очиқ саволлари ва ҳисоботи.</CardDescription></CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Ходим</TableHead><TableHead>Telegram</TableHead><TableHead>Бот қадами</TableHead><TableHead className="text-center">Сўралди</TableHead><TableHead className="text-center">Очиқ савол</TableHead><TableHead>Ҳисобот</TableHead><TableHead /></TableRow></TableHeader>
                <TableBody>
                  {d.employees.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell><button type="button" className="flex items-center gap-2 text-left hover:underline" onClick={() => onOpen(e.id)}><Face name={e.fullName} size="sm" color={e.reportedToday ? 'green' : e.telegramLinked ? 'wait' : 'off'} /><span><b>{e.fullName}</b><br /><span className="text-xs text-muted-foreground">{e.role}</span></span></button></TableCell>
                      <TableCell>{e.telegramLinked ? <Pill tone="g">уланган</Pill> : e.inviteCode ? <Pill tone="y">код: {e.inviteCode}</Pill> : <Pill tone="n">йўқ</Pill>}</TableCell>
                      <TableCell className="text-sm">{e.telegramLinked ? STEP[e.step] ?? e.step : '—'}</TableCell>
                      <TableCell className="text-center">{e.askedToday}</TableCell>
                      <TableCell className="text-center">{e.openQuestions ? <Pill tone="y">{e.openQuestions}</Pill> : '0'}</TableCell>
                      <TableCell>{e.reportedToday ? <Pill tone="g">берди</Pill> : <span className="text-xs text-muted-foreground">йўқ</span>}</TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        {e.telegramLinked && <>
                          <Button size="xs" variant="ghost" disabled={busy} onClick={() => act('plan', e.id)}>Режа</Button>
                          <Button size="xs" variant="ghost" disabled={busy} onClick={() => act('evening', e.id)}>Ҳисобот сўраш</Button>
                          {!e.reportedToday && <Button size="xs" variant="ghost" disabled={busy} onClick={() => act('remind', e.id)}>Эслатма</Button>}
                        </>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!linked.length && <p className="mt-3 text-sm text-muted-foreground">Ҳали ҳеч ким уланмаган. Созламалар → Ходимлар → «Таклиф» ҳаволасини ходимга юборинг.</p>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="yubor">
          <Card>
            <CardHeader><CardTitle>Ходимга бот орқали хабар</CardTitle><CardDescription>Оддий матн — ходимнинг Telegram'ига шу бот номидан кетади. Савол ёки топшириқ учун ходим саҳифасидаги буйруқлар панелини ишлатинг (жавоб ва муддат назорати у ерда).</CardDescription></CardHeader>
            <CardContent className="grid gap-3">
              <NativeSelect value={to} onChange={(e) => setTo(e.target.value)} className="max-w-sm" aria-label="Кимга">
                <NativeSelectOption value="">Кимга?</NativeSelectOption>
                {linked.map((e) => <NativeSelectOption key={e.id} value={e.id}>{e.fullName} · {e.role}</NativeSelectOption>)}
              </NativeSelect>
              <div className="flex gap-2">
                <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Хабар матни" onKeyDown={(e) => { if (e.key === 'Enter' && to && text.trim()) void act('send', to, { text: text.trim() }); }} />
                <Button disabled={busy || !to || !text.trim()} onClick={() => act('send', to, { text: text.trim() })}><Send /> Юбориш</Button>
              </div>
              {to && <p className="text-xs text-muted-foreground">{firstName(linked.find((e) => e.id === to)?.fullName ?? '')}га боради. Бемор исми ва ташхисини ёзманг.</p>}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="jadval">
          <Card>
            <CardHeader><CardTitle>Бот жадвали (Тошкент вақти)</CardTitle><CardDescription>Сервер crontab ҳар дақиқа /api/jamoa/cron ни чақиради; қуйидагилар ўзи бажарилади. Соатлар Созламаларда ўзгартирилади.</CardDescription></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Вақт</TableHead><TableHead>Нима бўлади</TableHead><TableHead>Кимга</TableHead></TableRow></TableHeader>
                <TableBody>
                  {[
                    ['06:50, кейин ҳар 30 дақиқа', 'Бугунги вазифалар режадан тузилади', 'тизим'],
                    ['07:00', 'Эрталабки режа', 'ҳар бир ходим'],
                    ['Вазифа вақти', 'Бажарилдими? (тугмалар). 60 дақиқадан кейин ⏰ эслатма', 'ходим'],
                    ['Ҳар дақиқа', 'Доимий саволлар, ваъда муддатлари, 2 соат жавобсиз саволга эслатма', 'ходим'],
                    ['Ҳар 5 дақиқа', 'Масалалар: раҳбарга хабар, SLA ўтса директор навбатига', 'раҳбар → директор'],
                    ['08:30', 'Бугунги энг муҳим 3 иш', 'раҳбарлар'],
                    ['17:00', 'Кечки ҳисобот', 'ходимлар'],
                    ['18:00', '3 KPI + ютуқ + муаммо', 'раҳбарлар'],
                    ['18:30', 'Ҳисобот бермаганларга эслатма', 'ходимлар'],
                    ['19:30', 'Кун якуни хулосаси', 'директор'],
                    ['Шанба 17:00', 'Ҳафта баҳоси (1–5) ва келаси ҳафта режаси', 'раҳбарлар'],
                    ['Шанба 20:00', 'Ҳафта якуни: премия/суҳбат тавсиялари', 'директор'],
                    ['Ойнинг 25-куни 10:00', 'Раҳбарлар билан ойлик суҳбат режаси', 'директор'],
                    ['21:00–07:00', 'Тинч соатлар: фақат жиддий (4+) хабарлар', 'ҳамма'],
                  ].map(([a, b, c]) => <TableRow key={a}><TableCell className="whitespace-nowrap font-medium">{a}</TableCell><TableCell>{b}</TableCell><TableCell className="text-muted-foreground">{c}</TableCell></TableRow>)}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
