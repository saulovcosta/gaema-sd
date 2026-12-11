import "@fontsource-variable/archivo/wdth.css";
import "./estilos.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { App } from "./App";
import { NO_ARTEFATO } from "./rota";

// No navegador, guarda o aplicativo no aparelho para funcionar sem internet.
// Dentro dos invólucros de celular (Capacitor) e de computador (Tauri) os arquivos já vão no pacote.
const empacotado = "Capacitor" in window || "__TAURI_INTERNALS__" in window;
if (!empacotado && !NO_ARTEFATO) registerSW({ immediate: true });

const raiz = document.getElementById("raiz");
if (raiz) {
  createRoot(raiz).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
