import type { Kategori, Prioritas, Prisma, StatusTiket } from "@/generated/prisma/client";

/** A: balasan area. N: balasan NOC. C: catatan internal NOC. T: NOC bertanya, status Menunggu Customer.
 *  S: balasan NOC lalu tiket ditandai selesai. B: area membuka kembali dengan alasan. */
type Langkah = ["A" | "N" | "C" | "T" | "S" | "B", string];
type Skenario = { judul: string[]; kategori: Kategori; prioritas: Prioritas; deskripsi: string[]; obrolan: Langkah[][] };

export const KODE = ["UNMUL", "ITK", "POLITANI"] as const;
export type Kode = (typeof KODE)[number];

const JUMLAH = 400;
const MENIT = 60_000;
const HARI = 24 * 60 * MENIT;

const LOKASI: Record<Kode, string[]> = {
  UNMUL: ["Rektorat lantai 1", "Rektorat lantai 3", "Gedung FT lantai 2", "Perpustakaan pusat", "Gedung FKIP", "Laboratorium komputer FMIPA", "Asrama putra", "Gedung dekanat FEB", "Aula serbaguna"],
  ITK: ["Gedung A lantai 1", "Gedung A lantai 3", "Gedung B lantai 2", "Laboratorium terpadu", "Aula utama", "Ruang dosen", "Perpustakaan", "Asrama mahasiswa"],
  POLITANI: ["Gedung administrasi", "Gedung kehutanan lantai 2", "Laboratorium tanah", "Ruang server", "Perpustakaan", "Ruang dosen", "Bengkel pengolahan hasil hutan"],
};

