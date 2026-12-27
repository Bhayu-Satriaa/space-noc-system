"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** Di HP tab bisa digeser: tepi kanan memudar sebagai tanda, dan tab yang dipilih digeser supaya terlihat. */
export function GulirTab({ label, kini, children }: { label: string; kini: string; children: ReactNode }) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const n = nav.current;
    const pilihan = n?.querySelector<HTMLElement>("[aria-current]");
    if (n && pilihan) n.scrollLeft += pilihan.getBoundingClientRect().left - n.getBoundingClientRect().left - 48;
  }, [kini]);
  return (
    <nav ref={nav} aria-label={label} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] max-lg:[mask-image:linear-gradient(to_right,#000_calc(100%-40px),transparent)] lg:mx-0 lg:px-0">
      {children}
    </nav>
  );
}
