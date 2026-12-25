# PRD: Spacenet NOC Ticketing System

| | |
|---|---|
| Status | Draft, menunggu persetujuan |
| Tanggal | 24 Desember 2026 |
| Versi | 1.0 |

Butir bertanda **(usulan)** belum dikonfirmasi secara eksplisit dan masih bisa diubah.

## 1. Ringkasan

Website ticketing yang menghubungkan customer di tiap area dengan NOC Spacenet. Customer membuat tiket gangguan atau permintaan, dan NOC langsung menerima notifikasi di website tanpa me-refresh halaman. Seluruh komunikasi dan riwayat penanganan tersimpan di dalam tiket.

## 2. Tujuan

1. Customer punya satu tempat resmi untuk melapor dan memantau penanganan.
2. NOC mengetahui tiket baru dalam hitungan detik.
3. Setiap tiket punya status, petugas, dan riwayat yang jelas.

**Target keberhasilan (usulan):**
- Tiket baru tampil di layar NOC maksimal 3 detik setelah dikirim, pada koneksi normal.
- Akun area tidak pernah bisa mengakses data area lain.

## 3. Ruang lingkup

**Termasuk versi 1:** login, pembuatan tiket, percakapan, lampiran foto, notifikasi realtime di website, pengelolaan status/prioritas/petugas, catatan internal, ringkasan, dan pengelolaan area.

**Tidak termasuk versi 1:** monitoring perangkat, notifikasi Telegram/WhatsApp/email, pendaftaran mandiri, billing, aplikasi mobile, laporan SLA, dan penugasan teknisi lapangan.

## 4. Pengguna dan akun

| Peran | Jumlah akun | Akses |
|---|---|---|
| Area | 1 per area | Hanya tiket areanya sendiri |
| NOC | 1 | Semua area, tiket, dan pengaturan |

**Area awal:**

| Kode | Area | Kota |
|---|---|---|
| UNMUL | Universitas Mulawarman | Samarinda |
| ITK | Institut Teknologi Kalimantan | Balikpapan (perlu dikonfirmasi) |
| POLITANI | Politeknik Pertanian Negeri Samarinda | Samarinda |

- Akun dipakai bersama dan bisa aktif di beberapa perangkat sekaligus.
- Karena akun NOC dipakai bersama, petugas dipilih dari daftar nama. Petugas bukan akun login. **(usulan)**
- Tiap area menyimpan satu kontak PIC (nama dan nomor WA). **(usulan)**

## 5. Kebutuhan fungsional

### 5.1 Login
- **F-01** Login memakai username dan password. Tidak ada pendaftaran mandiri.
- **F-02** Setelah login, pengguna diarahkan ke halaman sesuai perannya.
- **F-03** Percobaan login gagal berulang dibatasi sementara.
- **F-04** Pengguna bisa mengganti password akunnya, dan NOC bisa mereset password akun area. Keduanya mengakhiri sesi lama akun tersebut.

### 5.2 Tiket: akun area
- **F-05** Membuat tiket dengan isian berikut:

| Isian | Wajib | Keterangan |
|---|---|---|
| Judul | Ya | Maksimal 150 karakter |
| Kategori | Ya | Pilihan |
| Lokasi | Ya | Gedung/lantai/ruangan |
| Deskripsi | Ya | Teks bebas |
| Foto | Tidak | Maksimal 5 file, 5 MB per file, JPG/PNG/WebP **(usulan)** |

- **F-06** Area terisi otomatis dari akun. Form tidak meminta nama pelapor maupun nomor HP.
- **F-07** Nomor tiket dibuat otomatis: `KODEAREA-YYMM-URUT`, contoh `UNMUL-2612-0001`. Nomor urut dimulai ulang tiap bulan untuk tiap area.
- **F-08** Melihat daftar, detail, dan status tiket areanya, serta membalas tiket yang belum ditutup.
- **F-09** Mengonfirmasi tiket selesai atau membukanya kembali.

Kategori **(usulan)**: Internet mati, Internet lambat, WiFi, Perangkat rusak, Permintaan layanan, Lainnya.

