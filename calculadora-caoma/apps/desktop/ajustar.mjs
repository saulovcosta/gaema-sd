/**
 * Ajusta o tauri.conf.json criado por `tauri init`: identificador, nome e tamanho da janela.
 * É só configuração do invólucro: nenhuma regra de cálculo mora aqui.
 */
import { readFileSync, writeFileSync } from "node:fs";

const caminho = new URL("./src-tauri/tauri.conf.json", import.meta.url);
const conf = JSON.parse(readFileSync(caminho, "utf8"));
const pacote = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

conf.productName = "Calculadora CAOMA";
conf.version = pacote.version;
// Identificador provisório: definir o identificador institucional antes de distribuir.
conf.identifier = "app.calculadoracaoma.danoambiental";
conf.app.windows = [{ title: "Calculadora CAOMA de Dano Ambiental", width: 1200, height: 820, minWidth: 360, minHeight: 560, resizable: true }];

writeFileSync(caminho, `${JSON.stringify(conf, null, 2)}\n`);
console.log("tauri.conf.json ajustado.");
