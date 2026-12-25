"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MAKS_TEKS } from "@/lib/batas";
import { OpsiPetugas, type PilihanPetugas } from "./kelola-tiket";
import { useKirim } from "./kirim";
import { PilihFoto, useFoto } from "./pilih-foto";

/** petugas hanya diisi untuk NOC. */
export function FormBalasan(props: { ticketId: number; petugas?: PilihanPetugas; petugasId?: number }) {
  const { ticketId, petugas, petugasId } = props;
  const router = useRouter();
  const { kirim, mengirim, kesalahan } = useKirim();
  const { foto, setFoto, lampirkan, kosongkan } = useFoto();
  const [internal, setInternal] = useState(false);
  return (
    <form
      method="post"
      className={`panel space-y-4 p-4 transition-colors lg:p-5 ${internal ? "bg-catatan" : ""}`}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        lampirkan(data);
        if (await kirim(`/api/tickets/${ticketId}/messages`, data)) {
          form.reset();
          setInternal(false);
          kosongkan();
          router.refresh();
        }
      }}
    >
      <label className="label">
        {internal ? "Tulis catatan internal" : "Tulis balasan"}
        <textarea name="isi" className="kolom py-2" rows={4} required maxLength={MAKS_TEKS} />
      </label>
      {petugas && (
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <label className="grow basis-48 text-sm font-medium sm:grow-0">
            Ditulis oleh
            <select key={petugasId} name="petugasId" className="kolom" defaultValue={petugasId ?? ""}>
              <option value="">NOC (tanpa nama)</option>
              <OpsiPetugas petugas={petugas} />
            </select>
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
            <input type="checkbox" name="internal" value="1" className="size-5 accent-utama" checked={internal} onChange={(e) => setInternal(e.target.checked)} />
            Catatan internal, tidak terlihat customer
          </label>
        </div>
      )}
      <PilihFoto foto={foto} setFoto={setFoto} />
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
      <button className="tombol" disabled={mengirim}>{mengirim ? "Mengirim…" : internal ? "Simpan catatan" : "Kirim balasan"}</button>
    </form>
  );
}
