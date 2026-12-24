import { NextResponse, type NextRequest } from "next/server";
import { bacaForm, gagal, penggunaDariRequest, tangani } from "@/lib/api";
import { MAKS_TEKS } from "@/lib/batas";
import { bacaFoto } from "@/lib/foto";
import { bacaId, teksWajib } from "@/lib/isian";
import { balasTiket } from "@/lib/tiket";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return tangani(async () => {
    const pengguna = await penggunaDariRequest(req);
    if (!pengguna) return gagal(401, "Sesi berakhir. Login lagi di tab lain, lalu kirim ulang.");
    const id = bacaId((await params).id);
    if (!id) return gagal(404, "Tiket tidak ditemukan.");

    const form = await bacaForm(req);
    const isian = {
      isi: teksWajib(form, "isi", "Balasan", MAKS_TEKS),
      internal: form.get("internal") === "1",
      petugasId: bacaId(form.get("petugasId")),
    };
    const pesan = await balasTiket(pengguna, id, isian, await bacaFoto(form));
    return NextResponse.json(pesan, { status: 201 });
  });
}
