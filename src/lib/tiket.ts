import type { Kategori, Prioritas, Prisma, StatusTiket } from "@/generated/prisma/client";
import { STATUS_AKTIF } from "./alur";
import type { Pengguna } from "./auth";
import { db } from "./db";
import { denganFoto, type FotoSiap } from "./foto";
import { IsianSalah } from "./isian";
import { beriTahu } from "./notifikasi";
import { kirimSinyal } from "./sinyal";

export const PER_HALAMAN = 25;

/**
 * Batas data per peran. Setiap query tiket WAJIB menyertakan hasil fungsi ini
 * di dalam AND, supaya filter dari pengguna tidak bisa menimpanya.
 */
export function batasTiket(pengguna: Pengguna): Prisma.TicketWhereInput {
  if (pengguna.peran === "NOC") return {};
  if (pengguna.areaId === null) throw new Error("Akun area tanpa area");
  return { areaId: pengguna.areaId };
}

/** Pesan yang boleh dilihat. Catatan internal hanya untuk NOC. */
const batasPesan = (pengguna: Pengguna): Prisma.MessageWhereInput =>
  pengguna.peran === "NOC" ? {} : { internal: false };

export type FilterTiket = {
  areaId?: number;
  status?: StatusTiket;
  /** Hanya tiket yang belum selesai. Diabaikan jika status diisi. */
  aktif?: boolean;
  prioritas?: Prioritas;
  petugasId?: number;
  cari?: string;
  halaman?: number;
};

export async function daftarTiket(pengguna: Pengguna, filter: FilterTiket = {}) {
  const contains = filter.cari?.replace(/[\\%_]/g, "\\$&");
  const where: Prisma.TicketWhereInput = {
    AND: [
      batasTiket(pengguna),
      {
        areaId: filter.areaId,
        status: filter.status ?? (filter.aktif ? { in: STATUS_AKTIF[pengguna.peran] } : undefined),
        prioritas: filter.prioritas,
        petugasId: filter.petugasId,
      },
      contains
        ? {
            OR: [
              { nomor: { contains, mode: "insensitive" } },
              { judul: { contains, mode: "insensitive" } },
              { lokasi: { contains, mode: "insensitive" } },
            ],
          }
        : {},
    ],
  };
  // Di tab Aktif, yang paling mendesak di atas. Urutan enum: Rendah, Sedang, Tinggi, Kritis.
  const mendesakDulu = filter.aktif && !filter.status;
  const [tiket, total] = await Promise.all([
    db.ticket.findMany({
      where,
      select: {
        id: true,
        nomor: true,
        judul: true,
        kategori: true,
        lokasi: true,
        prioritas: true,
        status: true,
        dibuat: true,
        petugas: { select: { nama: true } },
        // Balasan terakhir. Catatan internal tidak dihitung, karena customer tidak melihatnya.
        messages: { where: { internal: false }, select: { dibuat: true, user: { select: { peran: true } } }, orderBy: { id: "desc" }, take: 1 },
      },
      orderBy: [...(mendesakDulu ? [{ prioritas: "desc" as const }] : []), { dibuat: "desc" }, { id: "desc" }],
      skip: ((filter.halaman ?? 1) - 1) * PER_HALAMAN,
      take: PER_HALAMAN,
    }),
    db.ticket.count({ where }),
  ]);
  return { tiket, total };
}

const pilihFoto = { select: { id: true, namaFile: true }, orderBy: { id: "asc" } } as const;

