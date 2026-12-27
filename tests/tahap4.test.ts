import { rm } from "node:fs/promises";
import { NextRequest } from "next/server";
import { afterAll, beforeEach, expect, test } from "vitest";
import { POST as ubahAreaRoute } from "@/app/api/areas/[id]/route";
import { POST as buatAreaRoute } from "@/app/api/areas/route";
import { POST as ubahPetugasRoute } from "@/app/api/petugas/[id]/route";
import { POST as buatPetugasRoute } from "@/app/api/petugas/route";
import { POST as aksiRoute } from "@/app/api/tickets/[id]/aksi/route";
import { POST as balasRoute } from "@/app/api/tickets/[id]/messages/route";
import { login, penggunaDariToken } from "@/lib/auth";
import { db } from "@/lib/db";
import { tutupOtomatis } from "@/lib/kelola";
import { bacaFilter, type Parameter } from "@/lib/filter";
import { daftarTiket, detailTiket, ringkasan, tiketTertua } from "@/lib/tiket";
import { PNG, ambilFoto, balas, buatOk, folder, kirim, siapkanData } from "./bantuan";

const json = (token: string, isi: unknown) =>
  new NextRequest("http://localhost/x", {
    method: "POST",
    headers: { cookie: `sesi=${token}`, "content-type": "application/json" },
    body: JSON.stringify(isi),
  });
const param = (id: number) => ({ params: Promise.resolve({ id: String(id) }) });
const aksi = (token: string, id: number, isi: object) => aksiRoute(json(token, isi), param(id));
const status = async (...a: Parameters<typeof aksi>) => (await aksi(...a)).status;
const tiket = (id: number) => db.ticket.findUniqueOrThrow({ where: { id }, include: { petugas: true } });
const notif = (username: string) =>
  db.notification.findMany({ where: { user: { username } }, orderBy: { id: "asc" } }).then((n) => n.map((x) => x.jenis));
const mundur = (hari: number) => new Date(Date.now() - hari * 86_400_000);

let andi: number;
let budi: number;

beforeEach(async () => {
  await siapkanData();
  andi = (await db.petugas.create({ data: { nama: "Andi" } })).id;
  budi = (await db.petugas.create({ data: { nama: "Budi" } })).id;
});
afterAll(async () => {
  await rm(folder, { recursive: true, force: true });
  await db.$disconnect();
});

test("dua perangkat yang mengambil tiket bersamaan hanya satu yang berhasil", async () => {
  const { id } = await buatOk("unmul");
  const hasil = await Promise.all([andi, budi, andi, budi].map((petugasId) => aksi("noc", id, { aksi: "ambil", petugasId })));
  expect(hasil.map((r) => r.status).sort()).toEqual([200, 409, 409, 409]);
  const t = await tiket(id);
  expect(t.status).toBe("DIPROSES");
  const pesan = (await hasil.find((r) => r.status === 409)!.json()).pesan;
  expect(pesan).toBe(`Tiket sudah diambil oleh ${t.petugas!.nama}.`);
  expect(await notif("unmul")).toEqual(["STATUS_BERUBAH"]);
});

test("mengambil tiket butuh petugas yang aktif", async () => {
  const { id } = await buatOk("unmul");
  await db.petugas.update({ where: { id: budi }, data: { aktif: false } });
  expect(await status("noc", id, { aksi: "ambil" })).toBe(400);
  expect(await status("noc", id, { aksi: "ambil", petugasId: budi })).toBe(400);
  expect((await tiket(id)).status).toBe("BARU");
});

