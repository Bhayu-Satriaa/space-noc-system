/** Data contoh untuk mencoba website di laptop.
 *  Isi:   npm run data:contoh
 *  Hapus: npm run data:contoh -- hapus */
import "dotenv/config";
import { unlink } from "node:fs/promises";
import { basename, resolve } from "node:path";
import type { Kategori, Prioritas, Prisma, StatusTiket } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { kirimSinyal } from "@/lib/sinyal";
import { periodeWita } from "@/lib/tiket";
import { KODE, susunRiwayat, type Kode, type TiketRiwayat } from "./riwayat-contoh";

// Penanda ini juga dipakai saat menghapus, jadi tiket asli tidak ikut terhapus.
const TANDA = "(Data contoh)";
const PETUGAS = ["Rian (contoh)", "Dewi (contoh)", "Andi (contoh)"];
const MENIT = 60_000;

/** Pengirim: A = area, N = NOC, C = catatan internal NOC. */
type Pesan = [pengirim: "A" | "N" | "C", isi: string];
type Contoh = {
  area: Kode;
  judul: string;
  kategori: Kategori;
  lokasi: string;
  deskripsi: string;
  prioritas?: Prioritas;
  status: StatusTiket;
  /** Berapa menit yang lalu tiket dibuat. */
  menit: number;
  petugas?: number;
  pesan?: Pesan[];
};

const JAM = 60;
const HARI = 24 * JAM;

/** Tiket beberapa hari terakhir, dengan semua status. */
const TERBARU: Contoh[] = [
  { area: "UNMUL", judul: "Rektorat tidak bisa akses internet", kategori: "INTERNET_MATI", lokasi: "Rektorat lantai 1", prioritas: "KRITIS", status: "BARU", menit: 6, deskripsi: "Semua komputer di lantai 1 tidak bisa internet sejak 10 menit lalu. Lampu di switch mati semua." },
  { area: "ITK", judul: "Access point aula tidak menyala", kategori: "PERANGKAT_RUSAK", lokasi: "Aula utama", status: "BARU", menit: 25, deskripsi: "Lampu access point mati. Adaptor sudah dicabut dan dipasang lagi, tetap tidak menyala." },
  { area: "UNMUL", judul: "Koneksi lambat saat ujian daring", kategori: "INTERNET_LAMBAT", lokasi: "Perpustakaan pusat", prioritas: "TINGGI", status: "BARU", menit: 50, deskripsi: "Ada sekitar 80 mahasiswa ujian daring, halaman ujian lama terbuka." },
  { area: "POLITANI", judul: "Mohon tambahan titik LAN ruang dosen", kategori: "PERMINTAAN_LAYANAN", lokasi: "Gedung kehutanan lantai 2", prioritas: "RENDAH", status: "BARU", menit: 3 * JAM, deskripsi: "Ada 4 meja baru yang belum punya titik LAN." },
  { area: "UNMUL", judul: "WiFi lantai 2 Fakultas Teknik sering putus", kategori: "WIFI", lokasi: "Gedung FT lantai 2", prioritas: "TINGGI", status: "DIPROSES", menit: 5 * JAM, petugas: 0, deskripsi: "WiFi putus tiap sekitar 10 menit, lalu tersambung lagi sendiri.", pesan: [["N", "Kami cek dulu access point di lantai 2."], ["C", "Kemungkinan power injector lemah, siapkan cadangan."], ["A", "Baik. Paling sering putus di ruang 204."]] },
  { area: "POLITANI", judul: "Switch ruang server mati", kategori: "PERANGKAT_RUSAK", lokasi: "Ruang server", prioritas: "KRITIS", status: "DIPROSES", menit: 7 * JAM, petugas: 1, deskripsi: "Switch mati setelah listrik padam. Beberapa gedung ikut tidak terhubung.", pesan: [["N", "Petugas menuju lokasi dengan switch pengganti."], ["A", "Kunci ruang server ada di pos satpam."]] },
  { area: "ITK", judul: "Tidak bisa membuka portal akademik", kategori: "LAINNYA", lokasi: "Laboratorium komputer 1", status: "DIPROSES", menit: 9 * JAM, petugas: 2, deskripsi: "Situs lain bisa dibuka, hanya portal akademik yang tidak bisa." },
  { area: "ITK", judul: "Tambah titik WiFi di ruang seminar", kategori: "PERMINTAAN_LAYANAN", lokasi: "Gedung A lantai 3", status: "MENUNGGU_CUSTOMER", menit: 1 * HARI, petugas: 1, deskripsi: "Sinyal di ruang seminar lemah, mohon ditambah satu access point.", pesan: [["N", "Berapa kapasitas ruangannya, dan apakah sudah ada titik LAN di dalam?"]] },
  { area: "UNMUL", judul: "Kabel fiber ke Gedung C tertarik alat berat", kategori: "INTERNET_MATI", lokasi: "Gedung C", prioritas: "TINGGI", status: "MENUNGGU_CUSTOMER", menit: 1.2 * HARI, petugas: 0, deskripsi: "Ada galian di depan gedung, kabel terlihat menggantung.", pesan: [["N", "Mohon izin akses ke area galian supaya tim bisa menyambung kabel."], ["C", "Perlu splicer dan kabel sekitar 50 meter."]] },
  { area: "POLITANI", judul: "Speed turun setiap sore", kategori: "INTERNET_LAMBAT", lokasi: "Gedung administrasi", status: "SELESAI", menit: 1.5 * HARI, petugas: 0, deskripsi: "Mulai jam 3 sore internet terasa lambat sampai malam.", pesan: [["N", "Pembagian bandwidth sudah kami sesuaikan. Mohon dicek sore ini."]] },
  { area: "UNMUL", judul: "WiFi asrama meminta password terus", kategori: "WIFI", lokasi: "Asrama putra", status: "SELESAI", menit: 1.7 * HARI, petugas: 2, deskripsi: "Password sudah benar, tetapi selalu diminta mengisi ulang.", pesan: [["N", "Pengaturan access point sudah diperbaiki. Silakan dicoba lagi."]] },
  { area: "ITK", judul: "Laporan ganda, access point aula", kategori: "WIFI", lokasi: "Aula utama", status: "DITUTUP", menit: 2 * HARI, deskripsi: "Access point aula mati.", pesan: [["N", "Laporan ini sama dengan tiket sebelumnya, jadi kami tutup."]] },
];

