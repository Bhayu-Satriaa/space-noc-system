import { tmpdir } from "node:os";
import path from "node:path";
import { urlTes } from "./database";

const pekerja = Number(process.env.VITEST_POOL_ID);
process.env.DATABASE_URL = urlTes(pekerja).href;
process.env.UPLOAD_DIR = path.join(tmpdir(), `spacenet-noc-tes-foto-${pekerja}`);
