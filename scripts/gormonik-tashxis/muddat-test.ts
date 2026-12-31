/** «Режа муддати»: «10 кун» 10 ой деб ҳисобланмаслиги ва Tezkor (TZ_PERIOD) билан бир хил чиқиши керак. */
import fs from 'node:fs';
import path from 'node:path';
import { treatmentDates } from '../../lib/gormonik-tashxis/history-text';
import type { TashxisEpisode } from '../../lib/gormonik-tashxis/episode-types';
import { parsePeriod, periodEnd, periodMonths } from '../../lib/gormonik-tashxis/plan-period';

const read = (f: string) => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
let bad = 0;
const ok = (n: string, c: boolean, x?: unknown) => { console.log(`${c ? '✓' : '✗'} ${n}`, c ? '' : JSON.stringify(x)); if (!c) bad++; };

const line = read('public/gormonik-tashxis/tezkor/tezkor_ui.js').split(/\r?\n/).find((l) => l.includes('window.TZ_PERIOD=function'))!;
const w = {} as { TZ_PERIOD: (v: string) => { d?: number; m?: number } };
new Function('window', line)(w);
const form = read('components/gormonik-tashxis/GormonikTashxis.tsx');
const select = form.slice(form.indexOf('name="period"'), form.indexOf('</select>', form.indexOf('name="period"')));
const options = [...select.matchAll(/<option>([^<]+)<\/option>/g)].map((m) => m[1]);
ok('формада ҳамма муддатлар бор', ['10 кун', '2 ҳафта', '3 ҳафта', '1 ой', '2 ой', '3 ой', '6 ой'].every((o) => options.includes(o)), options);
for (const o of options) {
  const a = parsePeriod(o), b = w.TZ_PERIOD(o);
  ok(`${o}: Tezkor билан бир хил`, !!a && ('days' in a ? a.days === b.d : a.months === b.m && !b.d), { a, b });
}
ok('«10 кун» 1 ойдан кам', periodMonths('10 кун') < 1 && periodMonths('2 ой') === 2 && periodMonths('') === 0);
ok('белгиланмаган — сана йўқ', periodEnd(new Date(), '') === null);
const visit = (period: string) => ({ approvedAt: '2026-12-31T07:00:00Z', payload: { snapshot: { form: { period } } } }) as unknown as TashxisEpisode;
ok('тарих: 10 кун → 10.01.2027', treatmentDates(visit('10 кун')).end === '10.01.2027', treatmentDates(visit('10 кун')));
ok('тарих: 2 ҳафта → 14.01.2027', treatmentDates(visit('2 ҳафта')).end === '14.01.2027');
ok('тарих: 3 ой → 31.03.2027', treatmentDates(visit('3 ой')).end === '31.03.2027');
process.exit(bad ? 1 : 0);
