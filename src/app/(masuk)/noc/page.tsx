import type { Metadata } from "next";
import { DaftarTiket } from "@/components/daftar-tiket";
import { Ringkasan } from "@/components/ringkasan";
import { Kerangka } from "@/components/kerangka";
import type { Parameter } from "@/lib/filter";
import { wajibLogin } from "@/lib/halaman";

export const metadata: Metadata = { title: "Tiket semua area" };

export default async function Halaman({ searchParams }: { searchParams: Promise<Parameter> }) {
  const pengguna = await wajibLogin("NOC");
  return (
    <Kerangka pengguna={pengguna} judul="Tiket semua area">
      <Ringkasan />
      <DaftarTiket pengguna={pengguna} parameter={await searchParams} />
    </Kerangka>
  );
}
