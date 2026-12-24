"use client";

import { useKirim } from "./kirim";

export function TombolKeluar() {
  const { kirim, mengirim, kesalahan } = useKirim();
  return (
    <>
      {kesalahan && <span role="alert" className="text-sm text-bahaya">Gagal keluar. Coba lagi.</span>}
      <button
        className="min-h-11 cursor-pointer px-2 font-medium hover:underline"
        disabled={mengirim}
        onClick={async () => {
          if (await kirim("/api/auth/logout")) window.location.assign("/login");
        }}
      >
        Keluar
      </button>
    </>
  );
}
