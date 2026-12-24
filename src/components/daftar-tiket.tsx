import Link from "next/link";
import type { StatusTiket } from "@/generated/prisma/enums";
import type { Pengguna } from "@/lib/auth";
import { db } from "@/lib/db";
import { bacaFilter, type Parameter } from "@/lib/filter";
import { LABEL_KATEGORI, LABEL_PRIORITAS, LABEL_STATUS, waktuWita } from "@/lib/label";
import { PER_HALAMAN, daftarTiket } from "@/lib/tiket";

const WARNA: Record<StatusTiket, string> = {
  BARU: "bg-[#fde9c8] text-[#6b4300]",
  DIPROSES: "bg-[#d5ebf0] text-[#084a58]",
  MENUNGGU_CUSTOMER: "bg-[#ebe2f5] text-[#51307a]",
  SELESAI: "bg-[#d8eee1] text-[#14532f]",
  DITUTUP: "bg-[#e3e8ea] text-[#43535a]",
};

export function LencanaStatus({ status }: { status: StatusTiket }) {
  return <span className={`inline-block rounded px-2 py-0.5 text-sm font-semibold ${WARNA[status]}`}>{LABEL_STATUS[status]}</span>;
}

export async function DaftarTiket({ pengguna, parameter }: { pengguna: Pengguna; parameter: Parameter }) {
  const noc = pengguna.peran === "NOC";
  const dasar = noc ? "/noc" : "/tiket";
  const filter = bacaFilter(parameter);
  const [{ tiket, total }, area, petugas] = await Promise.all([
    daftarTiket(pengguna, filter),
    noc ? db.area.findMany({ select: { id: true, kode: true }, orderBy: { kode: "asc" } }) : [],
    noc ? db.petugas.findMany({ select: { id: true, nama: true }, orderBy: { nama: "asc" } }) : [],
  ]);
  const halaman = filter.halaman ?? 1;
  const jumlahHalaman = Math.max(1, Math.ceil(total / PER_HALAMAN));
  const disaring = Boolean(filter.areaId || filter.status || filter.prioritas || filter.petugasId || filter.cari);

  const keHalaman = (n: number) => {
    const q = new URLSearchParams();
    if (filter.cari) q.set("cari", filter.cari);
    if (filter.status) q.set("status", filter.status);
    if (filter.areaId) q.set("area", String(filter.areaId));
    if (filter.prioritas) q.set("prioritas", filter.prioritas);
    if (filter.petugasId) q.set("petugas", String(filter.petugasId));
    if (n > 1) q.set("halaman", String(n));
    return q.size > 0 ? `${dasar}?${q}` : dasar;
  };

  return (
    <>
      {/* key: isian mengikuti filter saat dibuka lewat tautan ringkasan */}
      <form key={keHalaman(1)} action={dasar} className="mb-4 flex flex-wrap items-end gap-3">
        <label className="grow basis-56 text-sm font-medium">
          Cari nomor atau judul
          <input type="search" name="cari" className="kolom" defaultValue={filter.cari} maxLength={150} />
        </label>
        <label className="grow basis-36 text-sm font-medium sm:grow-0">
          Status
          <select name="status" className="kolom" defaultValue={filter.status ?? ""}>
            <option value="">Semua</option>
            {Object.entries(LABEL_STATUS).map(([nilai, label]) => <option key={nilai} value={nilai}>{label}</option>)}
          </select>
        </label>
        {noc && (
          <label className="grow basis-36 text-sm font-medium sm:grow-0">
            Area
            <select name="area" className="kolom" defaultValue={filter.areaId ?? ""}>
              <option value="">Semua</option>
              {area.map((a) => <option key={a.id} value={a.id}>{a.kode}</option>)}
            </select>
          </label>
        )}
        <label className="grow basis-36 text-sm font-medium sm:grow-0">
          Prioritas
          <select name="prioritas" className="kolom" defaultValue={filter.prioritas ?? ""}>
            <option value="">Semua</option>
            {Object.entries(LABEL_PRIORITAS).map(([nilai, label]) => <option key={nilai} value={nilai}>{label}</option>)}
          </select>
        </label>
        {noc && (
          <label className="grow basis-36 text-sm font-medium sm:grow-0">
            Petugas
            <select name="petugas" className="kolom" defaultValue={filter.petugasId ?? ""}>
              <option value="">Semua</option>
              {petugas.map((p) => <option key={p.id} value={p.id}>{p.nama}</option>)}
            </select>
          </label>
        )}
        <button className="tombol-sekunder">Terapkan</button>
        {disaring && <Link href={dasar} className="inline-flex min-h-11 items-center px-2 font-medium hover:underline">Hapus filter</Link>}
      </form>

      {tiket.length === 0 ? (
        <p className="panel px-4 py-10 text-center text-redup">
          {disaring || halaman > 1 ? "Tidak ada tiket yang cocok." : "Belum ada tiket."}
        </p>
      ) : (
        <ul className="panel divide-y divide-garis overflow-hidden">
          {tiket.map((t) => (
            <li key={t.id}>
              <Link href={`${noc ? "/noc" : ""}/tiket/${t.nomor}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 hover:bg-dasar">
                <span className="min-w-0 flex-1 basis-64">
                  <span className="block font-semibold break-words">{t.judul}</span>
                  <span className="block text-sm break-words text-redup">{t.nomor}, {LABEL_KATEGORI[t.kategori]}, {t.lokasi}</span>
                  {t.petugas && <span className="block text-sm text-redup">Petugas: {t.petugas.nama}</span>}
                </span>
                {(t.prioritas === "TINGGI" || t.prioritas === "KRITIS") && (
                  <span className="text-sm font-bold text-bahaya">{LABEL_PRIORITAS[t.prioritas]}</span>
                )}
                <LencanaStatus status={t.status} />
                <span className="text-sm text-redup">{waktuWita(t.dibuat)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {jumlahHalaman > 1 && (
        <nav aria-label="Halaman daftar tiket" className="mt-4 flex items-center justify-center gap-4">
          {halaman > 1 && <Link className="tombol-sekunder" href={keHalaman(Math.min(halaman - 1, jumlahHalaman))}>Sebelumnya</Link>}
          <span>Halaman {halaman} dari {jumlahHalaman}</span>
          {halaman < jumlahHalaman && <Link className="tombol-sekunder" href={keHalaman(halaman + 1)}>Berikutnya</Link>}
        </nav>
      )}
    </>
  );
}
