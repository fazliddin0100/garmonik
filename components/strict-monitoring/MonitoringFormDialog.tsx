'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { monitoringApi, type DoctorOption } from '@/lib/strict-monitoring/api-client';
import {
  BRANCH_LABEL, dateUz, PRESETS, presetDate, REMIND_OPTIONS, RISK_ICON, RISK_LABEL, RISK_LEVELS, addDays, tashkentDate,
  type FollowUpPreset, type MonitoringItem, type RemindBeforeDays, type RiskLevel,
} from '@/lib/strict-monitoring/types';

const WEEKDAY = ['якшанба', 'душанба', 'сешанба', 'чоршанба', 'пайшанба', 'жума', 'шанба'];
const weekday = (ymd: string) => WEEKDAY[new Date(`${ymd}T12:00:00Z`).getUTCDay()];

const REASON_HINTS = [
  'Қандли диабет декомпенсацияси',
  'Гипогликемия хавфи',
  'Оғир аҳвол / асорат хавфи',
  'Янги дори буюрилди — самарасини назорат қилиш',
  'Даволашга риоя қилмаслик',
  'Таҳлиллар хавфли даражада',
];

export type MonitoringFormDefaults = {
  patientId: string;
  patientName: string;
  sourceVisitId?: string | null;
  diagnosis?: string;
  reason?: string;
  riskLevel?: RiskLevel;
  preset?: FollowUpPreset | null;
  /** Даволаш режаси тасдиқланган сана (YYYY-MM-DD) — муддат шундан ҳисобланади. Бўлмаса — бугун. */
  baseDate?: string | null;
  branchId?: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Янги назорат учун */
  defaults?: MonitoringFormDefaults | null;
  /** Мавжуд назоратни таҳрирлаш учун */
  item?: MonitoringItem | null;
  doctors: DoctorOption[];
  me: { id: string; name: string };
  onSaved: (item: MonitoringItem) => void;
};

const field = 'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40';
const labelCls = 'flex flex-col gap-1.5 text-[13px] font-medium text-slate-700';
const chip = (on: boolean) =>
  `rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${on ? 'border-[var(--role)] bg-[var(--role)] text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-[var(--role-400)] hover:bg-[var(--role-50)]'}`;

