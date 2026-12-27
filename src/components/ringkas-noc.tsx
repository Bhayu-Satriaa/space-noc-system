import Link from "next/link";
import type { Pengguna } from "@/lib/auth";
import { ringkasanHalaman } from "@/lib/halaman";
import { tiketTertua } from "@/lib/tiket";
import { Memuat } from "./memuat";
import { Usia } from "./usia";

/** Yang perlu diperhatikan NOC sekarang. Mengikuti area yang dipilih. */
export async function RingkasNoc({ pengguna, areaId }: { pengguna: Pengguna; areaId?: number }) {
  const [{ perStatus, kritis }, tertua] = await Promise.all([ringkasanHalaman(pengguna), tiketTertua(pengguna, areaId)]);
  const area = areaId ? `&area=${areaId}` : "";
  const angka = [
    { label: "Belum diambil", nilai: perStatus("BARU", areaId), href: `/noc?status=BARU${area}`, warna: "text-utama" },
    { label: "Kritis", nilai: kritis(areaId), href: `/noc?prioritas=KRITIS${area}`, warna: "text-bahaya" },
    { label: "Tunggu customer", nilai: perStatus("MENUNGGU_CUSTOMER", areaId), href: `/noc?status=MENUNGGU_CUSTOMER${area}`, warna: "text-waspada" },
  ];
  const kotak = "flex min-h-11 items-center justify-between gap-2 px-3 lg:min-h-[76px] lg:flex-col lg:items-start lg:justify-center lg:gap-0.5 lg:px-4";
  const label = "text-[13px] leading-[18px] text-redup";
  const besar = "font-medium tabular-nums lg:text-[22px] lg:leading-7";
  return (
    <section aria-label="Ringkasan" className="mb-4">
      <ul className="panel grid grid-cols-2 gap-px overflow-hidden bg-garis lg:grid-cols-4">
        {angka.map((a) => (
          <li key={a.label} className="bg-white">
            <Link href={a.href} className={`${kotak} transition-colors hover:bg-dasar focus-visible:-outline-offset-2`}>
              <span className={label}>{a.label}</span>
              <span className={`${besar} ${a.nilai > 0 ? a.warna : "text-halus"}`}>{a.nilai}</span>
              <Memuat />
            </Link>
          </li>
        ))}
        <li className="bg-white">
          {tertua ? (
            <Link href={`/noc/tiket/${tertua.nomor}`} className={`${kotak} transition-colors hover:bg-dasar focus-visible:-outline-offset-2`}>
              <span className={label}>Paling lama</span>
              <span className={`${besar} text-right whitespace-nowrap max-lg:text-sm`}><Usia waktu={tertua.dibuat} sekarang={Date.now()} /></span>
              <Memuat />
            </Link>
          ) : (
            <div className={kotak}>
              <span className={label}>Paling lama</span>
              <span className={`${besar} text-halus`}>–</span>
            </div>
          )}
        </li>
      </ul>
    </section>
  );
}
