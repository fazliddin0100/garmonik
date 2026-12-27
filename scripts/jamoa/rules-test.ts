/**
 * Жамоа қоидалари тести (пакетдаги rules.test.ts нинг порти, 28 та текшириш).
 * Ишга тушириш: npm run jamoa:test
 */
import assert from 'node:assert/strict';
import {
  addDays, branchVerdict, canNotifyNow, evaluateDay, evaluateWeek, focusBranch, goesToDirector, inQuietHours,
  isExternalCause, issueOwner, leaderLadder, liveStatus, planApplies, promiseFromText, severity, tashkentNow, trackRecord, weekday, type TaskLite,
} from '../../lib/jamoa/rules';

const T = (o: Partial<TaskLite>): TaskLite => ({
  id: 't1', employeeId: 'e1', planItemId: 'p10', kind: 'PLAN', date: '2026-12-01', dueDate: '2026-12-01', dueTime: '09:00',
  title: 'Обход', critical: false, status: 'PENDING', ...o,
});
const D = '2026-12-01'; // сешанба

let passed = 0;
const failed: string[] = [];
function it(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  ✓ ${name}`); } catch (e) { failed.push(name); console.log(`  ✗ ${name}\n    ${(e as Error).message}`); }
}
const eq: (a: unknown, b: unknown) => void = (a, b) => assert.deepEqual(a, b);

console.log('сана');
it('Тошкент вақти UTC+5', () => eq(tashkentNow(new Date('2026-12-01T20:30:00Z')), { date: '2026-12-02', hm: '01:30' }));
it('ҳафта куни', () => { eq(weekday(D), 1); eq(weekday('2026-11-29'), 6); });

console.log('режа');
it('якшанба — вазифа йўқ', () => eq(planApplies({ freq: 'DAILY', weekday: null, monthday: null }, '2026-11-29'), false));
it('ҳафталик', () => eq(planApplies({ freq: 'WEEKLY', weekday: 1, monthday: null }, D), true));
it('ой 1-куни якшанбага тушса — душанба', () => {
  const p = { freq: 'MONTHLY' as const, weekday: null, monthday: 1 };
  eq(planApplies(p, '2026-11-01'), false);
  eq(planApplies(p, '2026-11-02'), true);
});
it('31-сана қисқа ойда — охирги кун', () => eq(planApplies({ freq: 'MONTHLY', weekday: null, monthday: 31 }, '2026-11-30'), true));

console.log('вазифа ҳолати');
it('олдинда / ҳозир / кечикяпти', () => {
  eq(liveStatus(T({}), D, '08:30'), 'ahead');
  eq(liveStatus(T({}), D, '09:30'), 'now');
  eq(liveStatus(T({}), D, '10:00'), 'late');
  eq(liveStatus(T({ status: 'DONE' }), D, '08:00'), 'done');
});
it('ўтган кун жавобсиз — кечикди', () => eq(liveStatus(T({ dueDate: '2026-11-30' }), D, '08:00'), 'late'));

console.log('кун ранги');
const ok = [T({ status: 'DONE' }), T({ id: 't2', status: 'DONE', dueTime: '11:00' })];
it('ҳаммаси бажарилди + вақтида ҳисобот = яшил', () => eq(evaluateDay(ok, { submittedAtHM: '18:10' }, D, D, '20:00').color, 'green'));
it('кечиккан ҳисобот = сариқ', () => eq(evaluateDay(ok, { submittedAtHM: '19:20' }, D, D, '20:00').color, 'yellow'));
it('ҳисобот йўқ, муддат ўтди = қизил', () => eq(evaluateDay(ok, null, D, D, '19:30').color, 'red'));
it('ҳисобот йўқ, муддат келмади = рақамга қараб', () => eq(evaluateDay(ok, null, D, D, '14:00').color, 'green'));
it('муҳим вазифа бажарилмади = қизил', () => {
  const t = [T({ status: 'DONE' }), T({ id: 't2', critical: true, status: 'NOT_DONE' }), ...Array.from({ length: 8 }, (_, i) => T({ id: `t${10 + i}`, status: 'DONE' }))];
  eq(evaluateDay(t, { submittedAtHM: '18:00' }, D, D, '20:00').color, 'red');
});
it('раҳбар учун муддат 18:30', () => eq(evaluateDay(ok, { submittedAtHM: '18:45' }, D, D, '20:00', true).color, 'yellow'));
it('вазифа йўқ кун = off', () => eq(evaluateDay([], null, D, D, '20:00').color, 'off'));
it('бугун ҳали ҳеч бир вазифа вақти келмаган = wait', () => eq(evaluateDay([T({ dueTime: '15:00' })], null, D, D, '10:00').color, 'wait'));

console.log('ҳафта ва зинапоя');
const g = { color: 'green' as const, pct: 1, submitted: true, late: false, critFail: false, counted: 3 };
const r = { ...g, color: 'red' as const, pct: 0.5 };
it('премия', () => eq(evaluateWeek([g, g, g, g, g, g]).bonus, true));
it('2 қизил = назорат', () => eq(evaluateWeek([g, r, r, g]).control, true));
it('3 ҳафта қизил = тузатиш режаси', () => { const w = { eval: evaluateWeek([r, r, g]) }; eq(leaderLadder([w, w, w]), 'PLAN'); });
it('2 ҳафта сариқ = суҳбат', () => { const y = { eval: evaluateWeek([g, g, { ...g, color: 'yellow' as const, pct: 0.8 }]) }; eq(leaderLadder([y, y]), 'TALK'); });
it('муаммоларни кеч ёпса ҳафта сариқ', () => { const w = { eval: evaluateWeek([g, g, g]), issueClosedOnTime: 0.5 }; eq(leaderLadder([w, w]), 'TALK'); });
it('режа бажарилмаса = алмаштириш', () => eq(leaderLadder([], true), 'REPLACE'));

console.log('масала ва эскалация');
it('оғирлик', () => {
  eq(severity(T({ critical: true }), 'late', 0), 3);
  eq(severity(T({}), 'partial', 2), 1);
  eq(severity(T({ kind: 'ADHOC' }), 'late', 0), 2);
});
it('филиал баҳоси', () => {
  eq(branchVerdict([], 0).word, 'Ҳаммаси жойида');
  eq(branchVerdict([], 2).word, 'Назоратда');
  eq(branchVerdict([{ severity: 1 }, { severity: 2 }], 0).word, '2 та масала');
  eq(branchVerdict([{ severity: 3 }], 0).level, 'r');
});
it('ташқи сабаб — молияга', () => {
  eq(isExternalCause('Эрталаб свет ўчди'), true);
  eq(issueOwner({ id: 'e5', managerId: 'e2', isLeader: false }, { id: 'e1' }, 'e9', 'уста келмади'), 'e9');
  eq(issueOwner({ id: 'e5', managerId: 'e2', isLeader: false }, { id: 'e1' }, 'e9', 'вақт етмади'), 'e2');
});
it('фокус ва директор навбати', () => {
  eq(focusBranch(D), 'BUX');
  eq(focusBranch('2026-12-03'), 'TAS');
  eq(goesToDirector({ severity: 2, escalated: true, snoozedUntilPassed: true, branchId: 'BUX', focusBranch: 'BUX' }), true);
  eq(goesToDirector({ severity: 2, escalated: true, snoozedUntilPassed: true, branchId: 'TAS', focusBranch: 'BUX' }), false);
  eq(goesToDirector({ severity: 3, escalated: true, snoozedUntilPassed: true, branchId: 'TAS', focusBranch: 'BUX' }), true);
});
it('тинч соатлар', () => {
  eq(inQuietHours('22:00'), true);
  eq(inQuietHours('06:59'), true);
  eq(inQuietHours('07:00'), false);
  eq(canNotifyNow('23:00', 4), true);
});
it('ходим хулосаси: маълумотсиз баҳо берилмайди', () => {
  const day = (pct: number | null, color: 'green' | 'red' | 'off') => ({ color, pct, submitted: true, late: false, critFail: false, counted: 1 });
  eq(trackRecord([], false).level, 'none');
  eq(trackRecord([day(null, 'off')], true).level, 'none');
  eq(trackRecord([day(0, 'red'), day(0, 'red')], false), { avg: null, days: 0, level: 'none' });
  eq(trackRecord([day(1, 'green'), day(null, 'off')], true), { avg: 1, days: 1, level: 'normal' });
  eq(trackRecord(Array(5).fill(day(1, 'green')), true).level, 'reliable');
  eq(trackRecord(Array(5).fill(day(0.5, 'red')), true).level, 'normal');
});
it('addDays', () => eq(addDays('2026-12-31', 1), '2027-01-01'));
it('ваъда матни', () => {
  eq(promiseFromText('эртага 10:00 да тузатаман', D), { dueDate: '2026-12-02', dueTime: '10:00' });
  eq(promiseFromText('16:00 гача қиламан', D), { dueDate: D, dueTime: '16:00' });
  eq(promiseFromText('бўлди', D), null);
});

console.log(`\n${passed} ўтди, ${failed.length} йиқилди${failed.length ? ': ' + failed.join('; ') : ''}`);
if (failed.length) process.exit(1);