const SKENARIO: Skenario[] = [
  {
    judul: ["Internet mati total di {lokasi}", "{lokasi} tidak ada koneksi internet"], kategori: "INTERNET_MATI", prioritas: "KRITIS",
    deskripsi: ["Semua komputer tidak bisa internet sejak tadi pagi. WiFi juga tidak ada.", "Internet tiba-tiba mati, semua ruangan terdampak."],
    obrolan: [
      [["N", "Laporan kami terima. Kami periksa jalurnya sekarang."], ["C", "Uplink ke gedung ini down di monitoring, kemungkinan kabel fiber."], ["T", "Apakah ada pekerjaan galian atau pemotongan pohon di sekitar gedung hari ini?"], ["A", "Ada, tadi pagi ada penggalian saluran air di samping gedung."], ["N", "Kemungkinan kabelnya terkena galian. Tim berangkat ke lokasi."], ["A", "Baik, kami tunggu. Nanti ditemani satpam."], ["C", "Kabel putus, sudah disambung ulang. Redaman normal."], ["S", "Kabel fiber yang putus sudah disambung. Mohon dicek koneksinya."]],
      [["N", "Kami cek dari sini dulu, mohon tunggu sebentar."], ["T", "Mohon dilihat lampu di perangkat dalam rak, apakah menyala?"], ["A", "Mati semua, Pak. Tadi sempat mati listrik."], ["N", "Tolong tekan tombol power di UPS selama 5 detik."], ["A", "Sudah menyala lagi, lampunya mulai berkedip."], ["S", "Perangkat sudah terhubung lagi dari sisi kami. Mohon dicoba."]],
    ],
  },
  {
    judul: ["WiFi {lokasi} sering putus", "Sinyal WiFi putus-putus di {lokasi}"], kategori: "WIFI", prioritas: "SEDANG",
    deskripsi: ["WiFi tersambung, tetapi putus sendiri tiap beberapa menit.", "Sinyal penuh tetapi sering terputus, terutama saat ramai."],
    obrolan: [
      [["N", "Terima kasih laporannya. Kami lihat dulu catatan access point-nya."], ["T", "Kira-kira berapa perangkat yang tersambung saat WiFi putus?"], ["A", "Sekitar 60 orang, sedang ada kuliah."], ["C", "Jumlah klien penuh di satu access point, access point sebelahnya kosong."], ["N", "Pengguna menumpuk di satu access point. Kami atur supaya terbagi rata."], ["S", "Pengaturan sudah diterapkan. Mohon dipantau hari ini."]],
      [["N", "Kami cek salurannya dulu."], ["C", "Channel bentrok dengan WiFi tetangga, dipindah ke channel 11."], ["S", "Saluran WiFi sudah kami pindah. Silakan dicoba lagi."], ["B", "Masih putus, barusan dua kali dalam 10 menit."], ["N", "Baik, petugas kami datang untuk mengukur sinyal di lokasi."], ["A", "Siap, kami ada di tempat sampai jam 4 sore."], ["C", "Konektor kabel ke access point longgar, sudah di-crimping ulang."], ["S", "Ternyata konektor kabelnya longgar dan sudah diganti. Mohon dicek lagi."]],
    ],
  },
  {
    judul: ["Internet lambat di {lokasi}", "Koneksi lemot sejak siang di {lokasi}"], kategori: "INTERNET_LAMBAT", prioritas: "SEDANG",
    deskripsi: ["Membuka halaman web lama sekali, video tidak bisa diputar.", "Kecepatan jauh di bawah biasanya, hasil speedtest hanya 2 Mbps."],
    obrolan: [
      [["N", "Kami pantau pemakaian bandwidth-nya."], ["C", "Ada satu perangkat mengunduh sangat besar sejak jam 11."], ["T", "Apakah ada komputer yang sedang memperbarui sistem atau mengunduh file besar?"], ["A", "Sepertinya komputer lab sedang diperbarui semua."], ["N", "Kami batasi sementara supaya pengguna lain tidak terganggu."], ["A", "Baik, lebih baik dibatasi saja di jam kerja."], ["S", "Batas pemakaian per perangkat sudah dipasang di jam kerja."]],
      [["T", "Mohon kirim hasil speedtest lewat kabel dan lewat WiFi."], ["A", "Lewat kabel 48 Mbps, lewat WiFi 3 Mbps."], ["N", "Berarti masalahnya di WiFi, bukan di jalur utama. Kami atur ulang access point-nya."], ["S", "Access point sudah dimuat ulang dan salurannya diganti. Silakan dites lagi."], ["A", "Sekarang WiFi sudah 40 Mbps."]],
    ],
  },
  {
    judul: ["Access point {lokasi} mati", "Lampu access point {lokasi} tidak menyala"], kategori: "PERANGKAT_RUSAK", prioritas: "TINGGI",
    deskripsi: ["Lampu access point mati sejak kemarin sore.", "Access point tidak menyala walaupun kabelnya sudah dicabut dan dipasang lagi."],
    obrolan: [
      [["N", "Kami cek port PoE dari sini dulu."], ["C", "Port aktif tapi tidak ada daya terpakai, kemungkinan unitnya rusak."], ["N", "Sepertinya unitnya rusak. Petugas membawa pengganti besok pagi."], ["A", "Bisa sebelum jam 10? Setelah itu ruangannya dipakai."], ["N", "Bisa, petugas tiba sekitar jam 8.30."], ["A", "Baik, kunci ruangan ada di bagian umum."], ["S", "Access point sudah diganti baru dan sudah memancarkan WiFi."]],
      [["T", "Apakah lampu di adaptor atau injector-nya menyala?"], ["A", "Mati juga."], ["N", "Berarti adaptornya yang rusak. Kami kirim pengganti hari ini."], ["S", "Adaptor sudah diganti, access point menyala normal."]],
    ],
  },
  {
    judul: ["Minta tambahan titik LAN di {lokasi}", "Pemasangan titik LAN baru {lokasi}"], kategori: "PERMINTAAN_LAYANAN", prioritas: "RENDAH",
    deskripsi: ["Ada meja kerja baru yang belum punya titik LAN.", "Mohon ditambah titik LAN untuk komputer pelayanan."],
    obrolan: [
      [["T", "Berapa titik yang dibutuhkan, dan berapa jarak ke switch terdekat?"], ["A", "Empat titik, jaraknya kira-kira 25 meter."], ["N", "Kami siapkan kabel dan jadwalkan pemasangan. Apakah hari Kamis bisa?"], ["A", "Kamis ada rapat, bagaimana kalau Jumat pagi?"], ["N", "Jumat pagi bisa. Petugas datang jam 9."], ["C", "Bawa kabel Cat6 100 meter, 4 faceplate, dan tangga."], ["S", "Empat titik LAN sudah terpasang dan sudah dites."]],
      [["N", "Permintaan kami catat. Kami survei lokasi dulu."], ["A", "Silakan, bisa datang kapan saja di jam kerja."], ["C", "Port switch tersisa 3, cukup."], ["S", "Titik LAN sudah terpasang dan bisa langsung dipakai."]],
    ],
  },
  {
    judul: ["Tidak bisa membuka portal akademik dari {lokasi}", "Situs kampus tidak terbuka di {lokasi}"], kategori: "LAINNYA", prioritas: "TINGGI",
    deskripsi: ["Situs lain bisa dibuka, hanya portal kampus yang tidak bisa.", "Muncul tulisan situs tidak dapat dijangkau. Lewat paket data HP bisa."],
    obrolan: [
      [["T", "Mohon kirim tulisan pesan kesalahan yang muncul di browser."], ["A", "Tulisannya DNS_PROBE_FINISHED_NXDOMAIN."], ["C", "Cache DNS lama setelah server portal pindah alamat."], ["N", "Alamat portal baru saja berubah. Kami segarkan pengaturan DNS."], ["S", "DNS sudah diperbarui. Kalau belum bisa, matikan lalu nyalakan WiFi di laptop."]],
      [["N", "Dari sini portalnya bisa dibuka. Kami telusuri jalur dari gedung ini."], ["A", "Di komputer lain di ruangan yang sama juga tidak bisa."], ["C", "IP gedung ini kena blokir firewall portal."], ["N", "Alamat gedung ini terblokir di sisi portal. Kami koordinasi dengan pengelolanya."], ["A", "Baik, mohon segera karena sedang masa pengisian KRS."], ["S", "Blokir sudah dibuka oleh pengelola portal. Mohon dicoba."]],
    ],
  },
  {
    judul: ["Mohon bantuan jaringan untuk acara di {lokasi}", "Permintaan WiFi khusus acara di {lokasi}"], kategori: "PERMINTAAN_LAYANAN", prioritas: "SEDANG",
    deskripsi: ["Akan ada acara dengan siaran langsung, mohon jaringan khusus untuk panitia.", "Ada seminar dengan banyak peserta, mohon disiapkan WiFi tambahan."],
    obrolan: [
      [["T", "Kapan acaranya, dan berapa perkiraan pesertanya?"], ["A", "Rabu depan jam 8 sampai 12, sekitar 150 orang."], ["N", "Kami pasang dua access point tambahan dan satu jalur kabel untuk siaran langsung."], ["A", "Jalur kabelnya mohon dekat meja operator di sisi kiri panggung."], ["C", "Pinjam 2 access point dari gudang, kembalikan setelah acara."], ["N", "Perangkat sudah terpasang, sudah bisa dites hari ini."], ["A", "Sudah kami tes, siaran langsungnya lancar."], ["S", "Acara selesai dan perangkat tambahan sudah kami lepas."]],
    ],
  },
  {
    judul: ["CCTV {lokasi} tidak tampil", "Printer jaringan {lokasi} tidak terdeteksi"], kategori: "LAINNYA", prioritas: "SEDANG",
    deskripsi: ["Perangkat menyala tetapi tidak muncul di jaringan.", "Kemarin masih bisa, hari ini tidak terdeteksi dari komputer mana pun."],
    obrolan: [
      [["N", "Kami cari perangkatnya di jaringan."], ["C", "IP perangkat berubah setelah listrik padam, belum dibuat tetap."], ["T", "Mohon cek alamat IP yang tampil di perangkatnya."], ["A", "Yang tampil 192.168.10.87."], ["N", "Seharusnya .50. Kami buat alamatnya tetap supaya tidak berubah lagi."], ["S", "Sudah dikembalikan ke alamat semula dan dikunci."]],
      [["N", "Apakah kabel LAN-nya masih terpasang dengan benar?"], ["A", "Oh, ternyata kabelnya lepas. Sudah saya pasang lagi."], ["S", "Sudah terlihat lagi dari sini."]],
    ],
  },
  {
    judul: ["WiFi {lokasi} selalu minta password", "Tidak bisa masuk WiFi di {lokasi}"], kategori: "WIFI", prioritas: "SEDANG",
    deskripsi: ["Password sudah benar, tetapi selalu diminta mengisi ulang.", "Beberapa laptop bisa, tetapi HP mahasiswa tidak bisa tersambung."],
    obrolan: [
      [["T", "Apakah terjadi di semua perangkat atau hanya sebagian?"], ["A", "Hanya HP keluaran baru, laptop lama bisa."], ["C", "Mode keamanan campuran bikin perangkat baru gagal. Ubah ke WPA2 saja."], ["N", "Kami ubah mode keamanan WiFi-nya. Koneksi akan terputus sekitar 1 menit."], ["A", "Silakan, sedang tidak ada kelas."], ["S", "Sudah diubah. Hapus dulu WiFi lama di HP, lalu sambungkan lagi."]],
      [["N", "Password WiFi memang diganti minggu lalu. Apakah sudah memakai yang baru?"], ["A", "Belum, kami tidak tahu ada pergantian."], ["N", "Mohon maaf, pemberitahuannya belum sampai. Password baru ada di surat edaran untuk admin area."], ["A", "Sudah ketemu, sekarang bisa."], ["S", "Baik, kami tandai selesai."]],
    ],
  },
  {
    judul: ["Switch {lokasi} berbunyi dan panas", "Switch {lokasi} mati nyala sendiri"], kategori: "PERANGKAT_RUSAK", prioritas: "TINGGI",
    deskripsi: ["Switch terasa panas dan kipasnya berisik, koneksi ikut terputus.", "Switch menyala ulang sendiri beberapa kali sejak pagi."],
    obrolan: [
      [["N", "Mohon jangan dimatikan dulu, kami lihat catatannya."], ["C", "Suhu 78 derajat, kipas mati satu."], ["T", "Apakah ruangannya ber-AC dan raknya tidak tertutup barang?"], ["A", "AC-nya rusak sejak minggu lalu, dan ada kardus di depan rak."], ["N", "Tolong kardusnya dipindah dulu. Petugas membawa switch cadangan."], ["A", "Kardus sudah dipindah. AC sudah kami laporkan ke bagian umum."], ["N", "Koneksi akan terputus sekitar 15 menit saat penggantian."], ["A", "Silakan, sudah kami umumkan."], ["S", "Switch sudah diganti dan suhunya normal."]],
      [["N", "Kami siapkan pengganti."], ["C", "Adaptor switch lemah, tegangan turun di bawah 10V."], ["S", "Yang bermasalah ternyata adaptornya. Sudah diganti."], ["B", "Tadi sempat mati lagi satu kali."], ["N", "Kali ini kami ganti unit switch-nya sekalian."], ["A", "Baik, terima kasih."], ["S", "Unit switch sudah diganti. Kami pantau dari sini juga."]],
    ],
  },
];

