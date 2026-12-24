import Link from "next/link";
import type { ReactNode } from "react";
import type { Pengguna } from "@/lib/auth";
import { Lonceng } from "./notifikasi";
import { TombolKeluar } from "./tombol-keluar";

export function Kerangka({ pengguna, judul, children }: { pengguna: Pengguna; judul: string; children: ReactNode }) {
  const menu =
    pengguna.peran === "NOC"
      ? [["/noc", "Tiket"], ["/noc/area", "Area"], ["/noc/petugas", "Petugas"], ["/akun", "Password"]]
      : [["/tiket", "Tiket"], ["/akun", "Password"]];
  return (
    <>
      <header className="relative border-b border-garis bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 px-4 py-2">
          <p className="mr-auto py-1">
            <span className="font-bold text-utama">Spacenet NOC</span>
            <span className="block text-sm text-redup sm:ml-3 sm:inline sm:text-base">{pengguna.area?.kode ?? "Semua area"}</span>
          </p>
          <div className="sm:order-last"><Lonceng /></div>
          <nav aria-label="Menu utama" className="-ml-2 flex w-full flex-wrap items-center sm:w-auto sm:gap-2">
            {menu.map(([href, label]) => (
              <Link key={href} href={href} className="inline-flex min-h-11 items-center px-2 font-medium hover:underline">
                {label}
              </Link>
            ))}
            <TombolKeluar />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">{judul}</h1>
        {children}
      </main>
    </>
  );
}
