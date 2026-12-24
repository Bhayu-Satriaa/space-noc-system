import { NextResponse, type NextRequest } from "next/server";
import { bacaJson, gagal, penggunaDariRequest } from "@/lib/api";
import { resetPasswordArea } from "@/lib/auth";
import { periksaPasswordBaru } from "@/lib/password";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const pengguna = await penggunaDariRequest(req);
  if (!pengguna) return gagal(401, "Silakan login lagi.");
  if (pengguna.peran !== "NOC") return gagal(403, "Hanya NOC yang bisa mereset password.");

  const { baru } = (await bacaJson(req)) ?? {};
  const kesalahan = periksaPasswordBaru(baru);
  if (kesalahan) return gagal(400, kesalahan);

  const { id } = await params;
  if (!/^\d{1,9}$/.test(id) || !(await resetPasswordArea(Number(id), baru as string)))
    return gagal(404, "Akun area tidak ditemukan.");
  return NextResponse.json({ ok: true });
}
