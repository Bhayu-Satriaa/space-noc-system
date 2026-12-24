#!/bin/sh
# Backup database dan foto ke folder ./backup.
#   terus  : satu backup per hari (dipakai container backup)
#   sekali : satu backup sekarang juga
set -eu

cadangkan() {
  nama="$1"
  sementara="/backup/.sedang-$nama"
  rm -rf "$sementara"
  mkdir -p "$sementara"
  # Database lebih dulu: foto selalu ditulis sebelum datanya, jadi setiap foto yang tercatat ikut tersalin.
  pg_dump --format=custom --file="$sementara/database.dump"
  pg_restore --list "$sementara/database.dump" >/dev/null
  tar -czf "$sementara/foto.tar.gz" -C /uploads .
  chmod -R go-rwx "$sementara"
  mv "$sementara" "/backup/$nama"
  echo "Backup selesai: $nama"
  # Hanya dijalankan setelah backup baru berhasil.
  find /backup -mindepth 1 -maxdepth 1 -type d -name '20*' -mtime "+${SIMPAN_HARI:-14}" -exec rm -rf {} +
}

# Tanggal WITA. Zona POSIX memakai tanda terbalik: WITA-8 berarti UTC+8.
tanggal() { TZ=WITA-8 date "+$1"; }

case "${1:-}" in
  sekali) cadangkan "$(tanggal %Y-%m-%d_%H%M%S)" ;;
  terus)
    while true; do
      hari="$(tanggal %Y-%m-%d)"
      if [ ! -d "/backup/$hari" ]; then
        (cadangkan "$hari") || echo "BACKUP GAGAL, dicoba lagi 1 jam lagi." >&2
      fi
      sleep 3600
    done ;;
  *) echo "Pemakaian: backup.sh terus|sekali" >&2; exit 1 ;;
esac
