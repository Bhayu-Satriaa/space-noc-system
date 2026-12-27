"use client";

import { useKirim } from "./kirim";
import { KolomPassword } from "./kolom-password";

export function FormLogin() {
  const { kirim, mengirim, kesalahan } = useKirim();
  return (
    <form
      method="post"
      className="mt-6 space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        // Muat ulang penuh supaya tidak ada halaman akun sebelumnya di cache browser.
        if (await kirim("/api/auth/login", data)) window.location.assign("/");
      }}
    >
      <label className="label">
        Username
        <input name="username" className="kolom" autoComplete="username" autoCapitalize="none" required maxLength={100} />
      </label>
      <KolomPassword label="Password" name="password" autoComplete="current-password" />
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
      <button className="tombol w-full" disabled={mengirim}>{mengirim ? "Memeriksa…" : "Masuk"}</button>
    </form>
  );
}
