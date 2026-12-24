import type { Prioritas, StatusTiket } from "@/generated/prisma/enums";
import { LABEL_PRIORITAS, LABEL_STATUS, waktuWita } from "@/lib/label";
import type { riwayatTiket } from "@/lib/tiket";

type Log = Awaited<ReturnType<typeof riwayatTiket>>[number];

function kalimat({ aksi, nilaiLama, nilaiBaru }: Log) {
  if (aksi === "DIBUAT") return "Tiket dibuat";
  if (aksi === "PETUGAS") return nilaiLama ? `Petugas diganti dari ${nilaiLama} ke ${nilaiBaru}` : `Diambil oleh ${nilaiBaru}`;
  const label: Record<string, string> = aksi === "STATUS" ? LABEL_STATUS : LABEL_PRIORITAS;
  const nama = (n: string | null) => (n && label[n as StatusTiket | Prioritas]) || n;
  return `${aksi === "STATUS" ? "Status" : "Prioritas"} berubah dari ${nama(nilaiLama)} ke ${nama(nilaiBaru)}`;
}

export function Riwayat({ log }: { log: Log[] }) {
  return (
    <details className="panel p-4">
      <summary className="cursor-pointer font-semibold">Riwayat ({log.length})</summary>
      <ol className="mt-3 space-y-3">
        {log.map((l) => (
          <li key={l.id} className="text-sm">
            <span className="block font-medium break-words">{kalimat(l)}</span>
            <span className="text-redup">
              {l.user ? (l.user.area?.kode ?? "NOC") : "Otomatis"}, {waktuWita(l.dibuat)}
            </span>
          </li>
        ))}
      </ol>
    </details>
  );
}
