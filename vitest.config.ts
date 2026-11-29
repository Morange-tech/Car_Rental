import { defineConfig } from "vitest/config";
import path from "node:path";

/**
 * Test configuration for the Aurelia administrative test-suite.
 *   npx vitest run            — unit + database tests
 *   TEST_BASE_URL=… npx vitest run tests/admin-api.test.ts — integration
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "server-only": path.resolve(__dirname, "tests/server-only-stub.ts"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
});
