/** Жамоа ботининг барча матнлари бир жойда (ўзбек, кирилл). Garmonik боти parse_mode ишлатмайди — оддий матн. */
import { humanDate } from '@/lib/jamoa/rules';

export const BTN = { plan: '📋 Режам', report: '📝 Ҳисобот', assign: '➕ Топшириқ', panel: '📊 Панел' } as const;
export const ICON = { DONE: '✅', PARTIAL: '🟡', NOT_DONE: '❌', PENDING: '⏳' } as const;

export const T = {
  notLinked: 'Сиз ҳали Жамоа тизимига уланмагансиз. Раҳбарингиздан таклиф ҳаволасини олинг.',
  badCode: 'Код топилмади ёки ишлатилган. Раҳбарингиздан янги ҳавола сўранг.',
  welcome: (name: string) =>
    `Ассалому алайкум, ${name}! ✅ Уландингиз.\n\nҲар куни 07:00 да режангиз келади, ҳар бир вазифа вақтида мен ўзим сўрайман — битта тугма босасиз.\n\n⚠️ Бемор исми ва ташхисини ёзманг — палата рақами ёки бош ҳарфлар етарли.`,
  ask: (time: string, title: string) => `${time} · ${title} — бажарилдими?`,
  askValue: (label: string) => `Рақамни ёзинг — ${label}:`,
  askReason: 'Сабабини қисқа ёзинг:',
  thanks: 'Раҳмат, ёзиб олдим.',
  noTasks: 'Бугун учун вазифа йўқ.',
  eveningIntro: '🕔 Кун якуни. Жавобсиз қолган вазифалар:',
  eveningNote: 'Бугун муаммо, таклиф ёки директор билиши керак бўлган нарса борми? Бўлмаса «Йўқ» деб ёзинг.',
  eveningDone: (pct: number | null) => `✅ Ҳисобот қабул қилинди.${pct === null ? '' : ` Бугун: ${Math.round(pct * 100)}%.`}`,
  leaderMorning: '☀️ Бугунги энг муҳим 3 ишингиз? Битта хабарда, ҳар бирини янги қатордан ёзинг.',
  leaderWin: 'Бугунги битта ютуқ?',
  leaderProblem: 'Бугунги битта муаммо? Бўлмаса «Йўқ».',
  leaderWeekly: '📅 Ҳафта якуни: ҳафтангизни 1 дан 5 гача баҳоланг (фақат рақам ёзинг).',
  leaderWeeklyPlan: 'Келаси ҳафта учун 3 мақсадингизни ёзинг (ҳар бирини янги қатордан).',
  question: (from: string, text: string) => `❓ ${from} сўраяпти:\n${text}\n\nЖавобни шу хабарга «Reply» қилиб ёзинг.`,
  questionRemind: (from: string, text: string) => `⏰ ${from}нинг саволи ҳали жавобсиз:\n${text}`,
  task: (from: string, text: string, due: string, time: string) => `📌 ${from}дан хабар келди (топшириқ):\n${text}\nМуддат: ${humanDate(due)}, ${time}`,
  issue: (who: string, what: string, due: string) => `⚠️ Масала: ${who} — ${what}\nЁпиш муддати: ${due}`,
  promiseCheck: (text: string) => `🤝 Ваъда муддати келди: «${text}». Бажарилдими?`,
  assignWho: 'Кимга топшириқ? Исмини ёзинг (масалан: Аъзам).',
  assignText: 'Топшириқ матнини ёзинг.',
  assignWhen: 'Муддат: «бугун», «эртага» ёки сана (ДД.ММ) ва соат (масалан: эртага 17:00).',
  assignDone: (name: string, due: string, time: string) => `✅ ${name}га юборилди. Муддат: ${humanDate(due)}, ${time}. Муддатда ўзим текшираман.`,
  notFound: 'Бундай ходим топилмади. Исмни аниқроқ ёзинг.',
  panel: 'Панел бош шифокор кабинетида: чап менюдан «Жамоа» бўлими.',
  received: 'Қабул қилдим. Вазифаларни белгилаш учун «📋 Режам» тугмасини босинг.',
  parsedIntro: 'Шундай тушундим:',
  confirmYes: '✅ Тўғри',
  confirmNo: '✏️ Нотўғри',
  morning: (name: string, lines: string) => `☀️ Хайрли тонг, ${name}!\nБугунги режа:\n\n${lines}\n\n❗ — муҳим. Ҳар бир вазифа вақтида ўзим сўрайман.`,
  leaderEveningIntro: '🕕 Кун якуни (2 дақиқа).',
  reportRemind: '⏰ Бугунги ҳисобот ҳали юборилмаган. «📝 Ҳисобот» тугмасини босинг.',
};
