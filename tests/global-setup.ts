import { exec } from "node:child_process";
import { promisify } from "node:util";
import { Client } from "pg";
import { PEKERJA, urlTes } from "./database";

async function siapkan(pekerja: number) {
  const url = urlTes(pekerja);
  const nama = url.pathname.slice(1);
  const admin = new URL(url);
  admin.pathname = "/postgres";
  const client = new Client({ connectionString: admin.href });
  await client.connect();
  try {
    const ada = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [nama]);
    if (ada.rowCount === 0) await client.query(`CREATE DATABASE ${nama} TEMPLATE template0`);
    // Lebih cepat, dan kehilangan data tes saat listrik mati tidak masalah.
    await client.query(`ALTER DATABASE ${nama} SET synchronous_commit = off`);
  } finally {
    await client.end();
  }
  await promisify(exec)("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url.href } });
}

export default async function () {
  await Promise.all(Array.from({ length: PEKERJA }, (_, i) => siapkan(i + 1)));
}
