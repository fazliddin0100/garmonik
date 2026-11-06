#!/usr/bin/env bash
# ============================================================================
#  Gormonik Plus — VPS da bitta so'z bilan yangilash:  yangila
#
#  Birinchi marta (bir martalik o'rnatish):
#      sudo bash ~/garmonik/yangila.sh ornat
#  Keyin har safar, istalgan papkadan:
#      yangila            — yangi kodni olib, bazani zaxiralab, migratsiya, build, qayta ishga tushirish
#      yangila orqaga     — oxirgi yangilashdan oldingi versiyaga qaytish
#      yangila holat      — sayt holati va oxirgi loglar
#
#  Sozlash (ixtiyoriy, .env da yoki buyruq oldidan):
#      PM2_NAME=garmonik  PORT=3000  BACKUP_DIR=~/garmonik-backups  BACKUP_KEEP=10
#      SKIP_BACKUP=1      — baza zaxirasini o'tkazib yuborish (tavsiya etilmaydi)
# ============================================================================
set -Eeuo pipefail

SELF="$(readlink -f "${BASH_SOURCE[0]}")"
APP_DIR="${GARMONIK_DIR:-$(dirname "$SELF")}"
cd "$APP_DIR"

ENV_FILE=".env"; [[ -f "$ENV_FILE" ]] || ENV_FILE=".env.local"
envval() { [[ -f "$ENV_FILE" ]] || return 0; { grep -E "^$1=" "$ENV_FILE" || true; } | tail -1 | cut -d= -f2- | sed -e 's/\r$//' -e 's/^["'\'']//' -e 's/["'\'']$//'; }

PM2_NAME="${PM2_NAME:-$(envval PM2_NAME)}"; PM2_NAME="${PM2_NAME:-garmonik}"
PORT="${PORT:-$(envval PORT)}"; PORT="${PORT:-3000}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/garmonik-backups}"
BACKUP_KEEP="${BACKUP_KEEP:-10}"
STATE_DIR="$APP_DIR/.yangila"
LOG_FILE="$STATE_DIR/oxirgi.log"

G='\033[1;32m'; R='\033[1;31m'; Y='\033[1;33m'; N='\033[0m'
log()  { printf "\n${G}[%s]${N} %s\n" "$(date +%H:%M:%S)" "$*"; }
warn() { printf "${Y}[DIQQAT]${N} %s\n" "$*"; }
die()  { printf "\n${R}[XATO]${N} %s\n" "$*" >&2; exit 1; }

health() {
  local i code
  for i in $(seq 1 30); do
    code="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}/auth/login" || true)"
    [[ "$code" =~ ^(200|30[1278])$ ]] && { echo "$code"; return 0; }
    sleep 2
  done
  echo "${code:-000}"; return 1
}

restart_app() {
  RESTARTED=1
  log "Ilovani qayta ishga tushirish (pm2: $PM2_NAME)..."
  if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then pm2 restart "$PM2_NAME" --update-env; else pm2 start ecosystem.config.cjs; fi
  pm2 save >/dev/null
  log "Saytni tekshirish (http://127.0.0.1:${PORT}/auth/login)..."
  local code
  if code="$(health)"; then
    log "Sayt ishlayapti (HTTP $code)."
  else
    pm2 logs "$PM2_NAME" --lines 40 --nostream || true
    die "Sayt javob bermadi (HTTP $code). Yuqoridagi loglarni ko'ring. Oldingi versiyaga qaytish: yangila orqaga"
  fi
}

build_and_migrate() {
  log "Paketlar (npm ci)..."
  npm ci --no-audit --no-fund
  log "Ma'lumotlar bazasi migratsiyalari..."
  npm run deploy:setup-db
  log "Build (bir necha daqiqa)..."
  # next build eski .next ni o'chiradi — xato bo'lsa ishlab turgan sayt buzilmasligi uchun zaxira
  rm -rf .next.oldingi
  [[ -d .next ]] && cp -a .next .next.oldingi
  if ! npm run build; then
    if [[ -d .next.oldingi ]]; then rm -rf .next; mv .next.oldingi .next; warn "Oldingi build tiklandi."; fi
    die "Build xato berdi — sayt eski versiyada ishlashda davom etyapti. Xatoni tuzatib, qayta: yangila  (kodni qaytarish: yangila orqaga)"
  fi
  rm -rf .next.oldingi
}

# ---------------------------------------------------------------- ornat
if [[ "${1:-}" == "ornat" ]]; then
  [[ $EUID -eq 0 ]] || die "O'rnatish uchun: sudo bash $SELF ornat"
  chmod +x "$SELF"
  cat > /usr/local/bin/yangila <<EOF
#!/usr/bin/env bash
# Gormonik Plus yangilash buyrug'i — $SELF
if [ "\$(id -un)" = "${SUDO_USER:-root}" ]; then exec env GARMONIK_DIR="$APP_DIR" bash "$SELF" "\$@"; fi
exec sudo -u "${SUDO_USER:-root}" -H env GARMONIK_DIR="$APP_DIR" bash "$SELF" "\$@"
EOF
  chmod +x /usr/local/bin/yangila
  log "Tayyor. Endi istalgan joydan: yangila"
  exit 0
fi

