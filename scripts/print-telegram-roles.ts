/**
 * Security Center → Ulanish so‘rovlari → «Rolni tanlang» ro‘yxatini terminalga chiqaradi.
 * Faqat o‘qiydi: bazaga ulanmaydi, hech narsani o‘zgartirmaydi.
 *
 * Ishga tushirish (loyiha papkasida):
 *   npx tsx scripts/print-telegram-roles.ts
 */
import { KADRLAR_ROLE_OPTIONS } from '../lib/kadrlar/roles';

const groups: Record<string, string> = { clinical: 'Klinik', office: 'Ofis' };

console.log(`Jami rollar: ${KADRLAR_ROLE_OPTIONS.length}\n`);
console.log('kalit'.padEnd(30) + 'yorliq'.padEnd(40) + 'guruh');
console.log('-'.repeat(80));
for (const o of KADRLAR_ROLE_OPTIONS) {
  console.log(o.key.padEnd(30) + o.label.padEnd(40) + (groups[o.group] ?? o.group));
}
