/** Kesalahan isian yang pesannya aman ditampilkan ke pengguna. */
export class IsianSalah extends Error {
  constructor(
    pesan: string,
    readonly status = 400,
  ) {
    super(pesan);
  }
}

export function teksWajib(form: FormData, nama: string, label: string, maks: number) {
  const nilai = form.get(nama);
  const teks = typeof nilai === "string" ? nilai.replace(/\r\n?/g, "\n").replaceAll("\0", "").trim() : "";
  if (!teks) throw new IsianSalah(`${label} wajib diisi.`);
  if (teks.length > maks) throw new IsianSalah(`${label} maksimal ${maks} karakter.`);
  return teks;
}

/** Teks satu baris dari JSON. */
export function barisWajib(nilai: unknown, label: string, maks: number) {
  const teks = typeof nilai === "string" ? nilai.replace(/[\x00-\x1f\x7f]+/g, " ").trim() : "";
  if (!teks) throw new IsianSalah(`${label} wajib diisi.`);
  if (teks.length > maks) throw new IsianSalah(`${label} maksimal ${maks} karakter.`);
  return teks;
}

export const barisOpsional = (nilai: unknown, label: string, maks: number) =>
  typeof nilai === "string" && nilai.trim() ? barisWajib(nilai, label, maks) : null;

/** ID dari URL atau form, atau undefined jika bukan bilangan positif yang wajar. */
export const bacaId = (nilai: unknown) =>
  /^[1-9]\d{0,8}$/.test(String(nilai ?? "")) ? Number(nilai) : undefined;
