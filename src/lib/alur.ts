import type { Peran, StatusTiket } from "@/generated/prisma/enums";

/** Isi tab "Aktif". Tiket selesai masih perlu dikonfirmasi oleh area, jadi untuk area tetap aktif. */
export const STATUS_AKTIF: Record<Peran, StatusTiket[]> = {
  NOC: ["BARU", "DIPROSES", "MENUNGGU_CUSTOMER"],
  AREA: ["BARU", "DIPROSES", "MENUNGGU_CUSTOMER", "SELESAI"],
};

export const HARI_TUTUP_OTOMATIS = 3;

/** Perpindahan status oleh NOC. Baru -> Diproses hanya lewat aksi "ambil". */
export const LANJUTAN_NOC: Record<StatusTiket, StatusTiket[]> = {
  BARU: ["DITUTUP"],
  DIPROSES: ["MENUNGGU_CUSTOMER", "SELESAI", "DITUTUP"],
  MENUNGGU_CUSTOMER: ["DIPROSES", "DITUTUP"],
  SELESAI: ["DIPROSES", "DITUTUP"],
  DITUTUP: [],
};
