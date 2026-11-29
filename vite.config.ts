import { tanstackRouter } from "@tanstack/router-plugin/vite";
import solid from "vite-plugin-solid";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tanstackRouter({ autoCodeSplitting: true, target: "solid" }), solid()],
  resolve: { tsconfigPaths: true },
  test: { environment: "node" },
});
