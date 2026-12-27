import type { ReactNode } from "react";
import type { Pengguna } from "@/lib/auth";
import { ringkasanHalaman } from "@/lib/halaman";
import { LampuArea } from "./lampu";
import { Logo } from "./logo";
import { MenuAkun, MenuHp, MenuUtama } from "./menu";
import { Lonceng } from "./notifikasi";

type Props = { pengguna: Pengguna; judul: string; aksi?: ReactNode; areaDipilih?: number; children: ReactNode };

export async function Kerangka({ pengguna, judul, aksi, areaDipilih, children }: Props) {
  const area = pengguna.peran === "NOC" ? (await ringkasanHalaman(pengguna)).area : [];
  const pemilik = pengguna.area?.nama ?? "Semua area";
  return (
    <div className="relative lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="gelap sticky top-0 hidden h-dvh flex-col overflow-y-auto px-4 py-5 lg:flex">
        <div className="mb-6 flex items-start gap-2.5 px-2">
          <Logo className="mt-0.5 h-auto w-7" />
          <div className="min-w-0">
            <p className="text-[17px] font-semibold">Spacenet NOC</p>
            <p className="text-sm text-halus">{pemilik}</p>
          </div>
        </div>
        <MenuUtama peran={pengguna.peran} />
        {area.length > 0 && (
          <section aria-labelledby="judul-lampu" className="mt-6 mb-6">
            <h2 id="judul-lampu" className="mb-2 px-2 text-[13px] text-halus">Tiket aktif per area</h2>
            <LampuArea area={area} dipilih={areaDipilih} />
          </section>
        )}
        <div className="mt-auto"><MenuAkun /></div>
      </aside>
      <div className="min-w-0">
        <header className="gelap relative lg:hidden">
          <div className="flex min-h-14 items-center gap-1 px-4">
            <MenuHp peran={pengguna.peran} />
            <Logo className="mr-1.5 h-auto w-6" />
            <p className="mr-auto min-w-0 pr-24 font-semibold">
              Spacenet NOC
              <span className="block truncate text-[13px] leading-4 font-normal text-halus">{pemilik}</span>
            </p>
          </div>
        </header>
        <main className="mx-auto max-w-[1280px] px-4 pt-5 pb-12 lg:px-8 lg:pt-6">
          <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 lg:pr-48">
            <h1 className="min-w-0 flex-1 basis-60 text-2xl leading-8 font-medium break-words">{judul}</h1>
            {aksi}
          </div>
          {children}
        </main>
      </div>
      {/* Satu lonceng untuk HP dan desktop, ditempatkan di pojok kanan atas. */}
      <div className="absolute top-1.5 right-3 z-20 lg:top-5 lg:right-7"><Lonceng /></div>
    </div>
  );
}
