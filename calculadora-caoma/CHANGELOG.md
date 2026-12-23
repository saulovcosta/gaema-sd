# Histórico de mudanças

O formato segue a ideia do "Keep a Changelog". As versões do aplicativo, do esquema do arquivo e das tabelas são independentes.

## 1.5.18 (2026-12-22)

- Mineração: o proveito é a receita da venda, volume vendido × preço, sem desconto dos custos da lavra ilegal (NT 028/2026, seção 3.7; REsp 1.923.855/SC). O campo de custo saiu. Esquema 14.
- Desmatamento, faixa 3: o Fi acima de 1 se aplica à referência do dano moral coletivo, e o Fi abaixo de 1 fica fora (NT 026/2026, seção 5.9).
- Desmatamento: com o isolamento comprovado antes do acordo, o fator do Quadro A5 multiplica-se por 1,03 para cada ano entre as duas datas, e a conta de conferência passa a valer na data do acordo (NT 026/2026, seção 4, e nota do Quadro A5).
- Unidade de conservação em uma pergunta, com três respostas, no desmatamento e no incêndio. Uso sustentável leva à faixa 2. Esquemas 16 e 13.
- Incêndio sem nexo: a página de rosto da memória traz "Medidas estimadas para a área".
- Quadro A13, cláusulas do Anexo IV e quesito "j" da NT 028 atualizados pelo texto das notas revistas.
- Caso salvo antes abre com o aviso do que mudou. Detalhes em [`docs/Nota_de_versao_1.5.18.md`](docs/Nota_de_versao_1.5.18.md).

## 1.5.17 (2026-12-22)

- Incêndio sem nexo causal fundamentado: o resumo para a reunião fica bloqueado junto com a proposta, com a mesma mensagem e o link para "Enquadrar". Memória, ficha e quesitos continuam.
- Os botões da proposta bloqueada ficam desativados, com o motivo ao lado.
- Os exemplos da NT 027 abrem com nexo hipotético e a proposta liberada, sem mudança de valor.
- Com a redução ou o afastamento do dano moral coletivo recusado, a tela da proposta traz "a apurar", como as peças.
- Nenhuma conta, tabela ou esquema mudou. Detalhes em [`docs/Nota_de_versao_1.5.17.md`](docs/Nota_de_versao_1.5.17.md).

## 1.5.16 (2026-12-22)

- O arquivo de caso abre direto no primeiro passo, com ou sem aviso. O aviso fica no topo do caso até a pessoa fechar.
- Com cálculo incompleto, memória, ficha e comunicação trazem "a apurar" no lugar dos valores calculados, e os dados informados ficam. A tela da proposta segue a mesma regra.
- Ajuda dos campos do parecer com o sentido das notas (NT 027 e NT 028, seção 6.3; NT 026, seção 6).
- Na proposta do desmatamento, o número em destaque é o dos documentos, e o total com a referência a arbitrar do dano moral coletivo fica em linha própria. A etapa mostra "com aviso" até o arbitramento.
- Botão "Ir para os documentos", foco do teclado ao apagar caso, confirmação ao fechar quando o navegador não guarda dados e erro de número anunciado ao leitor de tela.
- Nenhuma conta, tabela ou esquema mudou. Detalhes em [`docs/Nota_de_versao_1.5.16.md`](docs/Nota_de_versao_1.5.16.md).

## 1.5.15 (2026-12-22)

- Proposta e memória do incêndio e da mineração: a forma de cumprir repetida traz o motivo do caso. A mineração deixa de citar "ganho adicional".
- Mineração: componente com área zero ou negativa deixa recuperação, compensação e clima pendentes, sem R$ 0.
- Mineração: componente com início anterior ao início da lavra vira erro de entrada, com pedido de correção da data. Antes, parte da perda ficava sem juros.

## 1.5.14 (2026-12-22)

- Uma só régua de perda e compensação nos três módulos: projeto com proteção permanente, perda ponderada a 3% ao ano. Sem proteção permanente, a conta simples de 20,25.
- Clima das faixas 2 e 3 do desmatamento "a apurar" até o parecer sobre a fixação, igual em todas as peças.
- Quadro A5: 0,34 em 1 ano e 10 anos.
- Afastamento do dano moral coletivo recusado na faixa 3 nos três módulos.
- Orçamento por fonte no incêndio e na mineração; data do pagamento no valor já pago; unidade de conservação de proteção integral na faixa 3.
- Regras citadas pela seção da nota do próprio módulo. Quadro A13 conforme a NT 026 de 22/12/2026.
- Bateria de 71 casos e 450 casos sorteados como testes permanentes. Esquemas: desmatamento 15, incêndio 12, mineração 13.
- Detalhes em [`docs/Nota_de_versao_1.5.14.md`](docs/Nota_de_versao_1.5.14.md).

## 1.5.13 (2026-12-22)

- Só apresentação: nenhuma conta, tabela, esquema ou texto de documento mudou.
- Proposta sem vãos, documentos em lista com um botão por formato e "Baixar documentos" na barra do celular.
- Enquadrar com a faixa sempre à vista no computador e a fonte própria recolhida, com o texto da fonte no resumo.
- Dados do caso com datas e números lado a lado; início com os casos guardados antes dos exemplos.
- Cabeçalho do celular em uma linha; "Tela anterior" e "Tela seguinte" no lugar de "Voltar" e "Avançar" do histórico.
- "Palavras usadas" e "Sobre" com o botão Fechar sempre à vista.
- Corrigido: aviso de cálculo incompleto sem contraste sobre fundo claro; rolagem lateral em quatro passos na tela de 320 a 360 px.
- Detalhes em [`docs/Nota_de_versao_1.5.13.md`](docs/Nota_de_versao_1.5.13.md).