const TERIMA_KASIH = ["Sudah normal, terima kasih.", "Sudah bisa, terima kasih banyak.", "Oke, sudah lancar lagi. Terima kasih.", "Sudah dicek, aman. Terima kasih atas bantuannya."];

/** Angka acak dengan benih tetap, supaya isinya selalu sama tiap kali dibuat. */
function pengacak(benih: number) {
  const angka = () => {
    benih = (benih + 0x6d2b79f5) | 0;
    let t = Math.imul(benih ^ (benih >>> 15), 1 | benih);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  return { angka, antara: (a: number, b: number) => a + angka() * (b - a), pilih: <T>(isi: readonly T[]) => isi[Math.floor(angka() * isi.length)] };
}

export type TiketRiwayat = {
  kode: Kode;
  tiket: Omit<Prisma.TicketCreateManyInput, "nomor" | "areaId"> & { dibuat: Date };
  logs: Omit<Prisma.TicketLogCreateManyInput, "ticketId">[];
  pesan: Omit<Prisma.MessageCreateManyInput, "ticketId">[];
};

/** Tiket yang sudah ditutup selama setahun ke belakang, urut dari yang paling lama. */
export function susunRiwayat(sekarang: number, noc: number, akunArea: Record<Kode, number>, petugas: { id: number; nama: string }[], tanda: string): TiketRiwayat[] {
  const { angka, antara, pilih } = pengacak(2026);
  const waktuTiket = Array.from({ length: JUMLAH }, (_, i) => {
    // Tersebar merata dari 365 sampai 5 hari lalu, pada jam 07.00 sampai 18.00 WITA.
    const hari = Math.floor((sekarang - (365 - ((i + angka()) / JUMLAH) * 359) * HARI + 8 * 60 * MENIT) / HARI);
    return hari * HARI + antara(7, 18) * 60 * MENIT - 8 * 60 * MENIT;
  }).sort((a, b) => a - b);

  return waktuTiket.map((mulai) => {
    const undian = angka();
    const kode: Kode = undian < 0.45 ? "UNMUL" : undian < 0.75 ? "ITK" : "POLITANI";
    const area = akunArea[kode];
    const s = pilih(SKENARIO);
    const lokasi = pilih(LOKASI[kode]);
    const p = pilih(petugas);
    let jam = mulai;
    const maju = (dari: number, sampai: number) => new Date((jam += antara(dari, sampai) * MENIT));

    const dibuat = new Date(mulai);
    const logs: TiketRiwayat["logs"] = [{ userId: area, aksi: "DIBUAT", nilaiBaru: "BARU", dibuat }];
    const pesan: TiketRiwayat["pesan"] = [];
    let status: StatusTiket = "BARU";
    let diselesaikan: Date | undefined;
    const pindah = (ke: StatusTiket, userId: number | null, kapan: Date) => {
      logs.push({ userId, aksi: "STATUS", nilaiLama: status, nilaiBaru: ke, dibuat: kapan });
      status = ke;
      if (ke === "SELESAI") diselesaikan = kapan;
    };
    const tulis = (dari: "A" | "N" | "C", isi: string, kapan: Date) =>
      pesan.push({ userId: dari === "A" ? area : noc, petugasId: dari === "A" ? null : p.id, isi, internal: dari === "C", dibuat: kapan });

    if (s.prioritas !== "SEDANG")
      logs.push({ userId: noc, aksi: "PRIORITAS", nilaiLama: "SEDANG", nilaiBaru: s.prioritas, dibuat: maju(2, 15) });
    const diambil = maju(2, 45);
    logs.push({ userId: noc, aksi: "PETUGAS", nilaiBaru: p.nama, dibuat: diambil });
    pindah("DIPROSES", noc, diambil);

    for (const [jenis, isi] of pilih(s.obrolan)) {
      const kapan = jenis === "S" ? maju(30, 360) : jenis === "B" ? maju(20, 240) : maju(3, 75);
      // Balasan area setelah tiket Selesai tidak mengubah status, sama seperti di website.
      if (jenis === "A" || jenis === "B") {
        tulis("A", isi, kapan);
        if (jenis === "B" || (status as StatusTiket) === "MENUNGGU_CUSTOMER") pindah("DIPROSES", area, kapan);
      } else {
        tulis(jenis === "C" ? "C" : "N", isi, kapan);
        if (jenis === "T") pindah("MENUNGGU_CUSTOMER", noc, kapan);
        if (jenis === "S") pindah("SELESAI", noc, kapan);
      }
    }

    let ditutup: Date;
    if (sekarang - mulai > 9 * HARI && angka() < 0.2) {
      // Tanpa tanggapan area, ditutup otomatis 3 hari setelah selesai atau setelah balasan area terakhir.
      ditutup = new Date(jam + 3 * HARI + antara(1, 60) * MENIT);
      pindah("DITUTUP", null, ditutup);
    } else {
      if (angka() < 0.8) tulis("A", pilih(TERIMA_KASIH), maju(10, 300));
      ditutup = maju(1, 30);
      pindah("DITUTUP", area, ditutup);
    }
    return {
      kode, logs, pesan,
      tiket: {
        judul: pilih(s.judul).replace("{lokasi}", lokasi).replace(/^./, (h) => h.toUpperCase()),
        deskripsi: `${pilih(s.deskripsi)}\n\n${tanda}`,
        kategori: s.kategori, prioritas: s.prioritas, lokasi, status: "DITUTUP", petugasId: p.id,
        dibuat, diselesaikan, ditutup, diperbarui: ditutup,
      },
    };
  });
}
