#!/bin/sh
# Membuat .env.produksi berisi password acak. Pemakaian: sh deploy/siapkan-env.sh tiket.contoh.com
set -eu
cd "$(dirname "$0")/.."
domain="${1:?Tulis domainnya, contoh: sh deploy/siapkan-env.sh tiket.contoh.com}"
case "$domain" in *[!A-Za-z0-9.-]*) echo "Tulis domain saja, tanpa https:// atau garis miring." >&2; exit 1;; esac
if [ -e .env.produksi ]; then echo ".env.produksi sudah ada, tidak diubah." >&2; exit 1; fi
acak() { openssl rand -hex "$1"; }
umask 077
cat > .env.produksi <<EOF
DOMAIN=$domain
POSTGRES_PASSWORD=$(acak 24)

# Password awal, hanya dipakai saat akun pertama kali dibuat.
SEED_PASSWORD_NOC=$(acak 8)
SEED_PASSWORD_UNMUL=$(acak 8)
SEED_PASSWORD_ITK=$(acak 8)
SEED_PASSWORD_POLITANI=$(acak 8)
EOF
echo ".env.produksi dibuat. Password awal akun ada di dalamnya."
