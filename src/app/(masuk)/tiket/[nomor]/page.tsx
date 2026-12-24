import type { Metadata } from "next";
import { DetailTiket } from "@/components/detail-tiket";
import { wajibLogin } from "@/lib/halaman";

type Props = { params: Promise<{ nomor: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).nomor };
}

export default async function Halaman({ params }: Props) {
  const pengguna = await wajibLogin("AREA");
  return <DetailTiket pengguna={pengguna} nomor={(await params).nomor} />;
}