test("perpindahan status mengikuti alur PRD", async () => {
  const { id } = await buatOk("unmul");
  const ke = (s: string) => status("noc", id, { aksi: "status", status: s });
  expect(await ke("DIPROSES")).toBe(409);
  expect(await ke("SELESAI")).toBe(409);
  await aksi("noc", id, { aksi: "ambil", petugasId: andi });
  expect(await ke("BARU")).toBe(409);
  expect(await ke("ngawur")).toBe(400);
  expect(await ke("MENUNGGU_CUSTOMER")).toBe(200);
  expect(await ke("SELESAI")).toBe(409);
  expect(await ke("DIPROSES")).toBe(200);
  expect(await ke("SELESAI")).toBe(200);
  expect((await tiket(id)).diselesaikan).not.toBeNull();
  expect(await ke("DIPROSES")).toBe(200);
  expect((await tiket(id)).diselesaikan).toBeNull();
});

test("NOC bisa menutup tiket dari status apa pun, dan area diberi tahu", async () => {
  for (const awal of ["BARU", "DIPROSES", "MENUNGGU_CUSTOMER", "SELESAI"] as const) {
    const { id } = await buatOk("unmul");
    await db.ticket.update({ where: { id }, data: { status: awal } });
    const tutup = { aksi: "status", status: "DITUTUP" };
    expect(await status("unmul", id, tutup)).toBe(403);
    expect(await status("noc", id, tutup)).toBe(200);
    expect(await tiket(id)).toMatchObject({ status: "DITUTUP", ditutup: expect.any(Date) });
    expect(await db.ticketLog.count({ where: { ticketId: id, nilaiLama: awal, nilaiBaru: "DITUTUP", userId: { not: null } } })).toBe(1);
    // Tidak bisa ditutup dua kali atau dibuka lagi.
    expect(await status("noc", id, tutup)).toBe(409);
    expect(await status("noc", id, { aksi: "status", status: "DIPROSES" })).toBe(409);
  }
  expect(await notif("unmul")).toEqual(Array(4).fill("STATUS_BERUBAH"));
});

test("area mengonfirmasi, dan tiket yang ditutup tidak bisa diubah lagi", async () => {
  const { id } = await buatOk("unmul");
  expect(await status("unmul", id, { aksi: "konfirmasi" })).toBe(409);
  await db.ticket.update({ where: { id }, data: { status: "SELESAI", diselesaikan: new Date() } });
  expect(await status("itk", id, { aksi: "konfirmasi" })).toBe(404);
  expect(await status("noc", id, { aksi: "konfirmasi" })).toBe(403);
  expect(await status("unmul", id, { aksi: "konfirmasi" })).toBe(200);
  expect(await tiket(id)).toMatchObject({ status: "DITUTUP", ditutup: expect.any(Date) });
  expect(await status("unmul", id, { aksi: "buka", alasan: "x" })).toBe(409);
  expect(await status("noc", id, { aksi: "atur", prioritas: "TINGGI" })).toBe(409);
});

test("area membuka kembali dengan alasan, dan NOC diberi tahu", async () => {
  const { id } = await buatOk("unmul");
  await db.ticket.update({ where: { id }, data: { status: "SELESAI", diselesaikan: new Date() } });
  expect(await status("unmul", id, { aksi: "buka", alasan: "  " })).toBe(400);
  expect(await status("unmul", id, { aksi: "buka", alasan: "Masih mati" })).toBe(200);
  expect(await tiket(id)).toMatchObject({ status: "DIPROSES", diselesaikan: null });
  expect((await db.message.findFirstOrThrow()).isi).toBe("Masih mati");
  expect(await notif("noc")).toEqual(["TIKET_BARU", "TIKET_DIBUKA_KEMBALI"]);
});

test("akun area tidak bisa menjalankan aksi NOC", async () => {
  const { id } = await buatOk("unmul");
  for (const isi of [
    { aksi: "ambil", petugasId: andi },
    { aksi: "status", status: "SELESAI" },
    { aksi: "atur", prioritas: "KRITIS" },
  ])
    expect(await status("unmul", id, isi)).toBe(403);
  expect((await buatPetugasRoute(json("unmul", { nama: "X" }))).status).toBe(403);
  expect((await buatAreaRoute(json("unmul", {}))).status).toBe(403);
  expect((await ubahAreaRoute(json("unmul", { aktif: false }), param(1))).status).toBe(403);
  expect((await ubahPetugasRoute(json("palsu", { aktif: false }), param(andi))).status).toBe(401);
});

