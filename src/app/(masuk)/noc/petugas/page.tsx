import type { Metadata } from "next";
import { KelolaPetugas } from "@/components/kelola-petugas";
import { Kerangka } from "@/components/kerangka";
import { db } from "@/lib/db";
import { wajibLogin } from "@/lib/halaman";

export const metadata: Metadata = { title: "Petugas" };

export default async function Halaman() {
  const pengguna = await wajibLogin("NOC");
  const petugas = await db.petugas.findMany({ orderBy: [{ aktif: "desc" }, { nama: "asc" }] });
  return (
    <Kerangka pengguna={pengguna} judul="Petugas">
      <KelolaPetugas petugas={petugas} />
    </Kerangka>
  );
}
