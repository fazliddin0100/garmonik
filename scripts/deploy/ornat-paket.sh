#!/usr/bin/env bash
# ============================================================================
#  Gormonik Plus — yuklangan yangilanish paketini VPS ga XAVFSIZ o'rnatish
#  (Xavfsiz_joriy_qilish_qollanmasi: zaxira → kichik qadam → tekshirish → qaytish)
#
#  Paket ichida ishga tushiriladi (paket-yasash.sh yasaydi):
#      tar xzf garmonik-yangilanish-*.tar.gz
#      cd garmonik-yangilanish-*
#      bash ornat.sh /root/garmonik            # ilova papkasi (bo'lmasa GARMONIK_DIR yoki ~/garmonik)
#
#  Qaytarish (oxirgi o'rnatishdan oldingi holat):
#      bash ornat.sh --orqaga /root/garmonik
#
#  Sozlash (ixtiyoriy):
#      PM2_NAME=garmonik  PORT=3000  BACKUP_DIR=~/garmonik-backups
#      SKIP_BACKUP=1   — baza zaxirasini o'tkazib yuborish (TAVSIYA ETILMAYDI)
#      FORCE_NPM=1     — package.json o'zgarmagan bo'lsa ham npm ci
#
#  Nima qiladi:
#   1) tekshiradi: node, npm, pm2, curl, .env (DATABASE_URL, shifrlash kaliti)
#   2) baza zaxirasi (pg_dump) va almashtiriladigan fayllar zaxirasi
#   3) fayllarni joyiga ko'chiradi, eskirgan fayllarni o'chiradi
#   4) npm ci (faqat paketlar o'zgargan bo'lsa), migratsiyalar, build
#   5) pm2 restart, sayt va yangi API larni tekshiradi
#   6) xato bo'lsa — kod va build AVTOMATIK eski holatga qaytariladi
#  Shifrlash kaliti (.env dagi GORMONIK_TASHXIS_DATA_KEY / JWT_SECRET) ga TEGILMAYDI.
# ============================================================================
set -Eeuo pipefail

PKG_DIR="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")" && pwd)"
MODE="ornat"
if [[ "${1:-}" == "--orqaga" ]]; then MODE="orqaga"; shift; fi
APP_DIR="${1:-${GARMONIK_DIR:-$HOME/garmonik}}"
APP_DIR="$(readlink -f "$APP_DIR" 2>/dev/null || echo "$APP_DIR")"

G='\033[1;32m'; R='\033[1;31m'; Y='\033[1;33m'; N='\033[0m'
log()  { printf "\n${G}[%s]${N} %s\n" "$(date +%H:%M:%S)" "$*"; }
warn() { printf "${Y}[DIQQAT]${N} %s\n" "$*"; }
die()  { printf "\n${R}[XATO]${N} %s\n" "$*" >&2; exit 1; }

[[ -f "$APP_DIR/package.json" ]] || die "Ilova papkasi topilmadi: $APP_DIR  (to'g'ri yo'lni bering: bash ornat.sh /yo'l/garmonik)"
cd "$APP_DIR"

ENV_FILE=".env"; [[ -f "$ENV_FILE" ]] || ENV_FILE=".env.local"
envval() { [[ -f "$ENV_FILE" ]] || return 0; { grep -E "^$1=" "$ENV_FILE" || true; } | tail -1 | cut -d= -f2- | sed -e 's/\r$//' -e 's/^["'\'']//' -e 's/["'\'']$//'; }
PM2_NAME="${PM2_NAME:-$(envval PM2_NAME)}"; PM2_NAME="${PM2_NAME:-garmonik}"
PORT="${PORT:-$(envval PORT)}"; PORT="${PORT:-3000}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/garmonik-backups}"
STATE_DIR="$APP_DIR/.yangila"
mkdir -p "$STATE_DIR" "$BACKUP_DIR"
LOG_FILE="$STATE_DIR/paket-$(date +%Y%m%d-%H%M%S).log"
exec > >(tee "$LOG_FILE") 2>&1

health() {
  local i code
  for i in $(seq 1 45); do
    code="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}/auth/login" || true)"
    [[ "$code" =~ ^(200|30[1278])$ ]] && { echo "$code"; return 0; }
    sleep 2
  done
  echo "${code:-000}"; return 1
}

restart_app() {
  log "Ilovani qayta ishga tushirish (pm2: $PM2_NAME)..."
  if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then pm2 restart "$PM2_NAME" --update-env; else pm2 start ecosystem.config.cjs; fi
  pm2 save >/dev/null || true
}

# Yangi API lar mavjudligini tekshirish: ruxsatsiz so'rovga 401/403 qaytishi kerak (404 — fayllar yetib bormagan)
check_api() {
  local p code bad=0
  for p in /api/doctor/gormonik-tashxis/stationary-drugs /api/doctor/gormonik-tashxis/changelog /api/doctor/gormonik-tashxis/text-templates; do
    code="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${PORT}${p}" || true)"
    if [[ "$code" == "404" || "$code" == "000" || "$code" =~ ^5 ]]; then warn "API $p → HTTP $code"; bad=1; else echo "  API $p → HTTP $code ✓"; fi
  done
  return $bad
}

