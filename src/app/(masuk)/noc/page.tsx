import type { Metadata } from "next";
import { DaftarTiket } from "@/components/daftar-tiket";
import { Kerangka } from "@/components/kerangka";
import { LampuArea } from "@/components/lampu";
import { RingkasNoc } from "@/components/ringkas-noc";
import { bacaFilter, type Parameter } from "@/lib/filter";
import { ringkasanHalaman, wajibLogin } from "@/lib/halaman";

export const metadata: Metadata = { title: "Tiket semua area" };

export default async function Halaman({ searchParams }: { searchParams: Promise<Parameter> }) {
  const pengguna = await wajibLogin("NOC");
  const parameter = await searchParams;
  const { area } = await ringkasanHalaman(pengguna);
  const { areaId } = bacaFilter(parameter);
  const dipilih = area.find((a) => a.id === areaId);
  return (
    <Kerangka pengguna={pengguna} judul={dipilih ? `Tiket ${dipilih.kode}` : "Tiket semua area"} areaDipilih={areaId}>
      {/* Di desktop, lampu area ada di menu samping. */}
      <section aria-label="Tiket aktif per area" className="mb-2 lg:hidden">
        <LampuArea area={area} dipilih={areaId} mendatar />
      </section>
      <RingkasNoc pengguna={pengguna} areaId={dipilih?.id} />
      <DaftarTiket pengguna={pengguna} parameter={parameter} />
    </Kerangka>
  );
}
