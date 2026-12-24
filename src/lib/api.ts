import { NextResponse, type NextRequest } from "next/server";
import { MAKS_FOTO, MAKS_UKURAN_FOTO } from "./batas";
import { IsianSalah } from "./isian";
import { COOKIE_SESI, UMUR_SESI_DETIK, penggunaDariToken } from "./auth";

export const gagal = (status: number, pesan: string) =>
  NextResponse.json({ pesan }, { status });

export const penggunaDariRequest = (req: NextRequest) =>
  penggunaDariToken(req.cookies.get(COOKIE_SESI)?.value);

/**
 * Isi JSON berupa objek, atau null. Content-Type wajib JSON karena form dari
 * situs lain tidak bisa mengirimnya tanpa izin CORS (perlindungan CSRF).
 */
export async function bacaJson(req: NextRequest): Promise<Record<string, unknown> | null> {
  if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return null;
  try {
    const isi: unknown = await req.json();
    return isi && typeof isi === "object" && !Array.isArray(isi)
      ? (isi as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function pasangSesi(res: NextResponse, token: string) {
  res.cookies.set(COOKIE_SESI, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: UMUR_SESI_DETIK,
  });
  return res;
}

const MAKS_BODY = MAKS_FOTO * MAKS_UKURAN_FOTO + 1024 * 1024;

/** Form biasa bisa dikirim dari situs lain, jadi asal permintaannya diperiksa. */
function dariSitusSendiri(req: NextRequest) {
  const situs = req.headers.get("sec-fetch-site");
  if (situs) return situs === "same-origin";
  // Browser tidak mengirim Sec-Fetch-Site pada HTTP non-localhost.
  const asal = req.headers.get("origin");
  return asal !== null && URL.canParse(asal) && new URL(asal).host === req.headers.get("host");
}

export async function bacaForm(req: NextRequest): Promise<FormData> {
  if (!dariSitusSendiri(req)) throw new IsianSalah("Permintaan ditolak.", 403);
  // Diperiksa sebelum body dibaca ke memori.
  const panjang = Number(req.headers.get("content-length") ?? NaN);
  if (!(panjang >= 0)) throw new IsianSalah("Ukuran kiriman tidak diketahui.", 411);
  if (panjang > MAKS_BODY) throw new IsianSalah("Total kiriman terlalu besar. Kurangi jumlah foto.", 413);
  try {
    return await req.formData();
  } catch {
    throw new IsianSalah("Isian tidak bisa dibaca. Coba kirim lagi.");
  }
}

/** Untuk API pengaturan: memastikan pengirimnya NOC dan isinya JSON. */
export async function jsonDariNoc(req: NextRequest) {
  const pengguna = await penggunaDariRequest(req);
  if (!pengguna) throw new IsianSalah("Silakan login lagi.", 401);
  if (pengguna.peran !== "NOC") throw new IsianSalah("Hanya NOC yang bisa melakukan ini.", 403);
  const isi = await bacaJson(req);
  if (!isi) throw new IsianSalah("Permintaan tidak valid.");
  return isi;
}

/** Mengubah IsianSalah menjadi respons; kesalahan lain diteruskan sebagai error 500. */
export async function tangani(kerjakan: () => Promise<Response>): Promise<Response> {
  try {
    return await kerjakan();
  } catch (e) {
    if (e instanceof IsianSalah) return gagal(e.status, e.message);
    throw e;
  }
}