## 1.5.12 (2026-12-22)

- O já pago ou executado em outra esfera, pelo mesmo objeto, sai das formas de cumprir, do desembolso, do resumo, da proposta, das cláusulas e da ficha. O valor do dano fica inteiro na memória.
- No desmatamento de faixa 1, a compensação registrada em dinheiro vale em toda a proposta.
- No incêndio e na mineração, a proposta abre pela forma de cumprir registrada no caso.
- Quadro de deduções de outra esfera na mineração (NT 028, seção 3.9). Esquema da mineração 12.
- Regra nova na página Sobre: correção e juros só sobre o saldo que falta pagar em dinheiro.
- Detalhes em [`docs/Nota_de_versao_1.5.12.md`](docs/Nota_de_versao_1.5.12.md).

## 1.5.11 (2026-12-21)

- Juros por parcela anual no lugar da ponderação de 3% ao ano na compensação do desmatamento paga em dinheiro (NT 026, seção 5.5).
- Resumo, Proposta e Cláusulas indisponíveis com entrada ausente ou incoerente; Ficha com "Cálculo incompleto".
- Soma das parcelas já apuradas e lista do que falta apurar; recuperação sem orçamento "a apurar".
- Quadro com a conta da taxa ponderada dos juros; fonte em todo número calculado; links no PDF e no Word.
- Formas de cumprir empilhadas em cartão estreito; teste `npm run e2e:pecas` em seis larguras.
- Corrigido: juros da perda passada que sumiam na lavra e no incêndio quando o meio do último ano caía depois da data-base (defeito desde a 1.5.9).
- Corrigido: citação da NT 026 em documento do incêndio e da mineração; prazo acima de 1.000 anos vira erro de digitação.
- Testes novos: `casos-sorteados.test.ts` e `npm run e2e:varredura`.

## 1.5.10 (2026-12-19)

Cada módulo cita a própria nota para os juros da perda passada paga em dinheiro (NT 027, seção 3.5; NT 028, seção 3.6; NT 026, seção 5.5). Quadro do rito com "sujeita a revisão"; fauna sem indício em "O que fica fora da conta" na proposta do incêndio. Nenhum número muda. Detalhes em [`docs/Nota_de_versao_1.5.10.md`](docs/Nota_de_versao_1.5.10.md).

## 1.5.9 (2026-12-18)

Código-fonte sincronizado com a 1.5.9 publicada pelo Cowork no pacote compilado. A fonte comum passa a valer para respostas já dadas, sem apagar fonte própria. A parte da compensação paga em dinheiro que corresponde à perda passada recebe juros por parcela anual, do meio de cada ano (NT 026/2026, seção 5.5, frase nova), nos três módulos. Exemplos das NTs sem mudança. Esquemas sem mudança. Detalhes em [`docs/Nota_de_versao_1.5.9.md`](docs/Nota_de_versao_1.5.9.md).

## 1.5.8 (2026-12-18)

Casos de faixa 1 do incêndio e da mineração sem combate, proveito ou fauna fecham sem "memória parcial", com o dano moral coletivo "a arbitrar". Primeira tela com uma só lista de pendências, fonte comum da etapa e "Desfazer" nas respostas em bloco, sem etiquetas internas. Textos de regra alinhados às NTs (termos iniciais, regra simples, recuperação, afastamento, atribuição, trajetória), juros do proveito desde a realização, parcela climática em quatro linhas, recuperação por condução no incêndio, proposta com hectares e custo, documentos à vista. Esquemas: desmatamento 14, incêndio 11, mineração 11. Detalhes em [`docs/Nota_de_versao_1.5.8.md`](docs/Nota_de_versao_1.5.8.md).

## 1.5.7 (2026-12-18)

Três etapas iguais nos três módulos ("Enquadrar", "Dados do caso", "Proposta"), em todas as faixas; cálculo detalhado em "Ver o cálculo e ajustar". Incêndio e mineração com respostas em bloco, entradas da seção 1 das notas na faixa 1, "Para a reunião", página de rosto, resumo e ficha interna com a alternativa escolhida. Esquemas do incêndio e da mineração 10. Nenhum número dos exemplos das notas muda. Detalhes em [`docs/Nota_de_versao_1.5.7.md`](docs/Nota_de_versao_1.5.7.md).

## 1.5.6 (2026-12-18)

Linha do isolamento só com o início da recuperação comprovado, carbono previsto sem aparência de quitação, custo de executar no resumo, alternativa escolhida na ficha e rótulos dos totais. Tempo entre duas linhas do Quadro A5 por interpolação linear (nota do quadro na NT 026). Esquema do desmatamento 13. Detalhes em [`docs/Nota_de_versao_1.5.6.md`](docs/Nota_de_versao_1.5.6.md).

## 1.5.5 (2026-12-18)

Um só número para cada coisa no caso novo de faixa 1. Detalhes em [`docs/Nota_de_versao_1.5.5.md`](docs/Nota_de_versao_1.5.5.md).

