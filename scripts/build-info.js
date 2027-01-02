/** Sayt versiyasi (shifokor sahifasidagi «Тезкор 5.43» belgisi): kod raqami va build vaqti. */
const { execFileSync } = require('child_process');

function buildInfo() {
  let commit = '';
  try {
    commit = execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { /* git yo'q (ZIP orqali o'rnatilgan) — bo'sh qoladi */ }
  return { NEXT_PUBLIC_BUILD_COMMIT: commit, NEXT_PUBLIC_BUILD_TIME: new Date().toISOString() };
}
module.exports = { buildInfo };
