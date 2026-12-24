import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

export const PASSWORD_MIN = 8;
export const PASSWORD_MAKS = 128;

const N = 2 ** 15;
const R = 8;
const P = 3;

function turunkan(password: string, salt: Buffer, n: number, r: number, p: number) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 32, { N: n, r, p, maxmem: 256 * n * r }, (e, hasil) =>
      e ? reject(e) : resolve(hasil),
    ),
  );
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await turunkan(password, salt, N, R, P);
  return ["scrypt", N, R, P, salt.toString("base64"), hash.toString("base64")].join("$");
}

export async function cocokkanPassword(password: string, tersimpan: string) {
  const [, n, r, p, salt, hash] = tersimpan.split("$");
  const hasil = await turunkan(password, Buffer.from(salt, "base64"), +n, +r, +p);
  return timingSafeEqual(hasil, Buffer.from(hash, "base64"));
}

/** Pesan kesalahan, atau null jika password boleh dipakai. */
export function periksaPasswordBaru(password: unknown): string | null {
  if (typeof password !== "string" || password.length < PASSWORD_MIN)
    return `Password baru minimal ${PASSWORD_MIN} karakter.`;
  if (password.length > PASSWORD_MAKS) return `Password baru maksimal ${PASSWORD_MAKS} karakter.`;
  return null;
}
