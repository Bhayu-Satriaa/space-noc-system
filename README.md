# Spacenet NOC Ticketing

Kebutuhan lengkap ada di [PRD.md](PRD.md). Tahap 1 sampai 5 selesai: seluruh fitur versi 1 sudah diuji. Berikutnya deploy ke VPS, panduannya di [DEPLOY.md](DEPLOY.md).

## Menjalankan di komputer lokal

Perlu Node.js 22.18+ atau 24.11+ dan Docker Desktop yang sedang aktif.

```powershell
npm install
npm run setup:env    # membuat .env dengan password acak, hanya sekali
npm run db:up        # PostgreSQL di 127.0.0.1:5434
npm run db:generate
npm run db:migrate
npm run db:seed      # membuat area dan akun awal
npm run data:contoh  # opsional, tiket contoh selama setahun. Hapus lagi dengan: npm run data:contoh -- hapus
npm run dev          # http://localhost:3000
```

Username: `noc`, `unmul`, `itk`, `politani`. Password awalnya ada di `.env` (`SEED_PASSWORD_...`).
Seed tidak mengubah akun yang sudah ada, jadi mengganti nilai di `.env` tidak mengganti password.

## Pemeriksaan

```powershell
npm test             # memakai database terpisah, spacenet_noc_1_test sampai _4_test
npm run typecheck
npm run build
npm run test:terima  # kriteria penerimaan PRD, terhadap hasil build terakhir
```

## Catatan produksi

- Realtime (`/api/events`) memakai koneksi yang terus terbuka. Reverse proxy tidak boleh menahan (buffer) responsnya, dan batas waktu bacanya harus lebih dari 25 detik.
- Pakai HTTPS dengan HTTP/2. Pada HTTP/1.1, browser hanya mengizinkan sekitar 6 koneksi per situs, jadi membuka 6 tab atau lebih membuat website macet.
- Folder `uploads` harus ikut dicadangkan bersama database.
