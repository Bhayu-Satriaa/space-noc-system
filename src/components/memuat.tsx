"use client";

import { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";

/**
 * Garis tipis di atas layar selama halaman tujuan dimuat. Ditaruh di dalam <Link>.
 * Tidak memakai loading.tsx, karena status 404 dan pengalihan login akan berubah menjadi 200.
 */
export function Memuat() {
  const { pending } = useLinkStatus();
  return pending ? createPortal(<span aria-hidden="true" className="garis-muat" />, document.body) : null;
}
