#!/usr/bin/env bash
# ============================================================================
#  Gormonik Plus — VPS ga yuklash uchun yangilanish paketini yasash
#  (Windows: Git Bash'da; Linux/macOS: oddiy terminalda)
#
#      bash scripts/deploy/paket-yasash.sh            # asos: 0bc9249 (bugungi ishlardan oldingi commit)
#      bash scripts/deploy/paket-yasash.sh <commit>   # shu commitdan keyingi barcha o'zgarishlar
#
#  Paketga kiradi: asos commitdan keyin o'zgargan + commit qilinmagan + yangi fayllar
#  (migratsiyalar ham), o'chirilgan fayllar ro'yxati va VPS o'rnatish skripti (ornat.sh).
#  Kirmaydi: .env, node_modules, .next, hisobot/, .claude/ va boshqa .gitignore dagilar.
#
#  Natija: dist/garmonik-yangilanish-YYYYMMDD-HHMM.tar.gz
#  VPS da:  tar xzf garmonik-yangilanish-*.tar.gz && cd garmonik-yangilanish-* && bash ornat.sh /root/garmonik
# ============================================================================
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"
git rev-parse --git-dir >/dev/null 2>&1 || { echo "Git repozitoriy emas: $ROOT" >&2; exit 1; }

DEFAULT_BASE="0bc9249"   # bugungi dizayn va TZ ishlaridan oldingi commit
BASE="${1:-$DEFAULT_BASE}"
git rev-parse --verify --quiet "$BASE^{commit}" >/dev/null || { echo "Commit topilmadi: $BASE" >&2; exit 1; }

EXCLUDE='^(hisobot/|\.claude/|dist/|\.yangila|\.env|node_modules/|\.next/)'
mapfile -t CHANGED < <(
  { git diff --name-only --diff-filter=ACMRT "$BASE"; git ls-files --others --exclude-standard; } |
  sed 's/\r$//' | grep -Ev "$EXCLUDE" | sort -u
)
mapfile -t DELETED < <(git diff --name-only --diff-filter=D "$BASE" | grep -Ev "$EXCLUDE" | sort -u || true)
(( ${#CHANGED[@]} > 0 )) || { echo "O'zgargan fayl yo'q ($BASE dan keyin)." >&2; exit 1; }

NAME="garmonik-yangilanish-$(date +%Y%m%d-%H%M)"
OUT="dist/$NAME"
rm -rf "$OUT"; mkdir -p "$OUT/fayllar"

for f in "${CHANGED[@]}"; do
  [[ -f "$f" ]] || continue
  mkdir -p "$OUT/fayllar/$(dirname "$f")"
  cp -f "$f" "$OUT/fayllar/$f"
done
printf '%s\n' "${DELETED[@]}" > "$OUT/ochiriladi.txt"
sed 's/\r$//' scripts/deploy/ornat-paket.sh > "$OUT/ornat.sh"
chmod +x "$OUT/ornat.sh"

HEAD_INFO="$(git log -1 --format='%h — %s (%ad)' --date=format:'%d.%m.%Y %H:%M')"
DIRTY="$(git status --porcelain | cut -c4- | { grep -Ev "$EXCLUDE" || true; } | wc -l | tr -d ' ')"
{
  echo "Paket:     $NAME"
  echo "Yasaldi:   $(date '+%d.%m.%Y %H:%M')"
  echo "Asos:      $(git log -1 --format='%h — %s' "$BASE")"
  echo "Oxirgi:    $HEAD_INFO"
  echo "Commit qilinmagan o'zgarishlar: $DIRTY ta fayl (paketga kirdi)"
  echo "Fayllar:   ${#CHANGED[@]} ta, o'chiriladigan: $(grep -c . "$OUT/ochiriladi.txt" || true) ta"
  echo "Migratsiyalar:"
  printf '%s\n' "${CHANGED[@]}" | grep '^supabase/migrations/' | sed 's/^/  - /' || echo "  (yangi migratsiya yo'q)"
} > "$OUT/VERSIYA.txt"
printf '%s\n' "${CHANGED[@]}" > "$OUT/fayllar-royxati.txt"

( cd dist && tar -czf "$NAME.tar.gz" "$NAME" )
rm -rf "$OUT"

echo
cat <<EOF
Tayyor: dist/$NAME.tar.gz  ($(du -h "dist/$NAME.tar.gz" | cut -f1))
  Asos: $BASE  →  ${#CHANGED[@]} ta fayl

VPS ga yuklash (misol):
  scp "dist/$NAME.tar.gz" root@SERVER_IP:/root/

VPS da:
  cd /root && tar xzf $NAME.tar.gz && cd $NAME
  bash ornat.sh /root/garmonik

Qaytarish kerak bo'lsa (VPS da):
  bash /root/$NAME/ornat.sh --orqaga /root/garmonik

Keyingi safar faqat shu paketdan keyingi o'zgarishlar kerak bo'lsa:
  bash scripts/deploy/paket-yasash.sh $(git rev-parse --short HEAD)
EOF
if (( DIRTY > 0 )); then
  echo
  echo "Eslatma: $DIRTY ta fayl commit qilinmagan. Qo'llanma 12-qoidasi bo'yicha avval commit qiling."
fi
