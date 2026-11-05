'use client';

import {
  RISK_ICON, RISK_LABEL, STATUS_LABEL, statusTone,
  type MonitoringStatus, type RiskLevel, type Tone,
} from '@/lib/strict-monitoring/types';

export const TONE_CLASS: Record<Tone, string> = {
  red: 'border-red-200 bg-red-50 text-red-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  gray: 'border-slate-200 bg-slate-100 text-slate-500',
  blue: 'border-sky-200 bg-sky-50 text-sky-800',
};
export const ROW_ACCENT: Record<Tone, string> = {
  red: 'border-l-red-500',
  amber: 'border-l-amber-400',
  green: 'border-l-emerald-500',
  gray: 'border-l-slate-300',
  blue: 'border-l-sky-400',
};

export function StatusBadge({ status, risk }: { status: MonitoringStatus; risk: RiskLevel }) {
  const tone = status === 'scheduled' || status === 'contacted' || status === 'rescheduled' ? 'blue' : statusTone(status, risk);
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${TONE_CLASS[tone]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function RiskBadge({ risk, compact = false }: { risk: RiskLevel; compact?: boolean }) {
  const cls = risk === 'high' ? TONE_CLASS.red : risk === 'medium' ? TONE_CLASS.amber : TONE_CLASS.green;
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-semibold ${cls}`} title={RISK_LABEL[risk]}>
      <span aria-hidden>{RISK_ICON[risk]}</span>
      {compact ? null : RISK_LABEL[risk]}
    </span>
  );
}
