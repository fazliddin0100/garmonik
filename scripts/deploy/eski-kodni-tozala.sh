#!/usr/bin/env bash
# =============================================================================
#  Eski versiya kodlarini VPS serverdan tozalash
#
#  Nima qiladi:
#    1) serverdagi kod papkasini GitHub'dagi oxirgi holatga TO'LIQ keltiradi
#       (qo'lda o'zgartirilgan fayllar qaytariladi, git'da yo'q eski fayllar o'chiriladi);
#    2) eski build'ni (.next) yangisi bilan almashtiradi, keshlarni tozalaydi;
#    3) npm ci → build → pm2 restart → sayt javob berayotganini tekshiradi.
#
#  Nimaga TEGMAYDI:
#    - PostgreSQL baza (bemorlar, qabullar, sozlamalar) — umuman tegilmaydi;
#    - .env fayllari, kalitlar (*.pem, *.key), secrets/, credentials/;
#    - backups/, .yangila/, ozgarishlar/, dist/, print-agent loglari.
#
#  Xavfsizlik:
#    - o'chiriladigan/qaytariladigan fayllar oldin ro'yxat qilib ko'rsatiladi va tasdiq so'raladi;
#    - ular ~/garmonik-backups/eski-kod-<sana>.tar.gz ga zaxiralanadi;
#    - build xato bersa eski build qaytariladi va sayt to'xtamaydi.
#
#  Ishlatish (VPS da):
#    cd ~/garmonik
#    bash scripts/deploy/eski-kodni-tozala.sh            # ko'rsatadi va tasdiq so'raydi
#    bash scripts/deploy/eski-kodni-tozala.sh --faqat-korsat   # hech narsa o'zgartirmaydi
#    bash scripts/deploy/eski-kodni-tozala.sh --ha       # tasdiqsiz (avtomatik)
#
#  Sozlash: BRANCH (standart: main), PM2_NAME (standart: garmonik), PORT (standart: 3000)
# =============================================================================
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

# PM2 nomi va port .env dan olinadi (yangila bilan bir xil) — nginx shu portga ulanadi
ENV_FILE=".env"; [[ -f "$ENV_FILE" ]] || ENV_FILE=".env.local"
envval() { [[ -f "$ENV_FILE" ]] || return 0; { grep -E "^$1=" "$ENV_FILE" || true; } | tail -1 | cut -d= -f2- | tr -d '\r' | sed -e "s/^[\"']//" -e "s/[\"']$//"; }
BRANCH="${BRANCH:-main}"
PM2_NAME="${PM2_NAME:-$(envval PM2_NAME)}"; PM2_NAME="${PM2_NAME:-garmonik}"
PORT="${PORT:-$(envval PORT)}"; PORT="${PORT:-3000}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/garmonik-backups}"

YES=0
DRY=0
for a in "$@"; do
  case "$a" in
    --ha|--yes|-y) YES=1 ;;
    --faqat-korsat|--dry-run|-n) DRY=1 ;;
    -h|--help) sed -n '2,30p' "$0"; exit 0 ;;
    *) echo "Noma'lum parametr: $a (--help)"; exit 2 ;;
  esac
done

log()  { printf '\n\033[1;36m[%s]\033[0m %s\n' "$(date +%H:%M:%S)" "$*"; }
warn() { printf '\033[1;33m%s\033[0m\n' "$*"; }
die()  { printf '\033[1;31mXATO: %s\033[0m\n' "$*" >&2; exit 1; }

# git clean bularni hech qachon o'chirmaydi
KEEP=(
  -e '.env' -e '.env.*' -e '*.pem' -e '*.key' -e '*.p12' -e '*.pfx'
  -e 'secrets/' -e 'credentials/' -e 'backups/' -e '.yangila/' -e '.next.oldingi/'
  -e 'ozgarishlar/' -e 'dist/' -e 'print-agent/*.log' -e 'print-agent/*.pid'
  -e 'node_modules/' -e '.next/' -e 'yangila.sh' -e '*.local' -e 'uploads/'
)

# ---------------------------------------------------------------- tekshiruv
[[ -d .git ]] || die "$ROOT_DIR — git papka emas. Skriptni loyiha papkasidan ishga tushiring."
command -v git >/dev/null || die "git o'rnatilmagan"
command -v npm >/dev/null || die "npm o'rnatilmagan"
[[ -f .env ]] || warn "Ogohlantirish: .env topilmadi — build yoki sayt ishlamasligi mumkin."

log "GitHub'dan oxirgi holat olinmoqda (origin/$BRANCH)..."
git fetch --prune origin "$BRANCH"
TARGET="origin/$BRANCH"
OLD_REV="$(git rev-parse --short HEAD)"
NEW_REV="$(git rev-parse --short "$TARGET")"

# ---------------------------------------------------------------- nima o'zgaradi
CHANGED="$(git status --porcelain --untracked-files=no || true)"
UNTRACKED="$(git clean -ndx "${KEEP[@]}" | sed 's/^Would remove //' || true)"
BEHIND="$(git rev-list --count "HEAD..$TARGET" 2>/dev/null || echo 0)"
AHEAD="$(git rev-list --count "$TARGET..HEAD" 2>/dev/null || echo 0)"

