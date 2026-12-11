/**
 * Lokal ishlatish uchun: Telegram yangilanishlarini tunnelsiz qabul qiladi (long polling).
 *
 * Qanday ishlaydi: Telegram dan getUpdates bilan yangilanishlarni o‘zi so‘raydi va har birini
 * lokal serverdagi /api/telegram/webhook ga yuboradi. Ochiq URL (tunnel) kerak emas.
 *
 * Ishlatish (lokal `npm run dev` ishlab turgan holda):
 *   node scripts/telegram-poll.cjs
 *
 * Muhim: bu skript webhookni o‘chiradi. Faqat LOKAL test bot tokeni bilan ishlating (.env dagi).
 * Server (production) boti uchun ishlatmang.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const env = {};
for (const line of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) {
  if (!line.includes('=') || line.startsWith('#')) continue;
  const i = line.indexOf('=');
  env[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"|"$/g, '');
}

const TOKEN = env.TELEGRAM_BOT_TOKEN;
const SECRET = env.TELEGRAM_WEBHOOK_SECRET;
const BASE = (process.env.LOCAL_APP_URL || 'http://localhost:3000').replace(/\/$/, '');
const WEBHOOK = `${BASE}/api/telegram/webhook`;

if (!TOKEN || !SECRET) {
  console.error('.env da TELEGRAM_BOT_TOKEN yoki TELEGRAM_WEBHOOK_SECRET yo‘q');
  process.exit(1);
}

const api = (method, body) =>
  fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  }).then((r) => r.json());

let running = true;
process.on('SIGINT', () => {
  running = false;
  console.log('\nTo‘xtatilmoqda…');
});

async function forward(update) {
  const res = await fetch(WEBHOOK, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': SECRET },
    body: JSON.stringify(update),
  });
  if (!res.ok) console.error(`webhook ${res.status} (update ${update.update_id})`);
}

async function main() {
  const del = await api('deleteWebhook', { drop_pending_updates: false });
  console.log('webhook o‘chirildi:', del.ok ? 'ha' : JSON.stringify(del));
  console.log(`polling boshlandi → ${WEBHOOK}`);

  let offset = 0;
  while (running) {
    try {
      const j = await api('getUpdates', {
        offset,
        timeout: 25,
        allowed_updates: ['message', 'callback_query'],
      });
      if (!j.ok) {
        console.error('getUpdates xatosi:', JSON.stringify(j));
        await new Promise((r) => setTimeout(r, 5000));
        continue;
      }
      for (const u of j.result) {
        offset = u.update_id + 1;
        await forward(u).catch((e) => console.error('forward xatosi:', e.message));
      }
    } catch (e) {
      console.error('tarmoq xatosi:', e.message);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
  console.log('to‘xtatildi');
}

main();
