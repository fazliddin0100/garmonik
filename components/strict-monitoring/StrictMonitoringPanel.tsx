'use client';

/**
 * «Қатъий назорат» бўлими: оғир аҳволдаги ёки мунтазам кузатув талаб қиладиган беморлар,
 * қайта кўрик санаси, қолган вақт, ҳолат, эслатмалар ва амаллар.
 *  - шифокор — ўз назоратидаги беморлар; бош шифокор — барча шифокорлар; регистратура — барчаси (алоқа ва сана).
 */

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  AlertTriangle, BellRing, CalendarClock, CalendarDays, CheckCircle2, ClipboardCheck, History, MoreHorizontal,
  Pencil, Phone, PhoneMissed, RefreshCw, Search, ShieldAlert, Stethoscope, UserCheck, XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { monitoringApi, type ListResponse } from '@/lib/strict-monitoring/api-client';
import {
  BRANCH_CAPS, BRANCH_LABEL, callDue, CONTACT_LABEL, dateUz, daysLeftText, RISK_LABEL, statusTone,
  type ContactResult, type MonitoringItem, type MonitoringNotification,
} from '@/lib/strict-monitoring/types';
import AssistantTask from './AssistantTask';
import { ROW_ACCENT, RiskBadge, StatusBadge } from './badges';
import MonitoringActionDialog, { type ActionMode } from './MonitoringActionDialog';
import MonitoringFormDialog from './MonitoringFormDialog';
import MonitoringHistoryDialog from './MonitoringHistoryDialog';
import {
  markMonitoringNotificationsRead, refreshMonitoringNotifications, useMonitoringNotifications,
} from './useMonitoringNotifications';

type Props = {
  /** Бемор карточкасини очиш (фақат шифокор кабинетида). */
  onOpenPatient?: (patientId: string, opts?: { revisit?: boolean }) => void;
};

const STATUS_FILTERS: { id: string; label: string }[] = [
  { id: 'active', label: 'Фаол (барчаси)' },
  { id: 'calls', label: 'Қўнғироқ қилиш керак' },
  { id: 'overdue', label: 'Кечиккан' },
  { id: 'today', label: 'Бугун қабул' },
  { id: 'approaching', label: 'Яқинлашмоқда' },
  { id: 'scheduled', label: 'Режалаштирилган' },
  { id: 'contacted', label: 'Боғланилди' },
  { id: 'rescheduled', label: 'Қайта белгиланди' },
  { id: 'completed', label: 'Якунланган' },
  { id: 'cancelled', label: 'Бекор қилинган' },
  { id: 'all', label: 'Барчаси' },
];

const input = 'h-9 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40';

