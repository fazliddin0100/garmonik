'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { monitoringApi, type DoctorOption } from '@/lib/strict-monitoring/api-client';
import {
  addHintToTask, groupsFor, newTask, suggestedCallDate, syncTaskHeader, type ReasonGroup, type ReasonHint, type TaskHeader,
} from '@/lib/strict-monitoring/assistant-task';
import {
  BRANCH_CAPS, BRANCH_LABEL, dateUz, PRESETS, presetDate, REMIND_OPTIONS, RISK_ICON, RISK_LABEL, RISK_LEVELS, addDays, tashkentDate,
  type FollowUpPreset, type MonitoringItem, type RemindBeforeDays, type RiskLevel,
} from '@/lib/strict-monitoring/types';

const WEEKDAY = ['якшанба', 'душанба', 'сешанба', 'чоршанба', 'пайшанба', 'жума', 'шанба'];
const weekday = (ymd: string) => WEEKDAY[new Date(`${ymd}T12:00:00Z`).getUTCDay()];

/** Рўйхатда йўқ ташхисни қўлда ёзиш учун танлов қиймати. */
const CUSTOM_DX = '__custom__';

export type MonitoringFormDefaults = {
  patientId: string;
  patientName: string;
  phone?: string;
  /** Беморнинг барча ташхислари (асосий — биринчи). */
  diagnoses?: string[];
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
  /** Таҳрирлашда ҳам танлаш учун беморнинг ташхислари (карточка очиқ бўлса). */
  diagnoses?: string[];
  doctors: DoctorOption[];
  me: { id: string; name: string; branchId?: string };
  onSaved: (item: MonitoringItem) => void;
};

const field = 'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40';
const labelCls = 'flex flex-col gap-1.5 text-[13px] font-medium text-slate-700';
const chip = (on: boolean) =>
  `rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${on ? 'border-[var(--role)] bg-[var(--role)] text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-[var(--role-400)] hover:bg-[var(--role-50)]'}`;