# Kod zaxirasidan tiklash: almashtirilgan fayllar qaytariladi, yangi qo'shilganlari o'chiriladi
restore_code() {
  local bk="$1" newlist="$2"
  [[ -f "$bk" ]] && tar -xzf "$bk" -C "$APP_DIR"
  if [[ -f "$newlist" ]]; then while IFS= read -r f; do [[ -n "$f" ]] && rm -f -- "$APP_DIR/$f"; done < "$newlist"; fi
  if [[ -d .next.oldingi ]]; then rm -rf .next; mv .next.oldingi .next; fi
}

# ---------------------------------------------------------------- orqaga
if [[ "$MODE" == "orqaga" ]]; then
  [[ -f "$STATE_DIR/paket-oxirgi" ]] || die "Oldingi o'rnatish yozuvi yo'q ($STATE_DIR/paket-oxirgi)."
  # shellcheck disable=SC1090
  source "$STATE_DIR/paket-oxirgi"
  log "Kodni o'rnatishdan oldingi holatga qaytarish: $CODE_BK"
  restore_code "$CODE_BK" "$NEW_LIST"
  log "Build..."
  npm run build
  restart_app
  code="$(health)" || die "Sayt javob bermadi (HTTP $code): pm2 logs $PM2_NAME"
  log "Qaytarildi (HTTP $code). Baza o'zgarishlari faqat yangi jadvallar — eski kod ularni e'tiborsiz qoldiradi."
  [[ -n "${DB_BK:-}" ]] && echo "  Bazani ham qaytarish SHART bo'lsa (ehtiyot bo'ling, keyingi yozuvlar yo'qoladi): gunzip -c $DB_BK | psql \"\$DATABASE_URL\""
  exit 0
fi

