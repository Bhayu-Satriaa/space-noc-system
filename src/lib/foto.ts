import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { MAKS_FOTO, MAKS_UKURAN_FOTO } from "./batas";
import { IsianSalah } from "./isian";

const folder = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "uploads");

/** Jenis ditentukan dari isi file, bukan dari nama atau tipe yang dikirim browser. */
function kenali(b: Buffer): { tipe: string; ekstensi: string } | null {
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { tipe: "image/jpeg", ekstensi: "jpg" };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { tipe: "image/png", ekstensi: "png" };
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP")
    return { tipe: "image/webp", ekstensi: "webp" };
  return null;
}

export type FotoSiap = { namaFile: string; path: string; tipe: string; ukuran: number; isi: Buffer };

export async function bacaFoto(form: FormData): Promise<FotoSiap[]> {
  // Input file yang kosong tetap dikirim browser sebagai file tanpa nama berukuran 0.
  const file = form
    .getAll("foto")
    .filter((f): f is File => typeof f !== "string" && !(f.size === 0 && f.name === ""));
  if (file.length > MAKS_FOTO) throw new IsianSalah(`Maksimal ${MAKS_FOTO} foto.`);
  return Promise.all(
    file.map(async (f) => {
      if (f.size > MAKS_UKURAN_FOTO) throw new IsianSalah("Ukuran tiap foto maksimal 5 MB.");
      const isi = Buffer.from(await f.arrayBuffer());
      const jenis = kenali(isi);
      if (!jenis) throw new IsianSalah("Foto harus berformat JPG, PNG, atau WebP.");
      return {
        namaFile: f.name.replace(/[\x00-\x1f\x7f]/g, "").slice(0, 200) || "foto",
        path: `${randomUUID()}.${jenis.ekstensi}`,
        tipe: jenis.tipe,
        ukuran: isi.length,
        isi,
      };
    }),
  );
}

/** Menulis foto lebih dulu, lalu menjalankan simpan(). Jika gagal, file dihapus lagi. */
export async function denganFoto<T>(foto: FotoSiap[], simpan: () => Promise<T>): Promise<T> {
  const tujuan = foto.map((f) => path.join(folder(), f.path));
  try {
    if (foto.length > 0) await mkdir(folder(), { recursive: true });
    const hasil = await Promise.allSettled(foto.map((f, i) => writeFile(tujuan[i], f.isi, { flag: "wx" })));
    for (const h of hasil) if (h.status === "rejected") throw h.reason;
    return await simpan();
  } catch (e) {
    await Promise.allSettled(tujuan.map((t) => rm(t, { force: true })));
    throw e;
  }
}

export const isiFoto = (namaDiDisk: string) => readFile(path.join(folder(), path.basename(namaDiDisk)));
