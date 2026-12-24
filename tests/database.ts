import "dotenv/config";

export const PEKERJA = 4;

/** Tes mengosongkan tabel, jadi URL-nya tidak boleh pernah mengarah ke database utama. */
export function urlTes(pekerja: number) {
  const url = new URL(process.env.TEST_DATABASE_URL ?? "");
  if (!/^\/\w+_test$/.test(url.pathname))
    throw new Error("TEST_DATABASE_URL harus mengarah ke database berakhiran _test");
  url.pathname = url.pathname.replace(/_test$/, `_${pekerja}_test`);
  return url;
}