### 5.3 Tiket: akun NOC
- **F-10** Melihat tiket semua area, dengan filter area, status, prioritas, dan petugas, serta pencarian nomor atau judul.
- **F-11** Mengambil tiket dengan memilih petugas. Jika tiket sudah lebih dulu diambil, sistem menolak dan menampilkan petugasnya.
- **F-12** Mengubah status, prioritas, dan petugas.
- **F-13** Membalas customer dan menulis catatan internal yang tidak terlihat akun area.
- **F-14** Melihat riwayat perubahan tiket.

Prioritas: Rendah, Sedang, Tinggi, Kritis. Tiket baru dimulai dari Sedang dan hanya NOC yang bisa mengubahnya. **(usulan)**

### 5.4 Notifikasi realtime
- **F-15** Tiket baru langsung muncul di halaman NOC, disertai pop-up, bunyi, dan angka di ikon lonceng.
- **F-16** Balasan customer dan tiket yang dibuka kembali memberi notifikasi ke NOC.
- **F-17** Balasan NOC dan perubahan status memberi notifikasi ke akun area terkait. Catatan internal tidak pernah memicu notifikasi ke akun area.
- **F-18** Notifikasi tersimpan, sehingga tetap terlihat setelah pengguna offline. Status "sudah dibaca" berlaku per akun, bukan per orang.
- **F-19** Jika koneksi terputus, website menyambung ulang otomatis, mengambil data yang terlewat, dan menampilkan indikator selama terputus.

> **Batasan:** pop-up dan bunyi hanya bekerja selama website terbuka. Browser juga mewajibkan pengguna berinteraksi dengan halaman sebelum bunyi bisa diputar, jadi disediakan tombol "Aktifkan suara".

### 5.5 Pengelolaan (NOC)
- **F-20** Menambah, mengubah, dan menonaktifkan area beserta akun dan kontak PIC-nya.
- **F-21** Menambah dan menonaktifkan nama petugas.
- **F-22** Melihat ringkasan jumlah tiket per status dan per area.

## 6. Alur status

| Dari | Ke | Pemicu |
|---|---|---|
| (baru) | Baru | Area membuat tiket |
| Baru | Diproses | NOC mengambil tiket |
| Diproses | Menunggu Customer | NOC membutuhkan informasi |
| Menunggu Customer | Diproses | Area membalas (otomatis) atau NOC mengubah |
| Diproses | Selesai | NOC menyelesaikan |
| Selesai | Ditutup | Area mengonfirmasi, atau otomatis setelah 3 hari tanpa respons area **(usulan)** |
| Semua selain Ditutup | Ditutup | NOC menutup tiket, dengan konfirmasi. Area mendapat notifikasi |
| Selesai | Diproses | Area membuka kembali dengan menulis alasan, atau NOC membatalkan jika salah menandai **(usulan)** |

Tiket yang sudah ditutup tidak bisa dibuka lagi. Customer membuat tiket baru.

## 7. Halaman

| Akun area | Akun NOC |
|---|---|
| Login | Login |
| Daftar tiket | Dashboard: ringkasan dan daftar tiket |
| Buat tiket | Detail tiket |
| Detail tiket | Kelola area dan akun |
| Ganti password | Kelola petugas |
| | Ganti password |

Halaman area mengutamakan tampilan HP. Halaman NOC mengutamakan desktop, tetapi tetap bisa dipakai di HP. Bahasa antarmuka: Indonesia.

## 8. Teknologi

| Bagian | Pilihan |
|---|---|
| Frontend | React |
| Backend | Next.js (Route Handlers), TypeScript |
| Database | PostgreSQL |
| Styling | Tailwind CSS **(usulan)** |
| Akses database | Prisma **(usulan)** |
| Realtime | Server-Sent Events, dipicu PostgreSQL `LISTEN/NOTIFY` **(usulan)** |
| Penyimpanan foto | Disk server, di luar folder publik **(usulan)** |

Next.js dibangun di atas React, jadi frontend dan backend berada dalam **satu proyek dan satu deployment**.

**Alur realtime:** tiket dan notifikasi disimpan ke PostgreSQL dalam satu transaksi → PostgreSQL mengirim sinyal → server meneruskannya lewat SSE ke akun yang berhak → browser memperbarui tampilan. Database tetap menjadi sumber data utama, sedangkan SSE hanya pemberi tahu.

