import { Prioritas, StatusTiket } from "@/generated/prisma/enums";
import type { FilterTiket } from "./tiket";

export type Parameter = Record<string, string | string[] | undefined>;

/** Membaca filter dari URL. Nilai yang tidak dikenal diabaikan. */
export function bacaFilter(p: Parameter): FilterTiket {
  const teks = (nama: string) => (typeof p[nama] === "string" ? (p[nama] as string) : "");
  const angka = (nama: string) => (/^[1-9]\d{0,6}$/.test(teks(nama)) ? Number(teks(nama)) : undefined);
  const status = teks("status");
  const cari = teks("cari").replaceAll("\0", "").trim().slice(0, 150) || undefined;
  const prioritas = teks("prioritas");
  return {
    areaId: angka("area"),
    status: Object.hasOwn(StatusTiket, status) ? (status as StatusTiket) : undefined,
    prioritas: Object.hasOwn(Prioritas, prioritas) ? (prioritas as Prioritas) : undefined,
    petugasId: angka("petugas"),
    // Pencarian tanpa status mencakup semua tiket, supaya tiket lama tetap ditemukan.
    aktif: status === "AKTIF" || (status !== "SEMUA" && !Object.hasOwn(StatusTiket, status) && !cari),
    cari,
    halaman: angka("halaman"),
  };
}