/** Hanya untuk database di laptop, supaya server sungguhan tidak terisi data palsu. */
function pastikanLokal() {
  const { hostname } = new URL(process.env.DATABASE_URL ?? "");
  if (process.env.NODE_ENV === "production" || !["localhost", "127.0.0.1"].includes(hostname))
    throw new Error("Data contoh hanya boleh dipakai di database laptop.");
}

function susun(c: Contoh, noc: number, area: number, petugas: { id: number; nama: string }[], sekarang: number) {
  const dibuat = new Date(sekarang - c.menit * MENIT);
  const p = c.petugas === undefined ? undefined : petugas[c.petugas];
  const pesan = c.pesan ?? [];
  // Kejadian disebar merata antara tiket dibuat dan sekarang, paling lama 2 jam per langkah.
  const jeda = Math.min((c.menit * MENIT) / (pesan.length + 6), 2 * JAM * MENIT);
  let langkah = 0;
  const waktu = () => new Date(dibuat.getTime() + ++langkah * jeda);

  const logs: Prisma.TicketLogUncheckedCreateWithoutTicketInput[] = [{ userId: area, aksi: "DIBUAT", nilaiBaru: "BARU", dibuat }];
  const messages: Prisma.MessageUncheckedCreateWithoutTicketInput[] = [];
  const notifications: Prisma.NotificationUncheckedCreateWithoutTicketInput[] = [];
  // Yang belum dibaca hanya tiket baru, supaya lonceng tidak langsung penuh.
  const kabari = (userId: number, jenis: "TIKET_BARU" | "BALASAN" | "STATUS_BERUBAH", kapan: Date) =>
    notifications.push({ userId, jenis, dibuat: kapan, dibaca: c.status !== "BARU" });
  let status: StatusTiket = "BARU";
  const pindah = (ke: StatusTiket, oleh: number) => {
    const dibuat = waktu();
    logs.push({ userId: oleh, aksi: "STATUS", nilaiLama: status, nilaiBaru: ke, dibuat });
    if (oleh === noc) kabari(area, "STATUS_BERUBAH", dibuat);
    status = ke;
    return dibuat;
  };

  kabari(noc, "TIKET_BARU", dibuat);
  if (c.prioritas && c.prioritas !== "SEDANG")
    logs.push({ userId: noc, aksi: "PRIORITAS", nilaiLama: "SEDANG", nilaiBaru: c.prioritas, dibuat: waktu() });
  if (p) {
    logs.push({ userId: noc, aksi: "PETUGAS", nilaiBaru: p.nama, dibuat: waktu() });
    pindah("DIPROSES", noc);
  }
  for (const [pengirim, isi] of pesan) {
    const dibuat = waktu();
    const dariArea = pengirim === "A";
    messages.push({ userId: dariArea ? area : noc, petugasId: dariArea ? undefined : p?.id, isi, internal: pengirim === "C", dibuat });
    if (pengirim !== "C") kabari(dariArea ? noc : area, "BALASAN", dibuat);
  }
  if (c.status === "MENUNGGU_CUSTOMER") pindah("MENUNGGU_CUSTOMER", noc);
  const diselesaikan = p && (c.status === "SELESAI" || c.status === "DITUTUP") ? pindah("SELESAI", noc) : undefined;
  const ditutup = c.status === "DITUTUP" ? pindah("DITUTUP", p ? area : noc) : undefined;

  return {
    judul: c.judul, kategori: c.kategori, lokasi: c.lokasi, deskripsi: `${c.deskripsi}\n\n${TANDA}`,
    prioritas: c.prioritas, status: c.status, petugasId: p?.id, dibuat, diselesaikan, ditutup,
    logs: { create: logs }, messages: { create: messages }, notifications: { create: notifications },
  };
}