test("prioritas dan petugas tercatat di riwayat hanya jika berubah", async () => {
  const { id } = await buatOk("unmul");
  expect(await status("noc", id, { aksi: "atur", petugasId: andi })).toBe(409);
  await aksi("noc", id, { aksi: "ambil", petugasId: andi });
  await db.ticketLog.deleteMany();
  expect(await status("noc", id, { aksi: "atur", prioritas: "SEDANG", petugasId: andi })).toBe(200);
  expect(await db.ticketLog.count()).toBe(0);
  expect(await status("noc", id, { aksi: "atur", prioritas: "KRITIS", petugasId: budi })).toBe(200);
  expect(await db.ticketLog.findMany({ select: { aksi: true, nilaiLama: true, nilaiBaru: true }, orderBy: { id: "asc" } })).toEqual([
    { aksi: "PRIORITAS", nilaiLama: "SEDANG", nilaiBaru: "KRITIS" },
    { aksi: "PETUGAS", nilaiLama: "Andi", nilaiBaru: "Budi" },
  ]);
});

test("catatan internal tidak terlihat dan tidak memberi notifikasi ke area", async () => {
  const { id, nomor } = await buatOk("unmul");
  const tulis = async (token: string) =>
    balasRoute(await kirim("/x", token, { isi: "Rahasia", internal: "1", petugasId: String(andi) }, [PNG]), param(id));
  expect((await tulis("noc")).status).toBe(201);
  const pesan = await db.message.findFirstOrThrow({ include: { attachments: true } });
  expect(pesan).toMatchObject({ internal: true, petugasId: andi });
  const unmul = (await penggunaDariToken("unmul"))!;
  expect(JSON.stringify(await detailTiket(unmul, nomor))).not.toContain("Rahasia");
  expect((await ambilFoto("unmul", pesan.attachments[0].id)).status).toBe(404);
  expect(await notif("unmul")).toEqual([]);

  // Area tidak bisa membuat catatan internal atau mengaku sebagai petugas.
  await tulis("unmul");
  expect(await db.message.findFirstOrThrow({ orderBy: { id: "desc" } })).toMatchObject({ internal: false, petugasId: null });
});

test("tutup otomatis hanya untuk tiket Selesai yang 3 hari tanpa respons area", async () => {
  const buat = async (hari: number, s: "SELESAI" | "DIPROSES" = "SELESAI") => {
    const { id } = await buatOk("unmul");
    await db.ticket.update({ where: { id }, data: { status: s, diselesaikan: mundur(hari) } });
    return id;
  };
  const [lama, baru, diproses, dibalas, balasanNoc] = [
    await buat(3.1), await buat(2.9), await buat(9, "DIPROSES"), await buat(9), await buat(9),
  ];
  await balas("unmul", dibalas);
  await balas("noc", balasanNoc);
  await db.notification.deleteMany();

  const hasil = await Promise.all([tutupOtomatis(), tutupOtomatis()]);
  expect(hasil[0] + hasil[1]).toBe(2);
  const s = async (id: number) => (await tiket(id)).status;
  expect([await s(lama), await s(balasanNoc)]).toEqual(["DITUTUP", "DITUTUP"]);
  expect([await s(baru), await s(diproses), await s(dibalas)]).toEqual(["SELESAI", "DIPROSES", "SELESAI"]);
  expect(await notif("unmul")).toEqual(["STATUS_BERUBAH", "STATUS_BERUBAH"]);
  expect(await db.ticketLog.count({ where: { nilaiBaru: "DITUTUP", userId: null } })).toBe(2);
});

