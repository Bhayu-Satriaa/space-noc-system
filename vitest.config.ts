import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { PEKERJA } from "./tests/database.ts";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    globalSetup: "./tests/global-setup.ts",
    setupFiles: "./tests/setup.ts",
    // Tiap worker punya database tes sendiri, dibuat di global-setup.
    maxWorkers: PEKERJA,
  },
});
