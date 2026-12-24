import "dotenv/config";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";

const AREA = [
  { kode: "UNMUL", nama: "Universitas Mulawarman", kota: "Samarinda" },
  { kode: "ITK", nama: "Institut Teknologi Kalimantan", kota: "Balikpapan" },
  { kode: "POLITANI", nama: "Politeknik Pertanian Negeri Samarinda", kota: "Samarinda" },
];

function passwordAwal(nama: string) {
  const nilai = process.env[`SEED_PASSWORD_${nama}`];
  if (!nilai) throw new Error(`SEED_PASSWORD_${nama} belum diisi di .env`);
  return nilai;
}

// Data yang sudah ada tidak diubah, jadi seed aman dijalankan ulang.
async function buatAkun(username: string, nama: string, areaId: number | null) {
  if (await db.user.findUnique({ where: { username } })) return console.log(`${username}: sudah ada`);
  await db.user.create({
    data: {
      username,
      passwordHash: await hashPassword(passwordAwal(nama)),
      peran: areaId === null ? "NOC" : "AREA",
      areaId,
    },
  });
  console.log(`${username}: dibuat`);
}

try {
  await buatAkun("noc", "NOC", null);
  for (const area of AREA) {
    const { id } = await db.area.upsert({ where: { kode: area.kode }, create: area, update: {} });
    await buatAkun(area.kode.toLowerCase(), area.kode, id);
  }
} finally {
  await db.$disconnect();
}
