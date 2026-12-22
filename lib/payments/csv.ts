import type { PaymentDto } from './repository';
import { PAYMENT_BRANCH_LABELS, PAYMENT_METHOD_LABELS } from './constants';

/** Excel (uz/ru locale) uchun ';' ajratgich va UTF-8 BOM. */
const SEP = ';';

/** CSV formula injection'dan himoya: = + - @ bilan boshlangan qiymat oldiga apostrof. */
function cell(value: unknown): string {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[;"\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

const HEADER = [
  'Сана',
  'Вақт',
  'Кимга / қаерга',
  'Нима учун',
  'Тур',
  'Усул',
  'Филиал',
  'Сумма (сўм)',
  'Рухсат берди',
  'Киритди',
  'Манба',
  'Чек',
];

export function paymentsToCsv(items: PaymentDto[]): string {
  const lines = [HEADER.map(cell).join(SEP)];
  for (const p of items) {
    const t = new Date(p.paidAt);
    const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
    const time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit' }).format(t);
    lines.push(
      [
        date,
        time,
        p.payee,
        p.note ?? '',
        p.category,
        PAYMENT_METHOD_LABELS[p.method],
        PAYMENT_BRANCH_LABELS[p.branchId] ?? p.branchId,
        p.amount,
        p.approvedBy ?? '',
        p.createdBy.name,
        p.source,
        p.receiptUrl ?? '',
      ]
        .map(cell)
        .join(SEP),
    );
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
