import { rm } from "node:fs/promises";
import { NextRequest } from "next/server";
import { afterAll, beforeEach, expect, test } from "vitest";
import { GET as daftarRoute } from "@/app/api/tickets/route";
import { penggunaDariToken } from "@/lib/auth";
import { db } from "@/lib/db";
import { detailTiket, periodeWita } from "@/lib/tiket";
import { PNG, ambilFoto, balas, buat, buatOk, folder, jumlahFile, siapkanData } from "./bantuan";

const daftar = async (token: string, q: string) =>
  (await daftarRoute(new NextRequest(`http://localhost/api/tickets?${q}`, { headers: { cookie: `sesi=${token}` } }))).json();
const detail = async (token: string, nomor: string) => detailTiket((await penggunaDariToken(token))!, nomor);

beforeEach(siapkanData);

afterAll(async () => {
  await rm(folder, { recursive: true, force: true });
  await db.$disconnect();
});

test("tiket baru memakai area akun, status Baru, prioritas Sedang, dan tercatat di riwayat", async () => {
  const { id, nomor } = await buatOk("unmul", { areaId: "2", prioritas: "KRITIS" }, [PNG]);
  expect(nomor).toBe(`UNMUL-${periodeWita(new Date())}-0001`);
  const t = await db.ticket.findUniqueOrThrow({ where: { id }, include: { area: true, logs: true, attachments: true } });
  expect(t).toMatchObject({ status: "BARU", prioritas: "SEDANG", area: { kode: "UNMUL" } });
  expect(t.logs).toHaveLength(1);
  expect(t.attachments[0]).toMatchObject({ namaFile: "foto0.png", tipe: "image/png", ukuran: PNG.length });
});

test("nomor tiket yang dibuat bersamaan tidak ada yang sama dan dihitung per area", async () => {
  const hasil = await Promise.all([...Array.from({ length: 8 }, () => buatOk("unmul")), buatOk("itk")]);
  const urut = hasil.map((t) => t.nomor.replace(/-\d{4}-/, "-")).sort();
  expect(urut).toEqual(["ITK-0001", ...Array.from({ length: 8 }, (_, i) => `UNMUL-000${i + 1}`)]);
});

test("periode nomor mengikuti tanggal WITA", () => {
  expect(periodeWita(new Date("2026-12-31T15:59:59Z"))).toBe("2612");
  expect(periodeWita(new Date("2026-12-31T16:00:00Z"))).toBe("2701");
});

test("isian yang tidak lengkap atau tidak valid ditolak", async () => {
  for (const isi of [{ judul: "  " }, { judul: "a".repeat(151) }, { kategori: "toString" }, { lokasi: "" }, { deskripsi: "" }])
    expect((await buat("unmul", isi)).status).toBe(400);
  expect(await db.ticket.count()).toBe(0);
});

test("NOC, sesi palsu, dan permintaan dari situs lain tidak bisa membuat tiket", async () => {
  expect((await buat("noc")).status).toBe(403);
  expect((await buat("palsu")).status).toBe(401);
  expect((await buat("unmul", {}, [], { "sec-fetch-site": "cross-site" })).status).toBe(403);
  expect((await buat("unmul", {}, [], { "content-length": "99999999" })).status).toBe(413);
});

test("foto palsu, terlalu besar, atau terlalu banyak ditolak tanpa meninggalkan file", async () => {
  const besar = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);
  for (const foto of [[Buffer.from("<svg onload=alert(1)>")], [PNG, Buffer.from("bukan")], [besar], Array(6).fill(PNG)])
    expect((await buat("unmul", {}, foto)).status).toBe(400);
  expect(await db.ticket.count()).toBe(0);
  expect(await jumlahFile()).toBe(0);
});

test("foto dihapus dari disk jika balasan gagal disimpan", async () => {
  expect((await balas("unmul", 9999, [PNG])).status).toBe(404);
  expect(await jumlahFile()).toBe(0);
});

test("area lain tidak bisa membuka tiket, membalas, atau melihat fotonya", async () => {
  const { id, nomor } = await buatOk("unmul", {}, [PNG]);
  const foto = await db.attachment.findFirstOrThrow();
  expect(await detail("itk", nomor)).toBeNull();
  expect((await balas("itk", id)).status).toBe(404);
  expect((await ambilFoto("itk", foto.id)).status).toBe(404);
  expect((await ambilFoto("palsu", foto.id)).status).toBe(401);
  for (const token of ["unmul", "noc"]) {
    expect((await detail(token, nomor))?.nomor).toBe(nomor);
    const res = await ambilFoto(token, foto.id);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(Buffer.from(await res.arrayBuffer())).toEqual(PNG);
  }
});

test("catatan internal dan fotonya tidak pernah sampai ke akun area", async () => {
  const { id, nomor } = await buatOk("unmul");
  expect((await balas("noc", id, [PNG])).status).toBe(201);
  const foto = await db.attachment.findFirstOrThrow();
  expect((await detail("unmul", nomor))?.messages).toHaveLength(1);
  expect((await ambilFoto("unmul", foto.id)).status).toBe(200);

  await db.message.updateMany({ data: { internal: true } });
  expect((await detail("unmul", nomor))?.messages).toHaveLength(0);
  expect((await ambilFoto("unmul", foto.id)).status).toBe(404);
  expect((await detail("noc", nomor))?.messages).toHaveLength(1);
  expect((await ambilFoto("noc", foto.id)).status).toBe(200);
});

test("balasan area mengubah Menunggu Customer menjadi Diproses, balasan NOC tidak", async () => {
  const { id } = await buatOk("unmul");
  const status = async () => (await db.ticket.findUniqueOrThrow({ where: { id } })).status;
  await db.ticket.update({ where: { id }, data: { status: "MENUNGGU_CUSTOMER" } });
  await balas("noc", id);
  expect(await status()).toBe("MENUNGGU_CUSTOMER");
  await balas("unmul", id);
  expect(await status()).toBe("DIPROSES");
  expect(await db.ticketLog.count({ where: { aksi: "STATUS" } })).toBe(1);
});

test("tiket yang sudah ditutup tidak bisa dibalas", async () => {
  const { id } = await buatOk("unmul");
  await db.ticket.update({ where: { id }, data: { status: "DITUTUP" } });
  expect((await balas("unmul", id)).status).toBe(409);
  expect(await db.message.count()).toBe(0);
});

test("filter, pencarian, dan pembagian halaman", async () => {
  await buatOk("itk", { judul: "Turun 100% total" });
  for (let i = 0; i < 26; i++) await buatOk("unmul");
  expect(await daftar("noc", "")).toMatchObject({ total: 27, tiket: { length: 25 } });
  expect((await daftar("noc", "halaman=2")).tiket).toHaveLength(2);
  expect((await daftar("noc", "cari=100%25")).total).toBe(1);
  expect((await daftar("noc", "cari=unmul-")).total).toBe(26);
  expect((await daftar("noc", "status=SELESAI")).total).toBe(0);
  expect((await daftar("unmul", "cari=turun")).total).toBe(0);
  expect((await daftar("unmul", "area=2")).total).toBe(0);
});
