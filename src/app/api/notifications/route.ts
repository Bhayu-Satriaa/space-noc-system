import { NextResponse, type NextRequest } from "next/server";
import { gagal, penggunaDariRequest } from "@/lib/api";
import { daftarNotifikasi } from "@/lib/notifikasi";

export async function GET(req: NextRequest) {
  const pengguna = await penggunaDariRequest(req);
  if (!pengguna) return gagal(401, "Silakan login lagi.");
  return NextResponse.json(await daftarNotifikasi(pengguna), { headers: { "Cache-Control": "no-store" } });
}
