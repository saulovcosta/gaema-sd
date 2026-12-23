/** Passos de incêndio e mineração sem as telas (versão 1.5.4, item G.2): as telas carregam sob demanda. */

export const NOMES_PASSOS_INCENDIO: Record<string, string> = {
  evento: "Onde e quando queimou",
  nexo: "Quem deu causa",
  estratos: "Quanto se perdeu",
  recuperar: "Recuperar e compensar",
  clima: "Clima",
  combate: "Combate e proveito",
  dano_moral: "Dano moral coletivo",
  rito: "Rito e atribuição",
  resultado: "Resultado",
};

export const META_INCENDIO = [
  { id: "evento", curto: NOMES_PASSOS_INCENDIO.evento!, pergunta: "Onde e quanto queimou?", explicacao: "Fixe a data do fogo e a do acordo, e diga se a queima atingiu vegetação nativa." },
  { id: "nexo", curto: NOMES_PASSOS_INCENDIO.nexo!, pergunta: "Quem deu causa?", explicacao: "Mostre, com prova técnica, de onde partiu o fogo e quem devia agir." },
  { id: "estratos", curto: NOMES_PASSOS_INCENDIO.estratos!, pergunta: "Quanto se perdeu e por quanto tempo?", explicacao: "Separe a área por estrato e informe d, D, T e r de cada um." },
  { id: "recuperar", curto: NOMES_PASSOS_INCENDIO.recuperar!, pergunta: "Como recuperar e compensar esse tempo?", explicacao: "Indique a técnica de recuperação e o projeto que compensa a perda." },
  { id: "clima", curto: NOMES_PASSOS_INCENDIO.clima!, pergunta: "E o clima?", explicacao: "Área, vezes material combustível, vezes a fração queimada, vezes o gás liberado." },
  { id: "combate", curto: NOMES_PASSOS_INCENDIO.combate!, pergunta: "Quem pagou o combate? Houve lucro com o fogo?", explicacao: "Some os custos comprovados e o proveito provado." },
  { id: "dano_moral", curto: NOMES_PASSOS_INCENDIO.dano_moral!, pergunta: "Há dano moral coletivo?", explicacao: "Arbitre com os critérios do STJ, explicando cada um." },
  { id: "rito", curto: NOMES_PASSOS_INCENDIO.rito!, pergunta: "Qual o rito e quem atua?", explicacao: "A faixa do rito e a atribuição sugerida aparecem separadas, cada uma com a regra e a fonte." },
  { id: "resultado", curto: "Resultado", pergunta: "Resultado", explicacao: "Formas de cumprir lado a lado, parcelas com estado e documentos." },
];

export const NOMES_PASSOS_MINERACAO: Record<string, string> = {
  lavra: "Onde e quanto",
  volumes: "Volumes",
  perda: "Quanto se perdeu",
  recuperar: "Recuperar e compensar",
  agua: "Água e contaminação",
  clima: "Clima",
  proveito: "Proveito",
  dano_moral: "Dano moral coletivo",
  rito: "Rito e atribuição",
  resultado: "Resultado",
};

export const META_MINERACAO = [
  { id: "lavra", curto: NOMES_PASSOS_MINERACAO.lavra!, pergunta: "Onde e quanto?", explicacao: "Meça a cava, as pilhas e os acessos e diga que vegetação havia." },
  { id: "volumes", curto: NOMES_PASSOS_MINERACAO.volumes!, pergunta: "Quanto foi extraído?", explicacao: "Separe o volume movimentado, o aproveitável e o vendido, com o método." },
  { id: "perda", curto: NOMES_PASSOS_MINERACAO.perda!, pergunta: "Quanto se perdeu até o acordo e quanto se perderá até a recuperação?", explicacao: "Informe d, T e r por componente e atributo, e o prazo D até a reconformação." },
  { id: "recuperar", curto: NOMES_PASSOS_MINERACAO.recuperar!, pergunta: "Como recuperar? Como compensar?", explicacao: "Exija o plano de recuperação, com orçamento, e dimensione o projeto que compensa a perda." },
  { id: "agua", curto: NOMES_PASSOS_MINERACAO.agua!, pergunta: "A lavra atingiu rio ou área de preservação permanente? Há indício de produto tóxico ou estrutura de rejeitos?", explicacao: "Registre a ficha por trecho e o que pede perícia." },
  { id: "clima", curto: NOMES_PASSOS_MINERACAO.clima!, pergunta: "E o clima?", explicacao: "Área suprimida, vezes o carbono por hectare, vezes 3,67, vezes o preço." },
  { id: "proveito", curto: NOMES_PASSOS_MINERACAO.proveito!, pergunta: "O responsável lucrou?", explicacao: "Só o que estiver provado, sem desconto dos custos da lavra ilegal. Abate-se só o que a União já recuperou pela mesma vantagem." },
  { id: "dano_moral", curto: NOMES_PASSOS_MINERACAO.dano_moral!, pergunta: "Há dano moral coletivo?", explicacao: "Arbitre com os critérios do STJ, explicando cada um." },
  { id: "rito", curto: NOMES_PASSOS_MINERACAO.rito!, pergunta: "Qual o rito e quem atua?", explicacao: "A faixa do rito e a atribuição sugerida aparecem separadas, cada uma com a regra e a fonte." },
  { id: "resultado", curto: "Resultado", pergunta: "Resultado", explicacao: "Formas de cumprir lado a lado, parcelas com estado e documentos." },
];
