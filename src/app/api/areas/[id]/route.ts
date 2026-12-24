import { NextResponse, type NextRequest } from "next/server";
import { jsonDariNoc, tangani } from "@/lib/api";
import { IsianSalah, bacaId } from "@/lib/isian";
import { isianArea } from "@/lib/isian-area";
import { ubahArea } from "@/lib/pengaturan";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return tangani(async () => {
    const isi = await jsonDariNoc(req);
    if (typeof isi.aktif !== "boolean") throw new IsianSalah("Permintaan tidak valid.");
    await ubahArea(bacaId((await params).id) ?? 0, { ...isianArea(isi), aktif: isi.aktif });
    return NextResponse.json({ ok: true });
  });
}