- Isolamento comprovado conta na memória inteira (NT 026/2026, seção 5.3); na faixa 1, o pacote do Quadro A5 é a conta que vale e a contabilidade detalhada fica como conferência.
- Carbono previsto pelas tabelas da nota na faixa 1; pendência com diligência nas faixas 2 e 3.
- Página de rosto sem conta repetida e com os dois desembolsos; resumo em uma página; incêndio e mineração com o subtotal antes do arbitramento.
- Nome oficial do IBGE para os municípios; fonte sem pontuação dupla; data do acordo inicial igual a hoje; AgInt no REsp 1.990.643/PR na frase da ação civil pública.
- Sem mudança de esquema, de fórmula das notas, do Quadro A13 nem da regra de juros.

## 1.5.4 (2026-12-18)

Dano moral coletivo dentro das contas, linha da ação civil pública, rito expresso da faixa 1, resultado em três camadas, opções que marcam em qualquer navegador e carga sob demanda.

- Desembolso, esforço, os dois desembolsos da seção 8.1, o R1 e o R2 levam o dano moral coletivo: arbitrado, referência a arbitrar (só para simulação, com a pendência) ou afastado (R$ 0). A memória para os autos traz só o valor arbitrado.
- Incêndio e mineração: "Subtotal antes do dano moral coletivo" e o arbitrado somado ao desembolso.
- Linha informativa da ação civil pública, com juros desde o evento, na ficha, no resumo da reunião e na proposta do incêndio.
- Rito expresso: "Enquadrar", "Conferir os seis dados" e "Proposta"; respostas em bloco com evidência; ficha remota com circunstâncias.
- Resultado: "Para a reunião", memória com página de rosto, ficha interna recolhida; botões separados para memória, resumo e ficha.
- Marcos de cobertura com indicador, limiar, método e responsável técnico; calendário de pagamento.
- Esquemas: desmatamento 12, mineração 9 (situação do pagamento à União).
- Quadro A13: uma célula atualizada para a NT 026 de 18/12/2026.

## 1.5.3 (2026-12-14)

Faixa do topo e rodapé dos documentos sem marca de versão de teste, textos próprios sem as construções "não é" e "por si", data-base e câmbio na data certa nos três módulos, comando mensal de atualização das séries.

- Data-base padrão: o mais recente entre o fim das séries e o último IPCA que o IBGE já pode ter divulgado na data do aparelho. Passando do fim das séries, o passo e o Resultado mostram a pendência; a memória e a ficha dizem até quando a pecúnia foi atualizada.
- PTAX: evento depois do fim da série torna o campo obrigatório, com mensagem e botão do Banco Central.
- Valor informado à mão registra fonte, data da consulta e "informado pelo técnico".
- `npm run atualizar-series`: baixa as séries, mostra as diferenças, recusa série vazia ou que regride e roda os testes.
- Sem mudança de fórmula, de número das notas, do Quadro A13 nem da regra de juros. Sem mudança de esquema (o campo `atualizacao.limites` é derivado).

## 1.5.2 (2026-12-13)

Dano moral coletivo com piso e redução motivada, Quadro A13 de 10 linhas, fonte do orçamento, faixa 1 com APP até 2 ha, excedente convertido só por decisão motivada, clima pendente em reais, "Palavras usadas" e "Sobre" reescritos. Complemento: recuperação em dinheiro bloqueada, combate do incêndio na atualização, hectares por trecho, itálico de propter rem, "leitura do CAOMA" no Sobre. Detalhes em [`docs/Nota_de_versao_1.5.2.md`](docs/Nota_de_versao_1.5.2.md).

- Esquemas: desmatamento 11, incêndio 9, mineração 8 (campos `orcamentos`, `viabilidade.conversao`, `rito.appEmNascente`).
- Custos de referência regerados com o IPCA até nov/2026.

## 1.5.1 (2026-12-13)

Correção e juros só sobre o que é pago em dinheiro, projeto de recuperação aprovado, órgão de execução nos documentos, passos no celular, selos de efeito nos campos e ficha remota da faixa 1. Detalhes em [`docs/Nota_de_versao_1.5.1.md`](docs/Nota_de_versao_1.5.1.md).

- Esquemas: desmatamento 10, incêndio 8, mineração 7 (campos `recuperacao.projetoAprovado`, `atualizacao.selicPreCorte`, `atualizacao.selicPreCorteProveito` e `atualizacao.jurosProveito`).
- Correção e juros com corte em 30/08/2024: até 29/08/2024, a Selic sem cumulação com o IPCA (REsp 1.795.982/SP); depois, IPCA e taxa legal. Botões para as fontes oficiais e quadro por parcela na memória.
- Documentos novos: `docs/CAMPOS.md`, `docs/FICHA_REMOTA.md`, `docs/TESTE_CELULAR.md`.
- Corrige a convenção de compensação das NT 027 e 028, que a 1.5.0 alterou ("sem desconto." volta a ser o texto literal).

## 1.5.0 (2026-12-12)

Memória sem margens de negociação, ficha confidencial, câmbio do evento com correção e juros, incêndio comparado à supressão, campos enxutos e tela de celular. Detalhes em [`docs/Nota_de_versao_1.5.0.md`](docs/Nota_de_versao_1.5.0.md).

