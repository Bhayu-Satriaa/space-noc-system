"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { JenisNotifikasi } from "@/generated/prisma/enums";
import { waktuWita } from "@/lib/label";
import { useSuara } from "./suara";

type Notif = {
  id: number;
  jenis: JenisNotifikasi;
  dibaca: boolean;
  dibuat: string;
  nomor: string;
  judul: string;
  url: string;
};
type Koneksi = "menyambung" | "tersambung" | "terputus" | "berakhir";

const LABEL_JENIS: Record<JenisNotifikasi, string> = {
  TIKET_BARU: "Tiket baru",
  BALASAN: "Balasan baru",
  STATUS_BERUBAH: "Status berubah",
  TIKET_DIBUKA_KEMBALI: "Tiket dibuka kembali",
};

const LAMA_POPUP_MS = 10_000;
const MAKS_POPUP = 3;
const JEDA_SAMBUNG_MS = 5000;
// Server mengirim denyut tiap 25 detik. Lebih lama dari ini berarti koneksi mati diam-diam.
const BATAS_DIAM_MS = 60_000;

const Konteks = createContext<{
  terbaru: Notif[];
  belumDibaca: number;
  koneksi: Koneksi;
  tandaiSemua: () => void;
  suara: ReturnType<typeof useSuara>;
} | null>(null);

const tandai = (isi: object) =>
  fetch("/api/notifications/baca", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(isi),
  }).catch(() => {});

