import { redirect } from "next/navigation";
import { beranda, wajibLogin } from "@/lib/halaman";

export default async function Halaman() {
  redirect(beranda((await wajibLogin()).peran));
}
