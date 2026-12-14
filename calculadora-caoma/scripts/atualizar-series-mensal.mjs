#!/usr/bin/env node
/**
 * Atualização mensal das séries (`npm run atualizar-series`):
 *  1. guarda o series.json atual;
 *  2. baixa as cinco séries das fontes oficiais (PTAX SGS 1, IPCA SGS 433, Selic SGS 4390, taxa legal SGS 29543 e
 *     IBGE SIDRA 1737) pelo scripts/atualizar-series.mjs, com a data de hoje como data da extração;
 *  3. mostra as diferenças e recusa a série que regride ou chega vazia (o arquivo anterior volta);
 *  4. roda os testes (`npm test`).
 * Roda fora do núcleo, que não acessa a rede. Republicar depois de rodar: o IPCA sai até o dia 12 de cada mês.
 */
import { copyFileSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { defeitosDaSerieNova, diferencaSeries } from "./diferenca-series.mjs";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const arquivo = join(raiz, "packages", "params", "tabelas", "series.json");
const reserva = join(raiz, "packages", "params", "tabelas", "series.anterior.json");

const d = new Date();
const dois = (n) => String(n).padStart(2, "0");
const hoje = process.argv[2] ?? `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;

const antigo = JSON.parse(readFileSync(arquivo, "utf8"));
copyFileSync(arquivo, reserva);
const restaurar = () => copyFileSync(reserva, arquivo);

console.log(`Baixando as séries oficiais (extração de ${hoje})...`);
const r = spawnSync(process.execPath, [join(raiz, "scripts", "atualizar-series.mjs"), hoje], { stdio: "inherit" });
if (r.status !== 0) {
  restaurar();
  console.error("\nO download falhou. O series.json anterior foi mantido. Confira a conexão com api.bcb.gov.br e apisidra.ibge.gov.br e rode de novo.");
  process.exit(1);
}
const novo = JSON.parse(readFileSync(arquivo, "utf8"));
console.log("\nDiferenças:");
for (const l of diferencaSeries(antigo, novo)) console.log(" - " + l);
const defeitos = defeitosDaSerieNova(antigo, novo);
if (defeitos.length) {
  restaurar();
  console.error("\nSérie recusada, o arquivo anterior voltou:\n - " + defeitos.join("\n - "));
  process.exit(1);
}
console.log("\nRodando os testes...");
const t = spawnSync("npm", ["test"], { cwd: raiz, stdio: "inherit" });
if (t.status !== 0) {
  console.error(`\nTestes com falha. O series.json novo está gravado; o anterior ficou em ${reserva}. Confira as diferenças acima antes de publicar.`);
  process.exit(1);
}
console.log(`\nSéries atualizadas e testes aprovados. O arquivo anterior ficou em ${reserva} (fora do git). Republique o artefato.`);
