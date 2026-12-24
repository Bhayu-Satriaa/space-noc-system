import { NextResponse, type NextRequest } from "next/server";
import { bacaJson, gagal, penggunaDariRequest } from "@/lib/api";
import { tandaiDibaca } from "@/lib/notifikasi";

/** { nomor: "..." } untuk satu tiket, atau { semua: true }. */
export async function POST(req: NextRequest) {
  const pengguna = await penggunaDariRequest(req);
  if (!pengguna) return gagal(401, "Silakan login lagi.");
  const { nomor, semua } = (await bacaJson(req)) ?? {};
  if (semua !== true && (typeof nomor !== "string" || !nomor)) return gagal(400, "Permintaan tidak valid.");
  await tandaiDibaca(pengguna, semua === true ? undefined : (nomor as string));
  return NextResponse.json({ ok: true });
}
