import type { JenisNotifikasi, Peran, Prisma } from "@/generated/prisma/client";
import type { Pengguna } from "./auth";
import { db } from "./db";
import { kirimSinyal } from "./sinyal";

const JUMLAH_TERBARU = 20;

/** Menyimpan notifikasi untuk akun NOC atau akun area tiket, lalu mengirim sinyal realtime. */
export async function beriTahu(
  tx: Prisma.TransactionClient,
  data: { ticketId: number; areaId: number; tujuan: Peran; jenis: JenisNotifikasi },
) {
  const { ticketId, areaId, tujuan, jenis } = data;
  const penerima = await tx.user.findMany({
    where: { aktif: true, ...(tujuan === "NOC" ? { peran: "NOC" } : { areaId }) },
    select: { id: true },
  });
  await tx.notification.createMany({ data: penerima.map((u) => ({ userId: u.id, ticketId, jenis })) });
  await kirimSinyal(tx, { jenis: "tiket", areaId });
}

export async function daftarNotifikasi(pengguna: Pengguna) {
  const [baris, belumDibaca] = await Promise.all([
    db.notification.findMany({
      where: { userId: pengguna.id },
      select: { id: true, jenis: true, dibaca: true, dibuat: true, ticket: { select: { nomor: true, judul: true } } },
      orderBy: { id: "desc" },
      take: JUMLAH_TERBARU,
    }),
    db.notification.count({ where: { userId: pengguna.id, dibaca: false } }),
  ]);
  const awalan = pengguna.peran === "NOC" ? "/noc/tiket/" : "/tiket/";
  return {
    belumDibaca,
    terbaru: baris.map(({ ticket, ...n }) => ({ ...n, ...ticket, url: awalan + ticket.nomor })),
  };
}

/** Menandai notifikasi satu tiket, atau semuanya jika nomor tidak diisi. */
export async function tandaiDibaca(pengguna: Pengguna, nomor?: string) {
  await db.$transaction(async (tx) => {
    const { count } = await tx.notification.updateMany({
      where: { userId: pengguna.id, dibaca: false, ...(nomor && { ticket: { nomor } }) },
      data: { dibaca: true },
    });
    // Perangkat lain dengan akun yang sama ikut memperbarui loncengnya.
    if (count > 0) await kirimSinyal(tx, { jenis: "akun", userId: pengguna.id });
  });
}
