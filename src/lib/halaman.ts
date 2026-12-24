import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Peran } from "@/generated/prisma/client";
import { COOKIE_SESI, penggunaDariToken } from "./auth";

export const beranda = (peran: Peran) => (peran === "NOC" ? "/noc" : "/tiket");

export const penggunaSaatIni = async () =>
  penggunaDariToken((await cookies()).get(COOKIE_SESI)?.value);

/** Dipanggil di setiap halaman, bukan di layout: layout tidak dijalankan ulang saat pindah halaman. */
export async function wajibLogin(peran?: Peran) {
  const pengguna = await penggunaSaatIni();
  if (!pengguna) redirect("/login");
  if (peran && pengguna.peran !== peran) redirect(beranda(pengguna.peran));
  return pengguna;
}