echo
echo "Hozirgi kod: $OLD_REV   →   GitHub: $NEW_REV  (orqada: $BEHIND commit, serverda ortiqcha: $AHEAD commit)"
echo
if [[ -n "$CHANGED" ]]; then
  warn "Serverda qo'lda o'zgartirilgan fayllar (GitHub holatiga qaytariladi):"
  echo "$CHANGED" | sed 's/^/   /'
else
  echo "Qo'lda o'zgartirilgan fayl yo'q."
fi
echo
if [[ -n "$UNTRACKED" ]]; then
  warn "Git'da yo'q eski fayllar/papkalar (o'chiriladi):"
  echo "$UNTRACKED" | sed 's/^/   /'
else
  echo "Ortiqcha eski fayl yo'q."
fi
[[ "$AHEAD" != "0" ]] && warn "Diqqat: serverda GitHub'da yo'q $AHEAD ta commit bor — ular ham bekor qilinadi (zaxiraga yoziladi)."

if [[ $DRY -eq 1 ]]; then
  echo; echo "--faqat-korsat: hech narsa o'zgartirilmadi."; exit 0
fi

if [[ $YES -ne 1 ]]; then
  echo
  read -r -p "Davom etamizmi? Yuqoridagilar zaxiralanadi va tozalanadi [ha/yo'q]: " ans
  [[ "$ans" =~ ^(ha|h|yes|y)$ ]] || { echo "Bekor qilindi."; exit 0; }
fi

# ---------------------------------------------------------------- zaxira
mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
ARCHIVE="$BACKUP_DIR/eski-kod-$STAMP.tar.gz"
log "Zaxira: $ARCHIVE"
{
  git status --porcelain --untracked-files=no | cut -c4- | sed 's/.* -> //'
  git clean -ndx "${KEEP[@]}" | sed 's/^Would remove //'
} | sed '/^$/d' | sort -u > "/tmp/eski-kod-$STAMP.list"
if [[ -s "/tmp/eski-kod-$STAMP.list" ]]; then
  tar -czf "$ARCHIVE" --ignore-failed-read -T "/tmp/eski-kod-$STAMP.list" 2>/dev/null || true
fi
git rev-parse HEAD > "$BACKUP_DIR/eski-kod-$STAMP.commit"
git bundle create "$BACKUP_DIR/eski-kod-$STAMP.bundle" HEAD >/dev/null 2>&1 || true
rm -f "/tmp/eski-kod-$STAMP.list"

# ---------------------------------------------------------------- tozalash
log "Kod GitHub holatiga keltirilmoqda ($TARGET)..."
git checkout -q "$BRANCH" 2>/dev/null || git checkout -q -B "$BRANCH" "$TARGET"
git reset --hard "$TARGET"
log "Git'da yo'q eski fayllar o'chirilmoqda..."
git clean -fdx "${KEEP[@]}"

log "Keshlar tozalanmoqda..."
rm -rf node_modules/.cache .next/cache tsconfig.tsbuildinfo

# ---------------------------------------------------------------- build
log "npm ci..."
npm ci

if npm run | grep -q 'deploy:setup-db'; then
  log "Baza migratsiyalari (faqat yangi jadvallar; ma'lumot o'chirilmaydi)..."
  npm run deploy:setup-db
fi

log "Eski build zaxiralanmoqda (.next → .next.oldingi)..."
rm -rf .next.oldingi
[[ -d .next ]] && cp -a .next .next.oldingi

log "Build..."
if ! npm run build; then
  warn "Build xato berdi — eski build qaytarilmoqda, sayt eski versiyada ishlashda davom etadi."
  if [[ -d .next.oldingi ]]; then rm -rf .next; mv .next.oldingi .next; fi
  die "Build muvaffaqiyatsiz. Logni tekshiring. Kod: $NEW_REV, ishlayotgan build: eski."
fi

# ---------------------------------------------------------------- qayta ishga tushirish
log "PM2 qayta ishga tushirilmoqda..."
if command -v pm2 >/dev/null; then
  if pm2 describe "$PM2_NAME" >/dev/null 2>&1; then
    pm2 restart "$PM2_NAME" --update-env
  else
    # boshqa nom bilan ishlayotgan ilova bo'lsa, ikkinchisini ochib port to'qnashuvi qilmaymiz
    pm2 ls
    die "pm2 da \"$PM2_NAME\" topilmadi. Yuqoridagi ro'yxatdan nomni toping va qayta: PM2_NAME=<nom> bash $0 --ha"
  fi
  pm2 save >/dev/null
else
  warn "pm2 topilmadi — saytni qo'lda qayta ishga tushiring."
fi

log "Sayt tekshirilmoqda (http://127.0.0.1:$PORT)..."
ok=0
for i in $(seq 1 30); do
  code="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/auth/login" || true)"
  if [[ "$code" =~ ^(200|301|302|307|308)$ ]]; then ok=1; break; fi
  sleep 2
done
if [[ $ok -eq 1 ]]; then
  log "Tayyor ✔  Kod: $OLD_REV → $NEW_REV. Sayt javob beryapti."
  echo "Zaxira: $ARCHIVE (+ .bundle, .commit)"
  echo "Brauzerda eski fayllar ko'rinsa: Ctrl+Shift+R (telefonda — sahifani yangilang yoki keshni tozalang)."
else
  pm2 logs "$PM2_NAME" --lines 60 --nostream 2>/dev/null || true
  warn "Sayt 60 soniyada javob bermadi (port $PORT). Yuqoridagi loglarni ko'ring."
  exit 1
fi
