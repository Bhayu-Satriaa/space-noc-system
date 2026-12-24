import { rm } from "node:fs/promises";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeEach, expect, test } from "vitest";
import { GET as eventsRoute } from "@/app/api/events/route";
import { POST as bacaRoute } from "@/app/api/notifications/baca/route";
import { GET as notifRoute } from "@/app/api/notifications/route";
import { db } from "@/lib/db";
import { balas, buatOk, folder, siapkanData } from "./bantuan";

const terbuka: AbortController[] = [];

/** Membuka jalur realtime dan mengumpulkan nama event yang masuk. */
async function dengar(token: string) {
  const pemutus = new AbortController();
  terbuka.push(pemutus);
  const res = await eventsRoute(
    new NextRequest("http://localhost/api/events", { headers: { cookie: `sesi=${token}` }, signal: pemutus.signal }),
  );
  const event: string[] = [];
  const hasil = { status: res.status, event, selesai: false };
  if (res.status === 200)
    void (async () => {
      const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
      for (let r = await reader.read(); !r.done; r = await reader.read())
        event.push(...[...r.value.matchAll(/^event: (\w+)$/gm)].map((m) => m[1]));
      hasil.selesai = true;
    })();
  return hasil;
}

const segar = (d: { event: string[] }) => d.event.filter((e) => e === "segar").length;
const sampai = (cek: () => boolean, timeout = 3000) => expect.poll(cek, { timeout, interval: 20 }).toBe(true);
const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function notif(token: string) {
  const res = await notifRoute(new NextRequest("http://localhost/x", { headers: { cookie: `sesi=${token}` } }));
  return (await res.json()) as {
    belumDibaca: number;
    terbaru: { jenis: string; nomor: string; url: string; dibaca: boolean }[];
  };
}

const baca = (token: string, isi: unknown) =>
  bacaRoute(
    new NextRequest("http://localhost/x", {
      method: "POST",
      headers: { cookie: `sesi=${token}`, "content-type": "application/json" },
      body: JSON.stringify(isi),
    }),
  );

beforeEach(siapkanData);
afterEach(() => terbuka.splice(0).forEach((p) => p.abort()));
afterAll(async () => {
  await rm(folder, { recursive: true, force: true });
  await db.$disconnect();
});

test("tiket baru memberi notifikasi tersimpan hanya ke NOC", async () => {
  const { nomor } = await buatOk("unmul");
  expect(await notif("noc")).toMatchObject({
    belumDibaca: 1,
    terbaru: [{ jenis: "TIKET_BARU", nomor, url: `/noc/tiket/${nomor}`, dibaca: false }],
  });
  expect((await notif("unmul")).belumDibaca).toBe(0);
  expect((await notif("itk")).belumDibaca).toBe(0);
});

test("balasan memberi notifikasi ke pihak lawan saja", async () => {
  const { id, nomor } = await buatOk("unmul");
  await balas("noc", id);
  expect(await notif("unmul")).toMatchObject({ belumDibaca: 1, terbaru: [{ jenis: "BALASAN", url: `/tiket/${nomor}` }] });
  expect((await notif("noc")).belumDibaca).toBe(1);
  await balas("unmul", id);
  expect((await notif("noc")).belumDibaca).toBe(2);
  expect((await notif("itk")).belumDibaca).toBe(0);
});

test("sinyal realtime sampai maksimal 3 detik ke NOC dan area terkait, tidak ke area lain", async () => {
  const [noc, unmul, itk] = [await dengar("noc"), await dengar("unmul"), await dengar("itk")];
  await sampai(() => [noc, unmul, itk].every((d) => segar(d) === 1));
  await buatOk("unmul");
  await sampai(() => segar(noc) === 2 && segar(unmul) === 2);
  await jeda(200);
  expect(segar(itk)).toBe(1);
});

test("transaksi yang gagal tidak mengirim sinyal atau notifikasi", async () => {
  const noc = await dengar("noc");
  await sampai(() => segar(noc) === 1);
  expect((await balas("unmul", 9999)).status).toBe(404);
  await jeda(200);
  expect(segar(noc)).toBe(1);
  expect(await db.notification.count()).toBe(0);
});

test("tanda dibaca berlaku per akun dan menyegarkan perangkat lain akun itu", async () => {
  const a = await buatOk("unmul");
  await buatOk("itk");
  const [noc, unmul] = [await dengar("noc"), await dengar("unmul")];
  await sampai(() => segar(noc) === 1 && segar(unmul) === 1);
  await baca("unmul", { nomor: a.nomor });
  expect((await notif("noc")).belumDibaca).toBe(2);
  await baca("noc", { nomor: a.nomor });
  await sampai(() => segar(noc) === 2);
  expect((await notif("noc")).belumDibaca).toBe(1);
  expect((await baca("noc", {})).status).toBe(400);
  await baca("noc", { semua: true });
  expect((await notif("noc")).belumDibaca).toBe(0);
  expect(segar(unmul)).toBe(1);
});

test("tanpa sesi ditolak, dan sesi yang berakhir memutus koneksi", async () => {
  expect((await dengar("palsu")).status).toBe(401);
  const noc = await dengar("noc");
  await sampai(() => segar(noc) === 1);
  await db.session.deleteMany({ where: { user: { username: "noc" } } });
  await buatOk("unmul");
  await sampai(() => noc.selesai);
  expect(noc.event).toEqual(["segar", "keluar"]);
});

test("koneksi database yang putus tersambung lagi dan meminta data diambil ulang", async () => {
  const noc = await dengar("noc");
  await sampai(() => segar(noc) === 1);
  const putus = await db.$queryRaw<unknown[]>`
    SELECT pg_terminate_backend(pid) FROM pg_stat_activity
    WHERE datname = current_database() AND query LIKE 'LISTEN%'`;
  expect(putus).toHaveLength(1);
  await buatOk("unmul");
  await sampai(() => segar(noc) === 2, 6000);
  await buatOk("unmul");
  await sampai(() => segar(noc) === 3);
}, 15_000);
