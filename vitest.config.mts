import {fileURLToPath} from "node:url";
import {defineConfig} from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url))
    }
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    clearMocks: true,
    restoreMocks: true,
    // next-intl imports "next/navigation" without an extension, which Node's
    // ESM resolver rejects; let Vite resolve it (needed by @/i18n/navigation).
    server: {deps: {inline: ["next-intl"]}}
  }
});
