import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { copyFile } from "node:fs/promises";
import { resolve } from "node:path";

const spaFallback = {
  name: "spa-fallback",
  apply: "build" as const,
  closeBundle: () => copyFile(resolve("dist/index.html"), resolve("dist/404.html")),
};

export default defineConfig({
  plugins: [react(), spaFallback],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});