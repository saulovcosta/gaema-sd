/**
 * Regras de aplicação: como a calculadora aplica as NT 026, 027 e 028/2026 onde o texto pede uma escolha
 * de leitura. Cada regra diz o que se aplica e a fonte na nota. Aparecem na página "Sobre a calculadora";
 * não entram na memória de cálculo, que traz só a regra aplicada a cada número.
 */
import type { ModuloId } from "./comum";

export interface RegraAplicacao {
  id: string;
  modulos: ModuloId[];
  tema: string;
  regra: string;
  fonte: string;
  /** Escolha de leitura do CAOMA, e não texto expresso da nota. */
  leituraCaoma?: boolean;
}

export const REGRAS_DE_APLICACAO: RegraAplicacao[] = [
  {
    id: "estados-parcela",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Estados das parcelas",
    regra: "Cada parcela fica em um destes estados: quantificada, não se aplica, sem indício, pendente de prova, exige perícia ou, no dano moral coletivo, a arbitrar pelo órgão de execução. A parcela sem indício fica fora da conta e sem quitação. A parcela sem prova mantém o estado dela e nunca vale R$ 0. Só pendente de prova e exige perícia deixam a memória parcial.",
    fonte: "NT 027/2026 e NT 028/2026, Anexo III, item d",
  },
  {
    id: "custos-referencia",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Custos de referência",
    regra: "Os custos vêm da Portaria Ibama nº 118/2022, Tabela 3, Cerrado, corrigida pelo IPCA de outubro de 2022 até o último IPCA divulgado antes do cálculo. A fonte de cada custo traz o mês, o número-índice e o fator. O IPCA do mês em curso não se estima. O orçamento segue esta ordem: projeto aprovado, orçamento local com responsável técnico e ART, referência regional e, na falta delas, a tabela da nota: o Quadro A7 no desmatamento e a Portaria no incêndio e na mineração. As três primeiras fontes exigem valor, prazo e a confirmação de que o preço inclui manutenção e monitoramento. A tabela supre a falta de projeto e não fixa piso. Na mineração, a Portaria serve só à revegetação e à compensação.",
    fonte: "NT 026/2026, seção 5.4 e Quadro A7; NT 027/2026 e NT 028/2026, seção 3.2",
  },
  {
    id: "quem-paga",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Quem paga não paga menos",
    regra: "Na compensação em dinheiro vale o custo da execução por terceiro, sem abatimento de insumos próprios. Com orçamento de insumos próprios, a calculadora pede o orçamento de terceiro ou usa o maior valor entre a referência regional e a tabela da nota. O esforço em dinheiro nunca fica abaixo do esforço em espécie.",
    fonte: "NT 026/2026, seção 5.4; NT 027/2026, seções 3.2 e 3.3; NT 028/2026, seções 3.2 e 3.3",
  },
  {
    id: "incendio-faixa1-rebrota",
    modulos: ["incendio"],
    tema: "Faixa 1 do incêndio",
    regra: "A faixa 1 exige, além dos demais critérios, rebrota indicada no diagnóstico. Sem ela, o caso vai à faixa 2.",
    fonte: "NT 027/2026, seção 5, a",
  },
  {
    id: "incendio-faixa3",
    modulos: ["incendio"],
    tema: "Faixa 3 do incêndio",
    regra: "Unidade de conservação de proteção integral, área de preservação permanente de curso d'água principal da bacia, vereda, mata de galeria ou vegetação nativa a partir de 2.000 ha levam à faixa 3. A faixa define o rito. A atribuição se apura por critérios próprios, no Quadro 2, e um resultado não determina o outro.",
    fonte: "NT 027/2026, seção 5, c",
  },
  {
    id: "incendio-rebrota",
    modulos: ["incendio"],
    tema: "Rebrota no incêndio",
    regra: "A rebrota espontânea não gera crédito. Só o ganho de carbono adicional, produzido por medida do próprio termo e demonstrado em parecer, cumpre parte da parcela climática, e só no CO₂.",
    fonte: "NT 027/2026, seção 3.5",
  },
  {
    id: "dmc-referencia",
    modulos: ["desmatamento"],
    tema: "Referência de arbitramento do dano moral coletivo",
    regra: "A referência derivada do valor da terra, com os fatores de alteração, fitofisionomia, vulnerabilidade, integridade e conduta, existe só no bloco do dano moral coletivo e orienta o arbitramento. Nenhuma parcela material recebe fator ou desconto.",
    fonte: "NT 026/2026, seção 5.9 e Anexo V, j",
  },
  {
    id: "dmc-conduta",
    modulos: ["desmatamento"],
    tema: "Descontos de conduta, redução motivada e integridade",
    regra: "Os descontos de conduta somam até 0,25: adesão voluntária, 0,10. Isolamento em 60 dias, 0,05. CAR retificado, 0,05, provisório até a análise do cadastro. Compensação no primeiro ano com o marco M1, 0,05, provisório até M1. O componente provisório não confirmado fica exigível no marco, e a ficha mostra a diferença em reais. A redução motivada, de até 0,15, exige critério do REsp 2.200.069/MT e motivação individual, e nunca vem marcada. O total de r chega a 0,40. Fi vai de 0,85, imóvel íntegro, a 1,25, alto risco. O produto Fi × (1 − r) não fica abaixo de 0,50, o piso de metade da referência. Na faixa 3 não há r nem redução motivada. O Fi abaixo de 1 fica fora da referência, e o Fi acima de 1 se aplica, para que o caso mais grave não tenha referência menor.",
    fonte: "NT 026/2026, seção 5.9",
  },
  {
    id: "dmc-afastamento",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Afastamento do dano moral coletivo",
    regra: "O afastamento exige hipótese de baixo impacto ou de menor lesividade, documento técnico, as três negativas e motivação escrita. Na faixa 3 ele fica indisponível, nos três módulos, também quando a faixa 3 é provisória por falta de informação.",
    fonte: "NT 026/2026, seção 5.9; NT 027/2026, seção 2.3; NT 028/2026, seção 2.4",
  },
  {
    id: "vtn-r1",
    modulos: ["desmatamento"],
    tema: "Comparação com o Valor da Terra Nua",
    regra: "O valor da terra serve de referência para avaliar o desembolso em dinheiro e não limita a reparação.",
    fonte: "NT 026/2026, seção 7.2",
  },
  {
    id: "prazo-pacote",
    modulos: ["desmatamento"],
    tema: "Prazo de recuperação no modo simples",
    regra: "Sem prazo de recuperação informado, a calculadora usa a recuperação pactuada do pacote, a mesma coluna do Quadro A5 que dá o fator de compensação. O técnico pode trocar o prazo, com a fonte.",
    fonte: "NT 026/2026, seção 5.1 e Quadro A5",
  },
  {
    id: "dmc-desembolso",
    modulos: ["desmatamento"],
    tema: "Dano moral coletivo no desembolso",
    regra: "O desembolso em dinheiro e o R1 incluem o dano moral coletivo arbitrado ou, sem arbitramento, a referência da seção 5.9. O excedente ao limite de viabilidade só se converte em hectares de restauração por decisão motivada para cada parcela, começando pelo dano moral coletivo. O proveito provado não se converte. As três formas de cumprir a parcela do clima mostram o subtotal antes do dano moral coletivo, como a seção 9.1, e a soma com ele logo abaixo. A memória para os autos traz só o valor arbitrado.",
    fonte: "NT 026/2026, seções 7.2 e 8.1",
  },
  {
    id: "clima-pendente",
    modulos: ["desmatamento"],
    tema: "Clima a apurar e clima pendente de medição",
    regra: "Nas faixas 2 e 3, a fixação de carbono vem do parecer sobre o projeto. Sem ele, a parcela do clima fica a apurar, com o valor da emissão integral ao lado, e o total sai como soma das parcelas já apuradas. Com o parecer, a parcela segue a forma escolhida. Enquanto as toneladas não forem verificadas, o saldo climático aparece como pendente de satisfação em espécie, em reais. Nunca vale R$ 0 nem aparece quitado.",
    fonte: "NT 026/2026, seções 5.7 e 8.1",
  },
  {
    id: "pisos-supressao",
    modulos: ["desmatamento"],
    tema: "Pisos de 20 e 100 ha no desmatamento",
    regra: "Atribuição: para os pisos de 20 e 100 ha, o CAOMA propõe contar toda a supressão irregular do evento, em área de preservação permanente, reserva legal e fora delas, cada hectare uma vez. O limite da área de preservação permanente, de 5 ha na Regional e de 20 ha no Gaema, é hipótese adicional. Na Regional conta a área da supressão. No Gaema conta a soma das supressões irregulares do mesmo imóvel. Os 2 ha de área de preservação permanente da faixa 1 tratam do rito.",
    fonte: "NT 026/2026, seções 5.1 e 8.7; Resolução CPJ nº 003/2026, art. 3º, I, \"b\"; Portaria GAEMA nº 001/2026, art. 4º, caput",
  },
  {
    id: "datas-exemplos",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Datas e câmbio dos exemplos",
    regra: "As notas dão os intervalos dos exemplos e não as datas de calendário. As datas dos exemplos são hipotéticas e não mudam nenhum valor. O câmbio hipotético de R$ 5,50 fica na data-base do exemplo, sem correção.",
    fonte: "NT 026/2026, seção 9.1; NT 027/2026 e NT 028/2026, seção 6",
  },
  {
    id: "mineracao-d1",
    modulos: ["mineracao"],
    tema: "Déficit de 100% fora da cava",
    regra: "O valor de d pode ser 1 na cava. Fora dela, d = 1 gera aviso para justificar no parecer, e o cálculo segue.",
    fonte: "NT 028/2026, seção 3.3",
    leituraCaoma: true,
  },
  {
    id: "mineracao-agregacao",
    modulos: ["mineracao"],
    tema: "Atributos com prazos diferentes no mesmo componente",
    regra: "Na falta de regra própria no parecer, entra em cada componente a linha do atributo de maior perda. A agregação, quando justificada, usa pesos declarados que somam 1. O cálculo para se os pesos não somarem 1 ou se faltar justificativa.",
    fonte: "NT 028/2026, seção 3.3",
  },
  {
    id: "recuperacao-especie",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Recuperação da área atingida",
    regra: "A recuperação da área atingida se cumpre em espécie, em todas as faixas, e a calculadora não a converte em dinheiro por conta própria. A substituição pecuniária é excepcional, depende de laudo que demonstre a inviabilidade da recuperação e de decisão motivada, e não alcança o proveito provado. Proveito, dano moral coletivo, custos de combate e as formas em dinheiro da compensação e da parcela climática seguem as regras próprias.",
    fonte: "orientação do CAOMA para a calculadora; a recuperação é obrigação de fazer e a substituição pecuniária é excepcional, reservada à inviabilidade demonstrada da recuperação (NT 026/2026, seção 5.4; NT 027/2026, seção 3.2; NT 028/2026, seção 3.2)",
    leituraCaoma: true,
  },
  {
    id: "restauracao-ativa",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Restauração ativa",
    regra: "O investimento em plantio, semeadura ou enriquecimento não muda nenhuma parcela. Cumpre em espécie, nesta ordem, a recuperação da área atingida, a compensação feita em área receptora adicional e o clima por medição nos marcos. No incêndio, só o ganho de CO₂ adicional à rebrota cumpre o clima. Com parecer que demonstre ganho maior, a área de projeto exigida é dividida pelo ganho relativo, e 1,25 indica ganho 25% maior. Sem parecer, o ganho é desconsiderado. A restauração ativa não alcança a perda passada, as sanções nem o dano moral coletivo.",
    fonte: "NT 026/2026, seção 5.4; NT 027/2026, seções 3.2 e 3.5; NT 028/2026, seção 3.2",
  },
  {
    id: "faixa1-pacote",
    modulos: ["desmatamento"],
    tema: "Pacote da faixa 1",
    regra: "Na faixa 1, e na faixa 2 quando o termo pré-precificar a trajetória, o fator de compensação é o do Quadro A5, na linha do tempo entre o evento e o início da recuperação e na coluna da recuperação pactuada, com padrão de 15 anos. Tempo entre duas linhas se interpola linearmente, e abaixo de 1 ano vale a primeira linha. Acima de 10 anos, o caso passa à faixa 2, e o fator sai da memória do cálculo, com as premissas declaradas do quadro. A compensação mínima é a da coluna de 10 anos, e a diferença até a coluna pactuada é saldo garantido, extinto se o marco de cobertura for atingido. A área de preservação permanente de até 2 ha que não seja nascente, vereda nem área úmida cabe na faixa 1, com a técnica vinda do diagnóstico e sem pagamento em dinheiro no lugar da recomposição.",
    fonte: "NT 026/2026, seções 5.1 e 8.2; Anexo III, Quadros A5 (com a nota do quadro sobre a interpolação) e A12",
  },
  {
    id: "convencao-temporal",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Régua única da perda e da compensação",
    regra: "Os três módulos usam a mesma conta. A perda é trazida à data do acordo a 3% ao ano. A passada conta-se em anos cheios desde o evento, com a última fração até o acordo. A futura conta-se em anos cheios desde o acordo, com a última fração até o fim da recuperação. Cada intervalo conta pelo próprio ponto médio, e o déficit que fica corre desde o fim da recuperação. Cada hectare de projeto permanente devolve 24,59 hectares-ano. Se o técnico declarar que não haverá proteção permanente, vale a conta simples, de 20,25 hectares-ano por hectare de projeto e resíduo ÷ 0,9, e o dano residual fica sem satisfação.",
    fonte: "NT 026/2026, seção 5.5 e Quadros A5 e A10; NT 027/2026, seções 3.3 e 3.4; NT 028/2026, seções 3.3 e 3.4",
  },
  {
    id: "pecunia-atualizada",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Atualização só da pecúnia",
    regra: "Só o que é pago em dinheiro recebe correção e juros, em cada forma de cumprir. A parcela cumprida em espécie e as obrigações de fazer orçadas na data-base não recebem. Os totais estão na data-base. A pecúnia atualizada aparece à parte, como desembolso atualizado para a data da proposta, e não se soma de novo. No incêndio, os custos de combate pagos em dinheiro entram na base: a correção corre da data de cada desembolso, conforme a Súmula 43 do STJ, e os juros, do evento, conforme a Súmula 54 do STJ. Cada item tem a sua linha.",
    fonte: "NT 026/2026, seção 9.1 e Quadro A13; NT 027/2026, Quadro 3; NT 028/2026, Quadro 3; STJ, Súmulas 43 e 54",
  },
  {
    id: "corte-regimes",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Corte entre regimes",
    regra: "O corte é 30/08/2024. Até 29/08/2024 conta a Selic em soma simples, sem IPCA à parte. Desde então contam o IPCA e a taxa legal. Se só correm juros antes do corte, vale a Selic menos o IPCA do mês, mesmo para obrigações anteriores à Lei nº 14.905/2024. Com cumulação de encargos, vale só a Selic. Negativo vale zero.",
    fonte: "NT 026/2026, seção 3.5; NT 027/2026, seção 3.5; NT 028/2026, seção 3.6; Lei nº 14.905/2024, art. 5º, II; Lei Complementar nº 95/1998, art. 8º, § 1º; Resolução CMN nº 5.171/2024, arts. 6º a 8º; Código Civil, arts. 389, parágrafo único, e 406; STJ, Tema Repetitivo 1.368 (REsp 2.199.164/PR) e REsp 1.795.982/SP; para a Selic menos o IPCA do mês, STJ, AgInt no AREsp 2.059.743/RJ, Quarta Turma, relator Min. Antonio Carlos Ferreira, julgado em 11/02/2025, unânime, DJEN de 20/02/2025, e Código Civil, art. 406, § 3º, que fixa em zero o resultado negativo",
  },
  {
    id: "termos-iniciais",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Termos iniciais",
    regra: "O termo inicial de correção e de juros se define por parcela. Valor já em moeda da data-base não se corrige de novo. A emissão climática conta juros do evento. O proveito conta juros da data em que se realizou ou, sem prova dela, do evento. Parcelas futuras atualizam-se da data-base, com juros do vencimento ou da mora. A obrigação cumprida em espécie não recebe atualização. A perda passada reparte-se pelos hectares-ano de cada ano, e os juros de cada parcela anual contam do meio do ano a que ela se refere. Na compensação paga em dinheiro, a regra alcança a fração do valor que corresponde à perda passada. Na conta ponderada, a fração é a perda passada sem capitalização dividida pela perda total na data do acordo. Na conta simples, é a perda passada dividida pela perda total, com o dano residual convertido pela razão 20,25 ÷ 0,9.",
    fonte: "NT 026/2026, seções 3.5 e 5.5; NT 027/2026, seção 3.5; NT 028/2026, seções 3.6 e 3.7; Súmulas 43 e 54 do STJ",
  },
  {
    id: "juros-e-ponderacao",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Juros no lugar da ponderação da perda passada",
    regra: "Na compensação paga em dinheiro, os juros por parcela anual substituem a ponderação de 3% ao ano da perda passada, para não contar o mesmo tempo duas vezes. A memória mostra a ponderação retirada em linha própria. Na conta simples não há ponderação a retirar. Se os juros somarem menos que a ponderação retirada, a ponderação se conserva, e o valor em dinheiro nunca fica abaixo do custo do projeto em espécie. A compensação executada em espécie segue com a ponderação.",
    fonte: "NT 026/2026, seção 5.5; NT 027/2026, seção 3.5; NT 028/2026, seção 3.6",
  },
  {
    id: "pecas-e-soma-parcial",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Peças com entrada incoerente e soma parcial",
    regra: "Com entrada ausente ou incoerente, o resumo da reunião, a proposta e as cláusulas ficam indisponíveis até a correção, e a ficha interna traz o aviso de cálculo incompleto. Com parcela pendente de prova ou de perícia, a soma sai como soma das parcelas já apuradas, com a lista do que falta apurar.",
    fonte: "NT 026/2026, seção 8.1; NT 027/2026 e NT 028/2026, Anexo III",
  },
  {
    id: "juros-saldo",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Correção e juros depois de pagamento em outra esfera",
    regra: "O que já foi pago ou executado pelo mesmo objeto em outra esfera sai do que falta cumprir, até o valor da parcela, e o valor do dano fica inteiro na memória. O pagamento da parcela do clima abate primeiro o saldo em dinheiro, e o que sobrar abate o saldo pendente até a medição. Os juros da parcela correm sobre o total até a data do pagamento e, dali em diante, só sobre o saldo. Os juros do valor já pago, do evento ao pagamento, aparecem em linha própria. Sem a data do pagamento, essa linha fica a apurar.",
    fonte: "NT 026/2026, seção 7.1; NT 027/2026, seção 2.2; NT 028/2026, seção 3.9",
  },
  {
    id: "dano-moral-juros",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Correção e juros do dano moral coletivo",
    regra: "No compromisso, o dano moral coletivo vale na data do arbitramento e corrige-se desde ela, conforme a Súmula 362 do STJ. A mora só corre sobre parcela vencida e não paga. Na ação civil pública, pedem-se também juros de mora desde o evento, conforme a Súmula 54 do STJ e o Tema Repetitivo 440. A diferença favorece o acordo.",
    fonte: "Súmulas 54 e 362 do STJ; STJ, Tema Repetitivo 440, REsp 1.114.398/PR, Segunda Seção, julgado em 08/02/2012; STJ, AgInt no REsp 1.990.643/PR, Primeira Turma, rel. Min. Sérgio Kukina, julgado em 22/11/2022, dano moral coletivo em ação civil pública ambiental; NT 026/2026, seção 5.9; NT 027/2026 e NT 028/2026, seção 2",
  },
  {
    id: "isolamento-pacote",
    modulos: ["desmatamento"],
    tema: "Isolamento comprovado e pacote da faixa 1",
    regra: "Com o isolamento e o início da recuperação comprovados antes do acordo, a recuperação conta-se do isolamento em toda a memória. Sem a prova de regenerantes ou de outro sinal de início da recuperação depois do isolamento, a recuperação conta-se do acordo, e a calculadora pede a diligência. A perda vai com o déficit inicial até o isolamento e segue a trajetória observada daí em diante. Sem medição do déficit na data do acordo, vale a premissa do Quadro A5, conferida no marco de cobertura, e o déficit medido informado no parecer prevalece sobre ela. Na faixa 1, a área e o custo da compensação saem do fator do Quadro A5, na linha do isolamento e na coluna pactuada. Isolada a área antes do acordo, o projeto de compensação só começa no acordo, e o fator do quadro multiplica-se por 1,03 para cada ano entre as duas datas. O mesmo multiplicador vale para as colunas de 10 e de 25 anos do saldo garantido. A contabilidade detalhada fica como conferência, com a data-base no acordo, e a diferença é arredondamento do quadro. Sem fixação informada, o carbono previsto sai do estoque de referência vezes 3,67 vezes a meta de 90% do Quadro A5, e a área recuperada recompõe 1 menos o déficit residual. Nas faixas 2 e 3, a fixação vem do projeto, com parecer.",
    fonte: "NT 026/2026, seções 4, 5.1, 5.3, 5.7 e 8.2, e Quadros A5 (cabeçalho e fonte), A7 e A12",
  },
  {
    id: "isolamento-conta-simples",
    modulos: ["desmatamento"],
    tema: "Isolamento anterior ao acordo na conta simples",
    regra: "A multiplicação por 1,03 para cada ano entre o isolamento e o acordo vale para o fator com ponderação temporal, de projeto permanente. Na conta simples, sem proteção permanente, o tempo fica sem ponderação, e o fator segue como está no quadro.",
    fonte: "NT 026/2026, seção 4, e nota do Quadro A5",
    leituraCaoma: true,
  },
  {
    id: "cambio",
    modulos: ["desmatamento", "incendio", "mineracao"],
    tema: "Câmbio",
    regra: "Vale a PTAX de venda do Banco Central na data do evento. No incêndio é a data do fogo, e na mineração, o início da lavra. Sem cotação no dia, vale a do último dia útil anterior. Valor em moeda de data posterior ao evento não se corrige desde o evento. No modo completo, a fonte pode substituir o câmbio.",
    fonte: "NT 026/2026, seções 3.5 e 5.1; NT 027/2026, seção 3.5; NT 028/2026, seção 3.6",
  },
  {
    id: "cambio-lavra",
    modulos: ["mineracao"],
    tema: "Câmbio quando a supressão começou antes da lavra",
    regra: "Na lavra, a data do evento climático é o início da supressão da vegetação ou, sem prova de outra data, o início da lavra. A calculadora parte da data do início da lavra. Com prova de supressão anterior, informa-se o câmbio dessa data, com a fonte.",
    fonte: "NT 028/2026, seção 3.6",
  },
  {
    id: "coerencia-incendio",
    modulos: ["incendio"],
    tema: "Incêndio comparado à supressão da mesma vegetação",
    regra: "A calculadora calcula, em segundo plano, a supressão da mesma área e formação pelo roteiro da NT 026/2026, com os padrões das tabelas, e compara o esforço total por hectare. A comparação usa recuperação e compensação em espécie, clima em dinheiro e nenhum dano moral coletivo. Se o incêndio passar a supressão, a memória do incêndio traz o alerta para rever severidade, perda que não volta e estoque. A área já medida como supressão não entra no incêndio.",
    fonte: "NT 027/2026, seção 1",
  },
  {
    id: "dissuasao",
    modulos: ["desmatamento"],
    tema: "Proveito e efeito dissuasório",
    regra: "O proveito demonstrado é exigido por inteiro. Sem prova, a parcela fica pendente e sem valor. A estimativa pelo arrendamento regional, em R$ por hectare por ano × anos × área, fica só na ficha, ao lado do esforço total do acordo. Ela não entra como parcela, não se soma e não se abate.",
    fonte: "NT 026/2026, seção 5.8",
  },
];

/** Regras de aplicação de um módulo. */
export function regrasDoModulo(m: ModuloId): RegraAplicacao[] {
  return REGRAS_DE_APLICACAO.filter((r) => r.modulos.includes(m));
}
