/**
 * Menguji kriteria penerimaan PRD (bagian 11) lewat HTTP terhadap hasil "npm run build",
 * memakai database terpisah. Kriteria 7 bagian tampilan diperiksa manual di browser.
 */
import "dotenv/config";
import { execFileSync, spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "pg";
import { urlTes } from "../tests/database";

const url = urlTes(0);
const namaDb = url.pathname.slice(1);
const PASSWORD = "uji-terima-lokal";
const PNG = Buffer.from("89504e470d0a1a0a0000", "hex");

const port = await new Promise<number>((resolve) => {
  const s = createServer().listen(0, "127.0.0.1", () => {
    const { port } = s.address() as { port: number };
    s.close(() => resolve(port));
  });
});
const dasar = `http://localhost:${port}`;
const uploads = await mkdtemp(path.join(tmpdir(), "spacenet-terima-"));
const env = {
  ...process.env,
  DATABASE_URL: url.href,
  UPLOAD_DIR: uploads,
  ...Object.fromEntries(["NOC", "UNMUL", "ITK", "POLITANI"].map((n) => [`SEED_PASSWORD_${n}`, PASSWORD])),
};

let gagal = 0;
function periksa(nama: string, lolos: boolean, catatan: unknown = "") {
  if (!lolos) gagal++;
  console.log(`${lolos ? "LOLOS" : "GAGAL"}  ${nama} ${catatan === "" ? "" : `(${catatan})`}`);
}

async function masuk(username: string) {
  const res = await fetch(`${dasar}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username, password: PASSWORD }),
  });
  if (!res.ok) throw new Error(`Login ${username}: ${res.status}`);
  const cookie = res.headers.get("set-cookie")!;
  return { cookie: cookie.split(";")[0], mentah: cookie };
}
type Akun = Awaited<ReturnType<typeof masuk>>;

const ambil = (a: Akun | null, jalur: string, header = {}) =>
  fetch(dasar + jalur, { headers: { ...(a && { cookie: a.cookie }), ...header }, redirect: "manual" });
const json = (a: Akun, jalur: string, isi: unknown) =>
  fetch(dasar + jalur, {
    method: "POST",
    headers: { cookie: a.cookie, "content-type": "application/json" },
    body: JSON.stringify(isi),
  });
function form(a: Akun, jalur: string, isi: Record<string, string>, foto = false, header = {}) {
  const f = new FormData();
  for (const [k, v] of Object.entries(isi)) f.set(k, v);
  if (foto) f.set("foto", new File([PNG], "foto.png"));
  return fetch(dasar + jalur, { method: "POST", headers: { cookie: a.cookie, origin: dasar, "sec-fetch-site": "same-origin", ...header }, body: f });
}
const buat = async (a: Akun, judul: string, foto = false) => {
  const res = await form(a, "/api/tickets", { judul, kategori: "WIFI", lokasi: "Lab", deskripsi: "Uji" }, foto);
  if (res.status !== 201) throw new Error(`Buat tiket: ${res.status} ${await res.text()}`);
  return (await res.json()) as { id: number; nomor: string };
};
const notif = async (a: Akun) => (await ambil(a, "/api/notifications")).json();

const admin = new URL(url);
admin.pathname = "/postgres";
const pg = new Client({ connectionString: admin.href });
await pg.connect();
await pg.query(`DROP DATABASE IF EXISTS ${namaDb} WITH (FORCE)`);
await pg.query(`CREATE DATABASE ${namaDb} TEMPLATE template0`);
await pg.end();
execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { env, stdio: "pipe" });
execFileSync(process.execPath, ["node_modules/tsx/dist/cli.mjs", "prisma/seed.ts"], { env, stdio: "pipe" });

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { env, stdio: "pipe" });
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => (log += d));
try {
  for (let i = 0; ; i++) {
    if (await fetch(`${dasar}/login`).then((r) => r.ok, () => false)) break;
    if (i > 60) throw new Error(`Server tidak menyala:\n${log}`);
    await new Promise((r) => setTimeout(r, 250));
  }
  const [noc, noc2, unmul, itk] = [await masuk("noc"), await masuk("noc"), await masuk("unmul"), await masuk("itk")];

  // 1. Realtime maksimal 3 detik
  const pemutus = new AbortController();
  const events = await fetch(`${dasar}/api/events`, { headers: { cookie: noc.cookie, "accept-encoding": "gzip, br" }, signal: pemutus.signal });
  const pembaca = events.body!.pipeThrough(new TextDecoderStream()).getReader();
  const segar = async () => {
    for (;;) if ((await pembaca.read()).value?.includes("event: segar")) return performance.now();
  };
  await segar();
  const lama: number[] = [];
  let pertama!: { id: number; nomor: string };
  for (let i = 0; i < 5; i++) {
    const [mulai, tiba] = [performance.now(), segar()];
    const t = await buat(unmul, `Realtime ${i}`, i === 0);
    if (i === 0) pertama = t;
    const saat = await tiba;
    const { terbaru } = await notif(noc);
    if (terbaru[0].nomor !== t.nomor) throw new Error("Notifikasi tidak sesuai tiket");
    lama.push(saat - mulai);
  }
  pemutus.abort();
  const terlama = Math.round(Math.max(...lama));
  periksa("1. Tiket baru sampai ke NOC maksimal 3 detik", terlama < 3000, `terlama ${terlama} ms dari 5 kali`);

  // 2. ITK tidak bisa membuka tiket atau foto UNMUL
  const halaman = await (await ambil(unmul, `/tiket/${pertama.nomor}`)).text();
  const foto = halaman.match(/\/api\/attachments\/\d+/)![0];
  const itkBuka = await ambil(itk, `/tiket/${pertama.nomor}`);
  const isiItk = await itkBuka.text();
  const itkNoc = await ambil(itk, `/noc/tiket/${pertama.nomor}`);
  periksa("2. ITK ditolak: halaman tiket UNMUL", itkBuka.status === 404 && !isiItk.includes("Realtime 0"), itkBuka.status);
  periksa("2. ITK ditolak: halaman NOC", itkNoc.status === 307, itkNoc.status);
  periksa("2. ITK ditolak: foto UNMUL", (await ambil(itk, foto)).status === 404);
  periksa("2. ITK ditolak: membalas dan mengubah", (await form(itk, `/api/tickets/${pertama.id}/messages`, { isi: "x" })).status === 404 && (await json(itk, `/api/tickets/${pertama.id}/aksi`, { aksi: "konfirmasi" })).status === 404);
  periksa("2. ITK ditolak: daftar tiket", (await (await ambil(itk, "/api/tickets?area=1&cari=Realtime")).json()).total === 0);
  periksa("2. Tanpa login ditolak", (await ambil(null, foto)).status === 401 && (await ambil(null, `/tiket/${pertama.nomor}`)).status === 307);
  const fotoUnmul = await ambil(unmul, foto);
  periksa("2. UNMUL tetap bisa membuka fotonya", fotoUnmul.status === 200 && Buffer.from(await fotoUnmul.arrayBuffer()).equals(PNG));

  // 3. Catatan internal tidak pernah terkirim ke area
  const RAHASIA = "RAHASIA-INTERNAL-123";
  await form(noc, `/api/tickets/${pertama.id}/messages`, { isi: RAHASIA, internal: "1" }, true);
  const jalurArea = [`/tiket/${pertama.nomor}`, "/tiket", "/api/tickets", "/api/notifications"];
  const bocor: string[] = [];
  for (const j of jalurArea)
    for (const h of [{}, { rsc: "1" }]) if ((await (await ambil(unmul, j, h)).text()).includes(RAHASIA)) bocor.push(j);
  const lihatNoc = (await (await ambil(noc, `/noc/tiket/${pertama.nomor}`)).text()).includes(RAHASIA);
  const fotoInternal = `/api/attachments/${Number(foto.split("/").pop()) + 1}`;
  periksa("3. Catatan internal tidak ada di respons area", bocor.length === 0 && lihatNoc, bocor.join() || "terlihat di NOC saja");
  periksa("3. Foto catatan internal ditolak untuk area", (await ambil(unmul, fotoInternal)).status === 404 && (await ambil(noc, fotoInternal)).status === 200);
  periksa("3. Catatan internal tidak memberi notifikasi ke area", (await notif(unmul)).belumDibaca === 0);

  // 4. Tiket saat NOC offline
  await json(noc, "/api/notifications/baca", { semua: true });
  for (const a of [noc, noc2]) await json(a, "/api/auth/logout", {});
  const offline = await buat(itk, "Saat offline");
  const nocLagi = await masuk("noc");
  const n = await notif(nocLagi);
  periksa("4. Tiket saat NOC offline tetap belum dibaca setelah login", n.belumDibaca === 1 && n.terbaru[0].nomor === offline.nomor);

  // 5. Rebutan mengambil tiket
  const nocLain = await masuk("noc");
  const petugas: number[] = [];
  for (const nama of ["Andi", "Budi"]) petugas.push((await (await json(nocLagi, "/api/petugas", { nama })).json()).id);
  const rebutan = await Promise.all(
    Array.from({ length: 10 }, (_, i) => json(i % 2 ? nocLagi : nocLain, `/api/tickets/${offline.id}/aksi`, { aksi: "ambil", petugasId: petugas[i % 2] })),
  );
  const berhasil = rebutan.filter((r) => r.status === 200).length;
  periksa("5. Hanya satu pengambilan yang berhasil dari 10 bersamaan", berhasil === 1 && rebutan.every((r) => [200, 409].includes(r.status)), `${berhasil} berhasil`);

  // 6. Nomor tidak kembar
  const nomor = (await Promise.all(Array.from({ length: 20 }, (_, i) => buat(i % 2 ? unmul : itk, `Bersamaan ${i}`)))).map((t) => t.nomor);
  periksa("6. 20 tiket bersamaan mendapat nomor berbeda", new Set(nomor).size === 20);

  // 7. Data yang terlewat tersedia begitu tersambung lagi
  const ulang = new AbortController();
  const sambung = await fetch(`${dasar}/api/events`, { headers: { cookie: nocLagi.cookie }, signal: ulang.signal });
  const awal = await sambung.body!.pipeThrough(new TextDecoderStream()).getReader().read();
  ulang.abort();
  periksa("7. Koneksi baru langsung diminta mengambil data terlewat", Boolean(awal.value) && (await notif(nocLagi)).belumDibaca === 21);

  // Keamanan
  const h = (await ambil(null, "/login")).headers;
  periksa("Keamanan: header", h.get("x-frame-options") === "DENY" && h.get("content-security-policy")!.includes("frame-ancestors 'none'") && !h.has("x-powered-by"));
  periksa("Keamanan: aturan ketat foto tidak tertimpa", fotoUnmul.headers.get("content-security-policy") === "default-src 'none'" && fotoUnmul.headers.get("cache-control") === "private, no-store");
  periksa("Keamanan: cookie HttpOnly, Secure, SameSite", /HttpOnly/i.test(noc.mentah) && /Secure/i.test(noc.mentah) && /SameSite=lax/i.test(noc.mentah));
  const cache = (await ambil(unmul, "/tiket")).headers.get("cache-control") ?? "";
  periksa("Keamanan: halaman tiket tidak disimpan cache", cache.includes("no-store"), cache);
  periksa("Keamanan: form dari situs lain ditolak", (await form(unmul, "/api/tickets", { judul: "x" }, false, { "sec-fetch-site": "cross-site" })).status === 403);
  const xss = await buat(unmul, "<script>alert(1)</script>");
  periksa("Keamanan: HTML di judul tidak dijalankan", !(await (await ambil(nocLagi, `/noc/tiket/${xss.nomor}`)).text()).includes("<script>alert(1)"));
  periksa("Server tidak mencatat galat", !/⨯|Error/.test(log), log.match(/.*(⨯|Error).*/)?.[0] ?? "");
} finally {
  server.kill();
  await rm(uploads, { recursive: true, force: true });
}
console.log(gagal === 0 ? "\nSemua kriteria lolos." : `\n${gagal} pemeriksaan gagal.`);
process.exit(gagal === 0 ? 0 : 1);
