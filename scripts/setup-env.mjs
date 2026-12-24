import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.log(".env sudah ada, tidak diubah.");
  process.exit(0);
}

const acak = () => randomBytes(12).toString("hex");
const db = acak();
const url = (nama) => `postgresql://spacenet:${db}@127.0.0.1:5434/${nama}`;

writeFileSync(
  ".env",
  `POSTGRES_PASSWORD=${db}
DATABASE_URL=${url("spacenet_noc")}
TEST_DATABASE_URL=${url("spacenet_noc_test")}

# Password awal, hanya dipakai saat akun pertama kali dibuat oleh "npm run db:seed".
SEED_PASSWORD_NOC=${acak()}
SEED_PASSWORD_UNMUL=${acak()}
SEED_PASSWORD_ITK=${acak()}
SEED_PASSWORD_POLITANI=${acak()}
`,
  { flag: "wx", mode: 0o600 },
);
console.log(".env dibuat. Password awal akun ada di dalamnya.");
