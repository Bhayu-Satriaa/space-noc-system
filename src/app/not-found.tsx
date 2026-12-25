import Link from "next/link";

export default function TidakDitemukan() {
  return (
    <main className="mx-auto max-w-md px-4 py-20">
      <h1 className="text-2xl font-medium">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-redup">Tautannya salah, atau akun ini tidak punya akses ke tiket tersebut.</p>
      <Link href="/" className="tombol mt-6">Ke daftar tiket</Link>
    </main>
  );
}