export default function StrictMonitoringPanel({ onOpenPatient }: Props) {
  const [data, setData] = useState<ListResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('active');
  const [risk, setRisk] = useState('');
  const [doctor, setDoctor] = useState('');
  const [branch, setBranch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('date');
  const [q, setQ] = useState('');
  const [qDebounced, setQDebounced] = useState('');

  const [action, setAction] = useState<{ item: MonitoringItem; mode: ActionMode; contact?: ContactResult } | null>(null);
  const [editItem, setEditItem] = useState<MonitoringItem | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);

  const notes = useMonitoringNotifications();
  const scope = data?.me.scope ?? 'doctor';
  const isDoctor = scope !== 'reception';

  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await monitoringApi.list({ status, risk, doctor, branch, from, to, sort, q: qDebounced }));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Юкланмади');
    } finally {
      setLoading(false);
    }
  }, [status, risk, doctor, branch, from, to, sort, qDebounced]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 60_000);
    return () => clearInterval(t);
  }, [load]);

  const afterChange = useCallback(() => {
    void load();
    void refreshMonitoringNotifications();
  }, [load]);

  const items = data?.items ?? [];
  const counts = data?.counts;
  const reset = () => { setStatus('active'); setRisk(''); setDoctor(''); setBranch(''); setFrom(''); setTo(''); setQ(''); setSort('date'); };
  const filtered = status !== 'active' || risk || doctor || branch || from || to || qDebounced;

  const findItem = (id: string) => items.find((i) => i.id === id);
  const notifItem = (n: MonitoringNotification): MonitoringItem =>
    findItem(n.monitoringId) ?? ({
      id: n.monitoringId, patientId: n.patientId, patientName: n.patientName, phone: n.phone, followUpAt: n.followUpAt,
      remindBeforeDays: 1, startedVisitId: null, riskLevel: n.riskLevel, status: n.status,
    } as MonitoringItem);

  const stat = (key: 'active' | 'calls' | 'overdue' | 'today' | 'approaching' | 'high', label: string, icon: ReactNode, tone: string, onClick: () => void, on: boolean) => (
    <button type="button" onClick={onClick}
      className={`flex min-w-[150px] flex-1 items-center gap-3 rounded-2xl border bg-white px-4 py-3 text-left shadow-sm transition hover:shadow ${on ? 'ring-2 ring-[var(--role)]' : ''}`}>
      <span className={`grid size-10 place-items-center rounded-xl ${tone}`}>{icon}</span>
      <span>
        <span className="block text-2xl font-bold leading-none text-slate-900">{counts?.[key] ?? '—'}</span>
        <span className="text-xs font-medium text-slate-500">{label}</span>
      </span>
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900"><ShieldAlert className="size-6 text-red-600" /> Қатъий назорат</h1>
          <p className="text-sm text-slate-500">
            {scope === 'doctor' ? 'Сизнинг назоратингиздаги беморлар ва қайта кўрик муддатлари'
            : scope === 'chief' ? 'Барча шифокорлар назоратидаги беморлар'
            : 'Қайта кўрикка келиши керак бўлган беморлар — бемор билан боғланиш ва санани ўзгартириш'}
          </p>
        </div>
        <Button variant="outline" onClick={() => void load()} disabled={loading}>
          <RefreshCw className={loading ? 'animate-spin' : ''} /> Янгилаш
        </Button>
      </div>

      {notes.items.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3 sm:p-4" aria-label="Эслатмалар">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-semibold text-amber-900"><BellRing className="size-5" /> Эслатмалар ({notes.unread})</h2>
            <Button size="sm" variant="ghost" onClick={() => void markMonitoringNotificationsRead('all')}>Барчасини ўқилди деб белгилаш</Button>
          </div>
          <ul className="grid gap-2">
            {notes.items.map((n) => {
              const it = notifItem(n);
              return (
                <li key={n.id} className={`rounded-xl border bg-white p-3 ${n.kind === 'overdue' ? 'border-red-200' : 'border-amber-200'}`}>
                  <div className="flex flex-wrap items-start gap-2">
                    {n.kind === 'overdue' ? <AlertTriangle className="mt-0.5 size-4 text-red-600" /> : <BellRing className="mt-0.5 size-4 text-amber-600" />}
                    <p className="min-w-0 flex-1 whitespace-pre-line text-sm text-slate-800">{n.text}</p>
                    <RiskBadge risk={n.riskLevel} compact />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {onOpenPatient && <Button size="sm" variant="outline" onClick={() => onOpenPatient(n.patientId)}><Stethoscope /> Карточкани очиш</Button>}
                    <Button size="sm" variant="outline" onClick={() => setAction({ item: it, mode: 'contact', contact: 'called' })}><Phone /> Қўнғироқ қилинди</Button>
                    <Button size="sm" variant="outline" onClick={() => setAction({ item: it, mode: 'contact', contact: 'will_come' })}><UserCheck /> Бемор келади</Button>
                    <Button size="sm" variant="outline" onClick={() => setAction({ item: it, mode: 'contact', contact: 'no_answer' })}><PhoneMissed /> Жавоб бермади</Button>
                    <Button size="sm" variant="outline" onClick={() => setAction({ item: it, mode: 'reschedule' })}><CalendarClock /> Санани ўзгартириш</Button>
                    {isDoctor && <Button size="sm" variant="outline" onClick={() => setAction({ item: it, mode: 'complete' })}><ClipboardCheck /> Қайта кўрикни якунлаш</Button>}
                    <Button size="sm" variant="ghost" onClick={() => void markMonitoringNotificationsRead([n.id])}>Ўқилди</Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        {stat('active', 'Фаол назоратда', <ShieldAlert className="size-5" />, 'bg-[var(--role-100)] text-[var(--role-700)]', () => setStatus('active'), status === 'active' && !risk)}
        {stat('calls', 'Қўнғироқ қилиш керак', <Phone className="size-5" />, 'bg-sky-100 text-sky-700', () => setStatus('calls'), status === 'calls')}
        {stat('overdue', 'Кечиккан', <AlertTriangle className="size-5" />, 'bg-red-100 text-red-700', () => setStatus('overdue'), status === 'overdue')}
        {stat('today', 'Бугун қабул', <CalendarDays className="size-5" />, 'bg-amber-100 text-amber-700', () => setStatus('today'), status === 'today')}
        {stat('approaching', 'Яқинлашмоқда', <BellRing className="size-5" />, 'bg-amber-100 text-amber-700', () => setStatus('approaching'), status === 'approaching')}
        {stat('high', 'Юқори хавф', <span className="text-base">🔴</span>, 'bg-red-50', () => { setStatus('active'); setRisk('high'); }, risk === 'high')}
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-200 bg-white p-3">
        <label className="relative min-w-[220px] flex-[2_1_240px]">
          <span className="sr-only">Қидириш</span>
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-slate-400" />
          <input className={`${input} w-full pl-8`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Бемор, телефон, ташхис ёки карта рақами" />
        </label>
        <select className={input} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Ҳолати">
          {STATUS_FILTERS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <select className={input} value={risk} onChange={(e) => setRisk(e.target.value)} aria-label="Хавф даражаси">
          <option value="">Хавф: барчаси</option>
          {(['high', 'medium', 'planned'] as const).map((r) => <option key={r} value={r}>{RISK_LABEL[r]}</option>)}
        </select>
        {scope !== 'doctor' && (
          <select className={input} value={doctor} onChange={(e) => setDoctor(e.target.value)} aria-label="Шифокор">
            <option value="">Шифокор: барчаси</option>
            {(data?.doctors ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        )}
        <select className={input} value={branch} onChange={(e) => setBranch(e.target.value)} aria-label="Филиал">
          {scope === 'reception' && <option value="">Филиал: ўзимизники</option>}
          <option value={scope === 'reception' ? 'all' : ''}>Филиал: барчаси</option>
          {Object.entries(BRANCH_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <label className="flex items-center gap-1 text-xs text-slate-500">
          Қайта кўрик:
          <input type="date" className={input} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Санадан" />
          —
          <input type="date" className={input} value={to} onChange={(e) => setTo(e.target.value)} aria-label="Санагача" />
        </label>
        <select className={input} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Саралаш">
          <option value="date">Сана бўйича</option>
          <option value="risk">Хавф бўйича</option>
          <option value="recent">Охирги ўзгариш</option>
        </select>
        {filtered && <Button variant="ghost" onClick={reset}>Тозалаш</Button>}
      </div>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[1100px] border-collapse text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
            <tr>
              <th className="px-3 py-2.5">Бемор</th>
              <th className="px-3 py-2.5">Телефон</th>
              <th className="px-3 py-2.5">Ташхис / назорат сабаби</th>
              <th className="px-3 py-2.5">Хавф</th>
              <th className="px-3 py-2.5">Масъул шифокор</th>
              <th className="px-3 py-2.5">Охирги қабул</th>
              <th className="px-3 py-2.5">Қайта кўрик</th>
              <th className="px-3 py-2.5">Ҳолати</th>
              <th className="px-3 py-2.5" aria-label="Амаллар" />
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                {loading ? 'Юкланмоқда…' : filtered ? 'Танланган шартлар бўйича бемор топилмади.' : 'Ҳозир «Қатъий назорат» да бемор йўқ. Беморни назоратга олиш учун унинг карточкасидаги «Қатъий назоратга олиш» тугмасини босинг.'}
              </td></tr>
            )}
            {items.map((m) => {
              const tone = statusTone(m.status, m.riskLevel);
              const left = daysLeftText(m.followUpAt);
              const closed = m.status === 'completed' || m.status === 'cancelled';
              return (
                <tr key={m.id} className={`border-t border-l-4 border-slate-100 align-top hover:bg-slate-50/70 ${ROW_ACCENT[tone]}`}>
                  <td className="px-3 py-2.5">
                    {onOpenPatient ?
                      <button type="button" className="text-left font-semibold text-slate-900 hover:text-[var(--role-700)] hover:underline" onClick={() => onOpenPatient(m.patientId)}>{m.patientName}</button>
                    : <span className="font-semibold text-slate-900">{m.patientName}</span>}
                    <div className="text-xs text-slate-500">{m.cardNo}{m.byear ? ` · ${m.byear}` : ''}</div>
                    {m.branchId && <span className="mt-0.5 inline-block rounded bg-slate-900 px-1.5 py-0.5 text-[11px] font-bold text-white">{BRANCH_CAPS[m.branchId] ?? m.branchId}</span>}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {m.phone ? <a className="text-[var(--role-700)] hover:underline" href={`tel:${m.phone.replace(/[^\d+]/g, '')}`}>{m.phone}</a> : <span className="text-slate-400">—</span>}
                    {m.contactResult && <div className="text-xs text-slate-500">{CONTACT_LABEL[m.contactResult]} · {dateUz(m.contactedAt)}</div>}
                  </td>
                  <td className="max-w-[320px] px-3 py-2.5">
                    <div className="font-medium text-slate-800">{m.diagnosis}</div>
                    <div className="text-xs text-slate-500">{m.reason}</div>
                    {!closed && m.callDate && (
                      <div className={`mt-1 flex items-center gap-1 text-xs font-semibold ${callDue(m) ? 'text-red-600' : 'text-slate-600'}`}>
                        <Phone className="size-3" /> Қўнғироқ: {dateUz(m.callDate)}
                      </div>
                    )}
                    {!closed && m.assistantTask && (
                      <details className="mt-1" open={scope === 'reception'}>
                        <summary className="cursor-pointer text-xs font-medium text-[var(--role-700)]">Ассистентга топшириқ</summary>
                        <AssistantTask item={m} />
                      </details>
                    )}
                  </td>
                  <td className="px-3 py-2.5"><RiskBadge risk={m.riskLevel} /></td>
                  <td className="px-3 py-2.5 text-slate-700">{m.responsibleDoctorName || '—'}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap text-slate-700">{dateUz(m.lastVisitAt)}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="font-semibold text-slate-900">{dateUz(m.followUpAt)}</div>
                    {!closed && <div className={`text-xs font-semibold ${left.days < 0 ? 'text-red-600' : left.days <= 1 ? 'text-amber-700' : 'text-slate-500'}`}>{left.text}</div>}
                    {closed && m.completedAt && <div className="text-xs text-slate-500">{m.status === 'completed' ? 'якунланди' : 'бекор'} {dateUz(m.completedAt)}</div>}
                  </td>
                  <td className="px-3 py-2.5"><StatusBadge status={m.status} risk={m.riskLevel} /></td>
                  <td className="px-2 py-2 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label="Амаллар"><MoreHorizontal /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-60">
                        {onOpenPatient && <DropdownMenuItem onSelect={() => onOpenPatient(m.patientId)}><Stethoscope /> Бемор карточкасини очиш</DropdownMenuItem>}
                        {onOpenPatient && !closed && <DropdownMenuItem onSelect={() => onOpenPatient(m.patientId, { revisit: true })}><ClipboardCheck /> Қайта кўрикни бошлаш</DropdownMenuItem>}
                        {!closed && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onSelect={() => setAction({ item: m, mode: 'contact', contact: 'called' })}><Phone /> Қўнғироқ қилинди</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setAction({ item: m, mode: 'contact', contact: 'will_come' })}><UserCheck /> Бемор келади</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setAction({ item: m, mode: 'contact', contact: 'no_answer' })}><PhoneMissed /> Жавоб бермади</DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => setAction({ item: m, mode: 'reschedule' })}><CalendarClock /> Санани ўзгартириш</DropdownMenuItem>
                            {isDoctor && <DropdownMenuItem onSelect={() => setAction({ item: m, mode: 'complete' })}><CheckCircle2 /> Қайта кўрикни якунлаш</DropdownMenuItem>}
                          </>
                        )}
                        <DropdownMenuSeparator />
                        {isDoctor && <DropdownMenuItem onSelect={() => setEditItem(m)}><Pencil /> Маълумотни ўзгартириш</DropdownMenuItem>}
                        <DropdownMenuItem onSelect={() => setHistoryId(m.id)}><History /> Ўзгаришлар тарихи</DropdownMenuItem>
                        {isDoctor && !closed && <DropdownMenuItem variant="destructive" onSelect={() => setAction({ item: m, mode: 'cancel' })}><XCircle /> Назоратни бекор қилиш</DropdownMenuItem>}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500">
        Ранглар: қизил — кечиккан ёки юқори хавф; сариқ — қабул яқинлашган; яшил — якунланган; кулранг — бекор қилинган.
        Эслатма қайта кўрикдан белгиланган кун олдин соат 09:00 да масъул шифокор ва регистратурага чиқади.
      </p>

      <MonitoringActionDialog item={action?.item ?? null} mode={action?.mode ?? null} initialContact={action?.contact}
        onClose={() => setAction(null)} onDone={afterChange} />
      {data && (
        <MonitoringFormDialog open={!!editItem} onOpenChange={(v) => { if (!v) setEditItem(null); }} item={editItem}
          doctors={data.doctors} me={{ id: data.me.id, name: data.me.name, branchId: data.me.branchId }} onSaved={afterChange} />
      )}
      <MonitoringHistoryDialog id={historyId} onClose={() => setHistoryId(null)} />
    </div>
  );
}