export default function MonitoringFormDialog({ open, onOpenChange, defaults, item, doctors, me, onSaved }: Props) {
  const editing = !!item;
  const today = tashkentDate();
  const base = (!editing && defaults?.baseDate && defaults.baseDate <= today ? defaults.baseDate : today);

  const [reason, setReason] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [risk, setRisk] = useState<RiskLevel>('medium');
  const [doctorId, setDoctorId] = useState(me.id);
  const [branchId, setBranchId] = useState('');
  const [preset, setPreset] = useState<FollowUpPreset>('1m');
  const [customDate, setCustomDate] = useState('');
  const [remind, setRemind] = useState<RemindBeforeDays>(1);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setBusy(false);
    if (item) {
      setReason(item.reason);
      setDiagnosis(item.diagnosis);
      setRisk(item.riskLevel);
      setDoctorId(item.responsibleDoctorId || me.id);
      setBranchId(item.branchId);
      setRemind(item.remindBeforeDays);
      setNote(item.note);
      setCustomDate(tashkentDate(item.followUpAt));
      setPreset('date');
    } else {
      setReason(defaults?.reason ?? '');
      setDiagnosis(defaults?.diagnosis ?? '');
      setRisk(defaults?.riskLevel ?? 'medium');
      setDoctorId(me.id);
      setBranchId(defaults?.branchId ?? '');
      setPreset(defaults?.preset ?? '1m');
      setCustomDate('');
      setRemind(1);
      setNote('');
    }
  }, [open, item, defaults, me.id]);

  const followUp = useMemo(() => {
    if (editing) return tashkentDate(item!.followUpAt);
    return preset === 'date' ? customDate : presetDate(base, preset) ?? '';
  }, [editing, item, preset, customDate, base]);
  const reminder = followUp ? addDays(followUp, -remind) : '';
  const reminderPast = !!reminder && reminder < today;

  const doctorList = useMemo(() => {
    const list = [...doctors];
    if (!list.some((d) => d.id === me.id)) list.unshift(me);
    if (item && item.responsibleDoctorId && !list.some((d) => d.id === item.responsibleDoctorId)) {
      list.push({ id: item.responsibleDoctorId, name: item.responsibleDoctorName });
    }
    return list;
  }, [doctors, me, item]);

  async function submit() {
    setError('');
    if (!reason.trim()) return setError('Назоратга олиш сабабини ёзинг.');
    if (!diagnosis.trim()) return setError('Асосий ташхисни ёзинг.');
    if (!followUp) return setError('Қайта кўрик санасини танланг.');
    if (!editing && followUp < today) return setError('Қайта кўрик санаси ўтиб кетган.');
    setBusy(true);
    try {
      const res = editing ?
        await monitoringApi.act(item!.id, {
          action: 'update', reason, diagnosis, note, riskLevel: risk, responsibleDoctorId: doctorId, branchId, remindBeforeDays: remind,
        })
      : await monitoringApi.create({
          patientId: defaults!.patientId,
          sourceVisitId: defaults?.sourceVisitId ?? null,
          reason, diagnosis, riskLevel: risk, responsibleDoctorId: doctorId, branchId,
          preset, followUpDate: followUp, remindBeforeDays: remind, note,
        });
      onSaved(res.item);
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Сақланмади');
    } finally {
      setBusy(false);
    }
  }

  const patientName = item?.patientName ?? defaults?.patientName ?? '';

  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg">{editing ? 'Қатъий назоратни ўзгартириш' : 'Қатъий назоратга олиш'}</DialogTitle>
          <DialogDescription>
            <b className="text-slate-800">{patientName}</b>
            {item?.cardNo ? ` · ${item.cardNo}` : ''} — бемор асосий карточкасига «Қатъий назорат» статуси берилади, янги карточка очилмайди.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <label className={labelCls}>
            Назоратга олиш сабаби *
            <textarea className={`${field} min-h-[64px]`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="масалан: қандли диабет декомпенсацияси, HbA1c 11%" />
          </label>
          <div className="-mt-2 flex flex-wrap gap-1.5">
            {REASON_HINTS.map((h) => (
              <button key={h} type="button" className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-600 hover:border-[var(--role-400)] hover:bg-[var(--role-50)]"
                onClick={() => setReason((r) => (r.trim() ? `${r.trim()}; ${h}` : h))}>
                + {h}
              </button>
            ))}
          </div>

          <label className={labelCls}>
            Асосий ташхис *
            <input className={field} value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} placeholder="масалан: 2-тур қандли диабет, декомпенсация (E11.6)" />
          </label>

          <div className={labelCls}>
            Хавф даражаси *
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Хавф даражаси">
              {RISK_LEVELS.map((r) => (
                <button key={r} type="button" role="radio" aria-checked={risk === r} onClick={() => setRisk(r)}
                  className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${risk === r ?
                    r === 'high' ? 'border-red-500 bg-red-50 text-red-700 ring-2 ring-red-200'
                    : r === 'medium' ? 'border-amber-500 bg-amber-50 text-amber-800 ring-2 ring-amber-200'
                    : 'border-emerald-500 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-200'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>
                  {RISK_ICON[r]} {RISK_LABEL[r]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              Масъул шифокор *
              <select className={field} value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                {doctorList.map((d) => <option key={d.id} value={d.id}>{d.name}{d.id === me.id ? ' (мен)' : ''}</option>)}
              </select>
            </label>
            <label className={labelCls}>
              Филиал
              <select className={field} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                <option value="">—</option>
                {Object.entries(BRANCH_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </div>

          <div className={labelCls}>
            Қайта кўрик муддати *
            {editing ?
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-normal text-slate-600">
                Белгиланган сана: <b className="text-slate-900">{dateUz(followUp)}</b> ({weekday(followUp)}). Санани ўзгартириш учун рўйхатдаги «Санани ўзгартириш» амалидан фойдаланинг — эски сана тарихда сақланади.
              </p>
            : <>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button key={p.id} type="button" className={chip(preset === p.id)} onClick={() => setPreset(p.id)}>{p.label}</button>
                  ))}
                </div>
                {preset === 'date' && (
                  <input type="date" className={`${field} sm:w-60`} min={today} value={customDate} onChange={(e) => setCustomDate(e.target.value)} />
                )}
                <span className="text-xs font-normal text-slate-500">Муддат {base === today ? 'бугундан' : `режа тасдиқланган санадан (${dateUz(base)})`} ҳисобланади.</span>
              </>}
          </div>

          <div className={labelCls}>
            Эслатма вақти
            <div className="flex flex-wrap gap-2">
              {REMIND_OPTIONS.map((o) => (
                <button key={o.days} type="button" className={chip(remind === o.days)} onClick={() => setRemind(o.days)}>{o.label}</button>
              ))}
            </div>
          </div>

          {followUp && (
            <div className="grid gap-1 rounded-xl border border-[var(--role-200)] bg-[var(--role-50)] px-4 py-3 text-sm text-[var(--role-950)]">
              <div>Қайта кўрик санаси: <b>{dateUz(followUp)}</b> ({weekday(followUp)})</div>
              <div>Эслатма: <b>{dateUz(reminder)}</b>, соат 09:00 — масъул шифокор ва регистратурага{reminderPast ? ' (вақти ўтган — дарҳол чиқади)' : ''}</div>
            </div>
          )}

          <label className={labelCls}>
            Шифокор изоҳи
            <textarea className={`${field} min-h-[60px]`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="масалан: келганда HbA1c ва креатинин топширсин; инсулин дозасини кўриб чиқиш" />
          </label>

          {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Бекор қилиш</Button>
          <Button onClick={() => void submit()} disabled={busy} className="bg-[var(--role-700)] text-white hover:bg-[var(--role-800)]">
            {busy ? 'Сақланмоқда…' : editing ? 'Ўзгаришни сақлаш' : 'Назоратга олиш'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
