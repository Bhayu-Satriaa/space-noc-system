"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

/** Di desktop selalu terbuka di samping. Di HP tertutup dulu, supaya percakapan langsung terlihat. */
export function PanelTiket({ judul, children }: { judul: string; children: ReactNode }) {
  const [buka, setBuka] = useState(false);
  return (
    <div className="panel min-w-0 lg:order-last">
      <button
        type="button"
        className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-4 font-medium lg:hidden"
        aria-expanded={buka}
        aria-controls="panel-tiket"
        onClick={() => setBuka(!buka)}
      >
        {judul}
        <ChevronDown size={20} strokeWidth={1.5} aria-hidden="true" className={`shrink-0 text-redup transition-transform ${buka ? "rotate-180" : ""}`} />
      </button>
      <div id="panel-tiket" className={`divide-y divide-garis max-lg:border-t max-lg:border-garis ${buka ? "" : "max-lg:hidden"}`}>
        {children}
      </div>
    </div>
  );
}
