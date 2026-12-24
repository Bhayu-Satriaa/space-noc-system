import { Client } from "pg";
import type { Prisma } from "@/generated/prisma/client";
import type { Pengguna } from "./auth";

const KANAL = "spacenet_perubahan";

/** Sinyal hanya memberi tahu bahwa ada perubahan. Isi datanya selalu diambil lewat API biasa. */
export type Sinyal =
  | { jenis: "tiket"; areaId: number; khususNoc?: boolean }
  | { jenis: "akun"; userId: number };

/** Dikirim PostgreSQL setelah transaksi berhasil, dan tidak dikirim jika dibatalkan. */
export async function kirimSinyal(tx: Prisma.TransactionClient, sinyal: Sinyal) {
  await tx.$executeRaw`SELECT pg_notify(${KANAL}, ${JSON.stringify(sinyal)})`;
}

export function untukPengguna(pengguna: Pengguna, sinyal: Sinyal) {
  if (sinyal.jenis === "akun") return sinyal.userId === pengguna.id;
  return pengguna.peran === "NOC" || (!sinyal.khususNoc && sinyal.areaId === pengguna.areaId);
}

/** null berarti "mungkin ada yang terlewat, ambil ulang data". */
type Pendengar = (sinyal: Sinyal | null) => void;

const JEDA_SAMBUNG_MS = 2000;
const JEDA_PERIKSA_MS = 30_000;

/** Satu koneksi LISTEN untuk seluruh proses, dibagi ke semua browser yang tersambung. */
class Penerima {
  private pendengar = new Set<Pendengar>();
  private siap = false;
  private berjalan = false;

  dengarkan(p: Pendengar) {
    this.pendengar.add(p);
    if (this.siap) p(null);
    else if (!this.berjalan) void this.sambung();
    return () => void this.pendengar.delete(p);
  }

  private sebarkan(sinyal: Sinyal | null) {
    for (const p of this.pendengar) p(sinyal);
  }

  private async sambung() {
    this.berjalan = true;
    const client = new Client({
      connectionString: process.env.DATABASE_URL,
      keepAlive: true,
      connectionTimeoutMillis: 10_000,
      query_timeout: 10_000,
    });
    let selesai = false;
    let periksa: NodeJS.Timeout | undefined;
    const putus = (e?: unknown) => {
      if (selesai) return;
      selesai = true;
      this.siap = false;
      clearInterval(periksa);
      if (e) console.error("Koneksi sinyal terputus, menyambung ulang:", e instanceof Error ? e.message : e);
      client.end().catch(() => {});
      setTimeout(() => void this.sambung(), JEDA_SAMBUNG_MS).unref();
    };
    client.on("error", putus);
    client.on("end", () => putus());
    client.on("notification", (n) => {
      try {
        this.sebarkan(JSON.parse(n.payload ?? "") as Sinyal);
      } catch (e) {
        console.error("Sinyal tidak bisa diproses:", e);
      }
    });
    try {
      await client.connect();
      await client.query(`LISTEN ${KANAL}`);
      if (selesai) return;
      this.siap = true;
      periksa = setInterval(() => client.query("SELECT 1").catch(putus), JEDA_PERIKSA_MS);
      periksa.unref();
      this.sebarkan(null);
    } catch (e) {
      putus(e);
    }
  }
}

const simpanan = globalThis as unknown as { penerimaSinyal?: Penerima };

export const dengarkanSinyal = (p: Pendengar) => (simpanan.penerimaSinyal ??= new Penerima()).dengarkan(p);
