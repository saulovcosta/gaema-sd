#!/usr/bin/env node
/**
 * Baixa as séries embutidas na calculadora e grava packages/params/tabelas/series.json.
 * Roda fora do núcleo (o núcleo não acessa a rede). Uso, a cada versão:
 *   node scripts/atualizar-series.mjs AAAA-MM-DD
 * A data é a da extração (o script não consulta o relógio para escrevê-la).
 *
 * Fontes:
 *   PTAX de venda diária: Banco Central do Brasil, SGS série 1.
 *   IPCA, número-índice (dez/1993 = 100): IBGE, SIDRA, tabela 1737, variável 2266.
 *   IPCA, variação mensal (%): IBGE, divulgado pelo Banco Central na SGS série 433.
 *   Taxa legal mensal (%): Banco Central do Brasil, SGS série 29543 (Resolução CMN nº 5.171/2024, art. 2º).
 *   Selic acumulada no mês (%): Banco Central do Brasil, SGS série 4390.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const extraidoEm = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(extraidoEm ?? "")) {
  console.error("Informe a data da extração: node scripts/atualizar-series.mjs AAAA-MM-DD");
  process.exit(1);
}
const anoFinal = Number(extraidoEm.slice(0, 4));
const mesExtracao = extraidoEm.slice(0, 7);

async function json(url, tentativas = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i >= tentativas) throw new Error(`${url}: ${e.message}`);
      await new Promise((ok) => setTimeout(ok, 3000 * i));
    }
  }
}

const iso = (br) => `${br.slice(6, 10)}-${br.slice(3, 5)}-${br.slice(0, 2)}`;
const sgs = (serie, ini, fim) =>
  json(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados?formato=json&dataInicial=${ini}&dataFinal=${fim}`);

// PTAX diária: a API devolve no máximo dez anos por consulta.
const ptax = {};
for (let a = 2008; a <= anoFinal; a += 5) {
  const fim = Math.min(a + 4, anoFinal);
  for (const d of await sgs(1, `01/01/${a}`, `31/12/${fim}`)) ptax[iso(d.data)] = Number(d.valor);
}

/** Série mensal do SGS como { "AAAA-MM": valor }. Mês ainda em curso na extração fica de fora (valor parcial). */
async function mensal(serie, inicio = "01/01/2008") {
  const v = {};
  for (const d of await sgs(serie, inicio, `31/12/${anoFinal}`)) {
    const mes = iso(d.data).slice(0, 7);
    v[mes] = Number(d.valor);
  }
  return v;
}

const selic = await mensal(4390);
delete selic[mesExtracao];
const ipcaVariacao = await mensal(433);
const taxaLegal = await mensal(29543, "01/08/2024");

const sidra = await json("https://apisidra.ibge.gov.br/values/t/1737/n1/all/v/2266/p/all");
const ipcaIndice = {};
for (const l of sidra.slice(1)) {
  const p = l.D3C;
  if (/^\d{6}$/.test(p) && p >= "200712" && l.V && !Number.isNaN(Number(l.V))) ipcaIndice[`${p.slice(0, 4)}-${p.slice(4)}`] = Number(l.V);
}

const ultimo = (o) => Object.keys(o).sort().at(-1);
const saida = {
  id: "series-ptax-ipca-taxa-legal",
  titulo: "Séries de câmbio, IPCA e taxa legal",
  versao: extraidoEm,
  extraidoEm,
  observacoes:
    "Séries baixadas das fontes oficiais na data da extração, desde janeiro de 2008. A taxa legal mensal existe desde agosto de 2024 (Lei nº 14.905/2024; Resolução CMN nº 5.171/2024); para meses anteriores, a calculadora usa a Selic do mês menos o IPCA do mês, com resultado negativo igual a zero (Código Civil, art. 406, § 3º).",
  ptax: { fonte: "Banco Central do Brasil, PTAX de venda (SGS, série 1)", atualizadoAte: ultimo(ptax), valores: ptax },
  ipcaIndice: { fonte: "IBGE, SIDRA, tabela 1737, variável 2266 (IPCA, número-índice, dezembro de 1993 = 100)", atualizadoAte: ultimo(ipcaIndice), valores: ipcaIndice },
  ipcaVariacao: { fonte: "IBGE, IPCA, variação mensal (%), divulgada pelo Banco Central (SGS, série 433)", atualizadoAte: ultimo(ipcaVariacao), valores: ipcaVariacao },
  taxaLegal: { fonte: "Banco Central do Brasil, taxa legal mensal (%) (SGS, série 29543; Resolução CMN nº 5.171/2024, art. 2º)", atualizadoAte: ultimo(taxaLegal), valores: taxaLegal },
  selic: { fonte: "Banco Central do Brasil, Selic acumulada no mês (%) (SGS, série 4390)", atualizadoAte: ultimo(selic), valores: selic },
};

const destino = join(dirname(fileURLToPath(import.meta.url)), "..", "packages", "params", "tabelas", "series.json");
writeFileSync(destino, JSON.stringify(saida) + "\n");
console.log(`Gravado ${destino}: PTAX até ${saida.ptax.atualizadoAte}, IPCA até ${saida.ipcaIndice.atualizadoAte}, taxa legal até ${saida.taxaLegal.atualizadoAte}, Selic até ${saida.selic.atualizadoAte}.`);
