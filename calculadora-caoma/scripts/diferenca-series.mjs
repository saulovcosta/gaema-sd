/**
 * Compara duas versões do series.json e devolve linhas de texto: até quando cada série vai, quantos pontos entraram
 * e quais valores já existentes mudaram. Usado por `npm run atualizar-series`.
 */
const SERIES = ["ptax", "ipcaIndice", "ipcaVariacao", "taxaLegal", "selic"];

export function diferencaSeries(antigo, novo) {
  const linhas = [`Extração: ${antigo.extraidoEm} → ${novo.extraidoEm}`];
  for (const k of SERIES) {
    const a = antigo[k]?.valores ?? {};
    const n = novo[k]?.valores ?? {};
    const entraram = Object.keys(n).filter((d) => !(d in a)).sort();
    const sairam = Object.keys(a).filter((d) => !(d in n));
    const mudaram = Object.keys(a).filter((d) => d in n && a[d] !== n[d]).sort();
    linhas.push(
      `${k}: até ${antigo[k]?.atualizadoAte ?? "vazia"} → ${novo[k].atualizadoAte}; ${entraram.length} ponto(s) novo(s)` +
        (entraram.length ? ` (${entraram[0]} a ${entraram.at(-1)})` : "") +
        (mudaram.length ? `; ${mudaram.length} valor(es) já existente(s) MUDOU(ARAM): ${mudaram.slice(0, 5).join(", ")}${mudaram.length > 5 ? "…" : ""}` : "") +
        (sairam.length ? `; ${sairam.length} ponto(s) SUMIRAM` : ""),
    );
  }
  return linhas;
}

/** Defeitos que impedem gravar a série nova: data regredida, série vazia ou ponto que sumiu. */
export function defeitosDaSerieNova(antigo, novo) {
  const d = [];
  for (const k of SERIES) {
    if (!novo[k] || !Object.keys(novo[k].valores ?? {}).length) d.push(`${k}: série vazia`);
    else if (antigo[k] && novo[k].atualizadoAte < antigo[k].atualizadoAte) d.push(`${k}: a data final recuou de ${antigo[k].atualizadoAte} para ${novo[k].atualizadoAte}`);
  }
  return d;
}
