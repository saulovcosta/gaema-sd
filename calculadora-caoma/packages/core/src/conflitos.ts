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
    tratamento: "Tratado: segue-se a NT 027/2026, que é mais exigente; vereda e mata de galeria levam à faixa 3 sem mudar a atribuição (Promotoria local, com apoio do CAOMA). Decisão confirmada pelo usuário na versão 1.0.0.",
    pendente: false,
  },
  {
    id: "custo-referencia-portaria",
    modulos: ["incendio", "mineracao", "desmatamento"],
    tema: "Custo de referência da compensação",
    nota: "NT 027 e 028/2026, revisadas: Portaria Ibama nº 118/2022 (DOU, seção 1, n. 193, p. 71, 10/10/2022), Tabela 3, Cerrado, dados de 2016 a 2019, sem atualização. NT 026/2026, Quadro A7: valores corrigidos que equivalem aos da Portaria multiplicados por 1,201.",
    pedido: "Incêndio e mineração com a Portaria, sem atualização; desmatamento com os valores da NT 026 (Portaria × 1,201, conforme a orientação do CAOMA).",
    tratamento: "A tabela de 2018 saiu. Incêndio e mineração usam a Portaria com o rótulo 'Portaria Ibama nº 118/2022, dados de 2016 a 2019, sem atualização; o orçamento do caso prevalece'; atualização monetária só com índice e período. O desmatamento mantém os valores da NT 026; a NT 026 não escreve o fator 1,201, que resulta da razão entre os valores (1.898 ÷ 1.580,50) e da orientação do CAOMA, não aberta pela calculadora.",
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
    tratamento: "Tratado pela NT 026/2026, seção 8.7 (revisada): para os pisos de 20 e 100 ha conta-se toda a supressão irregular do evento (área de preservação permanente, reserva legal e fora delas), cada hectare uma vez; o piso próprio da área de preservação permanente (5 ha na Regional, 20 ha no Gaema) é hipótese adicional. Regional: área da supressão (Resolução CPJ nº 003/2026, art. 3º, I, 'b'). Gaema: soma das supressões irregulares do mesmo imóvel (Portaria GAEMA nº 001/2026, art. 4º, caput); sem esse dado, a atribuição do Gaema fica pendente.",
    pendente: false,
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
    tratamento: "Tratado pela NT 028/2026, seção 3.3 (revisada): na falta de regra própria no parecer, entra em cada componente a linha do atributo de maior perda; a agregação, quando justificada, usa pesos declarados que somam 1. A calculadora bloqueia o cálculo se os pesos de um componente passarem de 1 ou ficarem abaixo de 1, ou se faltar justificativa.",
    pendente: false,
  },
];

export function conflitosDoModulo(m: ModuloId): Conflito[] {
  return CONFLITOS.filter((c) => c.modulos.includes(m));
}
