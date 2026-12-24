import { db } from "./db";
import { IsianSalah } from "./isian";
import { hashPassword } from "./password";

const unikBentrok = (e: unknown) => (e as { code?: string } | null)?.code === "P2002";

export type IsianArea = { nama: string; kota: string; namaPic: string | null; waPic: string | null };

/** Membuat area beserta akunnya. Username sama dengan kode, dalam huruf kecil. */
export async function buatArea(kode: string, isian: IsianArea, password: string) {
  const passwordHash = await hashPassword(password);
  try {
    return await db.area.create({
      data: { ...isian, kode, user: { create: { username: kode.toLowerCase(), passwordHash, peran: "AREA" } } },
      select: { id: true },
    });
  } catch (e) {
    if (unikBentrok(e)) throw new IsianSalah(`Kode ${kode} sudah dipakai.`, 409);
    throw e;
  }
}

/** Kode tidak bisa diubah karena menjadi bagian nomor tiket. */
export async function ubahArea(id: number, isian: IsianArea & { aktif: boolean }) {
  const { count } = await db.area.updateMany({ where: { id }, data: isian });
  if (count === 0) throw new IsianSalah("Area tidak ditemukan.", 404);
}

export async function buatPetugas(nama: string) {
  if (await db.petugas.findFirst({ where: { nama: { equals: nama, mode: "insensitive" } } }))
    throw new IsianSalah(`Petugas bernama ${nama} sudah ada.`, 409);
  return db.petugas.create({ data: { nama }, select: { id: true } });
}

export async function ubahPetugas(id: number, aktif: boolean) {
  const { count } = await db.petugas.updateMany({ where: { id }, data: { aktif } });
  if (count === 0) throw new IsianSalah("Petugas tidak ditemukan.", 404);
}
