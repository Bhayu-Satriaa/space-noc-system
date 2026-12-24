import { NextResponse, type NextRequest } from "next/server";
import { jsonDariNoc, tangani } from "@/lib/api";
import { IsianSalah } from "@/lib/isian";
import { isianArea } from "@/lib/isian-area";
import { periksaPasswordBaru } from "@/lib/password";
import { buatArea } from "@/lib/pengaturan";

export async function POST(req: NextRequest) {
  return tangani(async () => {
    const isi = await jsonDariNoc(req);
    const kode = typeof isi.kode === "string" ? isi.kode.trim().toUpperCase() : "";
    if (!/^[A-Z0-9]{2,12}$/.test(kode)) throw new IsianSalah("Kode harus 2 sampai 12 huruf atau angka, tanpa spasi.");
    const isian = isianArea(isi);
    const kesalahan = periksaPasswordBaru(isi.password);
    if (kesalahan) throw new IsianSalah(kesalahan);
    return NextResponse.json(await buatArea(kode, isian, isi.password as string), { status: 201 });
  });
}
