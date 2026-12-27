"use client";

import { useState } from "react";
import { useKirim } from "./kirim";
import { KolomPassword } from "./kolom-password";

/** Tanpa areaId: ganti password sendiri. Dengan areaId: reset akun area oleh NOC. */
export function FormPassword({ areaId }: { areaId?: number }) {
  const { kirim, mengirim, kesalahan, setKesalahan } = useKirim();
  const [berhasil, setBerhasil] = useState(false);
  const reset = areaId !== undefined;

  return (
    <form
      method="post"
      className="max-w-sm space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const { lama, baru, ulangi } = Object.fromEntries(new FormData(form));
        setBerhasil(false);
        if (baru !== ulangi) return setKesalahan("Kedua password baru tidak sama.");
        const url = reset ? `/api/areas/${areaId}/reset-password` : "/api/auth/password";
        if (await kirim(url, reset ? { baru } : { lama, baru })) {
          form.reset();
          setBerhasil(true);
        }
      }}
    >
      {!reset && <KolomPassword label="Password lama" name="lama" autoComplete="current-password" />}
      <KolomPassword label="Password baru" name="baru" autoComplete="new-password" minLength={8} bantuan="Minimal 8 karakter" />
      <KolomPassword label="Ulangi password baru" name="ulangi" autoComplete="new-password" />
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
      {berhasil && (
        <p role="status" className="text-sukses">
          Password diganti. {reset ? "Semua perangkat area ini harus login ulang." : "Perangkat lain harus login ulang."}
        </p>
      )}
      <button className="tombol" disabled={mengirim}>{mengirim ? "Menyimpan…" : reset ? "Reset password" : "Ganti password"}</button>
    </form>
  );
}