- Esquemas: desmatamento 8, incêndio 6, mineração 6 (campos `atualizacao`, `dissuasao`, `rito.outrasNoImovel`).
- Tabela nova `series.json` (PTAX, IPCA, taxa legal, Selic); o câmbio fixo saiu de `preco-carbono.json`.

## 1.4.0 (2026-12-12)

Pacote da faixa 1 e menos digitação, conforme as NT 026, 027 e 028/2026 de 12/12/2026. Detalhes, números dos testes, divergências e pendências em [`docs/Nota_de_versao_1.4.0.md`](docs/Nota_de_versao_1.4.0.md).

- Desmatamento: faixa no passo 1 (com o motivo); pacote da faixa 1 pelo Quadro A5 (linha do isolamento, coluna da recuperação pactuada), saldo garantido e Quadro A12 do caso; componentes de conduta por caixas; R1 e desembolso com o dano moral coletivo; excedente convertido em hectares; dois desembolsos; acordo × ação civil pública; leitura ao lado dos Quadros A8 e A9; convenção temporal sem pergunta.
- Três abas: técnicas combinadas com percentual da área; padrão marcado com a fonte em letra pequena; botão "Usar padrões das notas"; modo simples como inicial; texto em linguagem simples nas memórias.
- Tabelas novas: Quadro A5 da NT 026, Valores de Terra Nua 2026 da Receita Federal (74 municípios do Tocantins) e câmbio de referência (PTAX de 30/11/2026).
- Esquema do desmatamento 7.

## 1.3.1 (2026-12-11)

Auditoria de 11/12/2026 sobre a 1.3.0.

- Deduções de outra esfera por tipo, cada um com a base: abatem a prestação pecuniária penal (Lei nº 9.605/1998, art. 12), a composição do dano da transação penal (art. 27), a reparação comprovada na suspensão condicional do processo (art. 28, I), o valor mínimo da sentença penal pago (art. 20) e a reparação executada em projeto aprovado pelo órgão ambiental; ficam bloqueadas, com mensagem, a multa administrativa, a multa convertida em serviços (Decreto nº 6.514/2008, arts. 141 e 143), a multa penal e a prestação de serviços à comunidade. Frase fixa no A.18 sobre a independência das instâncias.
- Restauração ativa: sem técnica, custo comprovado com fonte e data-base, marcos e, havendo área receptora, diagnóstico, o que seria cumprido fica "pendente de prova"; com eles, "quitado em espécie".
- Fecho de todos os documentos: item "Encerramento" em prosa (versão, data de emissão, nota não normativa, versão de teste); o documento nunca termina em quadro nem em título. A.19 nunca fica vazio e lista só o que não apareceu antes.
- Rodapé do Word e do PDF só com o endereço e a página, como nas notas; o aviso vai uma vez ao "Em resumo" e ao Encerramento.
- Hífen comum no lugar de U+2010 e U+2011 em todo o texto do Word e do PDF.
- Memória vazia: "nenhuma ainda: faltam as entradas do item 3" nas tabelas de triagem e diligência da Promotoria local ("Medir a área suprimida e verificar se alcança mais de uma comarca").
- Fonte longa repetida aparece por extenso uma vez e remete ao quadro nas demais linhas; contas das formas de cumprir num quadro só. Exemplo 9.1: 15 páginas (meta de cerca de 13 não alcançada sem cortar conteúdo).
- Mineração: aviso da esfera federal com a atuação do MPTO e a atuação conjunta com o MPF (NT 028/2026, seção 2.3); linha "Gaema, frente de solos degradados" com grande escala ou efeito fora do polígono (Portaria GAEMA nº 001/2026, art. 17, IV).
- Formas de cumprir com esforço por hectare também no incêndio e na mineração. Testes conferem os resultados finais das notas: NT 026, R$ 37.500, R$ 59.720 e R$ 77.870; NT 027, R$ 7.708 (R$ 771/ha); NT 028, R$ 72.152 (R$ 36.076/ha) e R$ 109.694 (R$ 54.847/ha); dano moral coletivo fora da soma.

## 1.3.0 (2026-12-11)

Auditoria da versão 1.2.1, aplicada sobre a 1.2.2 (logotipo nos documentos, ainda não publicada).

