import type { Metadata } from "next";
import { FormTiket } from "@/components/form-tiket";
import { Kerangka } from "@/components/kerangka";
import { wajibLogin } from "@/lib/halaman";

export const metadata: Metadata = { title: "Buat tiket" };

export default async function Halaman() {
  const pengguna = await wajibLogin("AREA");
  return (
    <Kerangka pengguna={pengguna} judul="Buat tiket">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_296px]">
        <FormTiket />
        <aside className="panel p-4" aria-labelledby="judul-saran">
          <h2 id="judul-saran" className="font-medium">Supaya NOC cepat paham</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-redup marker:text-halus">
            <li>Sebut gedung, lantai, dan ruangannya.</li>
            <li>Tulis sejak kapan, dan apakah semua perangkat terdampak.</li>
            <li>Sertakan foto lampu perangkat jika ada yang mati.</li>
          </ul>
        </aside>
      </div>
    </Kerangka>
  );
}