export function detailTiket(pengguna: Pengguna, nomor: string) {
  return db.ticket.findFirst({
    where: { AND: [batasTiket(pengguna), { nomor }] },
    select: {
      id: true,
      nomor: true,
      judul: true,
      kategori: true,
      lokasi: true,
      deskripsi: true,
      prioritas: true,
      status: true,
      dibuat: true,
      area: { select: { kode: true, nama: true, namaPic: true, waPic: true } },
      petugas: { select: { id: true, nama: true } },
      attachments: { ...pilihFoto, where: { messageId: null } },
      messages: {
        where: batasPesan(pengguna),
        select: {
          id: true,
          isi: true,
          internal: true,
          dibuat: true,
          user: { select: { peran: true, area: { select: { kode: true } } } },
          petugas: { select: { nama: true } },
          attachments: pilihFoto,
        },
        orderBy: { id: "asc" },
      },
    },
  });
}

export function cariFoto(pengguna: Pengguna, id: number) {
  return db.attachment.findFirst({
    where: {
      id,
      ticket: batasTiket(pengguna),
      ...(pengguna.peran !== "NOC" && { NOT: { message: { internal: true } } }),
    },
    select: { path: true, tipe: true },
  });
}

/** Riwayat hanya untuk NOC, karena memuat pekerjaan internal. */
export function riwayatTiket(ticketId: number) {
  return db.ticketLog.findMany({
    where: { ticketId },
    select: {
      id: true,
      aksi: true,
      nilaiLama: true,
      nilaiBaru: true,
      dibuat: true,
      user: { select: { peran: true, area: { select: { kode: true } } } },
    },
    orderBy: { id: "desc" },
  });
}

/** Jumlah tiket per status yang boleh dilihat pengguna. Keadaan per area hanya untuk NOC. */
export async function ringkasan(pengguna: Pengguna) {
  const [baris, area] = await Promise.all([
    db.ticket.groupBy({ by: ["areaId", "status", "prioritas"], where: batasTiket(pengguna), _count: true }),
    pengguna.peran === "NOC" ? db.area.findMany({ select: { id: true, kode: true, aktif: true }, orderBy: { kode: "asc" } }) : [],
  ]);
  const jumlah = (cocok: (b: (typeof baris)[number]) => boolean) =>
    baris.filter(cocok).reduce((n, b) => n + b._count, 0);
  const aktif = (b: (typeof baris)[number]) => STATUS_AKTIF.NOC.includes(b.status);
  return {
    perStatus: (status: StatusTiket, areaId?: number) =>
      jumlah((b) => b.status === status && (areaId === undefined || b.areaId === areaId)),
    kritis: (areaId?: number) =>
      jumlah((b) => aktif(b) && b.prioritas === "KRITIS" && (areaId === undefined || b.areaId === areaId)),
    area: area.map((a) => ({
      ...a,
      tiketAktif: jumlah((b) => b.areaId === a.id && aktif(b)),
      adaKritis: baris.some((b) => b.areaId === a.id && aktif(b) && b.prioritas === "KRITIS"),
    })),
  };
}

/** Tiket aktif yang paling lama dibuat. */
export function tiketTertua(pengguna: Pengguna, areaId?: number) {
  return db.ticket.findFirst({
    where: { AND: [batasTiket(pengguna), { areaId, status: { in: STATUS_AKTIF[pengguna.peran] } }] },
    select: { nomor: true, dibuat: true },
    orderBy: [{ dibuat: "asc" }, { id: "asc" }],
  });
}

/** Mengunci tiket sampai transaksi selesai, supaya statusnya tidak berubah di tengah jalan. */
export async function kunciTiket(tx: Prisma.TransactionClient, pengguna: Pengguna, id: number) {
  await tx.$queryRaw`SELECT id FROM tickets WHERE id = ${id} FOR UPDATE`;
  const tiket = await tx.ticket.findFirst({
    where: { AND: [batasTiket(pengguna), { id }] },
    include: { petugas: true },
  });
  if (!tiket) throw new IsianSalah("Tiket tidak ditemukan.", 404);
  return tiket;
}

/** "2612" untuk Desember 2026, menurut waktu WITA (UTC+8). */
export function periodeWita(waktu: Date) {
  return new Date(waktu.getTime() + 8 * 3_600_000).toISOString().slice(2, 7).replace("-", "");
}

