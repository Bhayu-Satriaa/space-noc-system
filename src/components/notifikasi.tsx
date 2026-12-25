"use client";

import { Bell, Volume2, VolumeX, X } from "lucide-react";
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
        <p role="status" className="bg-[#fbeecd] px-4 py-2 text-center text-waspada">
          Koneksi terputus. Tiket baru belum bisa muncul, sedang menyambung ulang…
        </p>
      )}
      {koneksi === "berakhir" && (
        <p role="alert" className="bg-[#f8dcd9] px-4 py-2 text-center text-bahaya">
          Sesi berakhir. <a href="/login" className="font-medium underline">Login lagi</a>
        </p>
      )}
      {children}
      <ul aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-20 space-y-3 sm:left-auto sm:w-96">
        {popup.map((n) => (
          <li key={n.id} className="panel pointer-events-auto flex items-start gap-2 py-3 pr-2 pl-4 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
            <Link href={n.url} onClick={() => tutupPopup(n.id)} className="min-w-0 flex-1 hover:underline">
              <span className="block text-sm text-utama">{LABEL_JENIS[n.jenis]}</span>
              <span className="line-clamp-2 font-medium break-words">{n.judul}</span>
              <span className="block text-sm text-redup">{n.nomor}</span>
            </Link>
            <button className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-redup transition-colors hover:bg-angkat lg:size-9" aria-label={`Tutup notifikasi ${n.nomor}`} onClick={() => tutupPopup(n.id)}>
              <X size={18} strokeWidth={1.5} aria-hidden="true" />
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
    <div ref={wadah} className="flex items-center gap-1 sm:relative">
      <button
        data-tombol-suara
        className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-2 text-sm text-redup transition-colors hover:bg-angkat max-lg:text-white max-lg:outline-white max-lg:hover:bg-white/15 lg:min-h-10"
        aria-label={k.suara.aktif ? "Suara aktif, matikan" : "Aktifkan suara"}
        onClick={() => void k.suara.ubah()}
      >
        {k.suara.aktif ? <Volume2 size={18} strokeWidth={1.5} aria-hidden="true" /> : <VolumeX size={18} strokeWidth={1.5} aria-hidden="true" />}
        <span className="hidden sm:inline">{k.suara.aktif ? "Suara aktif" : "Aktifkan suara"}</span>
      </button>
      <button
        ref={tombol}
        className="relative inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-redup transition-colors hover:bg-angkat max-lg:text-white max-lg:outline-white max-lg:hover:bg-white/15 lg:size-10"
        aria-expanded={buka}
        aria-label={`Notifikasi, ${k.belumDibaca} belum dibaca`}
        onClick={() => setBuka(!buka)}
      >
        <Bell size={20} strokeWidth={1.5} aria-hidden="true" />
        {k.belumDibaca > 0 && (
          <span className="absolute top-0.5 right-0 min-w-5 rounded-full bg-bahaya px-1 text-center text-xs leading-5 font-medium text-white tabular-nums">
            {k.belumDibaca > 99 ? "99+" : k.belumDibaca}
          </span>
        )}
      </button>
      {buka && (
        <section aria-label="Notifikasi" className="panel fixed inset-x-4 top-16 z-10 max-h-[70dvh] overflow-y-auto shadow-[0_8px_24px_rgba(0,0,0,0.08)] sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-1 sm:w-96">
          <div className="flex items-center justify-between gap-2 border-b border-garis px-4 py-1">
            <h2 className="font-medium">Notifikasi</h2>
            <button className="min-h-11 cursor-pointer text-sm font-medium text-utama hover:underline disabled:cursor-default disabled:text-redup disabled:no-underline" disabled={k.belumDibaca === 0} onClick={k.tandaiSemua}>
              Tandai semua dibaca
            </button>
          </div>
          {k.terbaru.length === 0 ? (
            <p className="px-4 py-8 text-center text-redup">Belum ada notifikasi</p>
          ) : (
            <ul className="divide-y divide-garis">
              {k.terbaru.map((n) => (
                <li key={n.id}>
                  <Link href={n.url} onClick={() => setBuka(false)} className={`block px-4 py-3 transition-colors hover:bg-angkat focus-visible:-outline-offset-2 ${n.dibaca ? "" : "garis-kiri bg-balasan before:bg-utama"}`}>
                    <span className={`block ${n.dibaca ? "" : "font-medium"}`}>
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
