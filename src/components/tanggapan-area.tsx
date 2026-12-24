"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { HARI_TUTUP_OTOMATIS } from "@/lib/alur";
import { MAKS_TEKS } from "@/lib/batas";
import { useKirim } from "./kirim";

export function TanggapanArea({ id }: { id: number }) {
  const router = useRouter();
  const { kirim, mengirim, kesalahan } = useKirim();
  const [bermasalah, setBermasalah] = useState(false);

  const aksi = async (isi: object) => {
    await kirim(`/api/tickets/${id}/aksi`, isi);
    router.refresh();
  };

  return (
    <section className="panel space-y-4 border-l-4 border-l-sukses p-4">
      <div>
        <h2 className="font-semibold">Apakah masalahnya sudah teratasi?</h2>
        <p className="mt-1 text-redup">
          NOC menandai tiket ini selesai. Jika dikonfirmasi, tiket ditutup dan tidak bisa dibuka lagi.
          Tanpa respons selama {HARI_TUTUP_OTOMATIS} hari, tiket ditutup otomatis.
        </p>
      </div>
      {bermasalah ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void aksi({ aksi: "buka", alasan: new FormData(e.currentTarget).get("alasan") });
          }}
        >
          <label className="block font-medium">
            Apa yang masih bermasalah?
            <textarea name="alasan" className="kolom py-2" rows={3} required maxLength={MAKS_TEKS} autoFocus />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="tombol" disabled={mengirim}>Buka kembali tiket</button>
            <button type="button" className="tombol-sekunder" onClick={() => setBermasalah(false)}>Batal</button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button className="tombol" disabled={mengirim} onClick={() => void aksi({ aksi: "konfirmasi" })}>Sudah teratasi</button>
          <button className="tombol-sekunder" disabled={mengirim} onClick={() => setBermasalah(true)}>Masih bermasalah</button>
        </div>
      )}
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
    </section>
  );
}
