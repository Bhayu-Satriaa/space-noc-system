import { NextResponse, type NextRequest } from "next/server";
import { bacaJson, gagal, pasangSesi, penggunaDariRequest } from "@/lib/api";
import { gantiPassword } from "@/lib/auth";
import { PASSWORD_MAKS, periksaPasswordBaru } from "@/lib/password";

export async function POST(req: NextRequest) {
  const pengguna = await penggunaDariRequest(req);
  if (!pengguna) return gagal(401, "Silakan login lagi.");

  const { lama, baru } = (await bacaJson(req)) ?? {};
  if (typeof lama !== "string" || !lama || lama.length > PASSWORD_MAKS)
    return gagal(400, "Password lama salah.");
  const kesalahan = periksaPasswordBaru(baru);
  if (kesalahan) return gagal(400, kesalahan);

  const hasil = await gantiPassword(pengguna, lama, baru as string);
  if (!hasil.ok)
    return hasil.alasan === "dibatasi"
      ? gagal(429, "Terlalu banyak percobaan. Coba lagi dalam 5 menit.")
      : gagal(400, "Password lama salah.");
  return pasangSesi(NextResponse.json({ ok: true }), hasil.token);
}