export default function MonitoringFormDialog({ open, onOpenChange, defaults, item, diagnoses, doctors, me, onSaved }: Props) {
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
  const [customDx, setCustomDx] = useState(false);
  const [task, setTask] = useState('');
  const [picked, setPicked] = useState<ReasonHint[]>([]);
  /** Шифокор ўзи қўйган қўнғироқ санаси; null — тугмаларга қараб таклиф қилинади. */
  const [callManual, setCallManual] = useState<string | null>(null);
  const [showOther, setShowOther] = useState(false);
  const headerKey = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const dxOptions = useMemo(
    () => [...new Set((diagnoses ?? defaults?.diagnoses ?? []).map((d) => d.trim()).filter(Boolean))],
    [diagnoses, defaults],
  );
  const myBranch = me.branchId ?? '';

  useEffect(() => {
    if (!open) return;
    setError('');
    setBusy(false);
    setPicked([]);
    setShowOther(false);
    headerKey.current = null;
    if (item) {
      setReason(item.reason);
      setDiagnosis(item.diagnosis);
      setRisk(item.riskLevel);
      setDoctorId(item.responsibleDoctorId || me.id);
      setBranchId(item.branchId || myBranch);
      setTask(item.assistantTask);
      setCallManual(item.callDate);
      setCustomDx(false);
      setRemind(item.remindBeforeDays);
      setNote(item.note);
      setCustomDate(tashkentDate(item.followUpAt));
      setPreset('date');
    } else {
      setReason(defaults?.reason ?? '');
      setDiagnosis(defaults?.diagnosis ?? '');
      setRisk(defaults?.riskLevel ?? 'medium');
      setDoctorId(me.id);
      setBranchId(defaults?.branchId || myBranch);
      setTask('');
      setCallManual(null);
      setCustomDx(false);
      setPreset(defaults?.preset ?? '1m');
      setCustomDate('');
      setRemind(1);
      setNote('');
    }
  }, [open, item, defaults, me.id, myBranch]);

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

  const patientName = item?.patientName ?? defaults?.patientName ?? '';
  const phone = item?.phone ?? defaults?.phone ?? '';
  const doctorName = doctorList.find((d) => d.id === doctorId)?.name ?? '';
  const callDate = callManual ?? suggestedCallDate(picked, today, followUp);
  const header: TaskHeader = { patientName, phone, branchId, doctorName, callDate };

  // Филиал, шифокор ёки сана ўзгарса — топшириқдаги фақат шу қаторлар янгиланади.
  const key = `${branchId}|${doctorName}|${callDate}`;
  useEffect(() => {
    if (!open) return;
    if (headerKey.current !== null && headerKey.current !== key) {
      setTask((t) => syncTaskHeader(t, { patientName, phone, branchId, doctorName, callDate }));
    }
    headerKey.current = key;
  }, [open, key, patientName, phone, branchId, doctorName, callDate]);

  const groups = useMemo(() => groupsFor(diagnosis, dxOptions), [diagnosis, dxOptions]);

  function pickDoctor(id: string) {
    setDoctorId(id);
    const b = doctorList.find((d) => d.id === id)?.branchId;
    if (b) setBranchId(b);
  }

  function pickHint(h: ReasonHint) {
    setReason((r) => (r.includes(h.label) ? r : r.trim() ? `${r.trim()}; ${h.label}` : h.label));
    const next = picked.some((p) => p.id === h.id) ? picked : [...picked, h];
    setPicked(next);
    setTask((t) => addHintToTask(t, h, { ...header, callDate: callManual ?? suggestedCallDate(next, today, followUp) }));
  }

  const hintGroup = (g: ReasonGroup) => (
    <div key={g.id} className="flex flex-wrap items-center gap-1.5">
      <span className="w-full text-[11px] font-semibold tracking-wide text-slate-500 uppercase sm:w-24 sm:shrink-0">{g.title}</span>
      {g.hints.map((h) => {
        const on = reason.includes(h.label);
        return (
          <button key={h.id} type="button" aria-pressed={on} onClick={() => pickHint(h)}
            className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${on ? 'border-[var(--role)] bg-[var(--role-50)] font-semibold text-[var(--role-800)]' : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-[var(--role-400)] hover:bg-[var(--role-50)]'}`}>
            {on ? '✓' : '+'} {h.label}
          </button>
        );
      })}
    </div>
  );

  async function submit() {
    setError('');
    if (!reason.trim()) return setError('Назоратга олиш сабабини ёзинг.');
    if (!diagnosis.trim()) return setError('Асосий ташхисни ёзинг.');
    if (!branchId) return setError('Филиални танланг.');
    if (!followUp) return setError('Қайта кўрик санасини танланг.');
    if (!editing && followUp < today) return setError('Қайта кўрик санаси ўтиб кетган.');
    setBusy(true);
    try {
      const res = editing ?
        await monitoringApi.act(item!.id, {
          action: 'update', reason, diagnosis, note, riskLevel: risk, responsibleDoctorId: doctorId, branchId, remindBeforeDays: remind,
          assistantTask: task, callDate,
        })
      : await monitoringApi.create({
          patientId: defaults!.patientId,
          sourceVisitId: defaults?.sourceVisitId ?? null,
          reason, diagnosis, riskLevel: risk, responsibleDoctorId: doctorId, branchId,
          preset, followUpDate: followUp, remindBeforeDays: remind, note, assistantTask: task, callDate,
        });
      onSaved(res.item);
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Сақланмади');
    } finally {
      setBusy(false);
    }
  }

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
          <div className="-mt-2 grid gap-2.5">
            {groups.matched.map(hintGroup)}
            {hintGroup(groups.common)}
            <button type="button" aria-expanded={showOther} onClick={() => setShowOther((v) => !v)}
              className="inline-flex w-fit items-center gap-1 text-xs font-medium text-[var(--role-700)] hover:underline">
              <ChevronDown className={`size-3.5 transition-transform ${showOther ? 'rotate-180' : ''}`} /> Яна…
            </button>
            {showOther && groups.other.map(hintGroup)}
          </div>

          <label className={labelCls}>
            Асосий ташхис *
            {dxOptions.length > 0 && (
              <select className={field} value={!customDx && dxOptions.includes(diagnosis) ? diagnosis : CUSTOM_DX}
                onChange={(e) => {
                  setCustomDx(e.target.value === CUSTOM_DX);
                  if (e.target.value !== CUSTOM_DX) setDiagnosis(e.target.value);
                }}>
                {dxOptions.map((d) => <option key={d} value={d}>{d}</option>)}
                <option value={CUSTOM_DX}>Бошқа — қўлда ёзиш</option>
              </select>
            )}
            {(dxOptions.length === 0 || customDx || !dxOptions.includes(diagnosis)) && (
              <input className={field} value={diagnosis} aria-label="Асосий ташхис матни"
                onChange={(e) => { setDiagnosis(e.target.value); setCustomDx(true); }} placeholder="масалан: 2-тур қандли диабет, декомпенсация (E11.6)" />
            )}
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
              <select className={field} value={doctorId} onChange={(e) => pickDoctor(e.target.value)}>
                {doctorList.map((d) => <option key={d.id} value={d.id}>{d.name}{d.id === me.id ? ' (мен)' : ''}</option>)}
              </select>
            </label>
            <label className={labelCls}>
              Филиал *
              <select required className={field} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                <option value="" disabled>— танланг —</option>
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

          <section className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4" aria-label="Ассистентга топшириқ">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ClipboardList className="size-4 text-[var(--role-700)]" /> Ассистентга топшириқ
                {branchId && <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">{BRANCH_CAPS[branchId]}</span>}
              </h3>
              <label className="flex items-center gap-2 text-[13px] font-medium text-slate-700">
                Қачон қўнғироқ
                <input type="date" className={`${field} w-auto`} min={item?.callDate && item.callDate < today ? item.callDate : today}
                  value={callDate} onChange={(e) => setCallManual(e.target.value)} />
              </label>
            </div>
            {task ?
              <textarea aria-label="Топшириқ матни" className={`${field} min-h-[190px]`} maxLength={4000} value={task} onChange={(e) => setTask(e.target.value)} />
            : <p className="text-[13px] text-slate-600">
                Юқоридаги сабаб тугмасини боссангиз, топшириқ ўзи тузилади.{' '}
                <button type="button" className="font-medium text-[var(--role-700)] hover:underline" onClick={() => setTask(newTask(header))}>Қўлда ёзиш</button>
              </p>}
            <p className="text-xs text-slate-500">Ассистент экранида айнан шу матн чиқади.</p>
          </section>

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
