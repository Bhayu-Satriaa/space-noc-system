import { createHash, randomBytes } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { cocokkanPassword, hashPassword } from "./password";

export const COOKIE_SESI = "sesi";
export const UMUR_SESI_DETIK = 7 * 24 * 60 * 60;

const MAKS_PERCOBAAN = 10;
const JENDELA_DETIK = 5 * 60;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const denganArea = { area: true } satisfies Prisma.UserInclude;
export type Pengguna = Prisma.UserGetPayload<{ include: typeof denganArea }>;

const bolehMasuk = (u: Pengguna) => u.aktif && (u.peran === "NOC" || u.area?.aktif === true);

/**
 * Mencatat satu percobaan sebelum password diperiksa, sehingga permintaan
 * yang datang bersamaan tidak bisa melewati batas.
 */
async function bolehMencoba(kunci: string) {
  const [baris] = await db.$queryRaw<{ jumlah: number }[]>`
    INSERT INTO login_attempts (kunci, jumlah, mulai) VALUES (${kunci}, 1, now())
    ON CONFLICT (kunci) DO UPDATE SET
      jumlah = CASE WHEN login_attempts.mulai < now() - ${JENDELA_DETIK} * interval '1 second'
        THEN 1 ELSE login_attempts.jumlah + 1 END,
      mulai = CASE WHEN login_attempts.mulai < now() - ${JENDELA_DETIK} * interval '1 second'
        THEN now() ELSE login_attempts.mulai END
    RETURNING jumlah`;
  return baris.jumlah <= MAKS_PERCOBAAN;
}

const hapusPercobaan = (kunci: string) => db.loginAttempt.deleteMany({ where: { kunci } });

async function buatSesi(tx: Prisma.TransactionClient, userId: number) {
  const token = randomBytes(32).toString("base64url");
  await tx.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      kedaluwarsa: new Date(Date.now() + UMUR_SESI_DETIK * 1000),
    },
  });
  return token;
}

// Dipakai saat username tidak ada, agar waktu responsnya sama dengan password salah.
let hashPalsu: Promise<string> | undefined;

export type HasilLogin =
  | { ok: true; token: string; pengguna: Pengguna }
  | { ok: false; alasan: "salah" | "dibatasi" };

export async function login(usernameMentah: string, password: string): Promise<HasilLogin> {
  const username = usernameMentah.trim().toLowerCase();
  const kunci = `login:${username}`;
  if (!(await bolehMencoba(kunci))) return { ok: false, alasan: "dibatasi" };

  const pengguna = await db.user.findUnique({ where: { username }, include: denganArea });
  const hash = pengguna?.passwordHash ?? (await (hashPalsu ??= hashPassword("tidak-dipakai")));
  const cocok = await cocokkanPassword(password, hash);
  if (!pengguna || !cocok || !bolehMasuk(pengguna)) return { ok: false, alasan: "salah" };

  const token = await db.$transaction(async (tx) => {
    // Password bisa saja diganti selama pemeriksaan di atas; jangan beri sesi untuk password lama.
    const [terkini] = await tx.$queryRaw<{ password_hash: string }[]>`
      SELECT password_hash FROM users WHERE id = ${pengguna.id} FOR SHARE`;
    if (terkini?.password_hash !== hash) return null;
    await tx.session.deleteMany({ where: { userId: pengguna.id, kedaluwarsa: { lt: new Date() } } });
    return buatSesi(tx, pengguna.id);
  });
  if (!token) return { ok: false, alasan: "salah" };

  await hapusPercobaan(kunci);
  await db.loginAttempt.deleteMany({ where: { mulai: { lt: new Date(Date.now() - 86_400_000) } } });
  return { ok: true, token, pengguna };
}

export async function penggunaDariToken(token: string | undefined): Promise<Pengguna | null> {
  if (!token) return null;
  const sesi = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { include: denganArea } },
  });
  if (!sesi || sesi.kedaluwarsa <= new Date() || !bolehMasuk(sesi.user)) return null;
  return sesi.user;
}

export async function logout(token: string | undefined) {
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}

/** Mengganti password dan mengakhiri semua sesi lama. Mengembalikan token sesi baru. */
export async function gantiPassword(
  pengguna: Pengguna,
  lama: string,
  baru: string,
): Promise<{ ok: true; token: string } | { ok: false; alasan: "salah" | "dibatasi" }> {
  const kunci = `password:${pengguna.id}`;
  if (!(await bolehMencoba(kunci))) return { ok: false, alasan: "dibatasi" };
  if (!(await cocokkanPassword(lama, pengguna.passwordHash))) return { ok: false, alasan: "salah" };

  const passwordHash = await hashPassword(baru);
  const token = await db.$transaction(async (tx) => {
    const { count } = await tx.user.updateMany({
      where: { id: pengguna.id, passwordHash: pengguna.passwordHash },
      data: { passwordHash },
    });
    if (count === 0) return null;
    await tx.session.deleteMany({ where: { userId: pengguna.id } });
    return buatSesi(tx, pengguna.id);
  });
  if (!token) return { ok: false, alasan: "salah" };
  await hapusPercobaan(kunci);
  return { ok: true, token };
}

/** Reset oleh NOC. Hanya berlaku untuk akun area. */
export const resetPasswordArea = (areaId: number, baru: string) => resetPassword({ areaId, peran: "AREA" }, baru);

/** Tanpa pemeriksaan hak akses, jadi pemanggilnya yang harus memastikan. */
export async function resetPassword(where: Prisma.UserWhereUniqueInput, baru: string) {
  const pengguna = await db.user.findUnique({ where });
  if (!pengguna) return false;
  const passwordHash = await hashPassword(baru);
  await db.$transaction([
    db.user.update({ where: { id: pengguna.id }, data: { passwordHash } }),
    db.session.deleteMany({ where: { userId: pengguna.id } }),
    db.loginAttempt.deleteMany({
      where: { kunci: { in: [`login:${pengguna.username}`, `password:${pengguna.id}`] } },
    }),
  ]);
  return true;
}
