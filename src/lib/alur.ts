import type { StatusTiket } from "@/generated/prisma/enums";

export const HARI_TUTUP_OTOMATIS = 3;

/** Perpindahan status oleh NOC. Baru -> Diproses hanya lewat aksi "ambil". */
export const LANJUTAN_NOC: Record<StatusTiket, StatusTiket[]> = {
  BARU: [],
  DIPROSES: ["MENUNGGU_CUSTOMER", "SELESAI"],
  MENUNGGU_CUSTOMER: ["DIPROSES"],
  SELESAI: ["DIPROSES"],
  DITUTUP: [],
};
