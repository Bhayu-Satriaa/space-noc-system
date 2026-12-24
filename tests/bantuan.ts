import { createHash } from "node:crypto";
import { readdir, rm } from "node:fs/promises";
import { NextRequest } from "next/server";
import { expect } from "vitest";
import { GET as fotoRoute } from "@/app/api/attachments/[id]/route";
import { POST as balasRoute } from "@/app/api/tickets/[id]/messages/route";
import { POST as buatRoute } from "@/app/api/tickets/route";
import { db } from "@/lib/db";

export const PNG = Buffer.from("89504e470d0a1a0a0000", "hex");
const ISIAN = { judul: "Internet mati", kategori: "INTERNET_MATI", lokasi: "Gedung A", deskripsi: "Sejak pagi" };
export const folder = process.env.UPLOAD_DIR!;
export const jumlahFile = async () => (await readdir(folder).catch(() => [])).length;

export async function kirim(url: string, token: string, isi: Record<string, string>, foto: Buffer[] = [], header = {}) {
  const form = new FormData();
  for (const [k, v] of Object.entries(isi)) form.set(k, v);
  foto.forEach((f, i) => form.append("foto", new File([new Uint8Array(f)], `foto${i}.png`, { type: "image/png" })));
  const mentah = new Response(form);
  const body = await mentah.arrayBuffer();
  return new NextRequest(`http://localhost${url}`, {
    method: "POST",
    body,
    headers: {
      cookie: `sesi=${token}`,
      "content-type": mentah.headers.get("content-type")!,
      "content-length": String(body.byteLength),
      "sec-fetch-site": "same-origin",
      ...header,
    },
  });
}

export const buat = async (token: string, isi = {}, foto?: Buffer[], header?: object) =>
  buatRoute(await kirim("/api/tickets", token, { ...ISIAN, ...isi }, foto, header));
export const buatOk = async (token: string, isi = {}, foto?: Buffer[]) => {
  const res = await buat(token, isi, foto);
  expect(res.status).toBe(201);
  return (await res.json()) as { id: number; nomor: string };
};
export const balas = async (token: string, id: number, foto?: Buffer[]) =>
  balasRoute(await kirim("/x", token, { isi: "Halo" }, foto), { params: Promise.resolve({ id: String(id) }) });
export const ambilFoto = (token: string, id: number) =>
  fotoRoute(new NextRequest("http://localhost/x", { headers: { cookie: `sesi=${token}` } }), {
    params: Promise.resolve({ id: String(id) }),
  });

/** DELETE jauh lebih cepat daripada TRUNCATE untuk tabel yang hampir kosong. */
export const kosongkan = () =>
  db.$executeRawUnsafe(`DO $$ BEGIN
    DELETE FROM tickets; DELETE FROM ticket_counters; DELETE FROM users; DELETE FROM areas;
    DELETE FROM petugas; DELETE FROM login_attempts;
    ALTER SEQUENCE areas_id_seq RESTART;
  END $$`);

/** Akun "noc", "unmul", dan "itk", masing-masing dengan token sesi bernama sama. */
export async function siapkanData() {
  await rm(folder, { recursive: true, force: true });
  await kosongkan();
  const sesi = (token: string) => ({
    create: { tokenHash: createHash("sha256").update(token).digest("hex"), kedaluwarsa: new Date(Date.now() + 60_000) },
  });
  await db.user.create({ data: { username: "noc", passwordHash: "x", peran: "NOC", sessions: sesi("noc") } });
  for (const kode of ["UNMUL", "ITK"]) {
    const token = kode.toLowerCase();
    await db.area.create({
      data: { kode, nama: kode, kota: "X", user: { create: { username: token, passwordHash: "x", peran: "AREA", sessions: sesi(token) } } },
    });
  }
}
