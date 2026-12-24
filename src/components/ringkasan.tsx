import Link from "next/link";
import type { StatusTiket } from "@/generated/prisma/enums";
import { LABEL_STATUS } from "@/lib/label";
import { ringkasan } from "@/lib/tiket";

export async function Ringkasan() {
  const { perStatus, area } = await ringkasan();
  return (
    <section aria-label="Ringkasan" className="panel mb-6">
      <ul className="grid grid-cols-2 sm:grid-cols-5">
        {(Object.keys(LABEL_STATUS) as StatusTiket[]).map((s) => {
          const jumlah = perStatus(s);
          const mendesak = s === "BARU" && jumlah > 0;
          return (
            <li key={s}>
              <Link href={`/noc?status=${s}`} className={`block rounded-lg px-4 py-3 hover:underline ${mendesak ? "bg-[#fde9c8] text-[#6b4300]" : ""}`}>
                <span className="block text-2xl font-bold tabular-nums">{jumlah}</span>
                <span className={mendesak ? "font-semibold" : "text-redup"}>{LABEL_STATUS[s]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="flex flex-wrap items-center gap-x-5 border-t border-garis px-4 py-1">
        <span className="text-redup">Tiket aktif per area:</span>
        {area.map((a) => (
          <Link key={a.id} href={`/noc?area=${a.id}`} className="inline-flex min-h-11 items-center gap-2 font-medium hover:underline">
            {a.kode}{!a.aktif && " (nonaktif)"} <span className="font-bold tabular-nums">{a.tiketAktif}</span>
          </Link>
        ))}
      </p>
    </section>
  );
}
