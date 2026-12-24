import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// Disimpan di globalThis supaya hot reload tidak terus membuka koneksi baru.
const simpanan = globalThis as unknown as { db?: PrismaClient };

function buat() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL belum diisi");
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

export const db = (simpanan.db ??= buat());
