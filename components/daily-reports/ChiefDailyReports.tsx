'use client';

/**
 * Bosh shifokor: barcha rollarning kunlik hisobotlari — xodim yozgani tizimdagi haqiqiy ma'lumot bilan solishtirilgan.
 * Shifokor: bemorlar soni, tashxislar, ogohlantirishlar, tasdiqlanmagan qabullar, dinamika, qat'iy nazorat.
 * Kassir: tushum va rasxod kassa yozuvlari bilan. Boshqa rollar: o'zi yozgan hisobot.
 */
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { ChiefDailyReports as Data, ChiefReportRow, DailyReportPayload } from '@/lib/daily-reports/types';
import ChiefBroadcastCard from '@/components/daily-reports/ChiefBroadcastCard';
import ChiefBroadcastHistory from '@/components/daily-reports/ChiefBroadcastHistory';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import JamoaPanel from '@/components/jamoa/JamoaPanel';

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const time = (s: string) => new Date(s).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
const money = (n: number | null | undefined) => (n == null ? '—' : `${Math.round(n).toLocaleString('ru-RU')} so'm`);

function List({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div className="grid gap-1.5">
      <p className="text-sm font-semibold">{title}</p>
      {items.length ?
        <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
      : <p className="text-sm text-muted-foreground">{empty}</p>}
    </div>
  );
}

function Text({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="grid gap-0.5">
      <p className="text-xs font-semibold text-muted-foreground uppercase">{label}</p>
      <p className="text-sm whitespace-pre-wrap">{value}</p>
    </div>
  );
}

function ReportedFacts({ p, category }: { p: DailyReportPayload; category: ChiefReportRow['category'] }) {
  return (
    <div className="grid gap-2">
      {category === 'doctor' && (
        <>
          <Text label="Bemorlar soni" value={p.patients != null ? String(p.patients) : '—'} />
          <Text label="Qo'yilgan tashxislar" value={p.diagnoses} />
        </>
      )}
      {category === 'cashier' && (
        <>
          <Text label="Tushum" value={money(p.income)} />
          <Text label="Rasxod" value={money(p.expense)} />
          <Text label="Naqd qoldiq" value={money(p.cashLeft)} />
        </>
      )}
      {category === 'general' && <Text label="Bajarilgan ishlar soni" value={p.count != null ? String(p.count) : '—'} />}
      <Text label="Bajarilgan ishlar" value={p.done} />
      <Text label="O'zi yozgan kamchiliklar" value={p.problems} />
      <Text label="O'zi yozgan yutuqlar" value={p.achievements} />
      <Text label="Izoh / reja" value={p.note} />
    </div>
  );
}

function SystemFacts({ r }: { r: ChiefReportRow }) {
  const s = r.system;
  if (!s) {
    return <p className="text-sm text-muted-foreground">Bu rol uchun tizimda avtomatik solishtiriladigan ma'lumot yo'q — hisobot o'zi yozgani bo'yicha.</p>;
  }
  if (s.kind === 'doctor') {
    return (
      <div className="grid gap-2">
        <Text label="Bemorlar / qabullar" value={`${s.patients} bemor, ${s.visits} qabul (${s.first} birinchi, ${s.revisit} qayta)`} />
        <Text label="Tasdiqlangan / tugallanmagan" value={`${s.approved} / ${s.open}`} />
        <Text label="Tizimdagi tashxislar" value={s.topDx.length ? s.topDx.map((x) => `${x.dx} (${x.n})`).join('\n') : '—'} />
        <Text label="Ogohlantirishlar" value={`qizil ${s.red}, sariq ${s.yellow}, bemorga chiqmagan ${s.guard}`} />
      </div>
    );
  }
  return (
    <div className="grid gap-2">
      <Text label="Kassadagi tushum" value={`${money(s.income)} (${s.incomeCount} ta to'lov)`} />
      <Text label="Kassadagi rasxod" value={`${money(s.expense)} (${s.expenseCount} ta)`} />
    </div>
  );
}