## 9. Rancangan data

| Tabel | Kolom utama |
|---|---|
| `areas` | id, kode (unik), nama, kota, nama_pic, wa_pic, aktif |
| `users` | id, username (unik), password_hash, peran, area_id (kosong untuk NOC), aktif |
| `sessions` | id, user_id, token_hash, kedaluwarsa |
| `petugas` | id, nama, aktif |
| `tickets` | id, nomor (unik), area_id, judul, kategori, lokasi, deskripsi, prioritas, status, petugas_id, dibuat, diperbarui, diselesaikan, ditutup |
| `ticket_counters` | area_id, periode, nomor_terakhir |
| `messages` | id, ticket_id, user_id, petugas_id (opsional), isi, internal, dibuat |
| `attachments` | id, ticket_id, message_id (opsional), nama_file, path, tipe, ukuran |
| `ticket_logs` | id, ticket_id, user_id (kosong jika otomatis), aksi, nilai_lama, nilai_baru, dibuat |
| `notifications` | id, user_id, ticket_id, jenis, dibaca, dibuat |

## 10. Kebutuhan non-fungsional

**Keamanan**
- Password di-hash. Sesi disimpan dalam cookie `HttpOnly`, dan `Secure` saat produksi.
- Hak akses area diperiksa di server pada setiap permintaan, termasuk foto dan jalur realtime.
- Tipe dan ukuran file diperiksa di server.
- Password awal tidak disimpan di dalam kode.
- Produksi wajib memakai HTTPS.

**Keandalan**
- Waktu disimpan dalam UTC dan ditampilkan dalam WITA.
- Database dan foto dicadangkan setiap hari saat produksi. **(usulan)**

**Lingkungan**
- Pengembangan berjalan di komputer lokal. VPS dan domain menyusul.
- Produksi membutuhkan server yang berjalan terus agar koneksi SSE tetap terbuka.

## 11. Kriteria penerimaan

1. Saat akun UNMUL membuat tiket, NOC yang sedang membuka website melihat pop-up dan tiketnya maksimal 3 detik kemudian, tanpa refresh.
2. Akun ITK tidak bisa membuka tiket atau foto UNMUL, walaupun memakai URL langsung.
3. Catatan internal tidak pernah terkirim ke akun area, baik di tampilan maupun respons server.
4. Tiket yang dibuat saat NOC offline tetap muncul sebagai notifikasi belum dibaca ketika NOC login.
5. Dua perangkat NOC yang mengambil tiket yang sama bersamaan hanya menghasilkan satu pengambilan yang berhasil.
6. Dua tiket yang dibuat bersamaan tidak mendapat nomor yang sama.
7. Setelah koneksi terputus dan tersambung lagi, data yang terlewat muncul tanpa refresh.

## 12. Tahapan

| Tahap | Hasil |
|---|---|
| 1 | Proyek, database, login, 4 akun, dan pembatasan data per area |
| 2 | Buat tiket, daftar, detail, balasan, dan foto |
| 3 | Notifikasi realtime |
| 4 | Status, petugas, prioritas, catatan internal, ringkasan, dan pengelolaan area |
| 5 | Pengujian seluruh kriteria penerimaan |
| 6 | Deploy, setelah VPS dan domain tersedia |

## 13. Risiko

| Risiko | Penanganan |
|---|---|
| Halaman NOC tertutup sehingga tiket baru terlewat | Notifikasi tersimpan. Telegram menjadi kandidat pertama versi berikutnya |
| Akun bersama membuat pelaku sulit dilacak | Nama petugas dicatat di tiket, tetapi ini bergantung pada kejujuran pengisian |
| Password akun bersama bocor | Ganti atau reset password mengakhiri semua sesi lama |

## 14. Yang perlu dikonfirmasi

1. Lokasi ITK: Balikpapan atau Samarinda?
2. Daftar kategori sudah sesuai?
3. Tiket selesai ditutup otomatis setelah 3 hari?
4. Nama petugas NOC serta kontak PIC tiap area (bisa menyusul).
