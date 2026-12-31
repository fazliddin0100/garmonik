/** «Режа муддати» («10 кун», «2 ҳафта», «3 ой»). Tezkor 5.37 dagi window.TZ_PERIOD bilan bir xil qoida. */
export type PlanPeriod = { days: number } | { months: number };

export function parsePeriod(value: unknown): PlanPeriod | null {
  const m = String(value ?? '').trim().match(/^(\d+)\s*(кун|ҳафта|ой)?/i);
  const n = m ? Number(m[1]) : 0;
  if (!m || !n) return null;
  const unit = m[2]?.toLowerCase();
  if (unit === 'кун') return { days: n };
  if (unit === 'ҳафта') return { days: n * 7 };
  return { months: n };
}

/** Ойларда (дори курси чегараси учун); муддат белгиланмаган — 0. */
export function periodMonths(value: unknown): number {
  const p = parsePeriod(value);
  return !p ? 0 : 'days' in p ? p.days / 30 : p.months;
}

/** Режа тугайдиган сана; муддат белгиланмаган — null. */
export function periodEnd(start: Date, value: unknown): Date | null {
  const p = parsePeriod(value);
  if (!p) return null;
  const d = new Date(start);
  if ('days' in p) d.setDate(d.getDate() + p.days);
  else d.setMonth(d.getMonth() + p.months);
  return d;
}
