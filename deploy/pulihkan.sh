#!/bin/sh
# Mengembalikan database dan foto dari backup. Data sekarang DITIMPA.
# Pemakaian: sh deploy/pulihkan.sh 2027-01-31
set -eu
cd "$(dirname "$0")/.."
nama="${1:?Tulis nama folder di dalam backup/}"
[ -f "backup/$nama/database.dump" ] && [ -f "backup/$nama/foto.tar.gz" ] || { echo "backup/$nama tidak lengkap." >&2; exit 1; }
dc() { docker compose -f docker-compose.prod.yml --env-file .env.produksi "$@"; }

printf 'Semua tiket dan foto sekarang akan diganti dengan backup %s.\nKetik PULIHKAN untuk melanjutkan: ' "$nama"
read -r jawaban
[ "$jawaban" = "PULIHKAN" ] || { echo "Dibatalkan."; exit 1; }

echo "Mencadangkan keadaan sekarang dulu..."
dc exec -T backup sh /deploy/backup.sh sekali
dc stop web
# Satu transaksi: jika gagal di tengah, database tetap seperti semula.
dc exec -T backup pg_restore --dbname=spacenet_noc --clean --if-exists --single-transaction --exit-on-error "/backup/$nama/database.dump"
# Foto yang ada tidak dihapus; yang tidak tercatat di database tidak bisa dibuka siapa pun.
dc run --rm --no-deps -T --user root --entrypoint sh -v "$PWD/backup/$nama:/sumber:ro" web \
  -c 'tar -xzf /sumber/foto.tar.gz -C /data/uploads && chown -R node:node /data/uploads'
# Backup bisa berasal dari versi lama, jadi migrasi dijalankan lagi.
dc run --rm -T alat
dc up -d --wait web caddy
echo "Pemulihan selesai."
