/**
 * Registro de conflitos entre as notas, os exemplos delas e a especificação do pedido.
 * Nada aqui é escolhido em silêncio: cada linha diz o que cada fonte diz e o tratamento adotado,
 * que aparece na tela e na memória de cálculo.
 */
import type { ModuloId } from "./comum";

export interface Conflito {
  id: string;
  modulos: ModuloId[];
  tema: string;
  nota: string;
  pedido: string;
  tratamento: string;
  /** Precisa de decisão do CAOMA ou do usuário. */
  pendente: boolean;
}

export const CONFLITOS: Conflito[] = [
  {
    id: "estados-parcela",
    modulos: ["incendio", "mineracao", "desmatamento"],
    tema: "Estados de parcela",
    nota: "As NT 027 e 028/2026 (Anexo III, item d) usam quatro estados: quantificada, não apurada, inexistente ou pendente de perícia.",
    pedido: "Cinco estados: quantificada, não aplicável, zero comprovado, pendente de prova, exige perícia.",
    tratamento: "Usam-se os cinco estados do pedido. Correspondência: não apurada = pendente de prova; inexistente = zero comprovado (com prova) ou não aplicável; pendente de perícia = exige perícia. O dano hídrico da NT 028, 'parcela não quantificada', aparece como pendente de prova, com esse nome.",
    pendente: false,
  },
  {
    id: "incendio-faixa1-rebrota",
    modulos: ["incendio"],
    tema: "Faixa 1 do incêndio",
    nota: "NT 027/2026, seção 5, a: a faixa 1 exige também 'rebrota indicada no diagnóstico'.",
    pedido: "Faixa 1: savana ou campo fora de vereda, mata de galeria, APP, RL e UC de proteção integral, abaixo de 2.000 ha, sem fogo nos 3 anos anteriores, imagem que distingue vereda (sem mencionar a rebrota).",
    tratamento: "O critério da rebrota foi incluído, como na nota: sem rebrota indicada, o caso vai à faixa 2.",
    pendente: false,
  },
  {
    id: "incendio-faixa3",
    modulos: ["incendio"],
    tema: "Faixa 3 do incêndio",
    nota: "NT 027/2026, seção 5, c: faixa 3 inclui UC de proteção integral, APP de curso d’água principal, vereda, mata de galeria e vegetação nativa a partir de 2.000 ha. Só parte desses critérios coincide com o art. 3º, XIV, da Resolução CPJ nº 003/2026.",
    pedido: "Faixa 3 = critérios do art. 3º, XIV.",
    tratamento: "Segue-se a nota, que é mais exigente: vereda e mata de galeria levam à faixa 3 sem mudar a atribuição (Promotoria local, com apoio do CAOMA).",
    pendente: false,
  },
  {
    id: "custo-plantio-florestal",
    modulos: ["incendio", "mineracao"],
    tema: "Custo de plantio florestal de R$ 8.095/ha",
    nota: "As NT 027 e 028/2026 citam a faixa de R$ 8.100 a R$ 11.200 por hectare; o valor de R$ 8.095 não aparece no texto das notas.",
    pedido: "Plantio florestal R$ 8.095/ha.",
    tratamento: "Valor conferido na Tabela 1 do estudo de 2018 (Cerrado, formações florestais, plantio total com mudas, condições favoráveis). Usado com essa fonte e o rótulo 'valores de 2018, sem atualização'.",
    pendente: false,
  },
  {
    id: "vra-dmc",
    modulos: ["desmatamento"],
    tema: "Referência de arbitramento do dano moral coletivo (15% do VTN e fatores)",
    nota: "NT 026/2026, seção 5.9 e Anexo V, j: referência derivada do valor da terra, com fatores de alteração, fitofisionomia, vulnerabilidade, integridade e conduta, e trava de 35%.",
    pedido: "Primeiro pedido: não implementar fração do valor da terra nem abatimento por conduta. Complemento: mostrar a referência só no bloco do dano moral coletivo, como 'referência de arbitramento, não tarifa', nunca sobre parcela material.",
    tratamento: "Aplicado o complemento: a referência existe só no bloco do dano moral coletivo; nenhuma parcela material recebe fator ou desconto (teste confere).",
    pendente: false,
  },
  {
    id: "incendio-rebrota",
    modulos: ["incendio", "desmatamento"],
    tema: "Crédito pela rebrota no incêndio",
    nota: "A minuta anterior admitia creditar a rebrota medida, com medidas de prevenção e manejo. A NT 027/2026, seção 3.5, diz que a rebrota espontânea não gera crédito; só o ganho adicional produzido pelo termo, com parecer, e só no CO₂.",
    pedido: "Rebrota espontânea: nenhum crédito e nenhuma caixa de seleção.",
    tratamento: "Segue-se a NT 027/2026. Casos de incêndio salvos no desmatamento são convertidos para o módulo de incêndio, com aviso.",
    pendente: false,
  },
  {
    id: "vtn-r1-r2",
    modulos: ["desmatamento"],
    tema: "Comparação com o Valor da Terra Nua",
    nota: "NT 026/2026, seção 7.2: duas razões, R1 (desembolso ÷ valor da terra) e R2 (esforço total ÷ valor da terra, uso informativo).",
    pedido: "A comparação com o Valor da Terra Nua usa só o desembolso.",
    tratamento: "A tela e a memória mostram R1. As razões antigas por parcela continuam na conferência, como teste das premissas.",
    pendente: false,
  },
  {
    id: "rl-sa-soma",
    modulos: ["desmatamento"],
    tema: "Reserva legal e supressão sem autorização nos limites de 20 e 100 ha",
    nota: "NT 026/2026, seção 5.1 e Quadro 4: 'reserva legal ou supressão sem autorização' abaixo de 20 ha, entre 20 e 100 ha, a partir de 100 ha. Não diz se as duas áreas se somam.",
    pedido: "Faixas de 20 e 100 ha como convenção de triagem alinhada aos pisos.",
    tratamento: "Leitura da calculadora: as duas áreas se somam. Conferir.",
    pendente: true,
  },
  {
    id: "datas-exemplos",
    modulos: ["incendio", "mineracao"],
    tema: "Datas dos exemplos",
    nota: "As notas não dão datas de calendário: o incêndio tem acordo 'depois desse período'; a cascalheira, dois anos de lavra.",
    pedido: "Reproduzir os valores de teste.",
    tratamento: "As datas são do aplicativo, declaradas nas observações do exemplo; não mudam nenhum valor.",
    pendente: false,
  },
  {
    id: "mineracao-d1",
    modulos: ["mineracao"],
    tema: "Déficit d = 1 fora da cava",
    nota: "NT 028/2026, seção 3.3: d 'pode sê-lo na cava'; acessos, pátios, pilhas, margens e trechos a jusante pedem valor próprio.",
    pedido: "d por componente (d = 1 só na cava).",
    tratamento: "d = 1 fora da cava gera aviso para justificar, sem bloquear, porque a nota não proíbe.",
    pendente: false,
  },
  {
    id: "mineracao-agregacao",
    modulos: ["mineracao"],
    tema: "Atributos com prazos diferentes no mesmo componente",
    nota: "NT 028/2026, seção 3.3: uma linha por atributo, 'sem somar hectares-ano de atributos distintos sem declarar a regra de agregação'.",
    pedido: "Linha por atributo quando os prazos divergem.",
    tratamento: "Padrão da calculadora: entra a linha de maior perda em cada componente (como faz a NT 026/2026, seção 9.1, com o atributo mais lento). Somar exige justificativa escrita.",
    pendente: true,
  },
];

export function conflitosDoModulo(m: ModuloId): Conflito[] {
  return CONFLITOS.filter((c) => c.modulos.includes(m));
}
