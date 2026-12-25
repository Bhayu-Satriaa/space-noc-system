"use client";

import { LogOut } from "lucide-react";
import { useKirim } from "./kirim";

export function TombolKeluar({ className }: { className: string }) {
  const { kirim, mengirim, kesalahan } = useKirim();
  return (
    <>
      <button
        className={`${className} cursor-pointer`}
        disabled={mengirim}
        onClick={async () => {
          if (await kirim("/api/auth/logout")) window.location.assign("/login");
        }}
      >
        <LogOut size={18} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
        Keluar
      </button>
      {kesalahan && <p role="alert" className="px-2 text-sm text-bahaya">Gagal keluar. Coba lagi.</p>}
    </>
  );
}
