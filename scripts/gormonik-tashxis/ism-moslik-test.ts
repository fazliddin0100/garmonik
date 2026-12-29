/** PDF dagi va formadagi ism: bir odam — ha, boshqa odam — hech qachon. */
import { samePerson } from '../../lib/gormonik-tashxis/same-person';

const P = { name: 'Бобоева Дилафрўз', byear: '1974' };
const HA = ['Boboeva Dilafruz', 'Boboyeva Dilafro‘z', "BOBOYEVA DILAFRO'Z", 'Дилафрўз Бобоева', 'Bобоева Дилафрўз', 'Бобоева Дилафруз Каримовна'];
const YOQ = ['Бобоева', 'Бобоева Дилноза', 'Boboeva Dilnoza', 'Бобаева Дилафрўз', 'Каримова Дилафрўз', 'Бобоева Д.', ''];
let bad = 0;
const ok = (n: string, c: boolean) => { console.log(`${c ? '✓' : '✗'} ${n}`); if (!c) bad++; };
for (const name of HA) ok(`bir odam: ${name}`, samePerson(P, { name, byear: '1974' }));
for (const name of YOQ) ok(`boshqa odam: ${name || '(bo‘sh)'}`, !samePerson(P, { name, byear: '1974' }));
ok('yili boshqa — boshqa odam', !samePerson(P, { name: 'Boboeva Dilafruz', byear: '1984' }));
ok('yili yozilmagan — qabul qilinmaydi', !samePerson(P, { name: 'Boboeva Dilafruz', byear: '' }));
ok('Қаҳҳоров Ёқуб = Qahhorov Yoqub', samePerson({ name: 'Қаҳҳоров Ёқуб', byear: 1960 }, { name: 'Qahhorov Yoqub', byear: '1960' }));
ok('Абдуллаев Шерзод = Abdullayev Sherzod', samePerson({ name: 'Абдуллаев Шерзод', byear: 1990 }, { name: 'Abdullayev Sherzod', byear: '1990' }));
process.exit(bad ? 1 : 0);
