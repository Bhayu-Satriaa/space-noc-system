import { NextResponse, type NextRequest } from "next/server";
import { Kategori } from "@/generated/prisma/enums";
import { bacaForm, gagal, penggunaDariRequest, tangani } from "@/lib/api";
import { MAKS_JUDUL, MAKS_LOKASI, MAKS_TEKS } from "@/lib/batas";
import { bacaFilter } from "@/lib/filter";
import { bacaFoto } from "@/lib/foto";
import { IsianSalah, teksWajib } from "@/lib/isian";
import { buatTiket, daftarTiket } from "@/lib/tiket";

export async function GET(req: NextRequest) {
  const pengguna = await penggunaDariRequest(req);
  if (!pengguna) return gagal(401, "Silakan login lagi.");
  const filter = bacaFilter(Object.fromEntries(req.nextUrl.searchParams));
  return NextResponse.json(await daftarTiket(pengguna, filter));
}

export async function POST(req: NextRequest) {
  return tangani(async () => {
    const pengguna = await penggunaDariRequest(req);
    if (!pengguna) return gagal(401, "Sesi berakhir. Login lagi di tab lain, lalu kirim ulang.");
    if (pengguna.peran !== "AREA") return gagal(403, "Hanya akun area yang bisa membuat tiket.");

    const form = await bacaForm(req);
    const kategori = form.get("kategori");
    if (typeof kategori !== "string" || !Object.hasOwn(Kategori, kategori))
      throw new IsianSalah("Pilih kategori.");
    const isian = {
      judul: teksWajib(form, "judul", "Judul", MAKS_JUDUL),
      kategori: kategori as Kategori,
      lokasi: teksWajib(form, "lokasi", "Lokasi", MAKS_LOKASI),
      deskripsi: teksWajib(form, "deskripsi", "Deskripsi", MAKS_TEKS),
    };
    const tiket = await buatTiket(pengguna, isian, await bacaFoto(form));
    return NextResponse.json(tiket, { status: 201 });
  });
}
