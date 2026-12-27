"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Prioritas, StatusTiket } from "@/generated/prisma/enums";
import { LANJUTAN_NOC } from "@/lib/alur";
import { LABEL_PRIORITAS } from "@/lib/label";
import { useKirim } from "./kirim";

export type PilihanPetugas = { id: number; nama: string }[];

function labelPindah(dari: StatusTiket, ke: StatusTiket) {
  if (ke === "SELESAI") return "Tandai selesai";
  if (ke === "MENUNGGU_CUSTOMER") return "Tunggu customer";
  return dari === "SELESAI" ? "Buka kembali" : "Lanjutkan proses";
}

export function OpsiPetugas({ petugas }: { petugas: PilihanPetugas }) {
  return petugas.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>);
}

/** Meminta konfirmasi dulu, karena tiket yang ditutup tidak bisa dibuka lagi. */
function TutupTiket({ mengirim, onTutup }: { mengirim: boolean; onTutup: () => void }) {
  const [yakin, setYakin] = useState(false);
  if (!yakin)
    return <button className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-lg font-medium text-bahaya transition-colors hover:bg-kritis disabled:cursor-wait disabled:opacity-60 lg:min-h-10" disabled={mengirim} onClick={() => setYakin(true)}>Tutup tiket</button>;
  return (
    <div role="group" aria-label="Konfirmasi tutup tiket" className="space-y-3">
      <p>Tutup tiket ini? Tiket tidak bisa dibuka atau dibalas lagi, dan area akan diberi tahu.</p>
      <div className="flex flex-wrap gap-2">
        <button className="tombol grow bg-bahaya hover:bg-[#8a1d15]" disabled={mengirim} onClick={onTutup}>Ya, tutup</button>
        <button className="tombol-sekunder grow" autoFocus onClick={() => setYakin(false)}>Batal</button>
      </div>
    </div>
  );
}

export function KelolaTiket(props: {
  id: number;
  status: StatusTiket;
  prioritas: Prioritas;
  petugasId?: number;
  petugas: PilihanPetugas;
}) {
  const { id, status, prioritas, petugasId, petugas } = props;
  const router = useRouter();
  const { kirim, mengirim, kesalahan } = useKirim();
  const [berhasil, setBerhasil] = useState<string | null>(null);
  if (status === "DITUTUP") return null;
  const baru = status === "BARU";
  // "Tandai selesai" adalah langkah utama, jadi ditaruh paling atas.
  const lanjutan = LANJUTAN_NOC[status].filter((s) => s !== "DITUTUP").sort((a, b) => Number(b === "SELESAI") - Number(a === "SELESAI"));

  const aksi = async (isi: object, pesan: string) => {
    setBerhasil(null);
    if (await kirim(`/api/tickets/${id}/aksi`, isi)) setBerhasil(pesan);
    // Juga saat gagal, karena penyebabnya biasanya tiket sudah diubah perangkat lain.
    router.refresh();
  };

  return (
    <section className="space-y-3 p-4">
      <h2 className="font-medium max-lg:sr-only">Kelola tiket</h2>
      {baru && petugas.length === 0 ? (
        <p>Belum ada petugas aktif. <a href="/noc/petugas" className="font-medium text-utama underline">Tambah petugas</a> dulu untuk mengambil tiket ini.</p>
      ) : (
        baru && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void aksi({ aksi: "ambil", petugasId: new FormData(e.currentTarget).get("petugasId") }, "Tiket diambil");
            }}
          >
            <label className="label">
              Petugas
              <select name="petugasId" className="kolom" required defaultValue="">
                <option value="" disabled>Pilih petugas</option>
                <OpsiPetugas petugas={petugas} />
              </select>
            </label>
            <button className="tombol w-full" disabled={mengirim}>Ambil tiket</button>
          </form>
        )
      )}
      {lanjutan.length > 0 && (
        <div className="space-y-2">
          {lanjutan.map((ke) => (
            <button key={ke} className={`${ke === "SELESAI" ? "tombol" : "tombol-sekunder"} w-full`} disabled={mengirim} onClick={() => void aksi({ aksi: "status", status: ke }, "Status diubah")}>
              {labelPindah(status, ke)}
            </button>
          ))}
        </div>
      )}
      {/* key: isian mengikuti perubahan dari perangkat lain */}
      <form
        key={`${prioritas}-${petugasId}-${status}`}
        className="space-y-3 border-t border-garis pt-3"
        onChange={() => setBerhasil(null)}
        onSubmit={(e) => {
          e.preventDefault();
          void aksi({ aksi: "atur", ...Object.fromEntries(new FormData(e.currentTarget)) }, "Perubahan disimpan");
        }}
      >
        <label className="label">
          Prioritas
          <select name="prioritas" className="kolom" defaultValue={prioritas}>
            {Object.entries(LABEL_PRIORITAS).map(([nilai, label]) => <option key={nilai} value={nilai}>{label}</option>)}
          </select>
        </label>
        {!baru && (
          <label className="label">
            Petugas
            <select name="petugasId" className="kolom" required defaultValue={petugasId ?? ""}>
              {!petugasId && <option value="" disabled>Pilih petugas</option>}
              <OpsiPetugas petugas={petugas} />
            </select>
          </label>
        )}
        <button className="tombol-sekunder w-full" disabled={mengirim}>Simpan perubahan</button>
      </form>
      {/* key: konfirmasi dibatalkan jika statusnya berubah dari perangkat lain */}
      {/* Selalu ada, supaya pembaca layar mengumumkan isinya saat berubah. */}
      <p role="status" className={berhasil ? "flex items-center gap-1.5 font-medium text-sukses" : "sr-only"}>
        {berhasil && <><Check size={18} strokeWidth={1.75} aria-hidden="true" />{berhasil}</>}
      </p>
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
      <div className="border-t border-garis pt-3">
        <TutupTiket key={status} mengirim={mengirim} onTutup={() => void aksi({ aksi: "status", status: "DITUTUP" }, "Tiket ditutup")} />
      </div>
    </section>
  );
}
