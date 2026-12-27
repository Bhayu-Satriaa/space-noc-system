import Link from "next/link";
import type { ringkasan } from "@/lib/tiket";
import { Memuat } from "./memuat";

export type AreaRingkas = Awaited<ReturnType<typeof ringkasan>>["area"][number];

function keadaan(a: AreaRingkas) {
  if (!a.aktif) return ["bg-lampu-mati", "Area nonaktif"];
  if (a.adaKritis) return ["bg-lampu-merah", "Ada tiket kritis"];
  if (a.tiketAktif > 0) return ["bg-lampu-kuning", "Ada tiket aktif"];
  return ["bg-lampu-hijau", "Tidak ada tiket aktif"];
}

/** Satu lampu per area. Merah: ada tiket kritis. Kuning: ada tiket aktif. Hijau: aman. */
export function LampuArea({ area, dipilih, mendatar }: { area: AreaRingkas[]; dipilih?: number; mendatar?: boolean }) {
  return (
    <ul className={mendatar ? "flex flex-wrap gap-2" : "space-y-0.5"}>
      {area.map((a) => {
        const [warna, arti] = keadaan(a);
        return (
          <li key={a.id}>
            <Link
              href={`/noc?area=${a.id}`}
              title={arti}
              aria-current={dipilih === a.id ? "true" : undefined}
              className={`flex items-center rounded-lg transition-colors hover:bg-angkat aria-[current]:bg-angkat aria-[current]:font-medium aria-[current]:text-tinta ${mendatar ? "min-h-11 gap-2 border border-garis bg-white px-3" : "h-9 px-2 text-redup"}`}
            >
              <span aria-hidden="true" className={`flex shrink-0 justify-center ${mendatar ? "" : "mr-2.5 w-[18px]"}`}>
                <span className={`size-2 rounded-[2px] ${warna}`} />
              </span>
              <span className="truncate">{a.kode}</span>
              <span className="ml-auto text-halus tabular-nums">{a.tiketAktif}</span>
              <span className="sr-only">tiket aktif. {arti}</span>
              <Memuat />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
