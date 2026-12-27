import { MessageSquareReply } from "lucide-react";
import Link from "next/link";
import type { Prioritas, StatusTiket } from "@/generated/prisma/enums";
import { STATUS_AKTIF } from "@/lib/alur";
import type { Pengguna } from "@/lib/auth";
import { db } from "@/lib/db";
import { bacaFilter, type Parameter } from "@/lib/filter";
import { ringkasanHalaman } from "@/lib/halaman";
import { LABEL_KATEGORI, LABEL_PRIORITAS, LABEL_STATUS } from "@/lib/label";
import { PER_HALAMAN, daftarTiket } from "@/lib/tiket";
import { FilterTiket } from "./filter-tiket";
import { Usia } from "./usia";

const GAYA: Record<StatusTiket, string> = {
  BARU: "bg-aktif text-white",
  DIPROSES: "bg-[#d6e6f7] text-[#174a7c]",
  MENUNGGU_CUSTOMER: "bg-[#fbe6b8] text-[#6b4100]",
  SELESAI: "bg-[#d3eedd] text-[#14532f]",
  DITUTUP: "bg-kepala text-redup",
};

export function TeksStatus({ status }: { status: StatusTiket }) {
  return <span className={`inline-block justify-self-start rounded-md px-2 text-[13px] leading-[22px] font-medium whitespace-nowrap ${GAYA[status]}`}>{LABEL_STATUS[status]}</span>;
}

/** Hanya prioritas yang perlu diperhatikan yang ditampilkan. */
export function TandaPrioritas({ prioritas }: { prioritas: Prioritas }) {
  if (prioritas !== "TINGGI" && prioritas !== "KRITIS") return null;
  return <span className={`font-medium ${prioritas === "KRITIS" ? "text-bahaya" : "text-waspada"}`}>{LABEL_PRIORITAS[prioritas]}</span>;
}

/** Pesan terakhir dari area, jadi NOC yang perlu menanggapi. */
function CustomerMembalas({ className }: { className: string }) {
  return (
    <span className={`items-center gap-1 text-[13px] leading-[18px] font-medium whitespace-nowrap text-utama ${className}`}>
      <MessageSquareReply size={14} strokeWidth={1.75} aria-hidden="true" />
      Customer membalas
    </span>
  );
}

const KOLOM = "lg:grid lg:grid-cols-[minmax(0,1fr)_148px_104px_128px] lg:items-center lg:gap-4";

