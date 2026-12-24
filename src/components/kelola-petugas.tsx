"use client";

import { useRouter } from "next/navigation";
import { useKirim } from "./kirim";

export function KelolaPetugas({ petugas }: { petugas: { id: number; nama: string; aktif: boolean }[] }) {
  const router = useRouter();
  const { kirim, mengirim, kesalahan } = useKirim();
  return (
    <>
      <form
        method="post"
        className="mb-4 flex max-w-xl flex-wrap items-end gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (await kirim("/api/petugas", Object.fromEntries(new FormData(form)))) {
            form.reset();
            router.refresh();
          }
        }}
      >
        <label className="grow basis-56 font-medium">
          Nama petugas
          <input name="nama" className="kolom" required maxLength={100} />
        </label>
        <button className="tombol" disabled={mengirim}>Tambah</button>
      </form>
      {kesalahan && <p role="alert" className="mb-4 text-bahaya">{kesalahan}</p>}
      {petugas.length === 0 ? (
        <p className="panel max-w-xl px-4 py-10 text-center text-redup">Belum ada petugas. Tambahkan minimal satu supaya tiket bisa diambil.</p>
      ) : (
        <ul className="panel max-w-xl divide-y divide-garis">
          {petugas.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1 font-medium break-words">{p.nama} {!p.aktif && <span className="font-normal text-redup">(nonaktif)</span>}</span>
              <button
                className="tombol-sekunder"
                disabled={mengirim}
                aria-label={`${p.aktif ? "Nonaktifkan" : "Aktifkan"} ${p.nama}`}
                onClick={async () => {
                  if (await kirim(`/api/petugas/${p.id}`, { aktif: !p.aktif })) router.refresh();
                }}
              >
                {p.aktif ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
