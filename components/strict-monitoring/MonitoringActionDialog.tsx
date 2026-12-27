'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import AssistantTask from './AssistantTask';
import { monitoringApi } from '@/lib/strict-monitoring/api-client';
import {
  addDays, addMonths, CONTACT_LABEL, CONTACT_RESULTS, dateUz, REMIND_OPTIONS, tashkentDate,
  type ContactResult, type MonitoringItem, type RemindBeforeDays,
} from '@/lib/strict-monitoring/types';

export type ActionMode = 'contact' | 'reschedule' | 'cancel' | 'complete';

const TITLE: Record<ActionMode, string> = {
  contact: 'Бемор билан алоқа натижаси',
  reschedule: 'Қайта кўрик санасини ўзгартириш',
  cancel: 'Назоратни бекор қилиш',
  complete: 'Қайта кўрикни якунлаш',
};
const field = 'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40';

export default function MonitoringActionDialog({
  item, mode, initialContact, onClose, onDone,
}: {
  item: MonitoringItem | null;
  mode: ActionMode | null;
  initialContact?: ContactResult;
  onClose: () => void;
  onDone: (item: MonitoringItem) => void;
}) {
  const open = !!item && !!mode;
  const today = tashkentDate();
  const [contact, setContact] = useState<ContactResult>('called');
  const [date, setDate] = useState('');
  const [remind, setRemind] = useState<RemindBeforeDays>(1);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setContact(initialContact ?? 'called');
    setDate('');
    setRemind(item!.remindBeforeDays);
    setText('');
    setError('');
    setBusy(false);
  }, [open, item, initialContact]);

  async function submit() {
    if (!item || !mode) return;
    setError('');
    if (mode === 'reschedule' && !date) return setError('Янги санани танланг.');
    if ((mode === 'reschedule' || mode === 'cancel') && !text.trim()) return setError('Сабабини ёзинг.');
    setBusy(true);
    try {
      const res =
        mode === 'contact' ? await monitoringApi.act(item.id, { action: 'contact', result: contact, note: text })
        : mode === 'reschedule' ? await monitoringApi.act(item.id, { action: 'reschedule', followUpDate: date, note: text, remindBeforeDays: remind })
        : mode === 'cancel' ? await monitoringApi.act(item.id, { action: 'cancel', note: text })
        : await monitoringApi.act(item.id, { action: 'complete', result: text, visitId: item.startedVisitId ?? undefined });
      onDone(res.item);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Сақланмади');
    } finally {
      setBusy(false);
    }
  }

  const quick = [
    { label: '+3 кун', d: addDays(today, 3) },
    { label: '+7 кун', d: addDays(today, 7) },
    { label: '+15 кун', d: addDays(today, 15) },
    { label: '+1 ой', d: addMonths(today, 1) },
  ];

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v && !busy) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
        {item && mode && (
          <>
            <DialogHeader>
              <DialogTitle>{TITLE[mode]}</DialogTitle>
              <DialogDescription>
                <b className="text-slate-800">{item.patientName}</b> · қайта кўрик: {dateUz(item.followUpAt)}
                {item.phone && <> · ☎ <a className="underline" href={`tel:${item.phone.replace(/[^\d+]/g, '')}`}>{item.phone}</a></>}
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-3">
              {mode === 'contact' && <AssistantTask item={item} />}
              {mode === 'contact' && (
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Алоқа натижаси">
                  {CONTACT_RESULTS.map((c) => (
                    <button key={c} type="button" role="radio" aria-checked={contact === c} onClick={() => setContact(c)}
                      className={`rounded-lg border px-3 py-2 text-sm font-semibold ${contact === c ? 'border-[var(--role)] bg-[var(--role)] text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>
                      {CONTACT_LABEL[c]}
                    </button>
                  ))}
                </div>
              )}

              {mode === 'reschedule' && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    {quick.map((q) => (
                      <button key={q.label} type="button" onClick={() => setDate(q.d)}
                        className={`rounded-lg border px-3 py-1.5 text-sm ${date === q.d ? 'border-[var(--role)] bg-[var(--role)] text-white' : 'border-slate-200 hover:bg-slate-50'}`}>
                        {q.label}
                      </button>
                    ))}
                    <input type="date" className={`${field} w-auto`} min={today} value={date} onChange={(e) => setDate(e.target.value)} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                    Эслатма:
                    {REMIND_OPTIONS.map((o) => (
                      <button key={o.days} type="button" onClick={() => setRemind(o.days)}
                        className={`rounded-lg border px-2.5 py-1 ${remind === o.days ? 'border-[var(--role)] bg-[var(--role-50)] font-semibold text-[var(--role-800)]' : 'border-slate-200'}`}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                  {date && <p className="text-sm text-slate-600">Янги сана: <b>{dateUz(date)}</b> · эслатма: <b>{dateUz(addDays(date, -remind))}</b>. Эски сана ({dateUz(item.followUpAt)}) тарихда сақланади.</p>}
                </>
              )}

              <label className="flex flex-col gap-1.5 text-[13px] font-medium text-slate-700">
                {mode === 'contact' ? 'Изоҳ (ихтиёрий)' : mode === 'complete' ? 'Қайта кўрик натижаси' : 'Сабаб *'}
                <textarea className={`${field} min-h-[72px]`} value={text} onChange={(e) => setText(e.target.value)}
                  placeholder={
                    mode === 'contact' ? 'масалан: эртага соат 10:00 да келади'
                    : mode === 'reschedule' ? 'масалан: бемор илтимосига кўра, сафарда'
                    : mode === 'cancel' ? 'масалан: бемор бошқа шифохонада даволанмоқда'
                    : 'масалан: аҳволи яхшиланди, HbA1c 7,2%'} />
              </label>
              {mode === 'complete' && (
                <p className="text-xs text-slate-500">
                  {item.startedVisitId ? 'Қайта кўрик қабули бемор карточкасига боғланган.' : 'Маслаҳат: бемор келганда карточкасида «Қайта кўрик» ни очиб режани тасдиқласангиз, назорат ўзи якунланади.'}
                </p>
              )}
              {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={onClose} disabled={busy}>Ёпиш</Button>
              <Button onClick={() => void submit()} disabled={busy}
                className={mode === 'cancel' ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-[var(--role-700)] text-white hover:bg-[var(--role-800)]'}>
                {busy ? 'Сақланмоқда…' : mode === 'cancel' ? 'Бекор қилиш' : 'Сақлаш'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
