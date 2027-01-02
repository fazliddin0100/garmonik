/** Moliyaviy hisobot: o'tgan yil/oy/yarim yil to'g'ri oraliqqa tushishi kerak. npx tsx scripts/kassa/report-period-test.ts */
import { reportPeriodTitle, reportRefDate } from '../../components/kassa/reports/report-utils';
import { periodDateLabel } from '../../lib/kassa/export-report';
import { getDateRange, type ReportPeriod } from '../../lib/kassa/reports';

let bad = 0;
const ok = (n: string, a: string, b: string) => { const c = a === b; if (!c) bad++; console.log(`${c ? '✓' : '✗'} ${n}${c ? '' : ` — ${a} ≠ ${b}`}`); };
const range = (p: ReportPeriod, y: number, m: number) => {
  const r = getDateRange(p, new Date(`${reportRefDate(p, y, m)}T12:00:00+05:00`)); // API dagi kabi
  return periodDateLabel(r.start.toISOString(), r.end.toISOString());
};
ok('2026-yil to‘liq', range('year', 2026, 1), '2026-01-01 - 2026-12-31');
ok('dekabr 2026', range('month', 2026, 12), '2026-12-01 - 2026-12-31');
ok('fevral 2024 (kabisa)', range('month', 2024, 2), '2024-02-01 - 2024-02-29');
ok('2026 1-yarim yil', range('half_year', 2026, 6), '2026-01-01 - 2026-06-30');
ok('2026 2-yarim yil', range('half_year', 2026, 7), '2026-07-01 - 2026-12-31');
ok('sarlavha: yil', reportPeriodTitle('year', 2026, 1), '2026-yil');
ok('sarlavha: oy', reportPeriodTitle('month', 2026, 12), '2026-yil, Dekabr');
ok('sarlavha: yarim yil', reportPeriodTitle('half_year', 2026, 9), '2026-yil, 2-yarim yillik');
if (bad) process.exit(1);
