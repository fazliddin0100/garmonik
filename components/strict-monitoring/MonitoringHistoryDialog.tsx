'use client';

import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { monitoringApi } from '@/lib/strict-monitoring/api-client';
import {
  BRANCH_LABEL, CONTACT_LABEL, dateTimeUz, dateUz, EVENT_LABEL, STATUS_LABEL,
  type MonitoringEvent, type MonitoringItem,
} from '@/lib/strict-monitoring/types';
import AssistantTask from './AssistantTask';
import { RiskBadge, StatusBadge } from './badges';

export default function MonitoringHistoryDialog({ id, onClose }: { id: string | null; onClose: () => void }) {
  const [data, setData] = useState<{ item: MonitoringItem; events: MonitoringEvent[] } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setData(null);
    setError('');
    monitoringApi.get(id).then(setData, (e) => setError(e instanceof Error ? e.message : 'Юкланмади'));
  }, [id]);

  const m = data?.item;
  return (
    <Dialog open={!!id} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Назорат тарихи</DialogTitle>
          <DialogDescription>{m ? `${m.patientName} · ${m.cardNo}` : 'Юкланмоқда…'}</DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-red-700">{error}</p>}
        {m && (
          <div className="grid gap-4 text-sm">
            <div className="grid gap-x-6 gap-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
              <div className="flex flex-wrap items-center gap-2 sm:col-span-2"><StatusBadge status={m.status} risk={m.riskLevel} /><RiskBadge risk={m.riskLevel} /></div>
              <div><span className="text-slate-500">Ташхис:</span> {m.diagnosis}</div>
              <div><span className="text-slate-500">Сабаб:</span> {m.reason}</div>
              <div><span className="text-slate-500">Масъул шифокор:</span> {m.responsibleDoctorName || '—'}</div>
              <div><span className="text-slate-500">Филиал:</span> {BRANCH_LABEL[m.branchId] ?? '—'}</div>
              <div><span className="text-slate-500">Қайта кўрик:</span> <b>{dateUz(m.followUpAt)}</b></div>
              <div><span className="text-slate-500">Эслатма:</span> {dateTimeUz(m.reminderAt)}</div>
              <div><span className="text-slate-500">Назоратга олди:</span> {m.createdByName} · {dateTimeUz(m.createdAt)}</div>
              <div><span className="text-slate-500">Телефон:</span> {m.phone || '—'}</div>
              {m.contactResult && <div className="sm:col-span-2"><span className="text-slate-500">Охирги алоқа:</span> {CONTACT_LABEL[m.contactResult]} · {m.contactedByName} · {dateTimeUz(m.contactedAt)}</div>}
              {m.note && <div className="sm:col-span-2"><span className="text-slate-500">Шифокор изоҳи:</span> {m.note}</div>}
              {m.result && <div className="sm:col-span-2"><span className="text-slate-500">Натижа:</span> {m.result}{m.completedByName ? ` · ${m.completedByName}, ${dateTimeUz(m.completedAt)}` : ''}</div>}
            </div>
            <AssistantTask item={m} />
            <ol className="relative grid gap-3 border-l-2 border-slate-200 pl-4">
              {data!.events.map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -left-[21px] top-1.5 size-2.5 rounded-full bg-sky-600 ring-2 ring-white" aria-hidden />
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <b>{EVENT_LABEL[e.action] ?? e.action}</b>
                    <span className="text-xs text-slate-500">{dateTimeUz(e.createdAt)} · {e.actorName}</span>
                  </div>
                  {(e.fromFollowUpAt || e.toFollowUpAt) && e.action === 'reschedule' && (
                    <div className="text-slate-700">Сана: <s className="text-slate-400">{dateUz(e.fromFollowUpAt)}</s> → <b>{dateUz(e.toFollowUpAt)}</b></div>
                  )}
                  {e.action === 'created' && e.toFollowUpAt && <div className="text-slate-700">Қайта кўрик: <b>{dateUz(e.toFollowUpAt)}</b></div>}
                  {e.fromStatus && e.toStatus && e.fromStatus !== e.toStatus && e.action !== 'reschedule' && (
                    <div className="text-slate-600">{STATUS_LABEL[e.fromStatus]} → {STATUS_LABEL[e.toStatus]}</div>
                  )}
                  {e.note && <div className="text-slate-600">{e.note}</div>}
                </li>
              ))}
            </ol>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
