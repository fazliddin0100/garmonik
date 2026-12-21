'use client';

/** Жамоа — Созламалар (ТЗ 7.7): ходимлар, таклиф кодлари, KPI режалари, соатлар, тинч соатлар, фокус, SLA, экспорт, бошланғич маълумот. */
import { useCallback, useEffect, useState } from 'react';
import { Copy, Link2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Branch, Employee, LeaderCard, Settings } from '@/lib/jamoa/types';
import { Hero, Pill, WD, api, toastUndo } from '@/components/jamoa/shared';

type EmpData = { employees: Employee[]; branches: Branch[]; categories: Record<string, string> };
type SetData = { settings: Settings; branches: Branch[]; ai: boolean; heartbeat: string | null; botUsername: string | null };

export default function JamoaSettings({ onChanged }: { onChanged: () => void }) {
  const [emp, setEmp] = useState<EmpData | null>(null);
  const [set, setSet] = useState<SetData | null>(null);
  const [leaders, setLeaders] = useState<LeaderCard[]>([]);
  const [edit, setEdit] = useState<Partial<Employee> | null>(null);
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState<{ name: string; code: string; link: string | null } | null>(null);

  const load = useCallback(async () => {
    const [e, s, l] = await Promise.all([api<EmpData>('/api/jamoa/employees?all=1'), api<SetData>('/api/jamoa/settings'), api<{ leaders: LeaderCard[] }>('/api/jamoa/leaders')]);
    setEmp(e); setSet(s); setLeaders(l.leaders);
  }, []);
  useEffect(() => { load().catch((e) => toast.error(e instanceof Error ? e.message : 'Хато')); }, [load]);

  const saveEmp = async () => {
    if (!edit?.fullName?.trim()) return;
    setBusy(true);
    try {
      if (edit.id) { const r = await api<{ auditId: string }>(`/api/jamoa/employees/${edit.id}`, { method: 'PATCH', json: edit }); toastUndo('Сақланди.', r.auditId, load); }
      else { await api('/api/jamoa/employees', { method: 'POST', json: edit }); toast.success('Ходим қўшилди.'); }
      setEdit(null); await load(); onChanged();
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Хато'); } finally { setBusy(false); }
  };
  const inviteFor = async (e: Employee) => {
    try { const r = await api<{ code: string; deepLink: string | null }>(`/api/jamoa/employees/${e.id}/invite`, { method: 'POST' }); setInvite({ name: e.fullName, code: r.code, link: r.deepLink }); await load(); } catch (err) { toast.error(err instanceof Error ? err.message : 'Хато'); }
  };
  const saveSettings = async (patch: Partial<Settings>) => {
    try { const r = await api<{ settings: Settings }>('/api/jamoa/settings', { method: 'PUT', json: patch }); setSet((s) => (s ? { ...s, settings: r.settings } : s)); toast.success('Созлама сақланди.'); onChanged(); } catch (e) { toast.error(e instanceof Error ? e.message : 'Хато'); }
  };
  const kpiTarget = async (id: string, v: string) => {
    const target = v.trim() === '' ? null : Number(v.replace(',', '.'));
    if (target != null && !Number.isFinite(target)) return;
    const r = await api<{ auditId: string }>(`/api/jamoa/kpis/${id}`, { method: 'PATCH', json: { target } });
    toastUndo('KPI режаси сақланди.', r.auditId, load);
  };
  const seed = async () => {
    setBusy(true);
    try { const r = await api<{ skipped: boolean; employees: number; plans: number; kpis: number }>('/api/jamoa/seed', { method: 'POST', json: { force: true } }); toast.success(r.skipped ? 'Маълумот аллақачон бор.' : `Юкланди: ${r.employees} ходим, ${r.plans} режа, ${r.kpis} KPI.`); await load(); onChanged(); } catch (e) { toast.error(e instanceof Error ? e.message : 'Хато'); } finally { setBusy(false); }
  };
  const exportCsv = () => {
    if (!emp) return;
    const rows = [['Исм', 'Лавозим', 'Филиал', 'Раҳбар', 'Раҳбарми', 'Кўлам', 'Telegram', 'Фаол'], ...emp.employees.map((e) => [e.fullName, e.role, emp.branches.find((b) => b.id === e.branchId)?.name ?? '', emp.employees.find((m) => m.id === e.managerId)?.fullName ?? '', e.isLeader ? 'ҳа' : '', e.scope, e.telegramLinked ? 'уланган' : '', e.active ? 'ҳа' : 'йўқ'])];
    const csv = '\uFEFF' + rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'jamoa-xodimlar.csv'; a.click();
  };

  if (!emp || !set) return <p className="text-sm text-muted-foreground">Юкланмоқда…</p>;
  const s = set.settings;
  const heartbeatOk = set.heartbeat && Date.now() - new Date(set.heartbeat).getTime() < 5 * 60e3;

  return (
    <div className="grid gap-5">
      <Hero sub="Ходимлар ва таклиф ҳаволалари, KPI режалари, соатлар. Ҳеч нарса ўчирилмайди — фақат нофаол қилинади.">Созламалар</Hero>
      <div className="flex flex-wrap gap-2 text-xs">
        <Pill tone={heartbeatOk ? 'g' : 'r'}>Worker: {heartbeatOk ? 'ишлаяпти' : set.heartbeat ? `охирги ${new Date(set.heartbeat).toLocaleString('ru-RU', { timeZone: 'Asia/Tashkent' })}` : 'ҳали ишламаган (cron созланг)'}</Pill>
        <Pill tone={set.ai ? 'g' : 'y'}>Ёрдамчи (AI): {set.ai ? 'уланган' : 'калит йўқ — fallback матнлар'}</Pill>
        <Pill tone={set.botUsername ? 'g' : 'y'}>Бот: {set.botUsername ? '@' + set.botUsername : 'TELEGRAM_BOT_USERNAME йўқ'}</Pill>
      </div>
      <Tabs defaultValue="xodimlar" className="grid gap-4">
        <TabsList className="w-fit flex-wrap"><TabsTrigger value="xodimlar">Ходимлар</TabsTrigger><TabsTrigger value="kpi">KPI режалари</TabsTrigger><TabsTrigger value="soat">Соатлар ва фокус</TabsTrigger><TabsTrigger value="boshqa">Бошқа</TabsTrigger></TabsList>

        <TabsContent value="xodimlar">
          <Card>
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2"><div><CardTitle>Ходимлар ({emp.employees.filter((e) => e.active).length})</CardTitle><CardDescription>«Таклиф» — ходим ботга /start КОД ёзиб уланади (ҳавола бир марта ишлайди).</CardDescription></div>
              <div className="flex gap-2"><Button size="sm" variant="outline" onClick={exportCsv}>Excel (CSV)</Button><Button size="sm" onClick={() => setEdit({ fullName: '', role: '', branchId: null, managerId: null, isLeader: false, scope: 'SELF', commandCats: [], personalLine: false })}>+ Ходим</Button></div></CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Исм</TableHead><TableHead>Лавозим</TableHead><TableHead>Филиал</TableHead><TableHead>Раҳбари</TableHead><TableHead>Telegram</TableHead><TableHead /></TableRow></TableHeader>
                <TableBody>
                  {emp.employees.map((e) => (
                    <TableRow key={e.id} className={e.active ? '' : 'opacity-50'}>
                      <TableCell className="font-medium">{e.fullName}{e.isDirector && <Pill tone="n" className="ml-2">директор</Pill>}{e.isLeader && <Pill tone="g" className="ml-2">раҳбар</Pill>}</TableCell>
                      <TableCell className="text-sm">{e.role}</TableCell>
                      <TableCell className="text-sm">{emp.branches.find((b) => b.id === e.branchId)?.name ?? 'иккаласи'}</TableCell>
                      <TableCell className="text-sm">{emp.employees.find((m) => m.id === e.managerId)?.fullName ?? '—'}</TableCell>
                      <TableCell>{e.telegramLinked ? <Pill tone="g">уланган</Pill> : e.inviteCode ? <button type="button" className="text-xs text-primary underline" onClick={() => setInvite({ name: e.fullName, code: e.inviteCode!, link: set.botUsername ? `https://t.me/${set.botUsername}?start=${e.inviteCode}` : null })}>код: {e.inviteCode}</button> : <span className="text-xs text-muted-foreground">йўқ</span>}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {!e.isDirector && <Button size="xs" variant="ghost" onClick={() => inviteFor(e)}><Link2 /> Таклиф</Button>}
                        <Button size="xs" variant="ghost" onClick={() => setEdit({ ...e })}>Таҳрир</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kpi">
          <Card>
            <CardHeader><CardTitle>Раҳбарлар KPI режалари</CardTitle><CardDescription>Режа рақамини киритинг — бот кечки ҳисоботда шу рақамни сўрайди, панелда режа билан солиштиради.</CardDescription></CardHeader>
            <CardContent className="grid gap-4">
              {leaders.map((l) => (
                <div key={l.employee.id} className="grid gap-2 border-t pt-3 first:border-t-0 first:pt-0">
                  <b>{l.employee.fullName} <span className="font-normal text-muted-foreground">· {l.employee.role}</span></b>
                  {l.kpis.map((k) => (
                    <div key={k.id} className="flex flex-wrap items-center gap-2 text-sm"><span className="min-w-56 flex-1">{k.name} <span className="text-xs text-muted-foreground">({k.period === 'DAY' ? 'кун' : k.period === 'WEEK' ? 'ҳафта' : 'ой'}, {k.unit})</span></span>
                      <Input className="w-28" placeholder="режа" defaultValue={k.target ?? ''} onBlur={(ev) => { if (String(k.target ?? '') !== ev.target.value) void kpiTarget(k.id, ev.target.value); }} /></div>
                  ))}
                  <KpiAdd employeeId={l.employee.id} onDone={load} />
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="soat">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Ҳисобот соатлари</CardTitle></CardHeader>
              <CardContent className="grid gap-3">
                <Row label="Ходим ҳисоботи муддати"><Input type="time" defaultValue={s.reportDeadline} onBlur={(e) => e.target.value !== s.reportDeadline && saveSettings({ reportDeadline: e.target.value })} className="w-32" /></Row>
                <Row label="Раҳбар ҳисоботи муддати"><Input type="time" defaultValue={s.leaderReportDeadline} onBlur={(e) => e.target.value !== s.leaderReportDeadline && saveSettings({ leaderReportDeadline: e.target.value })} className="w-32" /></Row>
                <Row label="«Кечикяпти» (дақиқа)"><Input type="number" defaultValue={s.lateAfterMin} onBlur={(e) => Number(e.target.value) !== s.lateAfterMin && saveSettings({ lateAfterMin: Number(e.target.value) })} className="w-32" /></Row>
                <Row label="Тинч соатлар"><div className="flex items-center gap-2"><Input type="time" defaultValue={s.quietFrom} onBlur={(e) => e.target.value !== s.quietFrom && saveSettings({ quietFrom: e.target.value })} className="w-28" /> — <Input type="time" defaultValue={s.quietTo} onBlur={(e) => e.target.value !== s.quietTo && saveSettings({ quietTo: e.target.value })} className="w-28" /></div></Row>
                <Row label="SLA: жиддий / оддий (соат)"><div className="flex items-center gap-2"><Input type="number" defaultValue={s.slaSeriousHours} onBlur={(e) => Number(e.target.value) !== s.slaSeriousHours && saveSettings({ slaSeriousHours: Number(e.target.value) })} className="w-20" /><Input type="number" defaultValue={s.slaNormalHours} onBlur={(e) => Number(e.target.value) !== s.slaNormalHours && saveSettings({ slaNormalHours: Number(e.target.value) })} className="w-20" /></div></Row>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Иш кунлари ва фокус филиал</CardTitle><CardDescription>Фокус: шу куни қайси филиал масалалари биринчи навбатда кўрсатилади.</CardDescription></CardHeader>
              <CardContent className="grid gap-2">
                {WD.map((w, i) => (
                  <div key={w} className="flex items-center gap-3 text-sm">
                    <Switch checked={s.workdays.includes(i)} onCheckedChange={(v) => saveSettings({ workdays: v ? [...s.workdays, i].sort() : s.workdays.filter((x) => x !== i) })} aria-label={`${w} иш куни`} />
                    <span className="w-24">{w}</span>
                    <NativeSelect value={s.focusSchedule[i] ?? ''} onChange={(e) => saveSettings({ focusSchedule: { ...s.focusSchedule, [i]: e.target.value } })} className="w-40" disabled={!s.workdays.includes(i)}>{set.branches.map((b) => <NativeSelectOption key={b.id} value={b.id}>{b.name}</NativeSelectOption>)}</NativeSelect>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="boshqa">
          <Card>
            <CardHeader><CardTitle>Бошланғич маълумот ва сервер</CardTitle></CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <p>Пакетдаги бошланғич маълумот: 2 филиал, 18 ходим, 59 режа банди, 24 KPI. Мавжудлар янгиланади, ўчирилмайди.</p>
              <div><Button size="sm" variant="outline" disabled={busy} onClick={seed}><RefreshCw /> Бошланғич маълумотни юклаш</Button></div>
              <p className="text-muted-foreground">Worker учун сервер crontab (ҳар дақиқа): <code className="rounded bg-muted px-1">* * * * * curl -s -H &quot;x-cron-secret: $JAMOA_CRON_SECRET&quot; http://127.0.0.1:3000/api/jamoa/cron</code></p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{edit?.id ? 'Ходимни таҳрирлаш' : 'Янги ходим'}</DialogTitle><DialogDescription>Исм «Фамилия Исм» шаклида. Буйруқ тоифалари — ходимга мос саволлар рўйхати.</DialogDescription></DialogHeader>
          {edit && (
            <div className="grid gap-3">
              <div className="grid gap-1"><Label>Исм</Label><Input value={edit.fullName ?? ''} onChange={(e) => setEdit({ ...edit, fullName: e.target.value })} /></div>
              <div className="grid gap-1"><Label>Лавозим</Label><Input value={edit.role ?? ''} onChange={(e) => setEdit({ ...edit, role: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1"><Label>Филиал</Label><NativeSelect value={edit.branchId ?? ''} onChange={(e) => setEdit({ ...edit, branchId: e.target.value || null })}><NativeSelectOption value="">иккаласи</NativeSelectOption>{emp.branches.map((b) => <NativeSelectOption key={b.id} value={b.id}>{b.name}</NativeSelectOption>)}</NativeSelect></div>
                <div className="grid gap-1"><Label>Раҳбари</Label><NativeSelect value={edit.managerId ?? ''} onChange={(e) => setEdit({ ...edit, managerId: e.target.value || null })}><NativeSelectOption value="">—</NativeSelectOption>{emp.employees.filter((m) => (m.isLeader || m.isDirector) && m.id !== edit.id).map((m) => <NativeSelectOption key={m.id} value={m.id}>{m.fullName}</NativeSelectOption>)}</NativeSelect></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-2 text-sm"><Switch checked={!!edit.isLeader} onCheckedChange={(v) => setEdit({ ...edit, isLeader: v, scope: v && edit.scope === 'SELF' ? 'TEAM' : edit.scope })} /> Раҳбар</label>
                <div className="grid gap-1"><Label>Кўлам</Label><NativeSelect value={edit.scope ?? 'SELF'} onChange={(e) => setEdit({ ...edit, scope: e.target.value as Employee['scope'] })}><NativeSelectOption value="SELF">ўзи (SELF)</NativeSelectOption><NativeSelectOption value="TEAM">жамоаси (TEAM)</NativeSelectOption><NativeSelectOption value="BRANCH">филиал (BRANCH)</NativeSelectOption><NativeSelectOption value="ALL">ҳаммаси (ALL)</NativeSelectOption></NativeSelect></div>
              </div>
              <label className="flex items-center gap-2 text-sm"><Checkbox checked={!!edit.personalLine} onCheckedChange={(v) => setEdit({ ...edit, personalLine: v === true })} /> Шахсий ишлар чизиғи (директорнинг шахсий топшириқлари)</label>
              <div className="grid gap-1"><Label>Буйруқ тоифалари</Label>
                <div className="flex flex-wrap gap-2">{Object.entries(emp.categories).map(([k, name]) => { const on = edit.commandCats?.includes(k); return <button key={k} type="button" onClick={() => setEdit({ ...edit, commandCats: on ? edit.commandCats!.filter((x) => x !== k) : [...(edit.commandCats ?? []), k] })} className={`rounded-full border px-2.5 py-0.5 text-xs ${on ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>{name}</button>; })}</div></div>
              {edit.id && !edit.isDirector && <label className="flex items-center gap-2 text-sm"><Switch checked={edit.active !== false} onCheckedChange={(v) => setEdit({ ...edit, active: v })} /> Фаол</label>}
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setEdit(null)}>Бекор</Button><Button disabled={busy || !edit?.fullName?.trim()} onClick={saveEmp}>Сақлаш</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!invite} onOpenChange={(o) => !o && setInvite(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Таклиф: {invite?.name}</DialogTitle><DialogDescription>Ходимга шу ҳаволани юборинг. Ботда /start {invite?.code} ёзса ҳам бўлади. Код бир марта ишлайди.</DialogDescription></DialogHeader>
          <div className="flex items-center gap-2"><Input readOnly value={invite?.link ?? `/start ${invite?.code ?? ''}`} /><Button size="icon" variant="outline" aria-label="Нусха" onClick={() => { void navigator.clipboard.writeText(invite?.link ?? `/start ${invite?.code}`); toast.success('Нусха олинди'); }}><Copy /></Button></div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><Label>{label}</Label>{children}</div>;
}

function KpiAdd({ employeeId, onDone }: { employeeId: string; onDone: () => Promise<void> }) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [period, setPeriod] = useState('DAY');
  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={async (e) => { e.preventDefault(); if (!name.trim()) return; try { await api('/api/jamoa/kpis', { method: 'POST', json: { employeeId, name: name.trim(), unit, period } }); setName(''); setUnit(''); await onDone(); } catch (err) { toast.error(err instanceof Error ? err.message : 'Хато'); } }}>
      <Input className="w-56" placeholder="Янги KPI номи" value={name} onChange={(e) => setName(e.target.value)} />
      <Input className="w-24" placeholder="бирлик" value={unit} onChange={(e) => setUnit(e.target.value)} />
      <NativeSelect value={period} onChange={(e) => setPeriod(e.target.value)} className="w-28"><NativeSelectOption value="DAY">кун</NativeSelectOption><NativeSelectOption value="WEEK">ҳафта</NativeSelectOption><NativeSelectOption value="MONTH">ой</NativeSelectOption></NativeSelect>
      <Button type="submit" size="sm" variant="outline" disabled={!name.trim()}>Қўшиш</Button>
    </form>
  );
}
