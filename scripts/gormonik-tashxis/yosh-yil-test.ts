/** «Ёши» ва «Туғилган йили» чалкашса: ўз жойига ўтади, нотўғри ёш ҳисобга кирмайди. */
import { ageOf, fixAgeYear } from '../../lib/gormonik-tashxis/age-year';

let bad = 0;
const ok = (n: string, c: boolean, x?: unknown) => { console.log(`${c ? '✓' : '✗'} ${n}`, c ? '' : JSON.stringify(x)); if (!c) bad++; };
const Y = 2026;
const fix = (age: string, byear: string) => fixAgeYear({ age, byear }, Y);
const is = (r: { age: string; byear: string; note: string }, age: string, byear: string, note: boolean) => r.age === age && r.byear === byear && Boolean(r.note) === note;

ok('ёш 1974 → туғилган йил', is(fix('1974', ''), '', '1974', true), fix('1974', ''));
ok('ёш 1974, йил 1974 → ёш бўшайди', is(fix('1974', '1974'), '', '1974', false));
ok('ёш 1974, йил 1980 → йил қолади, огоҳлантириш', is(fix('1974', '1980'), '', '1980', true));
ok('ёш 1974, йил 52 → йил 1974', is(fix('1974', '52'), '', '1974', true));
ok('йил 52 → ёш', is(fix('', '52'), '52', '', true));
ok('тўғри майдонларга тегилмайди', is(fix('52', '1974'), '52', '1974', false) && is(fix('', ''), '', '', false) && is(fix('52', ''), '52', '', false));
ok('ёш 150 ўзгармайди, огоҳлантириш бор', is(fix('150', ''), '150', '', true));
ok('ҳисоб: 1974 → 52', ageOf('1974', '', Y) === 52 && ageOf('1974', '1974', Y) === 52 && ageOf('', '1974', Y) === 52);
ok('ҳисоб: нотўғри ёш — йўқ', [ageOf('150', '', Y), ageOf('0', '', Y), ageOf('2030', '', Y), ageOf('', '19', Y), ageOf('', '', Y)].every((x) => x === null));
ok('ҳисоб: ёш 150, йил 1974 → 52', ageOf('150', '1974', Y) === 52);
process.exit(bad ? 1 : 0);
