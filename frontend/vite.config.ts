import { fileURLToPath } from "node:url";
import { reactRouter } from "@react-router/dev/vite";
import { vanillaExtractPlugin } from "@vanilla-extract/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  plugins: [vanillaExtractPlugin(), reactRouter()],
  build: { assetsInlineLimit: 0 },
  server: {
    proxy: {
      "/api": "http://localhost:8080",
    },
  },
});
