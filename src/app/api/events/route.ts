import type { NextRequest } from "next/server";
import { gagal } from "@/lib/api";
import { COOKIE_SESI, penggunaDariToken } from "@/lib/auth";
import { dengarkanSinyal, untukPengguna } from "@/lib/sinyal";

const JEDA_DENYUT_MS = 25_000;

/**
 * Server-Sent Events:
 * - segar:  ada perubahan, browser perlu mengambil data terbaru
 * - denyut: tanda koneksi masih hidup
 * - keluar: sesi sudah berakhir
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get(COOKIE_SESI)?.value;
  const pengguna = await penggunaDariToken(token);
  if (!pengguna) return gagal(401, "Silakan login lagi.");

  let tutup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder();
      let terbuka = true;
      const kirim = (event: string) => {
        if (terbuka) controller.enqueue(encoder.encode(`event: ${event}\ndata: 1\n\n`));
      };
      // Sesi diperiksa lagi setiap kali, karena bisa berakhir selama koneksi terbuka.
      const kirimJikaMasihLogin = async (event: string) => {
        try {
          if (await penggunaDariToken(token)) return kirim(event);
          kirim("keluar");
        } catch (e) {
          // Browser akan menyambung ulang dan mengambil data yang terlewat.
          console.error("Gagal memeriksa sesi realtime:", e);
        }
        tutup();
      };

      const denyut = setInterval(() => void kirimJikaMasihLogin("denyut"), JEDA_DENYUT_MS);
      const berhenti = dengarkanSinyal((s) => {
        if (s === null || untukPengguna(pengguna, s)) void kirimJikaMasihLogin("segar");
      });
      tutup = () => {
        if (!terbuka) return;
        terbuka = false;
        clearInterval(denyut);
        berhenti();
        try {
          controller.close();
        } catch {
          // Browser sudah lebih dulu memutus koneksi.
        }
      };
      if (req.signal.aborted) return tutup();
      req.signal.addEventListener("abort", tutup, { once: true });
      controller.enqueue(encoder.encode("retry: 3000\n\n"));
    },
    cancel: () => tutup(),
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      // no-transform dan X-Accel-Buffering mencegah kompresi dan Nginx menahan data.
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