type Tx = Prisma.TransactionClient;

/** Memesan n nomor berurutan untuk satu area dan bulan. Mengembalikan nomor pertama. */
async function pesanNomor(tx: Tx, areaId: number, periode: string, n: number) {
  const { nomorTerakhir } = await tx.ticketCounter.upsert({
    where: { areaId_periode: { areaId, periode } },
    create: { areaId, periode, nomorTerakhir: n },
    update: { nomorTerakhir: { increment: n } },
  });
  return nomorTerakhir - n + 1;
}
const nomorTiket = (kode: string, periode: string, urut: number) => `${kode}-${periode}-${String(urut).padStart(4, "0")}`;

async function simpanRiwayat(tx: Tx, riwayat: TiketRiwayat[], areaId: Record<Kode, number>) {
  const kunci = (r: TiketRiwayat) => `${r.kode}-${periodeWita(r.tiket.dibuat)}`;
  const urut = new Map<string, number>();
  for (const [k, isi] of Object.entries(Object.groupBy(riwayat, kunci))) {
    const [kode, periode] = k.split("-") as [Kode, string];
    urut.set(k, await pesanNomor(tx, areaId[kode], periode, isi!.length));
  }
  const bernomor = riwayat.map((r) => {
    const n = urut.get(kunci(r))!;
    urut.set(kunci(r), n + 1);
    return { ...r, nomor: nomorTiket(r.kode, periodeWita(r.tiket.dibuat), n) };
  });
  const dibuat = await tx.ticket.createManyAndReturn({
    data: bernomor.map((r) => ({ ...r.tiket, nomor: r.nomor, areaId: areaId[r.kode] })),
    select: { id: true, nomor: true },
  });
  const id = new Map(dibuat.map((t) => [t.nomor, t.id]));
  const dengan = <T,>(ambil: (r: TiketRiwayat) => T[]) => bernomor.flatMap((r) => ambil(r).map((x) => ({ ...x, ticketId: id.get(r.nomor)! })));
  await tx.ticketLog.createMany({ data: dengan((r) => r.logs) });
  await tx.message.createMany({ data: dengan((r) => r.pesan) });
}

