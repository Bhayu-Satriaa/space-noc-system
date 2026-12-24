import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormLogin } from "@/components/form-login";
import { penggunaSaatIni } from "@/lib/halaman";

export const metadata: Metadata = { title: "Masuk" };

export default async function Halaman() {
  if (await penggunaSaatIni()) redirect("/");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <p className="font-bold text-utama">Spacenet NOC</p>
      <h1 className="mt-1 text-2xl font-bold">Masuk ke layanan tiket</h1>
      <FormLogin />
      <p className="mt-6 text-sm text-redup">Lupa password area? Hubungi NOC untuk meresetnya.</p>
    </main>
  );
}