- Regras de aplicação: a seção "Conflitos registrados" saiu do Word, do PDF e da tela de Resultado. As regras, reescritas sem histórico, ficam na página "Sobre a calculadora" e em `docs/Regras_de_aplicacao_calculadora-caoma.md` (gerado e conferido por teste). Teste falha se "minuta anterior", "pedido", "especificação", "primeiro pedido", "confirmado pelo usuário" ou "não aberta pela calculadora" aparecerem no Word ou no PDF.
- Custos: tabela única `custos-portaria-118-ipca` (Portaria Ibama nº 118/2022, Cerrado, corrigida pelo IPCA de outubro de 2022 a setembro de 2026, fator 1,20098 = 7.695,82 ÷ 6.407,93, IBGE/SIDRA, tabela 1737), nos três módulos. Para outra data-base, informam-se o mês e o número-índice do IPCA; a memória mostra base, índices e fator. Incêndio: R$ 844 (era R$ 702); mineração: R$ 4.078 e R$ 41.620; desmatamento sem mudança.
- Valores por hectare com centavos; "10⁻³" virou "÷ 1.000". Teste por extração de texto do PDF (pdftotext).
- Memória mais curta: síntese no início (identificação, parcelas com estado e valor, formas de cumprir, faixa e atribuição) e detalhamento em anexo, sem repetir quadros; números em quadro compacto e entradas agrupadas pela fonte; colunas dos quadros proporcionais ao texto. Exemplo 9.1: de 25 para 16 páginas no PDF, sem perder fórmula, conta, entrada ou fonte (teste confere cada número). A meta de 12 páginas não foi alcançada.
- Caso incompleto: "cálculo incompleto" e a lista das pendências, sem colunas com R$ 0, na memória e na tela de Resultado.
- Restauração ativa (plantio, semeadura, enriquecimento) nos três módulos (NT 026/2026, seção 5.4; NT 027/2026 e NT 028/2026, seção 3.2): área, técnica, custo comprovado, diagnóstico da área receptora e marcos; cumpre em espécie, nesta ordem, a recuperação, a compensação em área receptora adicional e o clima por medição (no incêndio, só o CO₂ adicional à rebrota); com parecer, o ganho maior divide a área de projeto exigida; nunca muda parcela nem alcança perda passada, sanções ou dano moral coletivo ("quitado em espécie", nunca "abatido do dano").
- Desmatamento: compensação do SNUC dentro de "Situações particulares", recolhida, com o aviso "Só em empreendimento licenciado de significativo impacto (Lei nº 9.985/2000, art. 36)".
- Mineração: substância lavrada; com ouro ou indício de produto tóxico, aviso de que o valor é piso e referência à Calculadora de Impactos do Garimpo do MPF (NT 028/2026, seção 3.5).
- Incêndio: o estrato do exemplo passa a "Cerrado".
- Critérios em branco do dano moral, fonte e data-base faltantes viram aviso, sem impedir o cálculo; alíneas dos quesitos sem duplicar.
- Esquemas: desmatamento 6, incêndio 5, mineração 5 (arquivos anteriores abrem com aviso).

## 1.2.2 (2026-12-11)

- Word e PDF com o cabeçalho das NT 026, 027 e 028/2026 (logotipo do Caoma e do Ministério Público do Estado do Tocantins, com o filete) e o endereço do rodapé das notas. Uso autorizado pelo coordenador do CAOMA em 11/12/2026 (DEC-045). A tela da calculadora continua sem a marca.
- Rodapé: identificação da calculadora, "Documento de apoio gerado pela calculadora, versão de teste" e "Página N de M".

## 1.2.1 (2026-12-11)

Formatação e leitura dos documentos (Word e PDF), a partir do teste do usuário dentro do Claude (salvar Word, PDF e caso funcionou):

- Cabeçalho de identificação com filete em todas as páginas e rodapé com filete e "Página N de M"; sem logotipo institucional (a ferramenta não foi conferida pelo CAOMA).
- Quadro "Em resumo" no início da memória: cada parcela, a situação e o valor ou o próximo passo; situação com fundo de cor e nome escrito.
- Avisos em caixa sombreada com barra lateral.
- Quadros sempre dentro da largura da página; quadros largos com poucas linhas são girados (cada coluna vira uma linha), sem partir palavras.
- Colunas estreitas alinhadas à esquerda; texto corrido e colunas largas continuam justificados; hifenização automática em português no Word.
- Título e legenda de quadro nunca ficam sozinhos no pé da página; seção sem números diz o que falta.

## 1.2.0 (2026-12-11)

Dez faltas do mapa dos critérios, conforme as notas; onde a nota não dá número, entram campo, trava ou aviso, sem valor inventado.

- Desmatamento (NT 026/2026), com efeito no valor:
  - início da recuperação comprovado antes do acordo (seções 4 e 8.1, i): a perda passada segue a trajetória observada, e a futura parte do déficit no acordo pelo prazo restante;
  - autorização válida posterior (seção 5.2): na parte coberta, perda passada até a autorização, sem perda futura nem resíduo, e recomposição só na parte não coberta; exige conferência do polígono, das condições e das compensações;
  - compensação do SNUC já cumprida (seção 3.7): desconta da área exigida só a área comprovada, com a perda satisfeita;
  - orçamento completo do projeto (Anexo III e seção 8.2): terra ou servidão, garantia e monitoramento;
  - troca de técnica no marco (seção 5.4): custo para concluir pela nova técnica, separado do acréscimo de perda do atraso.
- Desmatamento, sem fórmula na nota: área já degradada antes do evento (seção 5.1), com aviso e registro das obrigações preexistentes.
- Deduções de pagamento ou execução em outra esfera, no desmatamento (seção 7.1 e Quadro 2) e no incêndio (NT 027/2026, seção 2.2): abatem pelo mesmo objeto, na extensão demonstrada e até o valor da parcela. A multa nunca abate. O valor do dano não muda.
- Incêndio (NT 027/2026): fogos sucessivos ou trajetória não linear por intervalos (seção 3.3); queima autorizada ou prescrita com só o dano excedente (seção 1).
- Mineração (NT 028/2026, seção 3.4): cava alagada, com avisos para r = 0 e para r = d = 100% e exigência de demonstração de margens, segurança e lençol.
- Esquemas: desmatamento 5, incêndio 4, mineração 4, com migração.
- Mapa dos critérios atualizado: faltas de 99 para 80.

## 1.1.0 (2026-12-11)

