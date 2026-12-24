import type { ReactNode } from "react";
import { PenyediaNotifikasi } from "@/components/notifikasi";

// Di layout supaya koneksi realtime tidak terputus saat pindah halaman.
// Pemeriksaan login tetap dilakukan di setiap halaman.
export default function Layout({ children }: { children: ReactNode }) {
  return <PenyediaNotifikasi>{children}</PenyediaNotifikasi>;
}
