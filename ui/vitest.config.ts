import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// The host Crew app resolves "@kirocrew/app-sdk" at runtime through an import map, so tests
// point it at a local stand-in that records the hook calls.
export default defineConfig({
  resolve: {
    alias: {
      "@kirocrew/app-sdk": fileURLToPath(new URL("./tests/support/app-sdk.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
    testTimeout: 30000,
  },
});
