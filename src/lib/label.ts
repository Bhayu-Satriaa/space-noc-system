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
