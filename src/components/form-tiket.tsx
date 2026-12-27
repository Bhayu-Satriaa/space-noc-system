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
      className="panel min-w-0 space-y-5 p-4 lg:p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        lampirkan(data);
        const tiket = await kirim("/api/tickets", data);
        if (tiket) router.replace(`/tiket/${tiket.nomor}`);
      }}
    >
      <label className="label">
        Judul
        <input name="judul" className="kolom" required maxLength={MAKS_JUDUL} placeholder="Contoh: Internet mati di Gedung A" />
      </label>
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
      <label className="label">
        Kategori
        <select name="kategori" className="kolom" required defaultValue="">
          <option value="" disabled>Pilih kategori</option>
          {Object.entries(LABEL_KATEGORI).map(([nilai, label]) => (
            <option key={nilai} value={nilai}>{label}</option>
          ))}
        </select>
      </label>
      <label className="label">
        Lokasi
        <input name="lokasi" className="kolom" required maxLength={MAKS_LOKASI} placeholder="Gedung, lantai, atau ruangan" />
      </label>
      </div>
      <label className="label">
        Deskripsi
        <textarea name="deskripsi" className="kolom py-2" rows={6} required maxLength={MAKS_TEKS} placeholder="Apa yang terjadi, dan sejak kapan?" />
      </label>
      <PilihFoto foto={foto} setFoto={setFoto} />
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
      <button className="tombol w-full sm:w-auto" disabled={mengirim}>{mengirim ? "Mengirim…" : "Kirim tiket"}</button>
    </form>
  );
}
