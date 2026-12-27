import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import type { Pengguna } from "@/lib/auth";
import { db } from "@/lib/db";
import { LABEL_KATEGORI, LABEL_PRIORITAS, LABEL_STATUS, jamWita, tanggalWita, waktuWita } from "@/lib/label";
import { detailTiket, riwayatTiket } from "@/lib/tiket";
import { TandaPrioritas, TeksStatus } from "./daftar-tiket";
import { FormBalasan } from "./form-balasan";
import { KelolaTiket } from "./kelola-tiket";
import { Kerangka } from "./kerangka";
import { Memuat } from "./memuat";
import { PanelTiket } from "./panel-tiket";
import { Riwayat } from "./riwayat";
import { TanggapanArea } from "./tanggapan-area";

function Foto({ foto }: { foto: { id: number; namaFile: string }[] }) {
  if (foto.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-3">
      {foto.map((f) => (
        <li key={f.id}>
          <a href={`/api/attachments/${f.id}`} target="_blank" rel="noopener" className="block">
            <img src={`/api/attachments/${f.id}`} alt={`Buka foto ${f.namaFile}`} loading="lazy" className="h-28 w-28 rounded-lg border border-garis bg-dasar object-cover" />
          </a>
        </li>
      ))}
    </ul>
  );
}

type IsiPesan = { pengirim: string; noc?: boolean; /** Ditulis oleh akun yang sedang membuka tiket, jadi di sisi kanan. */ sendiri: boolean; waktu: Date; isi: string; foto: { id: number; namaFile: string }[]; internal?: boolean };

function Pesan({ pengirim, noc, sendiri, waktu, isi, foto, internal }: IsiPesan) {
  return (
    <li className={`w-fit max-w-[92%] rounded-xl px-4 py-2.5 lg:max-w-[80%] ${sendiri ? "ml-auto rounded-br-sm" : "rounded-bl-sm"} ${internal ? "bg-catatan" : noc ? "bg-balasan" : "bg-dasar"}`}>
      <p className="flex flex-wrap items-baseline gap-x-2.5">
        <span className={`font-medium ${noc ? "text-utama" : ""}`}>{pengirim}</span>
        {internal && <span className="text-sm font-medium text-waspada">Catatan internal</span>}
        <span className="text-sm text-halus">{jamWita(waktu)}</span>
      </p>
      <p className="mt-1 max-w-[72ch] break-words whitespace-pre-wrap">{isi}</p>
      <Foto foto={foto} />
    </li>
  );
}

export async function DetailTiket({ pengguna, nomor }: { pengguna: Pengguna; nomor: string }) {
  const t = await detailTiket(pengguna, nomor);
  if (!t) notFound();
  const noc = pengguna.peran === "NOC";
  // Petugas tiket ini tetap ada di pilihan walaupun sudah dinonaktifkan.
  const [petugas, log] = noc
    ? await Promise.all([
        db.petugas.findMany({
          where: { OR: [{ aktif: true }, { id: t.petugas?.id ?? 0 }] },
          select: { id: true, nama: true, aktif: true },
          orderBy: { nama: "asc" },
        }),
        riwayatTiket(t.id),
      ])
    : [[], []];
  const petugasAktif = petugas.filter((p) => p.aktif);
  const rincian = [
    ["Area", t.area.nama],
    ["Lokasi", t.lokasi],
    ["Kategori", LABEL_KATEGORI[t.kategori]],
    // Untuk NOC, keduanya sudah ada di isian Kelola tiket.
    ...(noc && t.status !== "DITUTUP"
      ? []
      : [["Prioritas", LABEL_PRIORITAS[t.prioritas]], ["Petugas", t.petugas?.nama ?? "Belum ada"]]),
    ["Dibuat", waktuWita(t.dibuat)],
    ...(noc && (t.area.namaPic || t.area.waPic)
      ? [["Kontak PIC", [t.area.namaPic, t.area.waPic].filter(Boolean).join(", ")]]
      : []),
  ];
  const pesan: (IsiPesan & { id: number })[] = [
    { id: 0, pengirim: t.area.kode, sendiri: !noc, waktu: t.dibuat, isi: t.deskripsi, foto: t.attachments },
    ...t.messages.map((m) => {
      const dariNoc = m.user.peran === "NOC";
      return {
        id: m.id,
        pengirim: dariNoc ? (m.petugas ? `${m.petugas.nama}, NOC` : "NOC") : (m.user.area?.kode ?? ""),
        noc: dariNoc,
        sendiri: dariNoc === noc,
        waktu: m.dibuat,
        isi: m.isi,
        foto: m.attachments,
        internal: m.internal,
      };
    }),
  ];
  return (
    <Kerangka pengguna={pengguna} judul={t.judul}>
      <p className="-mt-3 mb-5 flex flex-wrap items-center gap-x-3 text-redup">
        <Link href={noc ? "/noc" : "/tiket"} className="-ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 font-medium text-utama hover:underline lg:min-h-8">
          <ArrowLeft size={18} strokeWidth={1.5} aria-hidden="true" />
          Daftar tiket
          <Memuat />
        </Link>
        <span className="tabular-nums">{t.nomor}</span>
        <TeksStatus status={t.status} />
        <TandaPrioritas prioritas={t.prioritas} />
      </p>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_296px]">
        <PanelTiket judul={!noc || t.status === "DITUTUP" ? "Rincian tiket" : t.status === "BARU" ? "Ambil dan kelola tiket" : "Kelola tiket"}>
          {noc && <KelolaTiket id={t.id} status={t.status} prioritas={t.prioritas} petugasId={t.petugas?.id} petugas={petugas} />}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 p-4 lg:grid-cols-[68px_minmax(0,1fr)] lg:gap-y-2">
            {rincian.map(([label, nilai]) => (
              <div key={label} className="min-w-0 lg:contents">
                <dt className="text-sm text-halus lg:text-[15px]">{label}</dt>
                <dd className="break-words">{nilai}</dd>
              </div>
            ))}
          </dl>
          {noc && <Riwayat log={log} />}
        </PanelTiket>
        <div className="min-w-0 space-y-5">
          <ol aria-label="Percakapan" className="panel space-y-3 p-4 lg:p-5">
            {pesan.map((p, i) => {
              const tanggal = tanggalWita(p.waktu);
              return (
                <Fragment key={p.id}>
                  {(i === 0 || tanggal !== tanggalWita(pesan[i - 1].waktu)) && (
                    <li className="flex items-center gap-3 text-[13px] text-halus before:h-px before:flex-1 before:bg-garis after:h-px after:flex-1 after:bg-garis">{tanggal}</li>
                  )}
                  <Pesan {...p} />
                </Fragment>
              );
            })}
          </ol>
          {!noc && t.status === "SELESAI" && <TanggapanArea id={t.id} />}
          {t.status === "DITUTUP" ? (
            <p className="px-1 text-redup">Tiket ini sudah {LABEL_STATUS.DITUTUP.toLowerCase()} dan tidak bisa dibalas</p>
          ) : (
            <FormBalasan ticketId={t.id} {...(noc && { petugas: petugasAktif, petugasId: petugasAktif.find((p) => p.id === t.petugas?.id)?.id })} />
          )}
        </div>
      </div>
    </Kerangka>
  );
}