- Quadro "O que move o resultado" no Resultado dos três módulos: recalcula o caso com cada variável técnica (área, déficit, horizonte, estoque, fatores do fogo, preço, câmbio, custo por hectare, ganho e prazo do projeto) para cima e para baixo numa porcentagem de teste (10% por padrão, convenção da calculadora e editável) e mostra a diferença em hectares-ano, hectares e reais, com a seção da nota. Não muda o caso. Conduta, colaboração e circunstâncias do dano moral coletivo ficam fora, porque não reduzem parcela material (NT 026/2026, seção 2, i).
- Dano moral coletivo no incêndio e na mineração: circunstâncias que as notas admitem considerar "se pertinentes e motivados, [...] sem redução automática" (NT 027/2026, seção 3.7: 7; NT 028/2026, seção 3.8: 8), em sim, não ou não apurado, com evidência; entram na memória, sem peso numérico. Fumaça marcada gera o aviso de delimitação da nota. Esquema dos dois módulos = 3, com migração.
- Mapa dos critérios técnicos das três notas na calculadora (docs/Mapa_criterios_tecnicos_calculadora-caoma.docx e .tsv).

## 1.0.1 (2026-12-11)

- Texto corrido justificado, com hifenização em português (parágrafos, ajudas, explicações, memória na tela, glossário).
- Topo compacto: no celular na vertical, marca e "Meus casos" numa linha e Voltar, Avançar e "Palavras usadas" na outra; no celular na horizontal, topo e títulos menores, para o conteúdo aparecer logo; em tablet e notebook, a informação das notas fica numa linha própria.
- Tela inicial: "as respostas vêm do parecer técnico e seguem os critérios técnicos de cada nota" (saiu "escolha jurídica").
- `npm run e2e:artefato` confere seis tamanhos de tela (celular e tablet na vertical e na horizontal, notebook e monitor): sem rolagem lateral, texto justificado e topo com no máximo um terço da altura.

## 1.0.0 (2026-12-11)

Correções da auditoria (preparadas como 0.3.1 e publicadas como 1.0.0 a pedido do usuário; o número não significa conferência do CAOMA). Nível de pronto: protótipo funcional, verificado por testes automáticos; ainda sem conferência do CAOMA.

- Downloads fora do Claude: sem `window.claude` ou sem resposta do canal "downloads" em 6 s, Word, PDF e "Salvar o caso em arquivo" usam o download comum do navegador. Dentro do Claude, o canal continua; se a pessoa recusar o salvamento, não há download comum. Teste novo `npm run e2e:artefato`.
- Custos de referência do incêndio e da mineração: Portaria Ibama nº 118/2022, Tabela 3, Cerrado, sem atualização (condução, plantio total de mudas e semeadura direta, formação savânica ou florestal), com o rótulo "Portaria Ibama nº 118/2022, dados de 2016 a 2019, sem atualização; o orçamento do caso prevalece". Atualização monetária opcional, só com índice e período. A tabela de 2018 saiu; casos antigos são convertidos (esquema 2 desses módulos), com aviso.
- Exemplos refeitos: incêndio R$ 702 (0,4444 ha × R$ 1.580,50); mineração R$ 3.395 (condução) e R$ 34.655 (plantio total savânico).
- Desmatamento: os custos continuam os da NT 026/2026 (Portaria × 1,201), e a memória diz isso.
- Desmatamento, rito e atribuição (NT 026/2026, seção 8.7): para os limites de 20 e 100 ha conta-se toda a supressão irregular do evento (área de preservação permanente, reserva legal e fora delas), cada hectare uma vez; o limite da área de preservação permanente é hipótese adicional. Campo novo: soma das supressões irregulares no mesmo imóvel, para o Gaema; sem ela, o Gaema fica pendente.
- Mineração, agregação (NT 028/2026, seção 3.3): padrão = linha do atributo de maior perda; alternativa = pesos declarados por linha, que precisam somar 1 (acima ou abaixo de 1, o cálculo para) e exigem justificativa.
- Conflitos: os três que dependiam de decisão passaram a "tratado"; o do custo de R$ 8.095/ha saiu, substituído pelo registro da Portaria.
- Textos: "média" com acento na confiança (o valor interno não muda); frase repetida retirada do aviso da memória preliminar do incêndio.
- Botões "Voltar" e "Avançar" no topo, com histórico próprio (dentro do Claude o botão do navegador não alcança as telas).
- Vegetação: opção "Floresta de transição Cerrado-Amazônia", sem estoque de carbono nem formação sugeridos (as notas não os trazem). Ajuda nova no campo "Fonte da área".
- Números digitados: "0.444" passa a valer 0,444 (antes, 444); ponto seguido de três dígitos depois de outro algarismo continua milhar, com o aviso "Lido como".

## 0.3.0 (2026-12-11)

Três módulos, um por nota técnica: NT 026/2026 (desmatamento ilegal), NT 027/2026 (incêndio florestal) e NT 028/2026 (mineração ilegal). Nível de pronto: protótipo funcional, verificado por testes automáticos; ainda sem conferência do CAOMA.

### Comum aos três módulos