export function PenyediaNotifikasi({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const suara = useSuara();
  const { bunyikan } = suara;
  const [terbaru, setTerbaru] = useState<Notif[]>([]);
  const [belumDibaca, setBelumDibaca] = useState(0);
  const [koneksi, setKoneksi] = useState<Koneksi>("menyambung");
  const [popup, setPopup] = useState<Notif[]>([]);
  // null sampai data pertama datang, supaya notifikasi lama tidak muncul sebagai pop-up.
  const sudahTampil = useRef<Set<number> | null>(null);

  const tutupPopup = useCallback((id: number) => setPopup((p) => p.filter((n) => n.id !== id)), []);

  /** Mengembalikan false jika sesi sudah berakhir. */
  const muat = useCallback(async () => {
    const res = await fetch("/api/notifications", { cache: "no-store" });
    if (res.status === 401) return false;
    if (!res.ok) throw new Error(`Status ${res.status}`);
    const data = (await res.json()) as { belumDibaca: number; terbaru: Notif[] };
    setTerbaru(data.terbaru);
    setBelumDibaca(data.belumDibaca);

    const tampil = sudahTampil.current;
    sudahTampil.current = new Set([...(tampil ?? []), ...data.terbaru.map((n) => n.id)]);
    const baru = tampil ? data.terbaru.filter((n) => !tampil.has(n.id)) : [];
    if (baru.length > 0) {
      bunyikan();
      setPopup((p) => [...baru, ...p].slice(0, MAKS_POPUP));
      baru.forEach((n) => setTimeout(() => tutupPopup(n.id), LAMA_POPUP_MS));
    }
    return true;
  }, [bunyikan, tutupPopup]);

  useEffect(() => {
    let berhenti = false;
    let sumber: EventSource | undefined;
    let ulang: ReturnType<typeof setTimeout> | undefined;
    let terakhir = Date.now();
    let memuat = false;
    let perluLagi = false;

    const akhiri = () => {
      berhenti = true;
      sumber?.close();
      setKoneksi("berakhir");
    };

    // Sinyal beruntun digabung: selama satu pengambilan berjalan, cukup diulang sekali setelahnya.
    async function segarkan() {
      if (memuat) return void (perluLagi = true);
      memuat = true;
      try {
        do {
          perluLagi = false;
          if (!(await muat())) return akhiri();
          if (berhenti) return;
          router.refresh();
        } while (perluLagi);
      } catch {
        if (!berhenti) jadwalkanUlang();
      } finally {
        memuat = false;
      }
    }

    function jadwalkanUlang() {
      sumber?.close();
      setKoneksi("terputus");
      clearTimeout(ulang);
      ulang = setTimeout(sambung, JEDA_SAMBUNG_MS);
    }

    function sambung() {
      if (berhenti) return;
      clearTimeout(ulang);
      sumber?.close();
      terakhir = Date.now();
      const s = (sumber = new EventSource("/api/events"));
      s.addEventListener("segar", () => {
        terakhir = Date.now();
        setKoneksi("tersambung");
        void segarkan();
      });
      s.addEventListener("denyut", () => (terakhir = Date.now()));
      s.addEventListener("keluar", akhiri);
      s.onerror = () => {
        if (berhenti || s !== sumber) return;
        setKoneksi("terputus");
        // CLOSED berarti server menolak, misalnya sesi berakhir atau server sedang dimulai ulang.
        if (s.readyState === EventSource.CLOSED) {
          jadwalkanUlang();
          void muat().then((ok) => ok || akhiri(), () => {});
        }
      };
    }

    sambung();
    const pengawas = setInterval(() => {
      if (!berhenti && Date.now() - terakhir > BATAS_DIAM_MS) sambung();
    }, 10_000);
    const offline = () => !berhenti && setKoneksi("terputus");
    window.addEventListener("online", sambung);
    window.addEventListener("offline", offline);
    return () => {
      berhenti = true;
      sumber?.close();
      clearTimeout(ulang);
      clearInterval(pengawas);
      window.removeEventListener("online", sambung);
      window.removeEventListener("offline", offline);
    };
  }, [muat, router]);

  // Notifikasi tiket yang sedang dilihat langsung dianggap dibaca.
  useEffect(() => {
    const periksa = () => {
      const n = terbaru.find((x) => !x.dibaca && x.url === pathname);
      if (n && document.visibilityState === "visible") void tandai({ nomor: n.nomor });
    };
    periksa();
    document.addEventListener("visibilitychange", periksa);
    return () => document.removeEventListener("visibilitychange", periksa);
  }, [terbaru, pathname]);

  return (
    <Konteks value={{ terbaru, belumDibaca, koneksi, tandaiSemua: () => void tandai({ semua: true }), suara }}>
      {koneksi === "terputus" && (
        <p role="status" className="bg-[#fde9c8] px-4 py-2 text-center text-[#6b4300]">
          Koneksi terputus. Tiket baru belum bisa muncul, sedang menyambung ulang…
        </p>
      )}
      {koneksi === "berakhir" && (
        <p role="alert" className="bg-[#f8dcd9] px-4 py-2 text-center text-bahaya">
          Sesi berakhir. <a href="/login" className="font-semibold underline">Login lagi</a>
        </p>
      )}
      {children}
      <ul aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-20 space-y-3 sm:left-auto sm:w-96">
        {popup.map((n) => (
          <li key={n.id} className="panel pointer-events-auto flex items-start gap-2 border-l-4 border-l-utama p-3 shadow-lg">
            <Link href={n.url} onClick={() => tutupPopup(n.id)} className="min-w-0 flex-1 hover:underline">
              <span className="block font-semibold text-utama">{LABEL_JENIS[n.jenis]}</span>
              <span className="line-clamp-2 font-medium break-words">{n.judul}</span>
              <span className="block text-sm text-redup">{n.nomor}</span>
            </Link>
            <button className="min-h-11 cursor-pointer px-2 font-medium hover:underline" aria-label={`Tutup notifikasi ${n.nomor}`} onClick={() => tutupPopup(n.id)}>
              Tutup
            </button>
          </li>
        ))}
      </ul>
    </Konteks>
  );
}

export function Lonceng() {
  const k = useContext(Konteks);
  const [buka, setBuka] = useState(false);
  const wadah = useRef<HTMLDivElement>(null);
  const tombol = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!buka) return;
    const klikLuar = (e: PointerEvent) => {
      if (!wadah.current?.contains(e.target as Node)) setBuka(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setBuka(false);
      tombol.current?.focus();
    };
    document.addEventListener("pointerdown", klikLuar);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", klikLuar);
      document.removeEventListener("keydown", escape);
    };
  }, [buka]);

  if (!k) return null;
  return (
    <div ref={wadah} className="flex items-center sm:relative">
      <button
        data-tombol-suara
        className="min-h-11 cursor-pointer px-2 text-sm font-medium text-redup hover:underline"
        aria-label={k.suara.aktif ? "Suara aktif, matikan" : "Aktifkan suara"}
        onClick={() => void k.suara.ubah()}
      >
        {k.suara.aktif ? "Suara aktif" : "Aktifkan suara"}
      </button>
      <button
        ref={tombol}
        className="relative inline-flex size-11 cursor-pointer items-center justify-center rounded-md hover:bg-dasar"
        aria-expanded={buka}
        aria-label={`Notifikasi, ${k.belumDibaca} belum dibaca`}
        onClick={() => setBuka(!buka)}
      >
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9M10 20a2.2 2.2 0 0 0 4 0" />
        </svg>
        {k.belumDibaca > 0 && (
          <span className="absolute top-0.5 right-0 min-w-5 rounded-full bg-bahaya px-1 text-center text-xs leading-5 font-bold text-white">
            {k.belumDibaca > 99 ? "99+" : k.belumDibaca}
          </span>
        )}
      </button>
      {buka && (
        <section aria-label="Notifikasi" className="panel absolute inset-x-4 top-full z-10 mt-1 max-h-[70dvh] overflow-y-auto shadow-lg sm:inset-x-auto sm:right-0 sm:w-96">
          <div className="flex items-center justify-between gap-2 border-b border-garis px-4 py-1">
            <h2 className="font-semibold">Notifikasi</h2>
            <button className="min-h-11 cursor-pointer text-sm font-medium text-utama hover:underline disabled:cursor-default disabled:text-redup disabled:no-underline" disabled={k.belumDibaca === 0} onClick={k.tandaiSemua}>
              Tandai semua dibaca
            </button>
          </div>
          {k.terbaru.length === 0 ? (
            <p className="px-4 py-8 text-center text-redup">Belum ada notifikasi.</p>
          ) : (
            <ul className="divide-y divide-garis">
              {k.terbaru.map((n) => (
                <li key={n.id}>
                  <Link href={n.url} onClick={() => setBuka(false)} className={`block px-4 py-3 hover:bg-dasar ${n.dibaca ? "" : "bg-[#e8f3f5]"}`}>
                    <span className={`block ${n.dibaca ? "" : "font-semibold"}`}>
                      {LABEL_JENIS[n.jenis]}
                      {!n.dibaca && <span className="sr-only"> (belum dibaca)</span>}
                    </span>
                    <span className="line-clamp-2 break-words">{n.judul}</span>
                    <span className="block text-sm text-redup">{n.nomor}, {waktuWita(new Date(n.dibuat))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
