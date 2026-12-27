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
      className={`panel space-y-3 p-4 transition-colors lg:p-5 ${internal ? "bg-catatan" : ""}`}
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
        <textarea
          name="isi"
          className="kolom py-2"
          rows={3}
          required
          maxLength={MAKS_TEKS}
          aria-keyshortcuts="Control+Enter"
          onKeyDown={(e) => {
            if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey) || e.nativeEvent.isComposing) return;
            e.preventDefault();
            if (!e.repeat && !mengirim) e.currentTarget.form?.requestSubmit();
          }}
        />
      </label>
      {petugas && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <label className="flex grow items-center gap-3 text-sm font-medium sm:grow-0">
            <span className="shrink-0">Ditulis oleh</span>
            <select key={petugasId} name="petugasId" className="kolom !mt-0 sm:!w-44" defaultValue={petugasId ?? ""}>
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
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
      <div className="flex items-start justify-between gap-3">
        <PilihFoto foto={foto} setFoto={setFoto} ringkas />
        <div className="flex shrink-0 items-center gap-3">
          <span aria-hidden="true" className="hidden text-[13px] text-halus lg:inline">Ctrl + Enter</span>
          <button className="tombol" disabled={mengirim}>{mengirim ? "Mengirim…" : internal ? "Simpan catatan" : "Kirim balasan"}</button>
        </div>
      </div>
    </form>
  );
}
