"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormPassword } from "./form-password";
import { useKirim } from "./kirim";
import { KolomPassword } from "./kolom-password";

type Area = {
  id: number;
  kode: string;
  nama: string;
  kota: string;
  namaPic: string | null;
  waPic: string | null;
  aktif: boolean;
  username?: string;
};

function FormArea({ area, onSelesai }: { area?: Area; onSelesai: () => void }) {
  const router = useRouter();
  const { kirim, mengirim, kesalahan } = useKirim();
  return (
    <form
      method="post"
      className="max-w-xl space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        const berhasil = await kirim(area ? `/api/areas/${area.id}` : "/api/areas", { ...data, aktif: data.aktif === "1" });
        if (!berhasil) return;
        router.refresh();
        onSelesai();
      }}
    >
      {!area && (
        <label className="label">
          Kode
          <input name="kode" className="kolom uppercase" required maxLength={12} pattern="[A-Za-z0-9]{2,12}" title="2 sampai 12 huruf atau angka, tanpa spasi" />
          <span className="text-sm font-normal text-redup">Dipakai di nomor tiket dan sebagai username. Tidak bisa diubah nanti.</span>
        </label>
      )}
      <label className="label">Nama area<input name="nama" className="kolom" required maxLength={150} defaultValue={area?.nama} /></label>
      <label className="label">Kota<input name="kota" className="kolom" required maxLength={100} defaultValue={area?.kota} /></label>
      <label className="label">Nama PIC <span className="font-normal text-redup">(opsional)</span><input name="namaPic" className="kolom" maxLength={100} defaultValue={area?.namaPic ?? ""} /></label>
      <label className="label">Nomor WA PIC <span className="font-normal text-redup">(opsional)</span><input name="waPic" type="tel" className="kolom" maxLength={20} defaultValue={area?.waPic ?? ""} /></label>
      {area ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
          <input type="checkbox" name="aktif" value="1" className="size-5 accent-utama" defaultChecked={area.aktif} />
          Area aktif. Jika dimatikan, akunnya tidak bisa login.
        </label>
      ) : (
        <KolomPassword label="Password awal" name="password" autoComplete="new-password" minLength={8} bantuan="Minimal 8 karakter" />
      )}
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="tombol" disabled={mengirim}>{mengirim ? "Menyimpan…" : area ? "Simpan" : "Tambah area"}</button>
        <button type="button" className="tombol-sekunder" onClick={onSelesai}>Batal</button>
      </div>
    </form>
  );
}

const KOLOM = "lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_112px_236px] lg:items-center lg:gap-4";

export function KelolaArea({ area }: { area: Area[] }) {
  // "baru", "ubah-<id>", atau "password-<id>"
  const [buka, setBuka] = useState<string | null>(null);
  const ganti = (nama: string) => setBuka((lama) => (lama === nama ? null : nama));
  return (
    <>
      <div className="mb-4">
        {buka === "baru" ? (
          <section className="panel p-4">
            <h2 className="mb-4 text-lg font-medium">Tambah area</h2>
            <FormArea onSelesai={() => setBuka(null)} />
          </section>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-redup">Setiap area punya satu akun yang dipakai bersama.</p>
            <button className="tombol" onClick={() => setBuka("baru")}><Plus size={18} strokeWidth={1.5} aria-hidden="true" />Tambah area</button>
          </div>
        )}
      </div>
      <div className="panel overflow-hidden">
      <div aria-hidden="true" className={`hidden h-9 border-b border-garis bg-kepala px-4 text-[13px] font-medium text-redup ${KOLOM}`}>
        <span>Area</span><span>PIC</span><span>Username</span>
      </div>
      <ul className="divide-y divide-garis">
        {area.map((a) => (
          <li key={a.id} className="px-4 py-4">
            <div className={KOLOM}>
              <div className="min-w-0">
                <p className="font-medium break-words">{a.nama} {!a.aktif && <span className="font-normal text-bahaya">(nonaktif)</span>}</p>
                <p className="text-sm break-words text-redup">{a.kode} · {a.kota}</p>
              </div>
              <p className="min-w-0 text-sm break-words text-redup lg:text-[15px]"><span className="lg:sr-only">PIC: </span>{[a.namaPic, a.waPic].filter(Boolean).join(", ") || <span className="text-halus">Belum diisi</span>}</p>
              <p className="min-w-0 text-sm break-words text-redup lg:text-[15px]"><span className="lg:sr-only">Username: </span>{a.username ?? <span className="text-halus">Belum ada</span>}</p>
              <div className="flex flex-wrap gap-2 max-lg:mt-3 lg:justify-end">
              <button className="tombol-sekunder" aria-expanded={buka === `ubah-${a.id}`} aria-label={`Ubah ${a.nama}`} onClick={() => ganti(`ubah-${a.id}`)}>Ubah</button>
              {a.username && (
                <button className="tombol-sekunder" aria-expanded={buka === `password-${a.id}`} aria-label={`Reset password ${a.nama}`} onClick={() => ganti(`password-${a.id}`)}>Reset password</button>
              )}
              </div>
            </div>
            {buka === `ubah-${a.id}` && <div className="mt-4"><FormArea area={a} onSelesai={() => setBuka(null)} /></div>}
            {buka === `password-${a.id}` && <div className="mt-4"><FormPassword areaId={a.id} /></div>}
          </li>
        ))}
      </ul>
      </div>
    </>
  );
}
