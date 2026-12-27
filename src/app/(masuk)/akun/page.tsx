import type { Metadata } from "next";
import { FormPassword } from "@/components/form-password";
import { Kerangka } from "@/components/kerangka";
import { wajibLogin } from "@/lib/halaman";

export const metadata: Metadata = { title: "Ganti password" };

export default async function Halaman() {
  const pengguna = await wajibLogin();
  return (
    <Kerangka pengguna={pengguna} judul="Ganti password">
      <p className="mb-6 max-w-prose text-redup">
        Akun ini dipakai bersama. Setelah diganti, beri tahu password barunya ke rekan yang juga memakainya.
      </p>
      <div className="panel max-w-xl p-4 lg:p-5"><FormPassword /></div>
    </Kerangka>
  );
}
