import type { Metadata } from "next";
import Link from "next/link";
import { DaftarTiket } from "@/components/daftar-tiket";
import { Kerangka } from "@/components/kerangka";
import type { Parameter } from "@/lib/filter";
import { wajibLogin } from "@/lib/halaman";

export const metadata: Metadata = { title: "Tiket" };

export default async function Halaman({ searchParams }: { searchParams: Promise<Parameter> }) {
  const pengguna = await wajibLogin("AREA");
  return (
    <Kerangka pengguna={pengguna} judul={`Tiket ${pengguna.area?.nama}`}>
      <Link href="/tiket/baru" className="tombol mb-6 w-full sm:w-auto">Buat tiket</Link>
      <DaftarTiket pengguna={pengguna} parameter={await searchParams} />
    </Kerangka>
  );
}
