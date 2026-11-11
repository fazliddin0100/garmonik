import 'server-only';
import { readClinicResourcePayload } from '@/lib/db/clinic-json-resources';
import { query, queryOne } from '@/lib/db/query';
import { normalizeInpatientAdmissionsPayload } from '@/lib/queue/clinic-queue-store';
import { filterQueueExcludingInpatients } from '@/lib/queue/inpatient-exclusion';
import { normalizeQueueRow, type QueueRow } from '@/lib/queue/types';
import { getDebtStats } from '@/lib/kassa/debts';
import { prisma } from '@/lib/kassa/prisma';
import { getDateRange, getExpenseReport, getPeriodDebtSummary, getRevenueReport } from '@/lib/kassa/reports';
import { safe } from './access';

/* Umumiy panel: bitta filial bazasi uchun qisqa ko'rsatkichlar (FAQAT O'QISH). */

export type ChiefPeriod = 'day' | 'month' | 'half_year' | 'year';
export const isChiefPeriod = (v: string | null): v is ChiefPeriod => v === 'day' || v === 'month' || v === 'half_year' || v === 'year';

export type BranchOverview = {
  clinicName: string | null;
  patients: { total: number; newInPeriod: number } | null;
  queue: { total: number; waitingPayment: number; readyForDoctor: number; withDoctor: number; waitingPostPayment: number } | null;
  inpatient: { admitted: number; homeMonitoring: number } | null;
  kassa: { revenue: number; expenses: number; profit: number; payments: number; periodDebt: number; totalDebt: number; debtorCount: number } | null;
  notes: string[];
};

async function firstClinic(): Promise<{ id: string; name: string } | null> {
  return queryOne<{ id: string; name: string }>(`select id, name from public.clinics order by created_at asc limit 1`, []);
}

function readQueueReadOnly(payload: unknown, admissionsPayload: unknown): QueueRow[] {
  const rows = Array.isArray(payload)
    ? payload.filter((r): r is QueueRow => Boolean(r && typeof r === 'object' && 'patientId' in r)).map(normalizeQueueRow)
    : [];
  return filterQueueExcludingInpatients(rows, normalizeInpatientAdmissionsPayload(admissionsPayload));
}

export async function branchOverview(period: ChiefPeriod): Promise<BranchOverview> {
  const notes: string[] = [];
  const note = (label: string, e?: string) => { if (e) notes.push(`${label}: ${e}`); };
  const { start, end } = getDateRange(period);

  const clinicR = await safe(firstClinic);
  const clinic = clinicR.value;
  note('Klinika', clinicR.error);

  const patients = await safe(async () => {
    if (!clinic) return null;
    const r = await query<{ total: number; fresh: number }>(
      `select count(*)::int as total,
              count(*) filter (where created_at >= $2 and created_at <= $3)::int as fresh
       from public.patients where clinic_id = $1`,
      [clinic.id, start, end],
    );
    return { total: r.rows[0]?.total ?? 0, newInPeriod: r.rows[0]?.fresh ?? 0 };
  });
  note('Bemorlar', patients.error);

  const queueAndBeds = await safe(async () => {
    if (!clinic) return null;
    const [q, adm] = await Promise.all([
      readClinicResourcePayload(clinic.id, 'queue'),
      readClinicResourcePayload(clinic.id, 'inpatient-admissions'),
    ]);
    const rows = readQueueReadOnly(q, adm);
    const admissions = normalizeInpatientAdmissionsPayload(adm);
    const by = (s: string) => rows.filter((r) => (r.status ?? 'waiting_payment') === s).length;
    return {
      queue: {
        total: rows.length,
        waitingPayment: by('waiting_payment'),
        readyForDoctor: by('ready_for_doctor'),
        withDoctor: by('with_doctor'),
        waitingPostPayment: by('waiting_post_payment'),
      },
      inpatient: {
        admitted: admissions.filter((a) => a.status === 'admitted').length,
        homeMonitoring: admissions.filter((a) => a.status === 'home_monitoring').length,
      },
    };
  });
  note('Navbat', queueAndBeds.error);

  const kassa = await safe(async () => {
    const [revenue, expenses, payments, periodDebt, debt] = await Promise.all([
      getRevenueReport({ start, end }),
      getExpenseReport(start, end),
      prisma.invoicePayment.count({ where: { createdAt: { gte: start, lte: end }, amount: { gt: 0 } } }),
      getPeriodDebtSummary(start, end),
      getDebtStats(),
    ]);
    return {
      revenue: revenue.grandTotal,
      expenses: expenses.total,
      profit: revenue.grandTotal - expenses.total,
      payments,
      periodDebt: periodDebt.totalDebt,
      totalDebt: debt.totalDebt,
      debtorCount: debt.debtorCount,
    };
  });
  note('Kassa', kassa.error);

  return {
    clinicName: clinic?.name ?? null,
    patients: patients.value,
    queue: queueAndBeds.value?.queue ?? null,
    inpatient: queueAndBeds.value?.inpatient ?? null,
    kassa: kassa.value,
    notes,
  };
}