const dataFoto = (foto: FotoSiap[]) =>
  foto.map(({ namaFile, path, tipe, ukuran }) => ({ namaFile, path, tipe, ukuran }));

export type IsianTiket = { judul: string; kategori: Kategori; lokasi: string; deskripsi: string };

export async function buatTiket(pengguna: Pengguna, isian: IsianTiket, foto: FotoSiap[]) {
  const { area } = pengguna;
  if (pengguna.peran !== "AREA" || !area) throw new IsianSalah("Hanya akun area yang bisa membuat tiket.", 403);

  return denganFoto(foto, () =>
    db.$transaction(async (tx) => {
      const dibuat = new Date();
      const periode = periodeWita(dibuat);
      // Satu perintah atomik, jadi dua tiket bersamaan tidak mungkin mendapat nomor yang sama.
      const [{ urut }] = await tx.$queryRaw<{ urut: number }[]>`
        INSERT INTO ticket_counters (area_id, periode, nomor_terakhir) VALUES (${area.id}, ${periode}, 1)
        ON CONFLICT (area_id, periode)
        DO UPDATE SET nomor_terakhir = ticket_counters.nomor_terakhir + 1
        RETURNING nomor_terakhir AS urut`;
      const tiket = await tx.ticket.create({
        data: {
          ...isian,
          nomor: `${area.kode}-${periode}-${String(urut).padStart(4, "0")}`,
          areaId: area.id,
          dibuat,
          attachments: { create: dataFoto(foto) },
          logs: { create: { userId: pengguna.id, aksi: "DIBUAT", nilaiBaru: "BARU" } },
        },
        select: { id: true, nomor: true },
      });
      await beriTahu(tx, { ticketId: tiket.id, areaId: area.id, tujuan: "NOC", jenis: "TIKET_BARU" });
      return tiket;
    }),
  );
}

export type IsianBalasan = { isi: string; internal?: boolean; petugasId?: number };

export async function balasTiket(pengguna: Pengguna, ticketId: number, isian: IsianBalasan, foto: FotoSiap[]) {
  const { isi } = isian;
  const internal = pengguna.peran === "NOC" && isian.internal === true;
  const petugasId = pengguna.peran === "NOC" ? isian.petugasId : undefined;
  return denganFoto(foto, () =>
    db.$transaction(async (tx) => {
      const tiket = await kunciTiket(tx, pengguna, ticketId);
      if (tiket.status === "DITUTUP") throw new IsianSalah("Tiket sudah ditutup dan tidak bisa dibalas.", 409);
      if (petugasId && !(await tx.petugas.findFirst({ where: { id: petugasId, aktif: true } })))
        throw new IsianSalah("Pilih petugas yang aktif.");

      const pesan = await tx.message.create({
        data: {
          ticketId,
          userId: pengguna.id,
          isi,
          internal,
          petugasId,
          attachments: { create: dataFoto(foto).map((f) => ({ ...f, ticketId })) },
        },
        select: { id: true },
      });

      const lanjut = pengguna.peran === "AREA" && tiket.status === "MENUNGGU_CUSTOMER";
      await tx.ticket.update({
        where: { id: ticketId },
        data: {
          diperbarui: new Date(),
          ...(lanjut && {
            status: "DIPROSES",
            logs: {
              create: { userId: pengguna.id, aksi: "STATUS", nilaiLama: "MENUNGGU_CUSTOMER", nilaiBaru: "DIPROSES" },
            },
          }),
        },
      });
      if (internal) {
        await kirimSinyal(tx, { jenis: "tiket", areaId: tiket.areaId, khususNoc: true });
        return pesan;
      }
      await beriTahu(tx, {
        ticketId,
        areaId: tiket.areaId,
        tujuan: pengguna.peran === "AREA" ? "NOC" : "AREA",
        jenis: "BALASAN",
      });
      return pesan;
    }),
  );
}
