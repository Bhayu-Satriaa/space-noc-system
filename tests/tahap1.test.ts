import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { POST as resetRoute } from "@/app/api/areas/[id]/reset-password/route";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { POST as passwordRoute } from "@/app/api/auth/password/route";
import { GET as tiketRoute } from "@/app/api/tickets/route";
import { resetPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { kosongkan } from "./bantuan";

const PW = "password-tes";
let unmul: number;
let itk: number;
let passwordHash: string;

function req(path: string, opsi: { isi?: unknown; token?: string; tipe?: string } = {}) {
  const headers = new Headers();
  if (opsi.token) headers.set("cookie", `sesi=${opsi.token}`);
  if (opsi.isi === undefined) return new NextRequest(`http://localhost${path}`, { headers });
  headers.set("content-type", opsi.tipe ?? "application/json");
  return new NextRequest(`http://localhost${path}`, { method: "POST", headers, body: JSON.stringify(opsi.isi) });
}

const cobaLogin = (username: string, password = PW) =>
  loginRoute(req("/api/auth/login", { isi: { username, password } }));

async function masuk(username: string, password = PW) {
  const res = await cobaLogin(username, password);
  expect(res.status).toBe(200);
  return res.cookies.get("sesi")!.value;
}

const statusTiket = async (token?: string) => (await tiketRoute(req("/api/tickets", { token }))).status;

async function nomorTiket(token: string, query = "") {
  const res = await tiketRoute(req(`/api/tickets${query}`, { token }));
  expect(res.status).toBe(200);
  return (await res.json()).tiket.map((t: { nomor: string }) => t.nomor).sort();
}

const reset = (token: string | undefined, id: number | string, baru: string) =>
  resetRoute(req("/x", { token, isi: { baru } }), { params: Promise.resolve({ id: String(id) }) });

beforeAll(async () => {
  passwordHash = await hashPassword(PW);
});

beforeEach(async () => {
  await kosongkan();
  await db.user.create({ data: { username: "noc", passwordHash, peran: "NOC" } });
  const buat = async (kode: string) => {
    const area = await db.area.create({
      data: {
        kode,
        nama: kode,
        kota: "X",
        user: { create: { username: kode.toLowerCase(), passwordHash, peran: "AREA" } },
        tickets: {
          create: { nomor: `${kode}-2612-0001`, judul: "J", kategori: "WIFI", lokasi: "L", deskripsi: "D" },
        },
      },
    });
    return area.id;
  };
  unmul = await buat("UNMUL");
  itk = await buat("ITK");
});

afterAll(() => db.$disconnect());

test("login berhasil memberi cookie HttpOnly dan token tidak disimpan mentah", async () => {
  const res = await cobaLogin("  UNMUL ");
  expect(await res.json()).toEqual({ peran: "AREA" });
  const cookie = res.cookies.get("sesi")!;
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "lax" });
  const sesi = await db.session.findFirstOrThrow();
  expect(sesi.tokenHash).not.toBe(cookie.value);
});

test("password salah dan username tidak dikenal mendapat jawaban yang sama", async () => {
  const [a, b] = [await cobaLogin("unmul", "salah"), await cobaLogin("tidakada", "salah")];
  expect([a.status, b.status]).toEqual([401, 401]);
  expect(await a.json()).toEqual(await b.json());
});

test("login menolak kiriman non-JSON dari form situs lain", async () => {
  const res = await loginRoute(
    req("/api/auth/login", { isi: { username: "unmul", password: PW }, tipe: "text/plain" }),
  );
  expect(res.status).toBe(400);
});

test("percobaan gagal bersamaan tetap dibatasi, lalu pulih setelah jendela lewat", async () => {
  const hasil = await Promise.all(Array.from({ length: 14 }, () => cobaLogin("unmul", "salah")));
  expect(hasil.filter((r) => r.status === 429)).toHaveLength(4);
  expect((await cobaLogin("unmul")).status).toBe(429);
  expect((await cobaLogin("itk")).status).toBe(200);
  await db.$executeRaw`UPDATE login_attempts SET mulai = now() - interval '6 minutes'`;
  expect((await cobaLogin("unmul")).status).toBe(200);
});

