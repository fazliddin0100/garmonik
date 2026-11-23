#!/usr/bin/env bash
# Bir martalik: eski kadrlar hujjatlarini (obyektivka) ochiq public/ papkasidan
# himoyalangan storage papkasiga ko'chiradi. Qayta ishga tushirish xavfsiz (mv -n).
#
#   bash scripts/deploy/move-kadrlar-uploads.sh
#
# Manzil: $KADRLAR_STORAGE_DIR (bo'lsa, .env dan ham o'qiladi), aks holda <app>/storage/kadrlar.

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

DEST="${KADRLAR_STORAGE_DIR:-}"
if [[ -z "$DEST" && -f "$ROOT_DIR/.env" ]]; then
  DEST="$(grep -E '^KADRLAR_STORAGE_DIR=' "$ROOT_DIR/.env" | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'" || true)"
fi
DEST="${DEST:-$ROOT_DIR/storage/kadrlar}"

moved=0
for SRC in "$ROOT_DIR/public/uploads/kadrlar" "$ROOT_DIR/.next/standalone/public/uploads/kadrlar"; do
  [[ -d "$SRC" ]] || continue
  echo "Ko'chirilmoqda: $SRC -> $DEST"
  while IFS= read -r -d '' file; do
    rel="${file#"$SRC"/}"
    target="$DEST/$rel"
    mkdir -p "$(dirname "$target")"
    if [[ -e "$target" ]]; then
      # Allaqachon ko'chirilgan — public/ dagi nusxani o'chiramiz.
      cmp -s "$file" "$target" && rm -f "$file"
    else
      mv -n "$file" "$target"
      moved=$((moved + 1))
    fi
  done < <(find "$SRC" -type f -print0)
  # Bo'sh qolgan papkalarni tozalash.
  find "$SRC" -depth -type d -empty -delete 2>/dev/null || true
done

if [[ -d "$DEST" ]]; then
  chmod -R u+rwX,g+rX,o-rwx "$DEST" || true
fi

echo "Tayyor: $moved ta fayl ko'chirildi ($DEST)."