- Nomes das notas sem versão ("NT 026/2026"), com teste que detecta versão de nota sem confundir com ferramenta externa ("CCAL versão 2.1").
- Rito técnico (faixa) e atribuição sugerida separados, cada um com a regra e a fonte (Resolução CPJ nº 003/2026; Portaria GAEMA nº 001/2026). Circunstâncias em três estados (sim, não, não apurado), com evidência; "não apurado" registra a diligência e mantém a faixa mais exigente possível.
- Estados de parcela: quantificada, não aplicável, zero comprovado, pendente de prova, exige perícia. Parcela sem prova nunca vira R$ 0; a memória sai parcial.
- Memória de cálculo gerada com o resultado: cada número com fórmula, conta, entradas e fonte; critérios do rito com resposta e evidência; atribuição; parcelas; conflitos registrados.
- Word e PDF no padrão de formatação das notas do CAOMA (Times New Roman 12, justificado, recuo de 1,25 cm, quadros numerados com "Fonte:").
- Registro de conflitos entre as notas e a especificação, na tela e na memória.

### Desmatamento (NT 026/2026)

- Valores e testes anteriores mantidos.
- Rótulos tE (evento), tA (acordo ou ajuizamento) e dA no lugar de t0, t1 e d1, com teste que falha se eles voltarem à interface.
- "Restauração adicional (compensação do tempo de perda)", com a explicação sobre o art. 66 da Lei nº 12.651/2012; recomposição no local separada quando a supressão é posterior a 22/7/2008.
- Duas moedas: hectares de obrigação de fazer e reais de desembolso. A comparação com o Valor da Terra Nua usa só o desembolso (R1).
- Limite de viabilidade (o menor entre o VTN da área e o caixa documentado), editável com justificativa obrigatória e valor original na memória; excedente convertido em hectares adicionais, nunca em desconto. Nova cláusula literal "Conversão do excedente" (Anexo IV).
- Referência de arbitramento do dano moral coletivo (seção 5.9), só no bloco do dano moral, como "referência de arbitramento, não tarifa"; nenhum fator toca parcela material; piso em reais na data-base.
- Faixas de 20 e 100 ha como convenção de triagem alinhada aos pisos; passo novo "Rito e atribuição".
- Estado do proveito (comprovado, não apurado, inexistente).
- Quadro A7 da NT 026/2026 já usa 3,67 (146,5 tCO₂/ha): a diferença relatada na versão anterior deixou de existir.
- O incêndio saiu do desmatamento: casos antigos de incêndio são convertidos para o módulo próprio, com aviso.
- Esquema do arquivo 4, com migração do 3, do 2 e do 1.

### Incêndio (NT 027/2026), novo

- PI = A·d·tₑ + A·(d+r)/2·T por estrato, separando o que é anterior e o que é posterior ao acordo; área sobreposta a desmatamento fora da conta.
- E = A·M·FC·FE·10⁻³; acréscimo de 6% opcional e bloqueado se os demais gases forem estimados em separado; rebrota espontânea sem crédito e sem caixa de seleção; ganho adicional só com parecer, limitado ao CO₂.
- Queima restrita a pastagem ou palhada; mortandade de fauna; custos de combate com recusa do prejuízo de vizinhos; nexo confirmado, provável ou indeterminado, com bloqueio da proposta de compromisso sem nexo fundamentado.
- Quesitos do Anexo I (texto literal).

### Mineração (NT 028/2026), novo

- PI = A·d·t + A·d·D + A·(d+r)/2·T por componente e atributo; volumes movimentado, aproveitável e vendido.
- Proveito com regras de prova, preço oficial, dedução federal guardada à parte e CFEM nunca deduzida; alerta de bens da União; minuta de comunicação à ANM e ao MPF.
- Dano hídrico em ficha por trecho, como parcela não quantificada; tóxico ou rejeitos como pendente de perícia.
- Quesitos do Anexo I (texto literal).

### Verificação

- UNITÁRIO: 221 testes aprovados; tipos sem erro. Inclui o teste de variáveis nos três módulos (todo campo produz efeito).
- NAVEGADOR AUTOMATIZADO: 113 de 113 conferências; axe-core sem violações em 19 telas; 18 de 18 na versão de artefato servida localmente.
- NÃO EXECUTADO: uso dentro do Claude, leitor de tela, pessoas usuárias, conferência do CAOMA.

## 0.2.0 (2026-12-11)

Segunda rodada, depois de duas leituras críticas por agentes de IA (fidelidade à nota e uso por leigos) e de teste de todas as variáveis. Essas leituras não valem como revisão humana. Nível de pronto: protótipo funcional, verificado por testes automáticos; ainda sem conferência do CAOMA.

### Defeitos corrigidos

- A espera até o início da recuperação (D da seção 5.3) não existia: a perda futura passa a ser A × [d × D + (d − r) × tR/2 + r × tR]. Com D = 0 o resultado é o de antes.
- A área do projeto ficava fixa quando as datas, o déficit, o prazo ou o ganho mudavam. Em branco, ela agora acompanha a conta.
- Com a compensação convertida em dinheiro, a conta de carbono ainda creditava um projeto que não seria executado. O crédito passa a zero.
- Déficit inicial igual a zero era recusado. Passa a ser aceito.
- Um campo da tela não tinha efeito no cálculo e um preço era aceito sem data-base. Corrigidos.
- O resumo dizia "cerca de 5,03 ha" com o custo de 5,0 ha. Passa a dizer a área informada e a que a conta pede.
- No incêndio, a cláusula da conta de carbono não dizia que os demais gases continuam em dinheiro. Passa a dizer.