# ---------------------------------------------------------------- tekshiruvlar
[[ -d "$PKG_DIR/fayllar" ]] || die "Paket buzilgan: $PKG_DIR/fayllar topilmadi"
[[ "$PKG_DIR" != "$APP_DIR" ]] || die "Paketni ilova papkasidan tashqarida oching"
for c in node npm pm2 curl tar; do command -v "$c" >/dev/null || die "$c o'rnatilmagan"; done
[[ -f "$ENV_FILE" ]] || die ".env fayli topilmadi ($APP_DIR)"
DATABASE_URL="$(envval DATABASE_URL)"; [[ -n "$DATABASE_URL" ]] || die ".env da DATABASE_URL yo'q"
KEY="$(envval GORMONIK_TASHXIS_DATA_KEY)"; [[ -n "$KEY" ]] || KEY="$(envval JWT_SECRET)"
(( ${#KEY} >= 32 )) || die ".env da JWT_SECRET (yoki GORMONIK_TASHXIS_DATA_KEY) kamida 32 belgi bo'lishi kerak"

TS="$(date +%Y%m%d-%H%M%S)"
log "Gormonik Plus — paket o'rnatilmoqda"
echo "  Paket:  $PKG_DIR"
echo "  Ilova:  $APP_DIR"
[[ -f "$PKG_DIR/VERSIYA.txt" ]] && sed 's/^/  /' "$PKG_DIR/VERSIYA.txt"

mapfile -t FILES < <(cd "$PKG_DIR/fayllar" && find . -type f | sed 's#^\./##' | sort)
mapfile -t DELS < <( [[ -f "$PKG_DIR/ochiriladi.txt" ]] && grep -v '^\s*$' "$PKG_DIR/ochiriladi.txt" || true )
(( ${#FILES[@]} > 0 )) || die "Paketda fayl yo'q"
echo "  Fayllar: ${#FILES[@]} ta, o'chiriladigan: ${#DELS[@]} ta"
for f in "${FILES[@]}" "${DELS[@]}"; do
  case "$f" in /*|*..*) die "Xavfli yo'l paketda: $f";; esac
  case "$f" in .env|.env.*) die "Paketda .env bo'lmasligi kerak: $f";; esac
done

# ---------------------------------------------------------------- 1) baza zaxirasi
DB_BK=""
if [[ "${SKIP_BACKUP:-}" == "1" ]]; then
  warn "Baza zaxirasi o'tkazib yuborildi (SKIP_BACKUP=1)."
else
  command -v pg_dump >/dev/null || die "pg_dump topilmadi (sudo apt install postgresql-client). Zaxirasiz: SKIP_BACKUP=1 bash ornat.sh $APP_DIR"
  DB_BK="$BACKUP_DIR/baza-$TS.sql.gz"
  log "1/6 Baza zaxirasi: $DB_BK"
  pg_dump --no-owner --no-privileges "$DATABASE_URL" | gzip > "$DB_BK"
  [[ -s "$DB_BK" ]] || die "Baza zaxirasi bo'sh chiqdi — o'rnatish to'xtatildi."
fi

# ---------------------------------------------------------------- 2) kod zaxirasi
log "2/6 Almashtiriladigan fayllar zaxirasi..."
CODE_BK="$BACKUP_DIR/kod-$TS.tar.gz"
NEW_LIST="$BACKUP_DIR/kod-$TS.yangi.txt"
: > "$NEW_LIST"
EXIST=()
for f in "${FILES[@]}" "${DELS[@]}"; do
  if [[ -e "$APP_DIR/$f" ]]; then EXIST+=("$f"); else echo "$f" >> "$NEW_LIST"; fi
done
if (( ${#EXIST[@]} > 0 )); then
  printf '%s\n' "${EXIST[@]}" | tar -czf "$CODE_BK" -C "$APP_DIR" -T -
else
  tar -czf "$CODE_BK" -T /dev/null
fi
cat > "$STATE_DIR/paket-oxirgi" <<EOF
CODE_BK="$CODE_BK"
NEW_LIST="$NEW_LIST"
DB_BK="$DB_BK"
EOF
echo "  Kod zaxirasi: $CODE_BK  (${#EXIST[@]} ta almashtiriladi, $(wc -l < "$NEW_LIST") ta yangi)"

ROLLED=0
rollback() {
  [[ "$ROLLED" == "1" ]] && return; ROLLED=1
  printf "\n${R}[XATO]${N} Avtomatik qaytarish: kod va build eski holatga tiklanmoqda...\n" >&2
  restore_code "$CODE_BK" "$NEW_LIST" || true
  restart_app || true
  local c; c="$(health)" && printf "${Y}Sayt eski versiyada ishlayapti (HTTP %s).${N}\n" "$c" >&2 || printf "${R}Sayt javob bermayapti — pm2 logs %s${N}\n" "$PM2_NAME" >&2
  printf "To'liq log: %s\n" "$LOG_FILE" >&2
}
trap 'rollback' ERR

# ---------------------------------------------------------------- 3) fayllarni ko'chirish
log "3/6 Fayllarni joyiga ko'chirish..."
PKG_CHANGED=0
for f in "${FILES[@]}"; do
  [[ "$f" == "package.json" || "$f" == "package-lock.json" ]] && PKG_CHANGED=1
  mkdir -p "$APP_DIR/$(dirname "$f")"
  cp -f "$PKG_DIR/fayllar/$f" "$APP_DIR/$f"
done
for f in "${DELS[@]}"; do rm -f -- "$APP_DIR/$f"; done
find "$APP_DIR/scripts" -name '*.sh' -exec sed -i 's/\r$//' {} + 2>/dev/null || true
echo "  Ko'chirildi: ${#FILES[@]} ta fayl"

# ---------------------------------------------------------------- 4) paketlar va migratsiyalar
if [[ "$PKG_CHANGED" == "1" || "${FORCE_NPM:-}" == "1" || ! -d node_modules ]]; then
  log "4/6 Paketlar (npm ci)..."
  npm ci --no-audit --no-fund
else
  log "4/6 Paketlar o'zgarmagan — npm ci o'tkazib yuborildi."
fi
log "    Ma'lumotlar bazasi migratsiyalari (faqat yangi jadvallar, mavjudlariga tegilmaydi)..."
npm run deploy:setup-db

# ---------------------------------------------------------------- 5) build
log "5/6 Build (bir necha daqiqa)..."
rm -rf .next.oldingi
[[ -d .next ]] && cp -a .next .next.oldingi
npm run build

# ---------------------------------------------------------------- 6) ishga tushirish va tekshirish
log "6/6 Ishga tushirish va tekshirish..."
restart_app
if ! code="$(health)"; then
  pm2 logs "$PM2_NAME" --lines 40 --nostream || true
  false   # → rollback
fi
echo "  Sayt: HTTP $code ✓"
check_api || { warn "Yangi API lardan biri javob bermadi."; false; }
trap - ERR
rm -rf .next.oldingi

if git -C "$APP_DIR" rev-parse --git-dir >/dev/null 2>&1 && ! git -C "$APP_DIR" diff --quiet; then
  warn "Ilova git papkasi: fayllar qo'lda yangilandi. Keyinchalik 'yangila' (git pull) ishlatsangiz, avval: git -C $APP_DIR stash"
fi

log "Tayyor. Paket o'rnatildi."
echo "  Log:             $LOG_FILE"
echo "  Kod zaxirasi:    $CODE_BK"
[[ -n "$DB_BK" ]] && echo "  Baza zaxirasi:   $DB_BK"
echo "  Qaytarish:       bash $PKG_DIR/ornat.sh --orqaga $APP_DIR"
echo
echo "  Endi qo'llanma 4-bo'limi bo'yicha tekshiring: /doctor ochiladi, Console da qizil xato yo'q,"
echo "  5 ta sinov bemori, Word blanka, arxivdan eski bemor, statsionar varaqasi."
echo "  Natijani /doctor → «Назорат» → «Ўзгаришлар журнали» ga yozing."
