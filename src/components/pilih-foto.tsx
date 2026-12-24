"use client";

import { useState } from "react";
import { MAKS_FOTO, MAKS_UKURAN_FOTO } from "@/lib/batas";

export type Foto = { file: File; url: string };

const SISI_MAKS = 2048;
const PERLU_DIKECILKAN = 1024 * 1024;

/** Foto dari HP sering lebih dari 5 MB, jadi dikecilkan dulu sebelum dikirim. */
async function kecilkan(file: File): Promise<File> {
  if (file.size <= PERLU_DIKECILKAN) return file;
  try {
    const gambar = await createImageBitmap(file);
    const skala = Math.min(1, SISI_MAKS / Math.max(gambar.width, gambar.height));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.round(gambar.width * skala);
    kanvas.height = Math.round(gambar.height * skala);
    const ctx = kanvas.getContext("2d")!;
    // JPEG tidak mengenal transparan; tanpa ini latarnya menjadi hitam.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, kanvas.width, kanvas.height);
    ctx.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    gambar.close();
    const blob = await new Promise<Blob | null>((r) => kanvas.toBlob(r, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function useFoto() {
  const [foto, setFoto] = useState<Foto[]>([]);
  return {
    foto,
    setFoto,
    lampirkan: (data: FormData) => foto.forEach((f) => data.append("foto", f.file)),
    kosongkan: () => {
      foto.forEach((f) => URL.revokeObjectURL(f.url));
      setFoto([]);
    },
  };
}

export function PilihFoto({ foto, setFoto }: Pick<ReturnType<typeof useFoto>, "foto" | "setFoto">) {
  const [memproses, setMemproses] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);

  async function tambah(pilihan: File[]) {
    setMemproses(true);
    setPesan(null);
    const sisa = MAKS_FOTO - foto.length;
    const baru: Foto[] = [];
    // Satu per satu supaya memori HP tidak penuh.
    for (const asli of pilihan.slice(0, sisa)) {
      const file = await kecilkan(asli);
      if (file.size > MAKS_UKURAN_FOTO) setPesan(`${asli.name} lebih dari 5 MB dan tidak ditambahkan.`);
      else baru.push({ file, url: URL.createObjectURL(file) });
    }
    if (pilihan.length > sisa) setPesan(`Maksimal ${MAKS_FOTO} foto. Sisanya tidak ditambahkan.`);
    setFoto((lama) => [...lama, ...baru]);
    setMemproses(false);
  }

  return (
    <div>
      <label className="block font-medium">
        Foto <span className="font-normal text-redup">(opsional, maksimal {MAKS_FOTO})</span>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          disabled={memproses || foto.length >= MAKS_FOTO}
          className="mt-1 block w-full rounded-md border border-dashed border-[#83959c] bg-white p-2 text-base file:mr-3 file:min-h-9 file:cursor-pointer file:rounded file:border-0 file:bg-dasar file:px-3 file:font-semibold"
          onChange={(e) => {
            const pilihan = [...(e.target.files ?? [])];
            e.target.value = "";
            void tambah(pilihan);
          }}
        />
      </label>
      {memproses && <p role="status" className="mt-2 text-redup">Menyiapkan foto…</p>}
      {pesan && <p role="alert" className="mt-2 text-bahaya">{pesan}</p>}
      {foto.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-3">
          {foto.map((f, i) => (
            <li key={f.url} className="w-24">
              <img src={f.url} alt={`Foto ${i + 1}: ${f.file.name}`} className="h-24 w-24 rounded-md border border-garis object-cover" />
              <button
                type="button"
                className="min-h-11 w-full cursor-pointer text-sm font-medium text-bahaya hover:underline"
                aria-label={`Hapus foto ${i + 1}`}
                onClick={() => {
                  URL.revokeObjectURL(f.url);
                  setPesan(null);
                  setFoto((lama) => lama.filter((x) => x !== f));
                }}
              >
                Hapus
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
