/**
 * Coerência das cinco saídas no incêndio e na mineração (versão 1.5.14): tela "Para a reunião", proposta, resumo,
 * memória e ficha trazem o mesmo número para a mesma parcela e para o mesmo total. Devolve as divergências.
 */
import * as k from "../src/index";

const META = { dataEmissao: "2026-12-22", versaoAplicativo: "1.5.14" };
type CasoModulo = k.CasoIncendio | k.CasoMineracao;
type Tabela = Extract<k.Bloco, { tipo: "tabela" }>;
const REAIS = /R\$ \d{1,3}(?:\.\d{3})*(?:,\d{2})?/g;
const primeiro = (t: string | undefined): string | null => t?.match(REAIS)?.[0] ?? null;
const texto = (d: k.Documento): string =>
  d.blocos.flatMap((b) => (b.tipo === "tabela" ? b.linhas.map((l) => l.join(" | ")) : b.tipo === "lista" ? b.itens : "texto" in b ? [b.texto] : [])).join("\n");
const linhaDaForma = (d: k.Documento, titulo: string): string[] | null => {
  for (const b of d.blocos) if (b.tipo === "tabela" && /^formas de cumprir/i.test((b as Tabela).legenda)) { const l = b.linhas.find((x) => x[0] === titulo); if (l) return l; }
  return null;
};

export function divergenciasModulo(caso: CasoModulo): string[] {
  const calc = caso.modulo === "incendio" ? k.calcularIncendio(caso) : k.calcularMineracao(caso);
  const tela = k.dadosReuniaoModulo(caso, calc);
  const docs = {
    memória: caso.modulo === "incendio" ? k.gerarMemoriaIncendio(caso, calc as k.CalculoIncendio, META) : k.gerarMemoriaMineracao(caso, calc as k.CalculoMineracao, META),
    proposta: caso.modulo === "incendio" ? k.gerarPropostaIncendio(caso, calc as k.CalculoIncendio, META) : k.gerarPropostaMineracao(caso, calc as k.CalculoMineracao, META),
    resumo: k.gerarResumoReuniaoModulo(caso, calc, META),
    ficha: k.gerarFichaModulo(caso, calc, META),
  };
  const erros: string[] = [];
  const igual = (onde: string, achado: string | null, certo: number): void => {
    if (achado !== k.reais(certo)) erros.push(`${onde}: ${achado} × ${k.reais(certo)}`);
  };
  const alts = tela.alternativas ?? [];
  /** Campo sem valor sai "a apurar", nunca R$ 0. */
  const campo = (onde: string, celula: string | undefined, certo: number): void => {
    if (tela.recuperacaoAApurar && certo < 0.005) { if (!/a apurar/.test(celula ?? "")) erros.push(`${onde}: ${celula} × a apurar`); }
    else igual(onde, primeiro(celula), certo);
  };
  // Sem o nexo ou outro requisito da peça, a proposta sai retida, sem quadro de formas de cumprir.
  const temFormas = docs.proposta.blocos.some((b) => b.tipo === "tabela" && /^formas de cumprir/i.test(b.legenda));
  if (!temFormas && /R\$ [1-9]/.test(texto(docs.proposta)) && alts.length > 1) erros.push("proposta com valores e sem o quadro das formas de cumprir");

  // Totais de cada forma de cumprir: dinheiro, campo e soma, na tela e nas quatro peças.
  for (const a of alts) {
    const m = linhaDaForma(docs.memória, a.titulo);
    if (!m) erros.push(`memória: falta a forma ${a.titulo}`);
    else {
      campo(`memória, ${a.titulo}, campo`, m[1], a.campo);
      igual(`memória, ${a.titulo}, dinheiro`, primeiro(m[5]), a.pecunia);
      igual(`memória, ${a.titulo}, soma`, primeiro(m[6]), a.esforco);
    }
    for (const nome of ["proposta", "ficha"] as const) {
      const l = linhaDaForma(docs[nome], a.titulo);
      if (!l) { const repetida = alts.some((y) => y !== a && y.pecunia === a.pecunia && y.campo === a.campo); if (nome === "ficha" || (temFormas && !repetida)) erros.push(`${nome}: falta a forma ${a.titulo}`); continue; }
      campo(`${nome}, ${a.titulo}, campo`, l[1], a.campo);
      igual(`${nome}, ${a.titulo}, dinheiro`, primeiro(l[2]), a.pecunia);
      igual(`${nome}, ${a.titulo}, soma`, primeiro(l[3]), a.esforco);
    }
    if (alts.length > 1) {
      const l = texto(docs.resumo).split("\n").find((x) => x.startsWith(`${a.titulo}: `));
      const partes = l?.split(/ em dinheiro, |, (?=esforço total|soma das parcelas)/) ?? [];
      igual(`resumo, ${a.titulo}, dinheiro`, primeiro(partes[0]), a.pecunia);
      campo(`resumo, ${a.titulo}, campo`, partes[1], a.campo);
      igual(`resumo, ${a.titulo}, soma`, primeiro(partes[2]), a.esforco);
    }
  }

  // Cada parcela material: valor na memória e nas peças que a citam.
  const parcelas = calc.parcelas.filter((x) => x.valor && x.id !== "dano_moral") as k.Parcela[];
  const mem = texto(docs.memória).split("\n");
  for (const x of parcelas) {
    const l = mem.find((y) => y.startsWith(`${x.nome} | quantificada`));
    if (l) igual(`memória, ${x.nome}`, primeiro(l), x.valor!.valor);
    else if (x.estado === "quantificada") erros.push(`memória: falta a parcela ${x.nome}`);
  }

  // Hectares de compensação: o mesmo número em toda frase que os cita.
  const ha = calc.compensacao?.areaTotal?.valor ?? null;
  if (ha !== null && ha > 0) {
    let vezes = 0;
    for (const [nome, d] of Object.entries(docs))
      for (const m of texto(d).matchAll(/(?:a compensação é de|Implantar|Recuperam-se|Área total de compensação \|) (\d[\d.]*,\d{2} ha)/gi)) {
        vezes += 1;
        if (m[1] !== k.hectares(ha)) erros.push(`${nome}: compensação de ${m[1]} × ${k.hectares(ha)}`);
      }
    if (vezes < 3) erros.push(`compensação citada só ${vezes} vezes`);
    if (tela.fazer.restauracaoHa !== null && Math.abs(tela.fazer.restauracaoHa - ha) > 1e-9) erros.push(`tela: ${tela.fazer.restauracaoHa} × ${ha}`);
  }
  return erros;
}
