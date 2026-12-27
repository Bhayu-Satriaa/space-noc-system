"use client";

import { useEffect, useState } from "react";
import { usia, waktuWita } from "@/lib/label";

/** "12 mnt lalu", diperbarui tiap menit. `sekarang` dari server supaya tampilan awalnya sama. */
export function Usia({ waktu, sekarang, sambung }: { waktu: Date; sekarang: number; /** Di tengah kalimat: "baru saja". */ sambung?: boolean }) {
  const [kini, setKini] = useState(sekarang);
  useEffect(() => {
    const perbarui = () => setKini(Date.now());
    perbarui();
    const t = setInterval(perbarui, 60_000);
    return () => clearInterval(t);
  }, []);
  return <time dateTime={waktu.toISOString()} title={waktuWita(waktu)}>{sambung ? usia(waktu, kini).replace("Baru", "baru") : usia(waktu, kini)}</time>;
}
