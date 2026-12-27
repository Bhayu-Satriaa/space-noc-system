"use client";

import { Building2, KeyRound, Menu as IkonMenu, Ticket, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { Peran } from "@/generated/prisma/enums";
import { Memuat } from "./memuat";
import { TombolKeluar } from "./tombol-keluar";

const IKON = { size: 18, strokeWidth: 1.5, "aria-hidden": true, className: "shrink-0" } as const;
const BARIS = "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-redup transition-colors hover:bg-angkat lg:min-h-9";

const UTAMA = {
  NOC: [
    { href: "/noc", label: "Tiket", Ikon: Ticket },
    { href: "/noc/area", label: "Area", Ikon: Building2 },
    { href: "/noc/petugas", label: "Petugas", Ikon: Users },
  ],
  AREA: [{ href: "/tiket", label: "Tiket", Ikon: Ticket }],
};

function Tautan({ href, label, Ikon }: { href: string; label: string; Ikon: typeof Ticket }) {
  const pathname = usePathname();
  // Halaman detail tiket tetap termasuk menu Tiket.
  const aktif = pathname === href || pathname.startsWith(href === "/noc" ? "/noc/tiket/" : `${href}/`);
  return (
    <Link href={href} aria-current={aktif ? "page" : undefined} className={`${BARIS} aria-[current]:bg-aktif aria-[current]:font-medium aria-[current]:text-white`}>
      <Ikon {...IKON} />
      {label}
      <Memuat />
    </Link>
  );
}

export function MenuUtama({ peran }: { peran: Peran }) {
  return (
    <nav aria-label="Menu utama" className="space-y-0.5">
      {UTAMA[peran].map((m) => <Tautan key={m.href} {...m} />)}
    </nav>
  );
}

export function MenuAkun() {
  return (
    <nav aria-label="Akun" className="space-y-0.5">
      <Tautan href="/akun" label="Password" Ikon={KeyRound} />
      <TombolKeluar className={BARIS} />
    </nav>
  );
}

export function MenuHp({ peran }: { peran: Peran }) {
  const pathname = usePathname();
  // Menyimpan halaman tempat menu dibuka, jadi menu tertutup sendiri setelah pindah halaman.
  const [dibukaDi, setDibukaDi] = useState<string | null>(null);
  const buka = dibukaDi === pathname;
  return (
    <>
      <button
        className="-ml-2 inline-flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-angkat"
        aria-expanded={buka}
        aria-controls="menu-hp"
        aria-label={buka ? "Tutup menu" : "Buka menu"}
        onClick={() => setDibukaDi(buka ? null : pathname)}
      >
        {buka ? <X {...IKON} size={20} /> : <IkonMenu {...IKON} size={20} />}
      </button>
      {buka && (
        <div id="menu-hp" className="absolute inset-x-0 top-full z-10 space-y-2 border-t border-garis bg-malam p-4 shadow-[0_8px_24px_rgba(0,0,0,0.16)]">
          <MenuUtama peran={peran} />
          <div className="border-t border-garis pt-2"><MenuAkun /></div>
        </div>
      )}
    </>
  );
}
