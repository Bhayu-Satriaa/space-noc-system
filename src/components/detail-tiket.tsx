import Link from "next/link";
import { notFound } from "next/navigation";
import type { Pengguna } from "@/lib/auth";
import { db } from "@/lib/db";
import { LABEL_KATEGORI, LABEL_PRIORITAS, LABEL_STATUS, waktuWita } from "@/lib/label";
import { detailTiket, riwayatTiket } from "@/lib/tiket";
import { LencanaStatus } from "./daftar-tiket";
import { FormBalasan } from "./form-balasan";
import { KelolaTiket } from "./kelola-tiket";
import { Kerangka } from "./kerangka";
import { Riwayat } from "./riwayat";
import { TanggapanArea } from "./tanggapan-area";

function Foto({ foto }: { foto: { id: number; namaFile: string }[] }) {
  if (foto.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-3">
      {foto.map((f) => (
        <li key={f.id}>
          <a href={`/api/attachments/${f.id}`} target="_blank" rel="noopener" className="block">
            <img src={`/api/attachments/${f.id}`} alt={`Buka foto ${f.namaFile}`} loading="lazy" className="h-28 w-28 rounded-md border border-garis bg-dasar object-cover" />
          </a>
        </li>
      ))}
    </ul>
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
    ["Prioritas", LABEL_PRIORITAS[t.prioritas]],
    ["Petugas", t.petugas?.nama ?? "Belum ada"],
    ["Dibuat", waktuWita(t.dibuat)],
    ...(noc && (t.area.namaPic || t.area.waPic)
      ? [["Kontak PIC", [t.area.namaPic, t.area.waPic].filter(Boolean).join(", ")]]
      : []),
  ];
  return (
    <Kerangka pengguna={pengguna} judul={t.judul}>
      <p className="-mt-4 mb-6 flex flex-wrap items-center gap-3">
        <LencanaStatus status={t.status} />
        <span className="text-redup">{t.nomor}</span>
        <Link href={noc ? "/noc" : "/tiket"} className="font-medium text-utama underline">Kembali ke daftar</Link>
      </p>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-4 lg:order-last">
        <dl className="panel grid grid-cols-2 gap-3 p-4 lg:grid-cols-1">
          {rincian.map(([label, nilai]) => (
            <div key={label} className="min-w-0">
              <dt className="text-sm text-redup">{label}</dt>
              <dd className="font-medium break-words">{nilai}</dd>
            </div>
          ))}
        </dl>
        {noc && <KelolaTiket id={t.id} status={t.status} prioritas={t.prioritas} petugasId={t.petugas?.id} petugas={petugas} />}
        {noc && <Riwayat log={log} />}
        </div>
        <div className="min-w-0 space-y-4">
          <section className="panel p-4">
            <h2 className="font-semibold">Deskripsi</h2>
            <p className="mt-2 break-words whitespace-pre-wrap">{t.deskripsi}</p>
            <Foto foto={t.attachments} />
          </section>
          {t.messages.length > 0 && (
            <section aria-label="Percakapan">
              <ol className="space-y-4">
                {t.messages.map((m) => {
                  const milikSendiri = m.user.peran === pengguna.peran;
                  const pengirim = m.user.peran === "NOC" ? (m.petugas ? `NOC (${m.petugas.nama})` : "NOC") : m.user.area?.kode;
                  return (
                    <li key={m.id} className={`panel p-4 ${m.internal ? "ml-6 border-dashed border-[#a87a1e] bg-[#fff8e8] sm:ml-16" : milikSendiri ? "ml-6 bg-[#e8f3f5] sm:ml-16" : "mr-6 sm:mr-16"}`}>
                      <p className="text-sm">
                        <span className="font-semibold">{pengirim}</span>{" "}
                        {m.internal && <span className="font-semibold text-[#6b4300]">Catatan internal</span>}{" "}
                        <span className="text-redup">{waktuWita(m.dibuat)}</span>
                      </p>
                      <p className="mt-1 break-words whitespace-pre-wrap">{m.isi}</p>
                      <Foto foto={m.attachments} />
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
          {!noc && t.status === "SELESAI" && <TanggapanArea id={t.id} />}
          {t.status === "DITUTUP" ? (
            <p className="panel p-4 text-redup">Tiket ini sudah {LABEL_STATUS.DITUTUP.toLowerCase()} dan tidak bisa dibalas.</p>
          ) : (
            <FormBalasan ticketId={t.id} {...(noc && { petugas: petugasAktif, petugasId: petugasAktif.find((p) => p.id === t.petugas?.id)?.id })} />
          )}
        </div>
      </div>
    </Kerangka>
  );
}
