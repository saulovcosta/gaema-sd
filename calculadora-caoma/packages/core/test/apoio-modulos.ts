/**
 * Apoio dos testes do incêndio e da mineração (versão 1.5.8): casos novos de faixa 1 montados como o técnico faria
 * pelas três etapas. Valores hipotéticos.
 */
import {
  aplicarReferenciasIncendio,
  aplicarReferenciasMineracao,
  aplicarRespostasEmBlocoIncendio,
  aplicarRespostasEmBlocoMineracao,
  casoIncendioVazio,
  casoMineracaoVazio,
  estratoVazio,
  type CasoIncendio,
  type CasoMineracao,
} from "../src/index";
import { T } from "./apoio-coerencia";

const par = (valor: number, fonte: string) => ({ valor, fonte, dataBase: null, tabela: null });
const FONTE = "Ficha remota do Radar Ambiental: ficha hipotética de teste";

/**
 * Incêndio novo de faixa 1 do pedido da 1.5.8: 40 ha de formação savânica, d 60%, T 3 anos, M 8 t/ha, nexo
 * confirmado, sem gasto de combate, sem indício de proveito e sem mortandade de fauna (respostas "não" com a fonte).
 */
export function incendio158(o: { nexo?: "confirmada" | "indeterminada"; sobreposto?: boolean; semRespostas?: boolean } = {}): CasoIncendio {
  let c = casoIncendioVazio("incendio-158");
  c = aplicarRespostasEmBlocoIncendio(c, "ficha_remota", "ficha hipotética de teste");
  c.rito.areaCumulativaHa = 40;
  c.rito.fonteAreaCumulativa = "ficha hipotética";
  if (o.sobreposto) c.rito.sobrepostoDesmatamento = { resposta: "sim", evidencia: FONTE };
  c.nexo = o.nexo === "indeterminada" ? { ...c.nexo, origem: "indeterminada" } : { ...c.nexo, origem: "confirmada", fundamentacao: "Ponto de ignição na borda do imóvel, sem aceiro (hipotético)." };
  c.datas = { ...c.datas, fogo: "2025-09-10", fonteFogo: "parecer hipotético", acordo: "2026-12-18", fonteAcordo: "data do acordo" };
  c.estratos = [{ ...estratoVazio("e1"), areaHa: 40, formacao: "savanica", d: 0.6, T: 3, r: 0, fonte: "parecer hipotético por imagens", material: par(8, "parecer hipotético por imagens") }];
  c.recuperacao = { ...c.recuperacao, referencia: "conducao", tecnica: "Proteção contra novo fogo e condução da regeneração natural, com aceiros e manejo do material combustível" };
  c.compensacao = { ...c.compensacao, forma: "especie", tecnica: "conducao", formacao: "savanica" };
  if (!o.semRespostas) {
    c.combate.houve = { resposta: "nao", evidencia: FONTE };
    c.proveito = { ...c.proveito, estado: "inexistente", prova: FONTE };
    c.mortandadeFauna = { resposta: "nao", evidencia: FONTE };
  }
  c.municipio = "Araguaína";
  return aplicarReferenciasIncendio(c, T);
}

/**
 * Mineração nova de faixa 1 do pedido da 1.5.8: cascalheira de 1,5 ha, 6.000 m³ vendidos, sem garimpo, proveito
 * com volume vendido e preço provados.
 */
export function mineracao158(o: { garimpo?: boolean; semProveito?: boolean } = {}): CasoMineracao {
  let c = casoMineracaoVazio("mineracao-158");
  c = aplicarRespostasEmBlocoMineracao(c, "ficha_remota", "ficha hipotética de teste");
  if (o.garimpo) {
    c.rito.agregadosCeuAberto = { resposta: "nao", evidencia: FONTE };
    c.rito.garimpo = { resposta: "sim", evidencia: FONTE };
    c.atividade.substancia = "ouro";
    c.agua.toxico = { resposta: "nao_apurado", evidencia: "" };
  }
  c.datas = { ...c.datas, inicioLavra: "2024-06-10", fonteInicio: "parecer hipotético", acordo: "2026-12-18", fonteAcordo: "data do acordo" };
  c.reconformacao = { DAnos: 1, fonte: "parecer hipotético" };
  c.componentes = [{ id: "c1", tipo: "cava", nome: "Cava", areaHa: 1.5, vegetacaoSuprimidaHa: 1.5, fonte: "parecer hipotético" }];
  c.linhas = [{ ...c.linhas[0]!, componenteId: "c1", d: 1, T: 10, r: 0.1, fonte: "parecer hipotético" }];
  c.volumes = { ...c.volumes, vendidoM3: 6000, metodo: "parecer hipotético" };
  c.recuperacao = { ...c.recuperacao, orcamentoPorHa: par(40000, "orçamento hipotético do plano") };
  c.compensacao = { ...c.compensacao, forma: "especie", tecnica: "conducao", formacao: "savanica" };
  c.clima.estoqueC = par(30, "calculadora de carbono, valor hipotético");
  if (o.semProveito) c.proveito = { ...c.proveito, estado: "inexistente", prova: FONTE };
  else
    c.proveito = {
      ...c.proveito,
      estado: "comprovado",
      medida: "lucro_venda",
      volumeVendidoProvado: { resposta: "sim", evidencia: "notas fiscais hipotéticas" },
      origemPreco: "nota_venda",
      precoPorM3: { valor: 30, fonte: "notas fiscais hipotéticas", dataBase: "2026-06-30", tabela: null },
      custoPorM3: { valor: 18, fonte: "planilha de custos hipotética", dataBase: "2026-06-30", tabela: null },
      prova: "notas fiscais e registros de transporte hipotéticos",
    };
  c.municipio = "Araguaína";
  return aplicarReferenciasMineracao(c, T);
}