test("ringkasan menghitung per status dan tiket aktif per area", async () => {
  const a = await buatOk("unmul");
  await buatOk("unmul");
  await buatOk("itk");
  await db.ticket.update({ where: { id: a.id }, data: { status: "SELESAI" } });
  await db.ticket.updateMany({ where: { area: { kode: "ITK" } }, data: { prioritas: "KRITIS" } });
  const r = await ringkasan((await penggunaDariToken("noc"))!);
  expect([r.perStatus("BARU"), r.perStatus("SELESAI"), r.perStatus("DITUTUP")]).toEqual([2, 1, 0]);
  expect(r.area.map((x) => [x.kode, x.tiketAktif, x.adaKritis])).toEqual([["ITK", 1, true], ["UNMUL", 1, false]]);
  expect([r.perStatus("BARU", r.area[0].id), r.perStatus("BARU", r.area[1].id)]).toEqual([1, 1]);
  const itk = await ringkasan((await penggunaDariToken("itk"))!);
  expect([itk.perStatus("BARU"), itk.perStatus("SELESAI"), itk.area]).toEqual([1, 0, []]);
});

test("tab aktif menyembunyikan tiket selesai, kecuali untuk area yang perlu mengonfirmasi", async () => {
  const a = await buatOk("unmul");
  const b = await buatOk("unmul");
  await db.ticket.update({ where: { id: a.id }, data: { status: "SELESAI" } });
  const [noc, unmul] = await Promise.all(["noc", "unmul"].map(async (t) => (await penggunaDariToken(t))!));
  const nomor = async (p: typeof noc, q: Parameter) => (await daftarTiket(p, bacaFilter(q))).tiket.map((t) => t.id);
  expect(await nomor(noc, {})).toEqual([b.id]);
  expect(await nomor(unmul, {})).toEqual([b.id, a.id]);
  // Pencarian tetap menemukan tiket yang sudah selesai.
  expect(await nomor(noc, { cari: a.nomor })).toEqual([a.id]);
  expect(await nomor(noc, { cari: a.nomor, status: "AKTIF" })).toEqual([]);
  expect(await nomor(noc, { status: "SEMUA" })).toEqual([b.id, a.id]);
});

test("pencarian mencakup lokasi, dan ringkasan NOC mengikuti area", async () => {
  const a = await buatOk("unmul", { lokasi: "Rektorat lantai 3" });
  const b = await buatOk("itk");
  await db.ticket.update({ where: { id: b.id }, data: { prioritas: "KRITIS" } });
  await db.ticket.update({ where: { id: a.id }, data: { dibuat: mundur(2) } });
  const [noc, itk] = await Promise.all(["noc", "itk"].map(async (t) => (await penggunaDariToken(t))!));
  const cari = async (p: typeof noc) => (await daftarTiket(p, bacaFilter({ cari: "rektorat" }))).tiket.map((t) => t.id);
  expect([await cari(noc), await cari(itk)]).toEqual([[a.id], []]);
  const r = await ringkasan(noc);
  expect([r.kritis(), r.kritis(itk.areaId!), r.kritis(r.area.find((x) => x.kode === "UNMUL")!.id)]).toEqual([1, 1, 0]);
  expect((await tiketTertua(noc))?.nomor).toBe(a.nomor);
  // Akun area tidak bisa melihat tiket area lain, walaupun areaId-nya diisi.
  expect(await tiketTertua(itk, (await db.area.findUniqueOrThrow({ where: { kode: "UNMUL" } })).id)).toBeNull();
  await db.ticket.updateMany({ data: { status: "DITUTUP" } });
  expect([(await ringkasan(noc)).kritis(), await tiketTertua(noc)]).toEqual([0, null]);
});

