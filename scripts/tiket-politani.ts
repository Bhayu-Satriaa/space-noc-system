/** Memasukkan tiket contoh POLITANI beserta balasannya. Boleh dipakai di server.
 *  Isi:   npm run data:politani
 *  Hapus: npm run data:politani -- hapus */
import "dotenv/config";
import { readFileSync } from "node:fs";
import type { Kategori, Peran, Prioritas, StatusTiket } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { kirimSinyal } from "@/lib/sinyal";

type Tiket = {
  nomor: string; judul: string; kategori: Kategori; lokasi: string; deskripsi: string; prioritas: Prioritas; status: StatusTiket;
  petugas: string | null; dibuat: string; diperbarui: string; diselesaikan: string | null; ditutup: string | null;
  pesan: { oleh: Peran; petugas: string | null; isi: string; internal: boolean; dibuat: string }[];
  log: { oleh: Peran | null; aksi: string; nilaiLama: string | null; nilaiBaru: string | null; dibuat: string }[];
};

const KODE = "POLITANI";
const data: Tiket[] = JSON.parse(readFileSync(new URL("./politani.json", import.meta.url), "utf8"));
const tanggal = (t: string | null) => (t ? new Date(t) : null);

try {
  await db.$transaction(async (tx) => {
    const area = await tx.area.findUniqueOrThrow({ where: { kode: KODE }, include: { user: true } });
    const noc = await tx.user.findFirstOrThrow({ where: { peran: "NOC" } });
    if (!area.user) throw new Error(`Akun area ${KODE} belum ada. Jalankan: npm run db:seed`);
    const akun: Record<Peran, number> = { AREA: area.user.id, NOC: noc.id };

    // Waktu dibuat tepat sampai milidetik, jadi tiket asli tidak ikut cocok.
    const milikContoh = { areaId: area.id, OR: data.map((t) => ({ judul: t.judul, dibuat: new Date(t.dibuat) })) };

    if (process.argv[2] === "hapus") {
      const { count } = await tx.ticket.deleteMany({ where: milikContoh });
      console.log(`${count} tiket contoh ${KODE} dihapus. Tiket lain tidak diubah.`);
    } else {
      const ada = await tx.ticket.count({ where: milikContoh });
      if (ada) return console.log(`Sudah ada ${ada} tiket contoh ${KODE}. Tidak ada yang ditambahkan.`);

      const petugas = new Map<string, number>();
      for (const nama of new Set(data.flatMap((t) => [t.petugas, ...t.pesan.map((p) => p.petugas)])))
        if (nama) petugas.set(nama, ((await tx.petugas.findFirst({ where: { nama } })) ?? (await tx.petugas.create({ data: { nama } }))).id);
      const idPetugas = (nama: string | null) => (nama ? petugas.get(nama)! : null);

      for (const { nomor, petugas: p, pesan, log, ...t } of data) {
        const periode = nomor.split("-")[1];
        // Melanjutkan nomor yang sudah terpakai, jadi tidak bentrok dengan tiket asli.
        const { nomorTerakhir } = await tx.ticketCounter.upsert({
          where: { areaId_periode: { areaId: area.id, periode } },
          create: { areaId: area.id, periode, nomorTerakhir: 1 },
          update: { nomorTerakhir: { increment: 1 } },
        });
        await tx.ticket.create({
          data: {
            ...t,
            nomor: `${KODE}-${periode}-${String(nomorTerakhir).padStart(4, "0")}`,
            areaId: area.id,
            petugasId: idPetugas(p),
            dibuat: new Date(t.dibuat),
            diperbarui: new Date(t.diperbarui),
            diselesaikan: tanggal(t.diselesaikan),
            ditutup: tanggal(t.ditutup),
            messages: { createMany: { data: pesan.map(({ oleh, petugas: q, ...m }) => ({ ...m, userId: akun[oleh], petugasId: idPetugas(q), dibuat: new Date(m.dibuat) })) } },
            logs: { createMany: { data: log.map(({ oleh, ...l }) => ({ ...l, userId: oleh && akun[oleh], dibuat: new Date(l.dibuat) })) } },
          },
        });
      }
      console.log(`${data.length} tiket ${KODE} dan ${data.reduce((n, t) => n + t.pesan.length, 0)} balasan ditambahkan.`);
    }
    await kirimSinyal(tx, { jenis: "tiket", areaId: area.id });
  }, { timeout: 120_000 });
} finally {
  await db.$disconnect();
}
