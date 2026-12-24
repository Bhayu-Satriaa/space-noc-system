"use client";

import { useState } from "react";

/** Mengirim JSON atau FormData ke API. Mengembalikan isi respons, atau null jika gagal. */
export function useKirim() {
  const [mengirim, setMengirim] = useState(false);
  const [kesalahan, setKesalahan] = useState<string | null>(null);

  async function kirim(url: string, isi: unknown = {}): Promise<Record<string, unknown> | null> {
    setMengirim(true);
    setKesalahan(null);
    try {
      const res = await fetch(
        url,
        isi instanceof FormData
          ? { method: "POST", body: isi }
          : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(isi) },
      );
      const data = await res.json().catch(() => null);
      if (res.ok) return data ?? {};
      setKesalahan(data?.pesan ?? "Server sedang bermasalah. Coba lagi.");
    } catch {
      setKesalahan("Tidak bisa terhubung ke server. Periksa koneksi, lalu coba lagi.");
    } finally {
      setMengirim(false);
    }
    return null;
  }

  return { kirim, mengirim, kesalahan, setKesalahan };
}
