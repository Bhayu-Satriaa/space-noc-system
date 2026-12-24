import { NextResponse, type NextRequest } from "next/server";
import { jsonDariNoc, tangani } from "@/lib/api";
import { barisWajib } from "@/lib/isian";
import { buatPetugas } from "@/lib/pengaturan";

export async function POST(req: NextRequest) {
  return tangani(async () => {
    const { nama } = await jsonDariNoc(req);
    return NextResponse.json(await buatPetugas(barisWajib(nama, "Nama petugas", 100)), { status: 201 });
  });
}
