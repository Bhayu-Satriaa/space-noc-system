"use client";

import { useRouter } from "next/navigation";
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
  if (status === "DITUTUP") return null;
  const baru = status === "BARU";

  const aksi = async (isi: object) => {
    await kirim(`/api/tickets/${id}/aksi`, isi);
    // Juga saat gagal, karena penyebabnya biasanya tiket sudah diubah perangkat lain.
    router.refresh();
  };

  return (
    <section className="panel space-y-4 p-4">
      <h2 className="font-semibold">Kelola tiket</h2>
      {baru && petugas.length === 0 ? (
        <p>Belum ada petugas aktif. <a href="/noc/petugas" className="font-medium text-utama underline">Tambah petugas</a> dulu untuk mengambil tiket ini.</p>
      ) : (
        baru && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              void aksi({ aksi: "ambil", petugasId: new FormData(e.currentTarget).get("petugasId") });
            }}
          >
            <label className="block text-sm font-medium">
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
      {LANJUTAN_NOC[status].length > 0 && (
        <div className="flex flex-wrap gap-2">
          {LANJUTAN_NOC[status].map((ke) => (
            <button key={ke} className={`${ke === "SELESAI" ? "tombol" : "tombol-sekunder"} grow`} disabled={mengirim} onClick={() => void aksi({ aksi: "status", status: ke })}>
              {labelPindah(status, ke)}
            </button>
          ))}
        </div>
      )}
      {/* key: isian mengikuti perubahan dari perangkat lain */}
      <form
        key={`${prioritas}-${petugasId}-${status}`}
        className="space-y-3 border-t border-garis pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          void aksi({ aksi: "atur", ...Object.fromEntries(new FormData(e.currentTarget)) });
        }}
      >
        <label className="block text-sm font-medium">
          Prioritas
          <select name="prioritas" className="kolom" defaultValue={prioritas}>
            {Object.entries(LABEL_PRIORITAS).map(([nilai, label]) => <option key={nilai} value={nilai}>{label}</option>)}
          </select>
        </label>
        {!baru && (
          <label className="block text-sm font-medium">
            Petugas
            <select name="petugasId" className="kolom" required defaultValue={petugasId ?? ""}>
              {!petugasId && <option value="" disabled>Pilih petugas</option>}
              <OpsiPetugas petugas={petugas} />
            </select>
          </label>
        )}
        <button className="tombol-sekunder w-full" disabled={mengirim}>Simpan perubahan</button>
      </form>
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
    </section>
  );
}
