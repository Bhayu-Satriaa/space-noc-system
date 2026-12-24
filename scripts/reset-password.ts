/** Pemakaian: npm run akun:reset -- noc */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { resetPassword } from "@/lib/auth";
import { db } from "@/lib/db";

const username = process.argv[2]?.trim().toLowerCase();
if (!username) {
  console.error("Tulis username-nya, contoh: npm run akun:reset -- noc");
  process.exit(1);
}
const baru = randomBytes(8).toString("hex");
try {
  if (await resetPassword({ username }, baru)) {
    console.log(`Password baru ${username}: ${baru}`);
    console.log("Semua perangkat akun ini harus login ulang. Ganti lagi lewat menu Password setelah masuk.");
  } else {
    console.error(`Akun ${username} tidak ditemukan.`);
    process.exitCode = 1;
  }
} finally {
  await db.$disconnect();
}
