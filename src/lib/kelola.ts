import type { Prioritas, Prisma, StatusTiket } from "@/generated/prisma/client";
import { HARI_TUTUP_OTOMATIS, LANJUTAN_NOC } from "./alur";
import type { Pengguna } from "./auth";
import { db } from "./db";
import { IsianSalah } from "./isian";
import { LABEL_STATUS } from "./label";
import { beriTahu } from "./notifikasi";
import { kirimSinyal } from "./sinyal";
import { kunciTiket } from "./tiket";

type Tx = Prisma.TransactionClient;
type Tiket = Awaited<ReturnType<typeof kunciTiket>>;

async function pindahStatus(tx: Tx, tiket: Tiket, status: StatusTiket, userId: number | null) {
  const sekarang = new Date();
  await tx.ticket.update({
    where: { id: tiket.id },
    data: {
      status,
      ...(status === "SELESAI" && { diselesaikan: sekarang }),
      ...(status === "DIPROSES" && { diselesaikan: null }),
      ...(status === "DITUTUP" && { ditutup: sekarang }),
      logs: { create: { userId, aksi: "STATUS", nilaiLama: tiket.status, nilaiBaru: status } },
    },
  });
}

const kabariArea = (tx: Tx, tiket: Tiket) =>
  beriTahu(tx, { ticketId: tiket.id, areaId: tiket.areaId, tujuan: "AREA", jenis: "STATUS_BERUBAH" });

async function petugasAktif(tx: Tx, id: number) {
  const petugas = await tx.petugas.findFirst({ where: { id, aktif: true } });
  if (!petugas) throw new IsianSalah("Pilih petugas yang aktif.");
  return petugas;
}

function wajibNoc(pengguna: Pengguna) {
  if (pengguna.peran !== "NOC") throw new IsianSalah("Hanya NOC yang bisa melakukan ini.", 403);
}

export async function ambilTiket(pengguna: Pengguna, id: number, petugasId: number) {
  wajibNoc(pengguna);
  await db.$transaction(async (tx) => {
    const tiket = await kunciTiket(tx, pengguna, id);
    if (tiket.status !== "BARU")
      throw new IsianSalah(`Tiket sudah diambil${tiket.petugas ? ` oleh ${tiket.petugas.nama}` : ""}.`, 409);
    const petugas = await petugasAktif(tx, petugasId);
    await tx.ticket.update({
      where: { id },
      data: { petugasId, logs: { create: { userId: pengguna.id, aksi: "PETUGAS", nilaiBaru: petugas.nama } } },
    });
    await pindahStatus(tx, tiket, "DIPROSES", pengguna.id);
    await kabariArea(tx, tiket);
  });
}

export async function ubahStatus(pengguna: Pengguna, id: number, status: StatusTiket) {
  wajibNoc(pengguna);
  await db.$transaction(async (tx) => {
    const tiket = await kunciTiket(tx, pengguna, id);
    if (!LANJUTAN_NOC[tiket.status].includes(status))
      throw new IsianSalah(
        `Status tiket sekarang ${LABEL_STATUS[tiket.status]}, jadi tidak bisa diubah ke ${LABEL_STATUS[status]}.`,
        409,
      );
    await pindahStatus(tx, tiket, status, pengguna.id);
    await kabariArea(tx, tiket);
  });
}

export async function aturTiket(
  pengguna: Pengguna,
  id: number,
  ubahan: { prioritas?: Prioritas; petugasId?: number },
) {
  wajibNoc(pengguna);
  await db.$transaction(async (tx) => {
    const tiket = await kunciTiket(tx, pengguna, id);
    if (tiket.status === "DITUTUP") throw new IsianSalah("Tiket sudah ditutup.", 409);
    const { prioritas, petugasId } = ubahan;
    const logs: Prisma.TicketLogUncheckedCreateWithoutTicketInput[] = [];
    if (prioritas && prioritas !== tiket.prioritas)
      logs.push({ userId: pengguna.id, aksi: "PRIORITAS", nilaiLama: tiket.prioritas, nilaiBaru: prioritas });
    if (petugasId !== undefined && petugasId !== tiket.petugasId) {
      if (tiket.status === "BARU") throw new IsianSalah("Ambil tiketnya dulu untuk menentukan petugas.", 409);
      const petugas = await petugasAktif(tx, petugasId);
      logs.push({ userId: pengguna.id, aksi: "PETUGAS", nilaiLama: tiket.petugas?.nama, nilaiBaru: petugas.nama });
    }
    if (logs.length === 0) return;
    await tx.ticket.update({ where: { id }, data: { prioritas, petugasId, logs: { create: logs } } });
    await kirimSinyal(tx, { jenis: "tiket", areaId: tiket.areaId });
  });
}

/** Tanggapan area atas tiket Selesai: konfirmasi, atau buka kembali dengan alasan. */
export async function tanggapiSelesai(pengguna: Pengguna, id: number, alasanBuka?: string) {
  if (pengguna.peran !== "AREA") throw new IsianSalah("Hanya akun area yang bisa melakukan ini.", 403);
  await db.$transaction(async (tx) => {
    const tiket = await kunciTiket(tx, pengguna, id);
    if (tiket.status !== "SELESAI")
      throw new IsianSalah(`Status tiket sekarang ${LABEL_STATUS[tiket.status]}. Muat ulang halaman.`, 409);
    if (alasanBuka === undefined) {
      await pindahStatus(tx, tiket, "DITUTUP", pengguna.id);
      await kirimSinyal(tx, { jenis: "tiket", areaId: tiket.areaId });
      return;
    }
    await tx.message.create({ data: { ticketId: id, userId: pengguna.id, isi: alasanBuka } });
    await pindahStatus(tx, tiket, "DIPROSES", pengguna.id);
    await beriTahu(tx, { ticketId: id, areaId: tiket.areaId, tujuan: "NOC", jenis: "TIKET_DIBUKA_KEMBALI" });
  });
}

/** Menutup tiket Selesai yang 3 hari tidak ditanggapi area. Balasan area memulai hitungan lagi. */
export async function tutupOtomatis() {
  const batas = new Date(Date.now() - HARI_TUTUP_OTOMATIS * 86_400_000);
  const layak = {
    status: "SELESAI",
    diselesaikan: { lt: batas },
    messages: { none: { dibuat: { gte: batas }, user: { peran: "AREA" } } },
  } satisfies Prisma.TicketWhereInput;

  let ditutup = 0;
  for (const { id } of await db.ticket.findMany({ where: layak, select: { id: true }, orderBy: { id: "asc" }, take: 500 })) {
    await db.$transaction(async (tx) => {
      // Diperiksa lagi setelah dikunci, karena area bisa saja baru membalas.
      await tx.$queryRaw`SELECT id FROM tickets WHERE id = ${id} FOR UPDATE`;
      const tiket = await tx.ticket.findFirst({ where: { AND: [layak, { id }] }, include: { petugas: true } });
      if (!tiket) return;
      await pindahStatus(tx, tiket, "DITUTUP", null);
      await kabariArea(tx, tiket);
      ditutup++;
    });
  }
  return ditutup;
}
