import type { Metadata } from "next";
import { KelolaArea } from "@/components/kelola-area";
import { Kerangka } from "@/components/kerangka";
import { db } from "@/lib/db";
import { wajibLogin } from "@/lib/halaman";

export const metadata: Metadata = { title: "Area" };

export default async function Halaman() {
  const pengguna = await wajibLogin("NOC");
  const area = await db.area.findMany({ include: { user: { select: { username: true } } }, orderBy: { nama: "asc" } });
  return (
    <Kerangka pengguna={pengguna} judul="Area">
      <KelolaArea area={area.map(({ user, ...a }) => ({ ...a, username: user?.username }))} />
    </Kerangka>
  );
}