/** Hanya menambah bagian yang belum ada. Data yang sudah ada tidak diubah. */
async function isi() {
  const sekarang = Date.now();
  const contoh = { deskripsi: { endsWith: TANDA } };
  const adaRiwayat = await db.ticket.count({ where: { ...contoh, dibuat: { lt: new Date(sekarang - 60 * HARI * MENIT) } } });
  const adaTerbaru = await db.ticket.count({ where: { ...contoh, judul: { in: TERBARU.map((c) => c.judul) } } });
  if (adaRiwayat && adaTerbaru) return console.log("Data contoh sudah ada. Hapus dulu dengan: npm run data:contoh -- hapus");

  await db.$transaction(async (tx) => {
    const noc = await tx.user.findFirstOrThrow({ where: { peran: "NOC" } });
    const area = await tx.area.findMany({ where: { kode: { in: [...KODE] } }, include: { user: true } });
    const akun = {} as Record<Kode, number>;
    const areaId = {} as Record<Kode, number>;
    for (const kode of KODE) {
      const a = area.find((x) => x.kode === kode);
      if (!a?.user) throw new Error(`Area ${kode} belum ada. Jalankan: npm run db:seed`);
      akun[kode] = a.user.id;
      areaId[kode] = a.id;
    }
    const petugas: { id: number; nama: string }[] = [];
    for (const nama of PETUGAS)
      petugas.push((await tx.petugas.findFirst({ where: { nama } })) ?? (await tx.petugas.create({ data: { nama } })));

    if (!adaRiwayat) {
      const riwayat = susunRiwayat(sekarang, noc.id, akun, petugas, TANDA);
      await simpanRiwayat(tx, riwayat, areaId);
      console.log(`Riwayat setahun: ${riwayat.length} tiket, ${riwayat.reduce((n, r) => n + r.pesan.length, 0)} balasan.`);
    }
    if (!adaTerbaru) {
      for (const c of TERBARU.toSorted((a, b) => b.menit - a.menit)) {
        const tiket = susun(c, noc.id, akun[c.area], petugas, sekarang);
        const periode = periodeWita(tiket.dibuat);
        const nomor = nomorTiket(c.area, periode, await pesanNomor(tx, areaId[c.area], periode, 1));
        await tx.ticket.create({ data: { ...tiket, areaId: areaId[c.area], nomor } });
      }
      console.log(`Tiket terbaru: ${TERBARU.length} tiket.`);
    }
    for (const kode of KODE) await kirimSinyal(tx, { jenis: "tiket", areaId: areaId[kode] });
  }, { timeout: 60_000 });
}

async function hapus() {
  const milikContoh = { deskripsi: { endsWith: TANDA } };
  const foto = await db.attachment.findMany({ where: { ticket: milikContoh }, select: { path: true } });
  const { count } = await db.$transaction(async (tx) => {
    const hasil = await tx.ticket.deleteMany({ where: milikContoh });
    // Petugas contoh yang sempat dipakai di tiket lain tetap disimpan.
    await tx.petugas.deleteMany({ where: { nama: { in: PETUGAS }, tickets: { none: {} }, messages: { none: {} } } });
    for (const a of await tx.area.findMany({ select: { id: true } })) await kirimSinyal(tx, { jenis: "tiket", areaId: a.id });
    return hasil;
  });
  for (const { path } of foto) await unlink(resolve(process.env.UPLOAD_DIR || "uploads", basename(path))).catch(() => console.warn(`Foto ${path} tidak ditemukan.`));
  console.log(`${count} tiket contoh dihapus. Tiket lain tidak diubah.`);
}

try {
  pastikanLokal();
  await (process.argv[2] === "hapus" ? hapus() : isi());
} finally {
  await db.$disconnect();
}
