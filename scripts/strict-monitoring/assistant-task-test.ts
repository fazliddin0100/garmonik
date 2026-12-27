/** «Қатъий назорат» сабаб тугмалари ва ассистент топшириғи: `npx tsx scripts/strict-monitoring/assistant-task-test.ts` */
import {
  addHintToTask, groupsFor, newTask, REASON_GROUPS, suggestedCallDate, syncTaskHeader,
} from '@/lib/strict-monitoring/assistant-task';
import { callDue } from '@/lib/strict-monitoring/types';

let bad = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) bad++;
  console.log(`${ok ? 'OK  ' : 'XATO'} ${name}${ok ? '' : `\n  olindi: ${JSON.stringify(got)}\n  kerak:  ${JSON.stringify(want)}`}`);
};
const matched = (main: string, all: string[] = []) => groupsFor(main, all).matched.map((g) => g.id);
const hint = (id: string) => REASON_GROUPS.flatMap((g) => g.hints).find((h) => h.id === id)!;

eq('E11 → диабет', matched('2-тур қандли диабет (E11.2)'), ['diabet']);
eq('E10 → диабет', matched('E10.9'), ['diabet']);
eq('E66 асосий, E11 ёндош — семизлик биринчи', matched('Семизлик (E66.0)', ['Диабет (E11.9)', 'Семизлик (E66.0)']), ['semizlik', 'diabet']);
eq('E89 → гипотиреоз', matched('(E89.0)'), ['gipotireoz']);
eq('E06.3 → АИТ', matched('(E06.3)'), ['ait']);
eq('E06.1 — АИТ эмас', matched('(E06.1)'), []);
eq('E04 → буқоқ', matched('(E04.1)'), ['buqoq']);
eq('F41 → тушкунлик', matched('(F41.1)'), ['tushkunlik']);
eq('гиперхолестеринемия — гуруҳсиз', matched('Гиперхолестеринемия (E78.0)'), []);
eq('предиабет — диабет эмас', matched('Предиабет (R73.0)'), []);
eq('қандсиз диабет — диабет эмас', matched('Қандсиз диабет (E23.2)'), []);
eq('қолган гуруҳлар «Яна…» да', groupsFor('(E11.9)', []).other.length, 5);
eq('тугмалар сони', REASON_GROUPS.map((g) => g.hints.length), [5, 4, 2, 1, 2, 2, 2]);

const T = '2026-12-27', F = '2027-01-27';
eq('янги дори — 14 кун', suggestedCallDate([hint('yangi_dori')], T, F), '2027-01-10');
eq('иккитадан энг яқини', suggestedCallDate([hint('yangi_dori'), hint('insulin')], T, F), '2026-12-30');
eq('хавфли таҳлил — шу куни', suggestedCallDate([hint('xavfli')], T, F), T);
eq('УЗИ/ТАБ — қайта кўрик санаси', suggestedCallDate([hint('uzi_tab')], T, F), F);
eq('тугмасиз — сана йўқ', suggestedCallDate([], T, F), '');

const H = { patientName: 'Синов Бемор', phone: '+998 90 000 00 00', branchId: 'bux', doctorName: 'Шифокор А', callDate: '2026-12-30' };
let t = addHintToTask('', hint('insulin'), H);
eq('топшириқ матни', t.split('\n').slice(0, 5), [
  'Бемор: Синов Бемор, тел. +998 90 000 00 00', 'Филиал: БУХОРО', 'Масъул шифокор: Шифокор А', 'Қачон қўнғироқ: 30.12.2026', 'Нимани сўрайди:']);
eq('такрор босиш — такрор қўшилмайди', addHintToTask(t, hint('insulin'), H), t);
t = addHintToTask(t.replace('Нима қилади:', '• қўлда ёзилган савол\nНима қилади:'), hint('oyoq'), H);
const l = t.split('\n');
eq('савол ва амал ўз бўлимида',
  l.indexOf(`• ${hint('oyoq').ask}`) < l.indexOf('Нима қилади:') && l.indexOf(`• ${hint('oyoq').act}`) > l.indexOf('Нима қилади:'), true);
eq('қўлда ёзилган сақланди', t.includes('• қўлда ёзилган савол'), true);
const s = syncTaskHeader(t, { ...H, branchId: 'tash', callDate: '2027-01-05' });
eq('филиал ва сана янгиланди, қолгани ўзгармади',
  [s.includes('Филиал: ТОШКЕНТ'), s.includes('Қачон қўнғироқ: 05.01.2027'), s.split('\n').slice(4).join('\n') === t.split('\n').slice(4).join('\n')],
  [true, true, true]);
eq('бўш матн бўш қолади', syncTaskHeader('', H), '');
eq('эркин матн ўчирилмайди', addHintToTask('Эркин матн', hint('ttg'), H).split('\n')[0], 'Эркин матн');
eq('қўлда ёзиш: 6 қаторли сарлавҳа', newTask(H).split('\n').length, 6);

const m = (callDate: string | null, contactedAt: string | null = null) => ({ callDate, contactedAt, status: 'scheduled' as const });
eq('қўнғироқ керак', [callDue(m('2026-12-27'), T), callDue(m('2026-12-28'), T), callDue(m(null), T)], [true, false, false]);
eq('боғланилган', [callDue(m('2026-12-26', '2026-12-26T06:00:00Z'), T), callDue(m('2026-12-26', '2026-12-20T06:00:00Z'), T)], [false, true]);

console.log(bad ? `XATO: ${bad}` : 'HAMMASI OK');
process.exit(bad ? 1 : 0);
