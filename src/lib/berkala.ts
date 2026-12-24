import { tutupOtomatis } from "./kelola";

const JEDA_MS = 10 * 60 * 1000;
const simpanan = globalThis as unknown as { tugasBerkala?: NodeJS.Timeout };

/** Aman jika berjalan di beberapa proses: tiap tiket dikunci dan diperiksa lagi sebelum ditutup. */
export function mulaiTugasBerkala() {
  if (simpanan.tugasBerkala) return;
  const jalankan = () =>
    tutupOtomatis().then(
      (n) => n > 0 && console.log(`${n} tiket ditutup otomatis.`),
      (e) => console.error("Penutupan otomatis gagal, dicoba lagi 10 menit lagi:", e),
    );
  simpanan.tugasBerkala = setInterval(jalankan, JEDA_MS);
  simpanan.tugasBerkala.unref();
  void jalankan();
}
