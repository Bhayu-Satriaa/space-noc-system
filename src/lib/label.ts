import type { Kategori, Prioritas, StatusTiket } from "@/generated/prisma/enums";

export const LABEL_STATUS: Record<StatusTiket, string> = {
  BARU: "Baru",
  DIPROSES: "Diproses",
  MENUNGGU_CUSTOMER: "Menunggu Customer",
  SELESAI: "Selesai",
  DITUTUP: "Ditutup",
};

export const LABEL_KATEGORI: Record<Kategori, string> = {
  INTERNET_MATI: "Internet mati",
  INTERNET_LAMBAT: "Internet lambat",
  WIFI: "WiFi",
  PERANGKAT_RUSAK: "Perangkat rusak",
  PERMINTAAN_LAYANAN: "Permintaan layanan",
  LAINNYA: "Lainnya",
};

export const LABEL_PRIORITAS: Record<Prioritas, string> = {
  RENDAH: "Rendah",
  SEDANG: "Sedang",
  TINGGI: "Tinggi",
  KRITIS: "Kritis",
};

const format = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Makassar",
});

export const waktuWita = (waktu: Date) => `${format.format(waktu)} WITA`;

const formatTanggal = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Makassar" });
const formatJam = new Intl.DateTimeFormat("id-ID", { timeStyle: "short", timeZone: "Asia/Makassar" });

export const tanggalWita = (waktu: Date) => formatTanggal.format(waktu);
export const jamWita = (waktu: Date) => `${formatJam.format(waktu)} WITA`;

/** "12 mnt lalu". Lebih dari 30 hari ditulis sebagai tanggal. */
export function usia(waktu: Date, sekarang: number) {
  const menit = Math.floor((sekarang - waktu.getTime()) / 60_000);
  if (menit < 1) return "Baru saja";
  if (menit < 60) return `${menit} mnt lalu`;
  if (menit < 24 * 60) return `${Math.floor(menit / 60)} jam lalu`;
  if (menit < 30 * 24 * 60) return `${Math.floor(menit / 1440)} hari lalu`;
  return formatTanggal.format(waktu);
}