# ---------------------------------------------------------------- holat
if [[ "${1:-}" == "holat" ]]; then
  pm2 describe "$PM2_NAME" 2>/dev/null | grep -E "status|uptime|restarts" || warn "pm2 da $PM2_NAME topilmadi"
  git log -1 --format='Kod versiyasi: %h — %s (%cr)' 2>/dev/null || true
  code="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}/auth/login" || true)"
  echo "Sayt: HTTP ${code:-000}"
  pm2 logs "$PM2_NAME" --lines 20 --nostream 2>/dev/null || true
  exit 0
fi

# ---------------------------------------------------------------- tekshiruvlar
command -v git  >/dev/null || die "git o'rnatilmagan"
command -v npm  >/dev/null || die "Node.js/npm o'rnatilmagan"
command -v pm2  >/dev/null || die "pm2 o'rnatilmagan (npm i -g pm2)"
command -v curl >/dev/null || die "curl o'rnatilmagan"
[[ -f "$ENV_FILE" ]] || die ".env fayli topilmadi ($APP_DIR)"
DATABASE_URL="$(envval DATABASE_URL)"
[[ -n "$DATABASE_URL" ]] || die ".env da DATABASE_URL yo'q"
KEY="$(envval GORMONIK_TASHXIS_DATA_KEY)"; [[ -n "$KEY" ]] || KEY="$(envval JWT_SECRET)"
(( ${#KEY} >= 32 )) || die ".env da JWT_SECRET (yoki GORMONIK_TASHXIS_DATA_KEY) kamida 32 belgi bo'lishi kerak"
git rev-parse --git-dir >/dev/null 2>&1 || die "$APP_DIR git repozitoriy emas"

mkdir -p "$STATE_DIR"
exec > >(tee "$LOG_FILE") 2>&1
RESTARTED=0
on_err() {
  printf "\n${R}[XATO]${N} %s-qatorda to'xtadi. To'liq log: %s\n" "$1" "$LOG_FILE" >&2
  if [[ "$RESTARTED" == "0" ]]; then
    printf "${Y}Sayt qayta ishga tushirilmadi — eski versiyada ishlashda davom etyapti.${N}\n" >&2
    printf "Xatoni tuzatib, qayta: yangila   (oldingi kodga qaytish: yangila orqaga)\n" >&2
  fi
}
trap 'on_err $LINENO' ERR

# ---------------------------------------------------------------- orqaga
if [[ "${1:-}" == "orqaga" ]]; then
  [[ -f "$STATE_DIR/oldingi" ]] || die "Oldingi versiya yozilmagan — hali 'yangila' ishlatilmagan."
  PREV="$(cat "$STATE_DIR/oldingi")"
  git diff --quiet && git diff --cached --quiet || die "Serverda saqlanmagan o'zgarishlar bor (git status)."
  log "Oldingi versiyaga qaytish: $(git rev-parse --short HEAD) → ${PREV:0:7}"
  git reset --hard "$PREV"
  build_and_migrate
  restart_app
  log "Qaytarildi. Keyingi 'yangila' yana eng so'nggi versiyani oladi."
  exit 0
fi

[[ -z "${1:-}" ]] || die "Noma'lum buyruq: $1   (yangila | yangila orqaga | yangila holat)"

# ---------------------------------------------------------------- yangila
log "Gormonik Plus yangilanmoqda — $APP_DIR"
git diff --quiet && git diff --cached --quiet || die "Serverda commit qilinmagan o'zgarishlar bor (git status). Ularni saqlang yoki 'git stash' qiling."

OLD="$(git rev-parse HEAD)"
log "Yangi kodni olish (git pull)..."
git pull --ff-only
NEW="$(git rev-parse HEAD)"
if [[ "$OLD" == "$NEW" ]]; then
  warn "Yangi commit yo'q (${NEW:0:7}). Baribir qayta yig'ib, ishga tushiraman."
else
  echo "${OLD}" > "$STATE_DIR/oldingi"
  git --no-pager log --oneline "${OLD}..${NEW}" | head -20
fi

if [[ "${SKIP_BACKUP:-}" == "1" ]]; then
  warn "Baza zaxirasi o'tkazib yuborildi (SKIP_BACKUP=1)."
else
  command -v pg_dump >/dev/null || die "pg_dump topilmadi (sudo apt install postgresql-client). Zaxirasiz davom etish: SKIP_BACKUP=1 yangila"
  mkdir -p "$BACKUP_DIR"
  BK="$BACKUP_DIR/garmonik-$(date +%Y%m%d-%H%M%S)-${OLD:0:7}.sql.gz"
  log "Ma'lumotlar bazasi zaxirasi: $BK"
  pg_dump --no-owner --no-privileges "$DATABASE_URL" | gzip > "$BK"
  [[ -s "$BK" ]] || die "Zaxira bo'sh chiqdi — yangilash to'xtatildi."
  ls -1t "$BACKUP_DIR"/garmonik-*.sql.gz 2>/dev/null | tail -n +"$((BACKUP_KEEP + 1))" | xargs -r rm -f
  echo "  Tiklash kerak bo'lsa: gunzip -c $BK | psql \"\$DATABASE_URL\""
fi

build_and_migrate
restart_app
log "Tayyor: ${NEW:0:7}. To'liq log: $LOG_FILE"
