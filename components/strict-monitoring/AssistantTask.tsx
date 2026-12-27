import { BRANCH_CAPS, dateUz, type MonitoringItem } from '@/lib/strict-monitoring/types';

/** Шифокор ёзган «Ассистентга топшириқ» — матн айнан; сарлавҳада филиал катта ҳарфда. */
export default function AssistantTask({ item }: { item: MonitoringItem }) {
  if (!item.assistantTask) return null;
  return (
    <section className="mt-1 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-slate-800" aria-label="Ассистентга топшириқ">
      <h4 className="mb-1 flex flex-wrap items-center gap-x-2 font-semibold text-slate-900">
        {BRANCH_CAPS[item.branchId] && <span className="font-extrabold">{BRANCH_CAPS[item.branchId]}</span>}
        <span>Ассистентга топшириқ</span>
        {item.callDate && <span className="text-xs font-medium text-slate-600">қўнғироқ: {dateUz(item.callDate)}</span>}
      </h4>
      <p className="break-words whitespace-pre-line">{item.assistantTask}</p>
    </section>
  );
}
