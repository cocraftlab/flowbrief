import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Tests use the core source directly, so they don't need a build first.
    alias: {
      "@flowbrief/core": fileURLToPath(new URL("packages/core/src/index.ts", import.meta.url)),
    },
  },
});
