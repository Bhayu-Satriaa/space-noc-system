import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { DaftarTiket } from "@/components/daftar-tiket";
import { Kerangka } from "@/components/kerangka";
import type { Parameter } from "@/lib/filter";
import { wajibLogin } from "@/lib/halaman";

export const metadata: Metadata = { title: "Tiket" };

export default async function Halaman({ searchParams }: { searchParams: Promise<Parameter> }) {
  const pengguna = await wajibLogin("AREA");
  return (
    <Kerangka
      pengguna={pengguna}
      judul="Tiket"
      aksi={
        <Link href="/tiket/baru" className="tombol">
          <Plus size={18} strokeWidth={1.5} aria-hidden="true" />
          Buat tiket
        </Link>
      }
    >
      <DaftarTiket pengguna={pengguna} parameter={await searchParams} />
    </Kerangka>
  );
}