export async function DaftarTiket({ pengguna, parameter }: { pengguna: Pengguna; parameter: Parameter }) {
  const noc = pengguna.peran === "NOC";
  const dasar = noc ? "/noc" : "/tiket";
  const filter = bacaFilter(parameter);
  const [{ tiket, total }, { perStatus, area }, petugas] = await Promise.all([
    daftarTiket(pengguna, filter),
    ringkasanHalaman(pengguna),
    noc ? db.petugas.findMany({ select: { id: true, nama: true }, orderBy: { nama: "asc" } }) : [],
  ]);
  const sekarang = Date.now();
  const halaman = filter.halaman ?? 1;
  const jumlahHalaman = Math.max(1, Math.ceil(total / PER_HALAMAN));
  const disaring = Boolean(filter.areaId || filter.prioritas || filter.petugasId || filter.cari);

  // undefined = tab Aktif, yaitu tampilan awal.
  const tabKini = filter.status ?? (filter.aktif ? undefined : "SEMUA");
  const alamat = (status: string | undefined, n = 1, semuaFilter = true) => {
    const q = new URLSearchParams();
    // Tab Aktif saat mencari harus tertulis, karena pencarian tanpa status mencakup semua tiket.
    const tertulis = status ?? (semuaFilter && filter.cari ? "AKTIF" : undefined);
    if (tertulis) q.set("status", tertulis);
    if (semuaFilter) {
      if (filter.cari) q.set("cari", filter.cari);
      if (filter.areaId) q.set("area", String(filter.areaId));
      if (filter.prioritas) q.set("prioritas", filter.prioritas);
      if (filter.petugasId) q.set("petugas", String(filter.petugasId));
    }
    if (n > 1) q.set("halaman", String(n));
    return q.size > 0 ? `${dasar}?${q}` : dasar;
  };

  // Jumlah per tab hanya mengikuti filter area, jadi disembunyikan jika ada filter lain.
  const tampilJumlah = !filter.cari && !filter.prioritas && !filter.petugasId;
  const hitung = (status: readonly StatusTiket[]) => status.reduce((n, s) => n + perStatus(s, filter.areaId), 0);
  const semuaStatus = Object.keys(LABEL_STATUS) as StatusTiket[];
  const tab: [string | undefined, string, readonly StatusTiket[]][] = [
    [undefined, "Aktif", STATUS_AKTIF[pengguna.peran]],
    ...semuaStatus.map((s): [string, string, StatusTiket[]] => [s, LABEL_STATUS[s], [s]]),
    ["SEMUA", "Semua", semuaStatus],
  ];

  return (
    <>
      <nav aria-label="Status tiket" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0">
        <ul className="flex min-w-max gap-5 border-b border-garis">
          {tab.map(([nilai, label, status]) => (
            <li key={label}>
              <Link
                href={alamat(nilai)}
                aria-current={tabKini === nilai ? "page" : undefined}
                className="-mb-px flex min-h-11 items-center gap-1.5 border-b-2 border-transparent text-redup transition-colors hover:text-tinta aria-[current]:border-utama aria-[current]:font-medium aria-[current]:text-tinta"
              >
                {label}
                {tampilJumlah && <span className="font-normal text-halus tabular-nums">{hitung(status)}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <FilterTiket
        // Isian mengikuti filter saat dibuka lewat tautan lain.
        key={alamat(tabKini)}
        dasar={dasar}
        status={tabKini ?? (filter.cari ? "AKTIF" : undefined)}
        cari={filter.cari}
        hapus={disaring ? alamat(filter.cari ? undefined : tabKini, 1, false) : undefined}
        pilihan={[
          ...(noc ? [{ nama: "area", label: "Area", nilai: filter.areaId, opsi: area.map((a): [number, string] => [a.id, a.kode]) }] : []),
          { nama: "prioritas", label: "Prioritas", nilai: filter.prioritas, opsi: Object.entries(LABEL_PRIORITAS) },
          ...(noc ? [{ nama: "petugas", label: "Petugas", nilai: filter.petugasId, opsi: petugas.map((p): [number, string] => [p.id, p.nama]) }] : []),
        ]}
      />

      {tiket.length === 0 ? (
        <p className="panel px-4 py-12 text-center text-redup">
          {disaring || halaman > 1 ? "Tidak ada tiket yang cocok" : tabKini === undefined ? "Tidak ada tiket aktif" : "Belum ada tiket di sini"}
        </p>
      ) : (
        <div className="panel overflow-hidden">
          <div aria-hidden="true" className={`hidden h-9 border-b border-garis bg-kepala px-4 text-[13px] font-medium text-redup ${KOLOM}`}>
            <span>Tiket</span><span>Status</span><span>Petugas</span><span className="text-right">Dibuat</span>
          </div>
          <ul className="divide-y divide-garis">
            {tiket.map(({ messages: [balasan], ...t }) => {
              const terbuka = t.status !== "DITUTUP";
              const menunggu = noc && terbuka && balasan?.user.peran === "AREA";
              const dibalas = terbuka && balasan && <>Dibalas <Usia waktu={balasan.dibuat} sekarang={sekarang} sambung /></>;
              return (
              <li key={t.id}>
                <Link
                  href={`${dasar === "/noc" ? "/noc" : ""}/tiket/${t.nomor}`}
                  className={`block px-4 py-3 transition-colors focus-visible:-outline-offset-2 lg:h-[68px] lg:py-0 ${KOLOM} ${t.prioritas === "KRITIS" && t.status !== "SELESAI" && t.status !== "DITUTUP" ? "garis-kiri bg-kritis before:bg-lampu-merah hover:bg-kritis-sorot" : "hover:bg-dasar"}`}
                >
                  <span className="block min-w-0">
                    <span className="line-clamp-2 font-medium break-words lg:line-clamp-1">{t.judul}</span>
                    <span className="mt-0.5 line-clamp-2 text-sm break-words text-halus lg:line-clamp-1">
                      <TandaPrioritas prioritas={t.prioritas} />
                      {(t.prioritas === "TINGGI" || t.prioritas === "KRITIS") && " · "}
                      {t.nomor} · {LABEL_KATEGORI[t.kategori]} · {t.lokasi}
                    </span>
                  </span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-x-3 text-sm lg:contents lg:text-[15px]">
                    <span>
                      <TeksStatus status={t.status} />
                      {menunggu && <CustomerMembalas className="mt-0.5 hidden lg:flex" />}
                    </span>
                    <span className={`truncate text-redup ${t.petugas ? "" : "hidden lg:inline"}`}>
                      {t.petugas ? <><span className="sr-only">Petugas: </span>{t.petugas.nama}</> : <span className="text-halus">Belum ada</span>}
                    </span>
                    <span className="ml-auto text-right text-redup tabular-nums">
                      <Usia waktu={t.dibuat} sekarang={sekarang} />
                      {dibalas && <span className="hidden text-[13px] leading-[18px] text-halus lg:block">{dibalas}</span>}
                    </span>
                    {/* Di HP, keterangan balasan mendapat baris sendiri. */}
                    {dibalas && (
                      <span className="mt-1 flex basis-full items-center gap-3 text-[13px] leading-[18px] text-halus lg:hidden">
                        {menunggu && <CustomerMembalas className="flex" />}
                        <span className="ml-auto">{dibalas}</span>
                      </span>
                    )}
                  </span>
                </Link>
              </li>
              );
            })}
          </ul>
        </div>
      )}

      {jumlahHalaman > 1 && (
        <nav aria-label="Halaman daftar tiket" className="mt-4 flex items-center justify-center gap-4 tabular-nums">
          {halaman > 1 && <Link className="tombol-sekunder" href={alamat(tabKini, Math.min(halaman - 1, jumlahHalaman))}>Sebelumnya</Link>}
          <span>Halaman {halaman} dari {jumlahHalaman}</span>
          {halaman < jumlahHalaman && <Link className="tombol-sekunder" href={alamat(tabKini, halaman + 1)}>Berikutnya</Link>}
        </nav>
      )}
    </>
  );
}
