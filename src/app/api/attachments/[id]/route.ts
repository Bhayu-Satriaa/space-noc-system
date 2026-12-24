import type { NextRequest } from "next/server";
import { gagal, penggunaDariRequest } from "@/lib/api";
import { isiFoto } from "@/lib/foto";
import { cariFoto } from "@/lib/tiket";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const pengguna = await penggunaDariRequest(req);
  if (!pengguna) return gagal(401, "Silakan login lagi.");
  const { id } = await params;
  const foto = /^\d{1,9}$/.test(id) ? await cariFoto(pengguna, Number(id)) : null;
  if (!foto) return gagal(404, "Foto tidak ditemukan.");

  return new Response(new Uint8Array(await isiFoto(foto.path)), {
    headers: {
      "Content-Type": foto.tipe,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
      "Cache-Control": "private, no-store",
    },
  });
}
