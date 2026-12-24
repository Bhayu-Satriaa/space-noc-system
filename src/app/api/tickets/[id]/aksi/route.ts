import { NextResponse, type NextRequest } from "next/server";
import { Prioritas, StatusTiket } from "@/generated/prisma/enums";
import { bacaJson, gagal, penggunaDariRequest, tangani } from "@/lib/api";
import { MAKS_TEKS } from "@/lib/batas";
import { IsianSalah, bacaId } from "@/lib/isian";
import { ambilTiket, aturTiket, tanggapiSelesai, ubahStatus } from "@/lib/kelola";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return tangani(async () => {
    const pengguna = await penggunaDariRequest(req);
    if (!pengguna) return gagal(401, "Silakan login lagi.");
    const id = bacaId((await params).id);
    if (!id) return gagal(404, "Tiket tidak ditemukan.");
    const isi = (await bacaJson(req)) ?? {};
    const petugasId = bacaId(isi.petugasId);

    switch (isi.aksi) {
      case "ambil":
        if (!petugasId) throw new IsianSalah("Pilih petugas.");
        await ambilTiket(pengguna, id, petugasId);
        break;
      case "status":
        if (typeof isi.status !== "string" || !Object.hasOwn(StatusTiket, isi.status))
          throw new IsianSalah("Status tidak valid.");
        await ubahStatus(pengguna, id, isi.status as StatusTiket);
        break;
      case "atur":
        if (isi.prioritas !== undefined && (typeof isi.prioritas !== "string" || !Object.hasOwn(Prioritas, isi.prioritas)))
          throw new IsianSalah("Prioritas tidak valid.");
        await aturTiket(pengguna, id, { prioritas: isi.prioritas as Prioritas | undefined, petugasId });
        break;
      case "konfirmasi":
        await tanggapiSelesai(pengguna, id);
        break;
      case "buka": {
        const alasan = typeof isi.alasan === "string" ? isi.alasan.replaceAll("\0", "").trim() : "";
        if (!alasan) throw new IsianSalah("Tulis apa yang masih bermasalah.");
        if (alasan.length > MAKS_TEKS) throw new IsianSalah(`Maksimal ${MAKS_TEKS} karakter.`);
        await tanggapiSelesai(pengguna, id, alasan);
        break;
      }
      default:
        throw new IsianSalah("Aksi tidak dikenal.");
    }
    return NextResponse.json({ ok: true });
  });
}
