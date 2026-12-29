import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// FraudGraph Intelligence — Vite config (static SPA, hosted on Vercel)
export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5173, allowedHosts: true },
  preview: { host: true, port: 4173, allowedHosts: true },
  build: { outDir: "dist", sourcemap: false },
});
