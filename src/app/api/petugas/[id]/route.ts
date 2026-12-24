import { NextResponse, type NextRequest } from "next/server";
import { jsonDariNoc, tangani } from "@/lib/api";
import { IsianSalah, bacaId } from "@/lib/isian";
import { ubahPetugas } from "@/lib/pengaturan";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return tangani(async () => {
    const { aktif } = await jsonDariNoc(req);
    if (typeof aktif !== "boolean") throw new IsianSalah("Permintaan tidak valid.");
    await ubahPetugas(bacaId((await params).id) ?? 0, aktif);
    return NextResponse.json({ ok: true });
  });
}
