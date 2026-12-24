#!/bin/sh
# Memasang atau memperbarui website. Aman dijalankan berulang kali.
set -eu
cd "$(dirname "$0")/.."
[ -e .env.produksi ] || { echo "Jalankan dulu: sh deploy/siapkan-env.sh <domain>" >&2; exit 1; }
dc() { docker compose -f docker-compose.prod.yml --env-file .env.produksi "$@"; }

dc build
# Migrasi bisa mengubah data, jadi dicadangkan dulu jika database sudah berjalan.
if [ -n "$(dc ps -q --status running backup)" ]; then dc exec -T backup sh /deploy/backup.sh sekali; fi
# alat dijalankan ulang di setiap deploy untuk migrasi terbaru.
dc rm -fs alat >/dev/null 2>&1 || true
dc up -d --wait db web caddy backup
dc ps
