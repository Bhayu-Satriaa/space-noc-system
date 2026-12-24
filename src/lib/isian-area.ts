import { IsianSalah, barisOpsional, barisWajib } from "./isian";

export function isianArea(isi: Record<string, unknown>) {
  const waPic = barisOpsional(isi.waPic, "Nomor WA", 20);
  if (waPic && !/^\+?[\d\s-]{8,}$/.test(waPic)) throw new IsianSalah("Nomor WA hanya boleh berisi angka, minimal 8.");
  return {
    nama: barisWajib(isi.nama, "Nama area", 150),
    kota: barisWajib(isi.kota, "Kota", 100),
    namaPic: barisOpsional(isi.namaPic, "Nama PIC", 100),
    waPic,
  };
}