export default function ChiefDailyReports() {
  const [date, setDate] = useState(() => iso(new Date()));
  const [role, setRole] = useState('');
  const [branch, setBranch] = useState('');
  const [data, setData] = useState<Data | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async (d: string) => {
    setBusy(true);
    setError('');
    try {
      const r = await fetch(`/api/daily-reports/chief?date=${encodeURIComponent(d)}`, { credentials: 'include', cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.error || `HTTP ${r.status}`);
      setData(j as Data);
    } catch (e) {
      setData(null);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { void load(date); }, [date, load]);

  const roles = useMemo(
    () => [...new Set([...(data?.reports ?? []).map((r) => r.roleLabel), ...(data?.missing ?? []).map((m) => m.roleLabel)])].filter(Boolean).sort(),
    [data],
  );
  const branches = useMemo(
    () => [...new Set([...(data?.reports ?? []).map((r) => r.branch), ...(data?.missing ?? []).map((m) => m.branch)])].filter(Boolean).sort(),
    [data],
  );
  const fit = (x: { roleLabel: string; branch: string }) => (!role || x.roleLabel === role) && (!branch || x.branch === branch);
  const reports = (data?.reports ?? []).filter(fit);
  const missing = (data?.missing ?? []).filter(fit);
  const withMismatch = reports.filter((r) => r.mismatches.length).length;
  const withIssues = reports.filter((r) => r.issues.length || r.payload.problems).length;
  const withWins = reports.filter((r) => r.wins.length || r.payload.achievements).length;

  return (
    <div className="grid gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Kunlik hisobotlar</CardTitle>
          <CardDescription>
            Barcha xodimlar kun oxirida yuborgan hisobotlar. Shifokor va kassir yozgani tizimdagi haqiqiy ma'lumot bilan solishtiriladi:
            farqlar, xatolik va kamchiliklar, yutuqlar.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="dr-date">Sana</Label>
              <Input id="dr-date" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="w-44" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dr-role">Rol</Label>
              <NativeSelect id="dr-role" value={role} onChange={(e) => setRole(e.target.value)}>
                <NativeSelectOption value="">barchasi</NativeSelectOption>
                {roles.map((r) => <NativeSelectOption key={r} value={r}>{r}</NativeSelectOption>)}
              </NativeSelect>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="dr-branch">Filial</Label>
              <NativeSelect id="dr-branch" value={branch} onChange={(e) => setBranch(e.target.value)}>
                <NativeSelectOption value="">barchasi</NativeSelectOption>
                {branches.map((b) => <NativeSelectOption key={b} value={b}>{b}</NativeSelectOption>)}
              </NativeSelect>
            </div>
            <Button variant="outline" onClick={() => void load(date)} disabled={busy}>
              <RefreshCw /> Yangilash
            </Button>
          </div>
          {error && <p className="text-sm text-destructive" role="alert">Yuklanmadi: {error}</p>}
          {data && (
            <div className="flex flex-wrap gap-2 text-sm">
              <Badge variant="secondary">Topshirgan: {reports.length}</Badge>
              <Badge variant={missing.length ? 'destructive' : 'secondary'}>Topshirmagan: {missing.length}</Badge>
              <Badge variant={withMismatch ? 'destructive' : 'secondary'}>Tizim bilan farq: {withMismatch}</Badge>
              <Badge variant="outline">Kamchilik bor: {withIssues}</Badge>
              <Badge variant="outline">Yutuq bor: {withWins}</Badge>
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="reports" className="grid gap-4">
        <TabsList className="w-fit">
          <TabsTrigger value="reports">Topshirilgan ({reports.length})</TabsTrigger>
          <TabsTrigger value="missing">Topshirmaganlar ({missing.length})</TabsTrigger>
          <TabsTrigger value="broadcast">Xabar yuborish</TabsTrigger>
          <TabsTrigger value="history">Yuborilganlar</TabsTrigger>
          <TabsTrigger value="jamoa">Жамоа</TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="grid gap-4">
      {data && (
        <Card>
          <CardHeader>
            <CardTitle>Topshirilgan hisobotlar</CardTitle>
            <CardDescription>Qatorni bosing — xodim yozgani va tizim ma'lumoti yonma-yon ochiladi.</CardDescription>
          </CardHeader>
          <CardContent>
            {reports.length === 0 ?
              <p className="text-sm text-muted-foreground">Bu kunda hisobot yo'q.</p>
            : <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Xodim</TableHead>
                    <TableHead>Rol</TableHead>
                    <TableHead>Filial</TableHead>
                    <TableHead>Vaqti</TableHead>
                    <TableHead>Tizim bilan</TableHead>
                    <TableHead>Kamchilik</TableHead>
                    <TableHead>Yutuq</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((r) => (
                    <Fragment key={r.id}>
                      <TableRow className="cursor-pointer" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}>
                        <TableCell className="font-medium">{r.userName}</TableCell>
                        <TableCell>{r.roleLabel}</TableCell>
                        <TableCell>{r.branch}</TableCell>
                        <TableCell>{time(r.updatedAt)}</TableCell>
                        <TableCell>
                          {!r.system ? <Badge variant="outline">solishtirilmaydi</Badge>
                          : r.mismatches.length ? <Badge variant="destructive">{r.mismatches.length} ta farq</Badge>
                          : <Badge variant="secondary">mos</Badge>}
                        </TableCell>
                        <TableCell>{r.issues.length + (r.payload.problems ? 1 : 0) || '—'}</TableCell>
                        <TableCell>{r.wins.length + (r.payload.achievements ? 1 : 0) || '—'}</TableCell>
                      </TableRow>
                      {open === r.id && (
                        <TableRow>
                          <TableCell colSpan={7} className="whitespace-normal">
                            <div className="grid gap-4 py-2 md:grid-cols-2">
                              <div className="grid gap-2">
                                <p className="text-sm font-semibold">Xodim hisobotida</p>
                                <ReportedFacts p={r.payload} category={r.category} />
                              </div>
                              <div className="grid gap-2">
                                <p className="text-sm font-semibold">Tizim bo'yicha</p>
                                <SystemFacts r={r} />
                              </div>
                              <List title="Tizim bilan farqlar" items={r.mismatches} empty="Farq yo'q" />
                              <List title="Xatolik va kamchiliklar (tizim topgan)" items={r.issues} empty="Tizim kamchilik topmadi" />
                              <List title="Yutuqlar (tizim tasdiqlagan)" items={r.wins} empty="—" />
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  ))}
                </TableBody>
              </Table>}
          </CardContent>
        </Card>
      )}
        </TabsContent>

        <TabsContent value="missing" className="grid gap-4">
      {data && (
        <Card>
          <CardHeader>
            <CardTitle>Hisobot topshirmaganlar</CardTitle>
            <CardDescription>Faol xodimlar va kassirlar ichida bu kun uchun hisobot yubormaganlar.</CardDescription>
          </CardHeader>
          <CardContent>
            {missing.length === 0 ?
              <p className="text-sm text-muted-foreground">Hamma topshirgan.</p>
            : <Table>
                <TableHeader>
                  <TableRow><TableHead>Xodim</TableHead><TableHead>Rol</TableHead><TableHead>Filial</TableHead></TableRow>
                </TableHeader>
                <TableBody>
                  {missing.map((m, i) => (
                    <TableRow key={`${m.branch}-${m.userName}-${i}`}>
                      <TableCell>{m.userName}</TableCell><TableCell>{m.roleLabel}</TableCell><TableCell>{m.branch}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>}
          </CardContent>
        </Card>
      )}
        </TabsContent>

        <TabsContent value="broadcast">
          <ChiefBroadcastCard />
        </TabsContent>

        <TabsContent value="history">
          <ChiefBroadcastHistory />
        </TabsContent>

        <TabsContent value="jamoa">
          <JamoaPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}
