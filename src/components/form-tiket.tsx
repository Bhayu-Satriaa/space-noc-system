"use client";

import { useRouter } from "next/navigation";
import { MAKS_JUDUL, MAKS_LOKASI, MAKS_TEKS } from "@/lib/batas";
import { LABEL_KATEGORI } from "@/lib/label";
import { useKirim } from "./kirim";
import { PilihFoto, useFoto } from "./pilih-foto";

export function FormTiket() {
  const router = useRouter();
  const { kirim, mengirim, kesalahan } = useKirim();
  const { foto, setFoto, lampirkan } = useFoto();
  return (
    <form
      method="post"
      className="max-w-xl space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        lampirkan(data);
        const tiket = await kirim("/api/tickets", data);
        if (tiket) router.replace(`/tiket/${tiket.nomor}`);
      }}
    >
      <label className="block font-medium">
        Judul
        <input name="judul" className="kolom" required maxLength={MAKS_JUDUL} placeholder="Contoh: Internet mati di Gedung A" />
      </label>
      <label className="block font-medium">
        Kategori
        <select name="kategori" className="kolom" required defaultValue="">
          <option value="" disabled>Pilih kategori</option>
          {Object.entries(LABEL_KATEGORI).map(([nilai, label]) => (
            <option key={nilai} value={nilai}>{label}</option>
          ))}
        </select>
      </label>
      <label className="block font-medium">
        Lokasi
        <input name="lokasi" className="kolom" required maxLength={MAKS_LOKASI} placeholder="Gedung, lantai, atau ruangan" />
      </label>
      <label className="block font-medium">
        Deskripsi
        <textarea name="deskripsi" className="kolom py-2" rows={6} required maxLength={MAKS_TEKS} placeholder="Apa yang terjadi, dan sejak kapan?" />
      </label>
      <PilihFoto foto={foto} setFoto={setFoto} />
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
      <button className="tombol w-full sm:w-auto" disabled={mengirim}>{mengirim ? "Mengirim…" : "Kirim tiket"}</button>
    </form>
  );
}
