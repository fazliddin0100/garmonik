#!/usr/bin/env bash
# Kod yangilash — PM2
#
#   bash scripts/deploy/server-update-pm2.sh

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

log() { printf '\n[%s] %s\n' "$(date +%H:%M:%S)" "$*"; }

# Filial uchun yangi PostgreSQL baza ochish huquqi.
grant_filial_createdb() {
  local env_file="$ROOT_DIR/.env"
  [[ -f "$env_file" ]] || return 0
  local url rest userpass user
  url="$(grep -E '^DATABASE_URL=' "$env_file" | head -1 | cut -d= -f2- | tr -d '"' | tr -d "'" || true)"
  [[ -n "$url" ]] || return 0
  rest="${url#*://}"
  userpass="${rest%%@*}"
  user="${userpass%%:*}"
  if [[ ! "$user" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
    log "DATABASE_URL foydalanuvchisi o'qilmadi — CREATEDB o'tkazildi"
    return 0
  fi
  if sudo -u postgres psql -v ON_ERROR_STOP=1 -c "ALTER ROLE ${user} CREATEDB;"; then
    log "PostgreSQL: ${user} ga CREATEDB huquqi berildi"
  else
    log "CREATEDB berilmadi. Qo'lda: sudo -u postgres psql -c \"ALTER ROLE ${user} CREATEDB;\""
  fi
}

if [[ -d .git ]] && command -v git >/dev/null 2>&1; then
  log "git pull..."
  git pull --ff-only
fi

log "Filial uchun CREATEDB..."
grant_filial_createdb || true

log "npm ci..."
npm ci

log "Migratsiya..."
npm run deploy:setup-db

# Kadrlar hujjatlari endi public/ da emas — eski fayllar bo'lsa storage/ ga ko'chiriladi.
if [[ -d public/uploads/kadrlar || -d .next/standalone/public/uploads/kadrlar ]]; then
  log "Kadrlar hujjatlarini storage/ ga ko'chirish..."
  bash scripts/deploy/move-kadrlar-uploads.sh
fi

log "Build..."
npm run build

log "PM2 restart..."
pm2 restart garmonik || pm2 start ecosystem.config.cjs
pm2 save

log "Tayyor."
pm2 status
