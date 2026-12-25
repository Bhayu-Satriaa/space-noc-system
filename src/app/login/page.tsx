import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormLogin } from "@/components/form-login";
import { GambarSwitch } from "@/components/switch";
import { penggunaSaatIni } from "@/lib/halaman";

export const metadata: Metadata = { title: "Masuk" };

export default async function Halaman() {
  if (await penggunaSaatIni()) redirect("/");
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1">
      <div className="flex flex-col justify-between gap-6 bg-[#14191b] px-6 py-6 text-white lg:p-12">
        <p className="text-[17px] font-semibold">Spacenet NOC</p>
        <div className="mx-auto w-full max-w-[560px]"><GambarSwitch /></div>
        <p className="hidden max-w-[40ch] text-[#b4bcbf] lg:block">Laporan gangguan jaringan dari setiap area langsung sampai ke petugas NOC</p>
      </div>
      <main className="mx-auto flex w-full max-w-sm flex-col px-6 py-10 lg:justify-center">
        <h1 className="text-2xl leading-8 font-medium">Masuk ke layanan tiket</h1>
        <FormLogin />
        <p className="mt-6 text-sm text-redup">Lupa password area? Hubungi NOC untuk meresetnya.</p>
      </main>
    </div>
  );
}
