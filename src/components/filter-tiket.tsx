"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

type Pilihan = { nama: string; label: string; nilai?: string | number; opsi: [string | number, string][] };

export function FilterTiket(props: { dasar: string; status?: string; cari?: string; pilihan: Pilihan[]; hapus?: string }) {
  const { dasar, status, cari, pilihan, hapus } = props;
  const [buka, setBuka] = useState(false);
  const jumlah = pilihan.filter((p) => p.nilai !== undefined).length;
  return (
    <form action={dasar} className="my-4">
      {status && <input type="hidden" name="status" value={status} />}
      <div className="flex flex-wrap gap-2">
        <label className="relative min-w-0 flex-1 basis-40">
          <span className="sr-only">Cari nomor atau judul</span>
          <Search size={18} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-halus" />
          <input type="search" name="cari" className="kolom !mt-0 !pl-10" placeholder="Cari nomor atau judul" defaultValue={cari} maxLength={150} />
        </label>
        <button type="button" className="tombol-sekunder" aria-expanded={buka} aria-controls="isi-filter" onClick={() => setBuka(!buka)}>
          <SlidersHorizontal size={18} strokeWidth={1.5} aria-hidden="true" />
          Filter{jumlah > 0 && ` (${jumlah})`}
        </button>
        {hapus && <Link href={hapus} className="inline-flex min-h-11 items-center px-2 font-medium text-utama hover:underline lg:min-h-10">Hapus filter</Link>}
      </div>
      {/* Tetap ada saat tertutup, supaya filter ikut terkirim ketika mencari. */}
      <div id="isi-filter" hidden={!buka} className="panel mt-2 p-4">
        <div className="flex flex-wrap items-end gap-3">
          {pilihan.map((p) => (
            <label key={p.nama} className="label grow basis-36">
              {p.label}
              <select name={p.nama} className="kolom" defaultValue={p.nilai ?? ""}>
                <option value="">Semua</option>
                {p.opsi.map(([nilai, label]) => <option key={nilai} value={nilai}>{label}</option>)}
              </select>
            </label>
          ))}
          <button className="tombol">Terapkan</button>
        </div>
      </div>
    </form>
  );
}
