"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormPassword } from "./form-password";
import { useKirim } from "./kirim";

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
        <label className="block font-medium">
          Kode
          <input name="kode" className="kolom uppercase" required maxLength={12} pattern="[A-Za-z0-9]{2,12}" title="2 sampai 12 huruf atau angka, tanpa spasi" />
          <span className="text-sm font-normal text-redup">Dipakai di nomor tiket dan sebagai username. Tidak bisa diubah nanti.</span>
        </label>
      )}
      <label className="block font-medium">Nama area<input name="nama" className="kolom" required maxLength={150} defaultValue={area?.nama} /></label>
      <label className="block font-medium">Kota<input name="kota" className="kolom" required maxLength={100} defaultValue={area?.kota} /></label>
      <label className="block font-medium">Nama PIC <span className="font-normal text-redup">(opsional)</span><input name="namaPic" className="kolom" maxLength={100} defaultValue={area?.namaPic ?? ""} /></label>
      <label className="block font-medium">Nomor WA PIC <span className="font-normal text-redup">(opsional)</span><input name="waPic" type="tel" className="kolom" maxLength={20} defaultValue={area?.waPic ?? ""} /></label>
      {area ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-2 font-medium">
          <input type="checkbox" name="aktif" value="1" className="size-5 accent-utama" defaultChecked={area.aktif} />
          Area aktif. Jika dimatikan, akunnya tidak bisa login.
        </label>
      ) : (
        <label className="block font-medium">
          Password awal
          <input name="password" type="password" className="kolom" autoComplete="new-password" required minLength={8} maxLength={128} />
          <span className="text-sm font-normal text-redup">Minimal 8 karakter</span>
        </label>
      )}
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="tombol" disabled={mengirim}>{mengirim ? "Menyimpan…" : area ? "Simpan" : "Tambah area"}</button>
        <button type="button" className="tombol-sekunder" onClick={onSelesai}>Batal</button>
      </div>
    </form>
  );
}

export function KelolaArea({ area }: { area: Area[] }) {
  // "baru", "ubah-<id>", atau "password-<id>"
  const [buka, setBuka] = useState<string | null>(null);
  const ganti = (nama: string) => setBuka((lama) => (lama === nama ? null : nama));
  return (
    <>
      <div className="mb-6">
        {buka === "baru" ? (
          <section className="panel p-4">
            <h2 className="mb-4 text-lg font-semibold">Tambah area</h2>
            <FormArea onSelesai={() => setBuka(null)} />
          </section>
        ) : (
          <button className="tombol" onClick={() => setBuka("baru")}>Tambah area</button>
        )}
      </div>
      <ul className="panel divide-y divide-garis">
        {area.map((a) => (
          <li key={a.id} className="px-4 py-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1 basis-64">
                <p className="font-semibold break-words">{a.nama} {!a.aktif && <span className="font-normal text-bahaya">(nonaktif)</span>}</p>
                <p className="text-sm break-words text-redup">{a.kota}. Kode: {a.kode}. Username: {a.username ?? "belum ada"}</p>
                <p className="text-sm break-words text-redup">PIC: {[a.namaPic, a.waPic].filter(Boolean).join(", ") || "belum diisi"}</p>
              </div>
              <button className="tombol-sekunder" aria-expanded={buka === `ubah-${a.id}`} aria-label={`Ubah ${a.nama}`} onClick={() => ganti(`ubah-${a.id}`)}>Ubah</button>
              {a.username && (
                <button className="tombol-sekunder" aria-expanded={buka === `password-${a.id}`} aria-label={`Reset password ${a.nama}`} onClick={() => ganti(`password-${a.id}`)}>Reset password</button>
              )}
            </div>
            {buka === `ubah-${a.id}` && <div className="mt-4"><FormArea area={a} onSelesai={() => setBuka(null)} /></div>}
            {buka === `password-${a.id}` && <div className="mt-4"><FormPassword areaId={a.id} /></div>}
          </li>
        ))}
      </ul>
    </>
  );
}
