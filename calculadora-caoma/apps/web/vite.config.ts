import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const pacote = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

const BUSCA_DO_ARTEFATO =
  "Calculadora de dano ambiental que segue a Nota Técnica CAOMA versão 8.2. A pessoa responde a nove perguntas sobre a área atingida, as datas, a perda, a recuperação, a compensação e o clima, e recebe três cenários lado a lado, com memória de cálculo, ficha de negociação e cláusulas. Página verde-escura e clara, com passos numerados à esquerda. Também conhecida como calculadora de valoração de dano ambiental por hectares-ano.";

/** Ajusta o index.html ao que a página de artefato do Claude aceita. */
function paginaDeArtefato(): Plugin {
  return {
    name: "caoma-pagina-de-artefato",
    transformIndexHtml(html) {
      return html
        .replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, "")
        .replace(", viewport-fit=cover", "")
        .replace(/\s*<link rel="apple-touch-icon"[^>]*>/, "")
        .replace(" Funciona sem internet; os dados ficam só neste aparelho.", " Os dados do caso não são enviados a nenhum servidor.")
        .replace(/(<title>[^<]*<\/title>)/, `$1\n    <meta name="claude:search" content="${BUSCA_DO_ARTEFATO}" />`);
    },
  };
}

// base "./": o mesmo pacote gerado serve ao navegador, ao Capacitor (celular) e ao Tauri (computador).
// modo "artefato" (npm run build:artefato): página para publicar como artefato do Claude, sem serviço
// de funcionamento sem internet, com a rota na memória e o salvamento de arquivos pelo próprio Claude.
export default defineConfig(({ mode }) => {
  const artefato = mode === "artefato";
  return {
    base: "./",
    define: { __VERSAO_APLICATIVO__: JSON.stringify(pacote.version) },
    plugins: [
      react(),
      ...(artefato ? [paginaDeArtefato()] : []),
      VitePWA({
        disable: artefato,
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
    build: { target: "es2022", chunkSizeWarningLimit: 3000, outDir: artefato ? "dist-artefato" : "dist" },
  };
});