test("tab aktif mendahulukan prioritas tinggi, tab lain tetap menurut waktu", async () => {
  const [kritis, tinggi, a, b] = [await buatOk("unmul"), await buatOk("itk"), await buatOk("unmul"), await buatOk("unmul")];
  await db.ticket.update({ where: { id: kritis.id }, data: { prioritas: "KRITIS" } });
  await db.ticket.update({ where: { id: tinggi.id }, data: { prioritas: "TINGGI" } });
  await db.ticket.update({ where: { id: a.id }, data: { prioritas: "RENDAH" } });
  const [noc, unmul] = await Promise.all(["noc", "unmul"].map(async (t) => (await penggunaDariToken(t))!));
  const id = async (p: typeof noc, q: Parameter) => (await daftarTiket(p, bacaFilter(q))).tiket.map((t) => t.id);
  expect(await id(noc, {})).toEqual([kritis.id, tinggi.id, b.id, a.id]);
  expect(await id(unmul, {})).toEqual([kritis.id, b.id, a.id]);
  for (const status of ["BARU", "SEMUA"]) expect(await id(noc, { status })).toEqual([b.id, a.id, tinggi.id, kritis.id]);
});

test("daftar menunjukkan balasan terakhir tanpa membocorkan catatan internal", async () => {
  const { id } = await buatOk("unmul");
  const [noc, unmul] = await Promise.all(["noc", "unmul"].map(async (t) => (await penggunaDariToken(t))!));
  const terakhir = async (p: typeof noc) => (await daftarTiket(p)).tiket[0].messages.map((m) => m.user.peran);
  expect(await terakhir(noc)).toEqual([]);
  await balas("unmul", id);
  await balasRoute(await kirim("/x", "noc", { isi: "Rahasia", internal: "1" }), param(id));
  expect(await terakhir(noc)).toEqual(["AREA"]);
  expect(await terakhir(unmul)).toEqual(["AREA"]);
  await balas("noc", id);
  expect(await terakhir(noc)).toEqual(["NOC"]);
});

test("area baru langsung bisa login, dan kode kembar ditolak", async () => {
  const isi = { kode: "poli2", nama: "Poli 2", kota: "Samarinda", waPic: "0812-3456-789", password: "password-baru" };
  expect((await buatAreaRoute(json("noc", isi))).status).toBe(201);
  expect((await buatAreaRoute(json("noc", isi))).status).toBe(409);
  expect((await buatAreaRoute(json("noc", { ...isi, kode: "NOC" }))).status).toBe(409);
  expect(await db.area.count({ where: { kode: "NOC" } })).toBe(0);
  for (const salah of [{ kode: "a b" }, { nama: "" }, { waPic: "javascript:1" }, { password: "x" }])
    expect((await buatAreaRoute(json("noc", { ...isi, kode: "BARU", ...salah }))).status).toBe(400);
  expect(await login("poli2", "password-baru")).toMatchObject({ ok: true });
});

test("area bisa diubah dan dinonaktifkan tanpa menghapus tiketnya", async () => {
  await buatOk("itk");
  const { id } = await db.area.findUniqueOrThrow({ where: { kode: "ITK" } });
  const isi = { nama: "ITK Baru", kota: "Balikpapan", namaPic: "Sari", waPic: "", aktif: false };
  expect((await ubahAreaRoute(json("noc", isi), param(id))).status).toBe(200);
  expect((await ubahAreaRoute(json("noc", isi), param(9999))).status).toBe(404);
  expect(await db.area.findUnique({ where: { id } })).toMatchObject({ kode: "ITK", nama: "ITK Baru", namaPic: "Sari", waPic: null });
  expect(await penggunaDariToken("itk")).toBeNull();
  expect(await db.ticket.count()).toBe(1);
});

test("petugas bisa ditambah dan dinonaktifkan, nama kembar ditolak", async () => {
  expect((await buatPetugasRoute(json("noc", { nama: "Citra" }))).status).toBe(201);
  expect((await buatPetugasRoute(json("noc", { nama: " citra " }))).status).toBe(409);
  expect((await ubahPetugasRoute(json("noc", { aktif: false }), param(andi))).status).toBe(200);
  expect((await db.petugas.findUniqueOrThrow({ where: { id: andi } })).aktif).toBe(false);
});