### Núcleo

- Cenário de referência do Quadro 4 (comparação de esperas e durações), fora dos subtotais.
- Esquema 3 do arquivo do caso, com migração do esquema 2 e do 1.
- Avisos novos: triagem com incêndio ou com mata ciliar ou de galeria; projeto menor que o exigido, com o que falta; resíduo sem compensação permanente na regra simples.
- Resumo do resultado em linguagem simples e vocabulário: sete frases literais do Anexo V (comparadas com a nota na matriz de citações; um teste acusa alteração nelas) e explicações próprias, separadas.
- Pontos do desenho da perda ao longo do tempo (`trajetoria.ts`).
- Teste de variáveis: cada entrada é alterada em nove situações e o teste confere que o resultado muda ou que a entrada é só registro.

### Interface

- Resultado: resumo em frases curtas, desenho da perda ao longo do tempo, três cenários alinhados com destaque no valor a pagar em dinheiro, lista do que falta com link para o passo.
- Rótulos em linguagem simples; símbolos (d, r, g, tp) só na ajuda.
- Número com ponto é repetido por extenso ("Lido como 10.125 ha").
- Abas com setas do teclado; faixa de aviso de teste dentro de marco da página.
- Versão para página de artefato do Claude (`npm run build:artefato`): sem service worker, salvamento pelo recurso do Claude, botão para instalar como aplicativo de computador.

### Verificação

- UNITÁRIO: 137 testes aprovados (Vitest); tipos sem erro.
- NAVEGADOR AUTOMATIZADO: 82 de 82 conferências aprovadas no aplicativo; 18 de 18 na versão de artefato, servida localmente.
- NÃO EXECUTADO: uso dentro do Claude (salvar arquivos, guardar casos, instalar); leitor de tela; pessoas usuárias; conferência do CAOMA.
- Citações: matriz em `docs/Matriz_conferencia_citacoes_calculadora-caoma.md` (49 itens, nenhum divergente; pendências na seção 6).

### Achados para o CAOMA

- Quadro A7: os valores em tCO₂ por hectare fecham com 44/12, e o texto da nota diz 3,67. A calculadora usa 3,67 (146,5 em vez de 146,4 no cerrado típico). Nenhuma constante ajustada.
- Fatores do fogo de formação florestal (0,32 e 1.580): o Protocolo do CNJ os atribui à Amazônia e à Mata Atlântica; a sugestão para cerradão e mata ciliar é da calculadora.

## 0.1.0 (2026-12-11)

Primeira versão. Nível de pronto: protótipo funcional, verificado por testes automáticos; ainda sem conferência do CAOMA.

### Núcleo (`packages/core`)

- Fórmulas 1 a 8 da Nota Técnica CAOMA v8.2: perda passada e futura; fator simples; fator com desconto de 3% ao ano; conversão em área e em custo do projeto; dano climático na supressão e no incêndio; conta de carbono com marcos; proveito econômico; revisão no marco.
- Travas de não duplicidade, data-base obrigatória, bloqueio de material combustível em carbono, crédito zero sem proteção permanente ou sem declaração de não comercialização.
- Três cenários (conta de carbono com as duas áreas, só o projeto, clima em dinheiro), separados em obrigações de fazer, pecúnia e esforço total, com o aviso "Subtotal antes de monitoramento e garantia.".
- Memória de cálculo (Anexo I), ficha de negociação (Anexo III) e cláusulas (Anexo IV, texto literal) preenchidas com os números do caso.
- Arquivo do caso em JSON, esquema 2, com migração do esquema 1.
- Leitura de números no padrão brasileiro e conversão de percentual, para a interface não fazer conta.
- Sem redutor temporal do carbono, sem abatimento por conduta e sem fração do valor da terra.

### Tabelas (`packages/params`), versão 2026.12-nt8.2

- Custos de recuperação e estoques de carbono (Quadro A7), preço mínimo de referência, fatores do fogo (seção 5.7) e premissas do Quadro A5.
- Data-base dos custos do Quadro A7: PENDENTE. Câmbio e material combustível: sem padrão.

### Interface (`apps/web`)

- Fluxo em nove passos na linguagem do Anexo V, mais a página de marcos; modos de triagem e completo.
- Cada número abre a fórmula, a conta, as entradas, a fonte, a data-base e a tabela com a versão.
- Exportação da memória, da ficha e das cláusulas em PDF e em DOCX; exportação e importação do caso em JSON.
- PWA: instalável, funciona sem internet, dados só no aparelho (IndexedDB).
- Navegação por teclado, foco visível, rótulos e avisos para leitor de tela (leitor de tela NÃO EXECUTADO), leitura a 390 px.

### Invólucros

- `apps/mobile` (Capacitor 8) e `apps/desktop` (Tauri 2): scripts, configuração e README. Criação dos projetos testada; compilação NÃO EXECUTADA.

### Verificação

- UNITÁRIO: 112 testes aprovados (Vitest).
- NAVEGADOR AUTOMATIZADO: 70 de 70 conferências aprovadas (Chromium, Playwright e axe-core).

### Achado

- Quadro A5, célula "1 ano, recuperação em 10 anos", com desconto: a fórmula dá 0,3449 e a nota traz 0,35. Dentro da tolerância; nenhuma constante ajustada. Para conferência do CAOMA.
