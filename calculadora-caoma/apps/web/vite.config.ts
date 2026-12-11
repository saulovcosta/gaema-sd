import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const pacote = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

// base "./": o mesmo pacote gerado serve ao navegador, ao Capacitor (celular) e ao Tauri (computador).
export default defineConfig({
  base: "./",
  define: { __VERSAO_APLICATIVO__: JSON.stringify(pacote.version) },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "icone-180.png"],
      manifest: {
        name: "Calculadora CAOMA de Dano Ambiental",
        short_name: "Calculadora CAOMA",
        description: "Cálculo do dano ambiental conforme a Nota Técnica CAOMA v8.2. Funciona sem internet; os dados ficam só neste aparelho.",
        lang: "pt-BR",
        dir: "ltr",
        start_url: ".",
        scope: ".",
        display: "standalone",
        orientation: "any",
        background_color: "#EEF2EE",
        theme_color: "#12352A",
        categories: ["utilities", "productivity"],
        icons: [
          { src: "icone-192.png", sizes: "192x192", type: "image/png" },
          { src: "icone-512.png", sizes: "512x512", type: "image/png" },
          { src: "icone-mascara-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,woff2,png,svg,webmanifest}"],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: "index.html",
      },
    }),
  ],
  build: { target: "es2022", chunkSizeWarningLimit: 3000 },
});
