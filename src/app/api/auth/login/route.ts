import { NextResponse, type NextRequest } from "next/server";
import { bacaJson, gagal, pasangSesi } from "@/lib/api";
import { login } from "@/lib/auth";
import { PASSWORD_MAKS } from "@/lib/password";

export async function POST(req: NextRequest) {
  const isi = await bacaJson(req);
  const { username, password } = isi ?? {};
  if (typeof username !== "string" || typeof password !== "string" || !username.trim() || !password)
    return gagal(400, "Username dan password wajib diisi.");
  if (username.length > 100 || password.length > PASSWORD_MAKS)
    return gagal(401, "Username atau password salah.");

  const hasil = await login(username, password);
  if (!hasil.ok)
    return hasil.alasan === "dibatasi"
      ? gagal(429, "Terlalu banyak percobaan. Coba lagi dalam 5 menit.")
      : gagal(401, "Username atau password salah.");
  return pasangSesi(NextResponse.json({ peran: hasil.pengguna.peran }), hasil.token);
}
