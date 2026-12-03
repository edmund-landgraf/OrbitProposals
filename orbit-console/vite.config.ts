import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/console/",
  plugins: [react()],
  server: { port: 3400, proxy: { "/api": "http://127.0.0.1:3401" } },
  build: { outDir: "dist", emptyOutDir: true },
});
