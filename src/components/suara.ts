"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const KUNCI = "suara-notifikasi";

/** Browser baru mengizinkan bunyi setelah halaman diklik, jadi "aktif" berarti benar-benar bisa berbunyi. */
export function useSuara() {
  const ctx = useRef<AudioContext | null>(null);
  const [aktif, setAktif] = useState(false);

  const nyalakan = useCallback(async () => {
    ctx.current ??= new AudioContext();
    await ctx.current.resume();
    setAktif(ctx.current.state === "running");
  }, []);

  useEffect(() => {
    const saatDiklik = (e: Event) => {
      // Tombol suara mengurus dirinya sendiri; tanpa ini suara menyala lalu langsung mati lagi.
      if (e.target instanceof Element && e.target.closest("[data-tombol-suara]")) return;
      if (localStorage.getItem(KUNCI) !== "mati") void nyalakan().catch(() => {});
    };
    window.addEventListener("pointerdown", saatDiklik, { once: true });
    window.addEventListener("keydown", saatDiklik, { once: true });
    return () => {
      window.removeEventListener("pointerdown", saatDiklik);
      window.removeEventListener("keydown", saatDiklik);
      void ctx.current?.close();
      ctx.current = null;
    };
  }, [nyalakan]);

  const bunyikan = useCallback(() => {
    const c = ctx.current;
    if (!c || c.state !== "running" || localStorage.getItem(KUNCI) === "mati") return;
    [880, 1175].forEach((nada, i) => {
      const mulai = c.currentTime + i * 0.18;
      const osilator = c.createOscillator();
      const volume = c.createGain();
      osilator.frequency.value = nada;
      volume.gain.setValueAtTime(0.0001, mulai);
      volume.gain.exponentialRampToValueAtTime(0.3, mulai + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, mulai + 0.35);
      osilator.connect(volume).connect(c.destination);
      osilator.start(mulai);
      osilator.stop(mulai + 0.36);
    });
  }, []);

  const ubah = useCallback(async () => {
    if (aktif) {
      localStorage.setItem(KUNCI, "mati");
      setAktif(false);
      return;
    }
    localStorage.setItem(KUNCI, "aktif");
    await nyalakan().catch(() => {});
    bunyikan();
  }, [aktif, nyalakan, bunyikan]);

  return { aktif, ubah, bunyikan };
}
