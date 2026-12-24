import type { Metadata } from "next";
import { FormTiket } from "@/components/form-tiket";
import { Kerangka } from "@/components/kerangka";
import { wajibLogin } from "@/lib/halaman";

export const metadata: Metadata = { title: "Buat tiket" };

export default async function Halaman() {
  const pengguna = await wajibLogin("AREA");
  return (
    <Kerangka pengguna={pengguna} judul="Buat tiket">
      <FormTiket />
    </Kerangka>
  );
}
