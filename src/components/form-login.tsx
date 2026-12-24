"use client";

import { useKirim } from "./kirim";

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
      <label className="block font-medium">
        Username
        <input name="username" className="kolom" autoComplete="username" autoCapitalize="none" required maxLength={100} />
      </label>
      <label className="block font-medium">
        Password
        <input name="password" type="password" className="kolom" autoComplete="current-password" required maxLength={128} />
      </label>
      {kesalahan && <p role="alert" className="text-bahaya">{kesalahan}</p>}
      <button className="tombol w-full" disabled={mengirim}>{mengirim ? "Memeriksa…" : "Masuk"}</button>
    </form>
  );
}
