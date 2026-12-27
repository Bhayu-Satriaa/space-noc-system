# Memasang di VPS

Semua perintah dijalankan di VPS (Ubuntu), kecuali disebutkan lain.

## Kebutuhan

- VPS Ubuntu dengan 2 vCPU, RAM 2 GB, dan disk 40 GB. Dengan RAM 2 GB, tambahkan swap 2 GB karena proses build cukup berat.
- Domain atau subdomain, misalnya `tiket.contoh.com`, dengan DNS record A yang mengarah ke IP VPS. HTTPS baru bisa dibuat setelah DNS aktif.
- Port 80 dan 443 terbuka. Port database tidak dibuka sama sekali.

## Pemasangan pertama

```sh
# 1. Docker, dari panduan resmi: https://docs.docker.com/engine/install/ubuntu/

# 2. Firewall
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# 3. Ambil kode ke VPS (lewat Git atau salin folder), lalu masuk ke foldernya
cd spacenet-noc-system

# 4. Buat password acak. Ganti dengan domain sebenarnya, tanpa https://
sh deploy/siapkan-env.sh tiket.contoh.com

# 5. Pasang dan nyalakan
sh deploy/jalankan.sh
```

Password awal akun ada di `.env.produksi` pada baris `SEED_PASSWORD_...`. Setelah login, ganti semuanya lewat menu Password dan Area.

**Simpan salinan `.env.produksi` di tempat aman.** Jangan ubah `POSTGRES_PASSWORD` setelah pemasangan pertama, karena database sudah memakainya.

## Memakai Easypanel

Kalau VPS memakai Easypanel, lewati bagian "Pemasangan pertama".

1. Buat service **Postgres** versi 16 dengan nama database `spacenet_noc`.
2. Buat service **App** dari repo GitHub ini. Di bagian Build, pilih **Dockerfile**, bukan Nixpacks. File-nya `Dockerfile`.
3. Isi Environment. Alamat database ada di halaman service Postgres (alamat internal):

   ```
   DATABASE_URL=postgresql://USER:PASSWORD@HOST_INTERNAL:5432/spacenet_noc
   SEED_PASSWORD_NOC=
   SEED_PASSWORD_UNMUL=
   SEED_PASSWORD_ITK=
   SEED_PASSWORD_POLITANI=
   ```

4. Di Mounts, tambahkan **Volume** ke `/data/uploads`. Tanpa ini foto hilang setiap kali deploy.
5. Di Domains, arahkan domain ke port **3000** dan pakai HTTPS. Login tidak berfungsi lewat HTTP.
6. Deploy. Tabel dan akun awal dibuat otomatis saat website menyala.

Jalankan satu replika saja. Backup di `docker-compose.prod.yml` tidak ikut berjalan, jadi atur backup database dan volume foto lewat Easypanel.

## Memperbarui versi

```sh
git pull
sh deploy/jalankan.sh
```

Skrip ini membuat backup dulu, lalu menjalankan migrasi dan menyalakan versi baru. Website terputus beberapa detik, dan halaman yang terbuka menyambung lagi sendiri.

## Lupa password

Password area direset oleh NOC lewat menu Area. Untuk akun NOC, jalankan di VPS:

```sh
docker compose -f docker-compose.prod.yml --env-file .env.produksi run --rm alat npm run -s akun:reset -- noc
```

Password barunya tampil di terminal.

## Backup

Database dan foto dicadangkan otomatis setiap hari ke folder `backup/` dan disimpan 14 hari. Jumlah harinya bisa diubah dengan menambahkan `SIMPAN_HARI=30` di `.env.produksi`.

> **Folder ini masih berada di VPS yang sama.** Kalau VPS rusak, backup ikut hilang. Salin secara rutin ke komputer lain, misalnya dari komputer kantor:
>
> ```sh
> scp -r root@IP-VPS:/lokasi/spacenet-noc-system/backup ./backup-spacenet
> ```

Backup sekarang juga:

```sh
docker compose -f docker-compose.prod.yml --env-file .env.produksi exec backup sh /deploy/backup.sh sekali
```

Memulihkan (data sekarang ditimpa, tetapi dicadangkan dulu):

```sh
ls backup
sh deploy/pulihkan.sh 2027-01-31
```

## Memeriksa

```sh
docker compose -f docker-compose.prod.yml --env-file .env.produksi ps
docker compose -f docker-compose.prod.yml --env-file .env.produksi logs --tail 100 web
docker compose -f docker-compose.prod.yml --env-file .env.produksi logs --tail 20 backup
```

| Gejala | Kemungkinan penyebab |
|---|---|
| HTTPS tidak aktif | DNS belum mengarah ke VPS, atau port 80/443 tertutup. Lihat log `caddy` |
| Build berhenti tiba-tiba | RAM habis. Tambahkan swap |
| `alat` gagal | Migrasi bermasalah. Lihat log `alat`; versi lama tidak diganti |
