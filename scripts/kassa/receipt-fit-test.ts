/**
 * Chek qatorlari har qanday printer kengligiga sig'ishini tekshiradi.
 * Ishga tushirish: npx tsx scripts/kassa/receipt-fit-test.ts
 */
import assert from 'node:assert/strict';
import { buildReceiptEscPos, type ReceiptPrintInvoice } from '../../lib/kassa/receipt-escpos';
import { resolveReceiptCharWidth } from '../../lib/kassa/receipt-paper-shared';

/** ESC/POS oqimidan faqat matn qatorlarini ajratadi (rasm va QR baytlari tashlab ketiladi). */
export function textLines(buf: Buffer): string[] {
  let text = '';
  for (let i = 0; i < buf.length; ) {
    const [a, b] = [buf[i], buf[i + 1]];
    if (a === 0x1b) i += b === 0x40 ? 2 : 3;
    else if (a === 0x1d && b === 0x76) i += 8 + (buf[i + 4] + buf[i + 5] * 256) * (buf[i + 6] + buf[i + 7] * 256);
    else if (a === 0x1d && b === 0x28) i += 5 + buf[i + 3] + buf[i + 4] * 256;
    else if (a === 0x1d && b === 0x56) i += 3;
    else { text += String.fromCharCode(a); i += 1; }
  }
  return text.split('\n');
}

const long: ReceiptPrintInvoice = {
  invoiceNumber: 1234567, createdAt: '2026-12-27T09:37:00Z',
  subtotal: 125_000_000, discount: 5_000_000, total: 120_000_000, amountPaid: 100_000_000, balanceDue: 20_000_000, changeAmount: 1_000,
  referralNote: "Shifokor Abdurahmonova Muhabbatxon Saydullayevna yo'llanmasi bo'yicha",
  patient: { fullName: 'Нурмуҳаммедова Дилшодахон Абдураҳмон қизи', phone: '+998 90 123 45 67' },
  cashier: { fullName: 'Abdusattorova Gulchehraxon Muhammadjonovna' },
  paymentType: { name: 'Plastik karta (Humo / Uzcard) orqali terminal' },
  items: [
    { quantity: 12, unitPrice: 10_000_000, subtotal: 120_000_000, service: { name: 'Қалқонсимон без ультратовуш текшируви ва эндокринолог маслаҳати' } },
    { quantity: 1, unitPrice: 50_000, subtotal: 50_000, service: { name: 'Elektroensefalografiyavideomonitoringkompleksi' } },
  ],
};

async function main() {
  for (let width = 24; width <= 64; width++) {
    const buf = await buildReceiptEscPos(long, {
      width, clinicName: 'Gormonik Klinik', branchName: 'Тошкент филиали', clinicAddress: "Toshkent shahri, Yunusobod tumani, Amir Temur ko'chasi, 108-uy",
    });
    const lines = textLines(buf);
    for (const line of lines) assert.ok(line.length <= width, `${width}: "${line}" (${line.length})`);
    const flat = lines.join(' ').replace(/\s+/g, ' ');
    const packed = lines.join('').replace(/\s+/g, '');
    assert.match(flat, /TOSHKENT FILIALI/, `${width}: filial nomi`);
    for (const word of ['Nurmuhammedova', 'Dilshodaxon', 'Qalqonsimon', 'Elektroensefalografiyavideomonitoringkompleksi'])
      assert.ok(packed.includes(word), `${width}: ${word} kesilgan`);
    // Summa hech qachon ikki qatorga bo'linmaydi
    for (const sum of ["125 000 000 so'm", "120 000 000 so'm"]) assert.ok(lines.some((l) => l.includes(sum)), `${width}: ${sum}`);
  }
  const w = (branchPaper: 58 | 80 | null, agentWidth?: string, agentPrinter?: string) => resolveReceiptCharWidth({ branchPaper, agentWidth, agentPrinter });
  assert.equal(w(null, '40', 'Xprinter XP-80'), 40, 'Buxoro');
  assert.equal(w(null, '58'), 32, 'eski agent PAPER_WIDTH=58');
  assert.equal(w(58, '40', "Noma'lum"), 32);
  assert.equal(w(80, '32', 'XP-58'), 32, 'torrogʻi olinadi');
  assert.equal(w(null, '42'), 42);
  assert.equal(w(null), 40);
  console.log("OK: 24-64 belgi kengliklarining hammasida qatorlar sig'di, matn kesilmadi");
  if (process.argv[2]) console.log(textLines(await buildReceiptEscPos(long, { width: Number(process.argv[2]), clinicName: 'Gormonik Klinik', branchName: 'Тошкент филиали', clinicAddress: '' })).join('\n'));
}
main().catch((e) => { console.error(e); process.exit(1); });
