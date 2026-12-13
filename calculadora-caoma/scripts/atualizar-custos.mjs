#!/usr/bin/env node
/**
 * Recalcula packages/params/tabelas/custos-portaria-118-ipca.json (Quadro A7 da NT 026/2026) pelo último mês do
 * número-índice do IPCA que já está em packages/params/tabelas/series.json. Roda fora do núcleo, sem rede.
 * Uso, depois de atualizar as séries: node scripts/atualizar-custos.mjs
 * A NT 026/2026 manda corrigir os custos até o último IPCA divulgado antes do cálculo. O IPCA do mês em curso
 * só entra quando divulgado; este script não estima nenhum índice.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const pasta = join(dirname(fileURLToPath(import.meta.url)), "..", "packages", "params", "tabelas");
const series = JSON.parse(readFileSync(join(pasta, "series.json"), "utf8"));
const arquivo = join(pasta, "custos-portaria-118-ipca.json");
const tabela = JSON.parse(readFileSync(arquivo, "utf8"));

const mesFinal = series.ipcaIndice.atualizadoAte;
const indiceFinal = series.ipcaIndice.valores[mesFinal];
const { mesInicial, indiceInicial } = tabela.correcao;
if (typeof indiceFinal !== "number") throw new Error(`Sem número-índice do IPCA para ${mesFinal}.`);

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const [ano, mes] = mesFinal.split("-").map(Number);
const nomeFim = `${MESES[mes - 1]} de ${ano}`;
const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
const fator = indiceFinal / indiceInicial;
const br = (n, c = 2) => n.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c });
const fator5 = br(fator, 5);

tabela.versao = `2026.12-ipca-${mesFinal}`;
tabela.dataBase = `${mesFinal}-${String(ultimoDia).padStart(2, "0")}`;
tabela.fonte = tabela.fonte.replace(/a [a-zç]+ de \d{4} \([\d.]+,\d{2}\)/, `a ${nomeFim} (${br(indiceFinal)})`);
tabela.observacoes = tabela.observacoes.replace(/O fator até [a-zç]+ de \d{4} é [\d,]+ \([\d.,]+ ÷ [\d.,]+\); a NT 026\/2026 arredonda o resultado ao real \(Quadro A7\)\./, `O fator até ${nomeFim} é ${fator5} (${br(indiceFinal)} ÷ ${br(indiceInicial)}); a NT 026/2026 arredonda o resultado ao real (Quadro A7). A correção vai até o último IPCA divulgado antes do cálculo.`);
tabela.correcao.mesFinal = mesFinal;
tabela.correcao.indiceFinal = indiceFinal;
for (const i of tabela.itens) {
  i.valor = Math.round(i.valorPortaria * fator * 100) / 100;
  i.dataBase = tabela.dataBase;
  i.fonte = i.fonte.replace(/de outubro de 2022 a [a-zç]+ de \d{4} \(fator [\d,]+\)/, `de outubro de 2022 a ${nomeFim} (fator ${fator5})`);
}
writeFileSync(arquivo, `${JSON.stringify(tabela, null, 2)}\n`);
console.log(`Custos corrigidos até ${mesFinal}: fator ${fator.toFixed(6)}.`);
for (const i of tabela.itens) console.log(i.id, i.valor);