test("tanpa sesi, sesi palsu, dan sesi kedaluwarsa ditolak", async () => {
  expect(await statusTiket()).toBe(401);
  expect(await statusTiket("palsu")).toBe(401);
  const token = await masuk("unmul");
  await db.session.updateMany({ data: { kedaluwarsa: new Date(Date.now() - 1000) } });
  expect(await statusTiket(token)).toBe(401);
});

test("area hanya melihat tiketnya, walaupun meminta area lain", async () => {
  const token = await masuk("itk");
  expect(await nomorTiket(token)).toEqual(["ITK-2612-0001"]);
  expect(await nomorTiket(token, `?area=${unmul}`)).toEqual([]);
});

test("NOC melihat semua area dan bisa memfilter", async () => {
  const token = await masuk("noc");
  expect(await nomorTiket(token)).toEqual(["ITK-2612-0001", "UNMUL-2612-0001"]);
  expect(await nomorTiket(token, `?area=${itk}`)).toEqual(["ITK-2612-0001"]);
});

test("satu akun bisa aktif di dua perangkat, logout hanya mengakhiri satu", async () => {
  const [a, b] = [await masuk("noc"), await masuk("noc")];
  await logoutRoute(req("/api/auth/logout", { token: a, isi: {} }));
  expect(await statusTiket(a)).toBe(401);
  expect(await statusTiket(b)).toBe(200);
});

test("ganti password mengakhiri semua sesi lama dan memberi sesi baru", async () => {
  const [a, b] = [await masuk("unmul"), await masuk("unmul")];
  const ganti = (isi: unknown) => passwordRoute(req("/api/auth/password", { token: a, isi }));
  expect((await ganti({ lama: "salah", baru: "password-baru" })).status).toBe(400);
  expect((await ganti({ lama: PW, baru: "pendek" })).status).toBe(400);
  expect(await statusTiket(a)).toBe(200);

  const res = await ganti({ lama: PW, baru: "password-baru" });
  expect(res.status).toBe(200);
  expect(await statusTiket(a)).toBe(401);
  expect(await statusTiket(b)).toBe(401);
  expect(await statusTiket(res.cookies.get("sesi")!.value)).toBe(200);
  expect((await cobaLogin("unmul")).status).toBe(401);
  await masuk("unmul", "password-baru");
});

test("hanya NOC yang bisa mereset password area", async () => {
  const [noc, area] = [await masuk("noc"), await masuk("itk")];
  expect((await reset(undefined, itk, "password-baru")).status).toBe(401);
  expect((await reset(area, unmul, "password-baru")).status).toBe(403);
  expect((await reset(noc, 9999, "password-baru")).status).toBe(404);
  expect((await reset(noc, "abc", "password-baru")).status).toBe(404);
  expect((await reset(noc, itk, "password-baru")).status).toBe(200);
  expect(await statusTiket(area)).toBe(401);
  expect(await statusTiket(noc)).toBe(200);
  await masuk("itk", "password-baru");
});

test("reset dari server berlaku untuk akun NOC dan membuka kunci login", async () => {
  const token = await masuk("noc");
  await db.loginAttempt.create({ data: { kunci: "login:noc", jumlah: 99, mulai: new Date() } });
  expect((await cobaLogin("noc")).status).toBe(429);
  expect(await resetPassword({ username: "noc" }, "password-baru")).toBe(true);
  expect(await statusTiket(token)).toBe(401);
  await masuk("noc", "password-baru");
  expect(await resetPassword({ username: "tidakada" }, "password-baru")).toBe(false);
});

test("area yang dinonaktifkan langsung kehilangan akses", async () => {
  const token = await masuk("itk");
  await db.area.update({ where: { id: itk }, data: { aktif: false } });
  expect(await statusTiket(token)).toBe(401);
  expect((await cobaLogin("itk")).status).toBe(401);
});

test("database menolak akun area tanpa area", async () => {
  await expect(
    db.user.create({ data: { username: "x", passwordHash: "x", peran: "AREA" } }),
  ).rejects.toThrow();
});
