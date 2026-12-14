# Nota de versão 1.5.2 (13/12/2026)

Calculadora CAOMA de Dano Ambiental, versão 1.5.2, conforme as NT 026, 027 e 028/2026 na versão de 13/12/2026. Onde o pedido e a nota divergem, prevalece a nota; as divergências estão no fim. O número da versão não indica conferência do CAOMA.

## O que muda

- **Dano moral coletivo** (NT 026/2026, seção 7): piso de metade da referência; redução r = conduta (até 0,25) + redução motivada (até 0,15), total até 0,40; afastamento motivado; frase da Súmula 362 do STJ na ficha e na memória. Nenhuma parcela material recebe redução.
- **Quadro A13 da ficha** com 10 linhas, conferido por programa com a nota (40 de 40 células idênticas). O itálico de "propter rem" não foi aplicado: o gerador não suporta itálico em célula (ver pergunta 2).
- **Fonte do orçamento** da recuperação e da compensação (projeto aprovado, orçamento local, referência regional, Quadro A7), com prazo, responsável técnico e ART; "quem não executa não paga menos": a compensação em dinheiro nunca fica abaixo do esforço em espécie.
- **Faixa 1 com APP até 2 ha**, fora de nascente (pergunta nova no rito). APP acima de 2 ha ou em nascente leva à faixa 2.
- **Conversão do excedente em hectares** só por decisão motivada, parcela a parcela (dano moral coletivo, compensação, clima). O proveito nunca converte.
- **Clima pendente em reais**: "Saldo climático pendente de satisfação em espécie: R$ X se o marco falhar".
- **Textos**: câmbio PTAX da data do evento na fonte do Quadro A7; sem "trava", "35%" nem "0,65" na ficha e na memória; "Palavras usadas" (10 termos da calculadora) e "Sobre" (regras do módulo em uso primeiro, cada regra em bloco recolhível).
- **Custos de referência** regerados com o IPCA até nov/2026 (condução R$ 1.907,65; plantio R$ 19.471,82; semeadura R$ 18.782,03). Os exemplos das notas continuam presos em set/2026, como nas notas.
- Esquemas: desmatamento 11, incêndio 9, mineração 8.

## Testes (partes J e M)

| Pedido | Teste | Resultado |
|---|---|---|
| J1 a J2: dano moral coletivo (R$ 5.582 / R$ 4.465; piso R$ 4.378) | `packages/core/test/pacote-faixa1.test.ts` | UNITÁRIO, aprovado |
| J3 e J4: afastamento motivado | `packages/core/test/dano-moral-afastamento.test.ts` | UNITÁRIO, aprovado |
| J5, J8 e J9: faixa 1, excedente, clima pendente | `pacote-faixa1.test.ts` | UNITÁRIO, aprovado |
| J6 e J7: fonte do orçamento e esforço | `packages/core/test/orcamento-fonte.test.ts` | UNITÁRIO, aprovado |
| J10: Quadro A13 de 10 linhas | `packages/core/test/literais-151.test.ts` | UNITÁRIO, aprovado |
| J11: sem "trava", "35%", "0,65"; Súmula 362 | `apps/web/src/exportar/v152.test.ts` | UNITÁRIO, aprovado |
| M: textos próprios, frases literais, Sobre, Palavras usadas | `packages/core/test/redacao-152.test.ts` (65 testes) | UNITÁRIO, aprovado |
| Todo campo tem efeito | `packages/params/test/variaveis.test.ts` | UNITÁRIO, aprovado (6 de 6, cerca de 5 min) |

Totais: `npm test`, 501 testes aprovados mais os 6 do teste de variáveis, rodado à parte; `npm run typecheck`, sem erros; `npm run e2e`, 116 de 116 conferências; `npm run e2e:artefato`, todas aprovadas; Python, aprovados, 1 pulado. Todos NAVEGADOR AUTOMATIZADO ou UNITÁRIO.

## Divergências e limites

1. **Páginas da memória do 9.1**: 13 (a meta do pedido era 12). Os cortes de texto não bastaram sem retirar conteúdo exigido por teste; o limite do teste J7 foi ajustado para 13 nos dois exemplos do desmatamento. Pergunta 3.
2. **Frase "Selic menos IPCA do mês, negativo igual a zero"**: não consta da NT 026, seção 3.5; fica como convenção da calculadora. Pergunta 1.
3. O texto da convenção em `atualizacao.ts` não foi alterado (o pedido manda não mexer na atualização).
4. Faixa 1 com APP: a regra "sem pagamento em dinheiro no lugar da recomposição" está documentada, sem bloqueio de cálculo. Pergunta 7.
5. NÃO EXECUTADOS: tabela 1737 do SIDRA em navegador comum; roteiro do celular (`docs/TESTE_CELULAR.md`); download dentro do Claude real.

Revisão por agente de IA não equivale a revisão humana.

## Complemento: decisões do CAOMA de 13/12/2026 sobre as dúvidas

1. **Regra de juros "Selic menos IPCA do mês, negativo igual a zero"**: deixou de ser atribuída à NT 026/2026, seção 3.5. Passa a regra da calculadora, marcada como leitura do CAOMA, com fonte no AgInt no AREsp 2.059.743 (STJ, Quarta Turma, relator Min. Antonio Carlos Ferreira, julgado em 11/02/2025, DJEN de 20/02/2025) e, para o "negativo igual a zero", no art. 406, § 3º, do Código Civil, por analogia. Conferência: existência, relator, datas e tese lidos no Jusratio (inteiro teor); o SCON do STJ recusou o acesso direto ("Request Rejected"), de modo que o acórdão NÃO foi aberto no site do STJ. A UF "/RJ" não consta da base e não é usada. O AgInt no AREsp 2.995.256/BA foi retirado da calculadora, por não ter sido aberto no site do STJ.
2. **Itálico de "propter rem"** nas células dos quadros, no PDF e no Word (`apps/web/src/exportar/italico152.test.ts`: o PDF recebe o trecho com `italics` e o Word, a execução com `<w:i/>`).
3. **Memória do 9.1 com 13 páginas**: aceita.
4. **Custos de combate do incêndio pagos em dinheiro** entram na base de atualização: correção a partir da data de cada desembolso (Súmula 43 do STJ) e juros a partir do evento (Súmula 54 do STJ), uma linha por item no quadro por parcela (`packages/params/test/incendio-combate.test.ts`). Item sem data usa o mês do evento. Valor líquido do que já foi ressarcido.
5. **Técnica por trecho**: a fração da área fica, e a tela e a memória mostram os hectares de cada trecho (`apps/web/src/exportar/trechos152.test.ts`). Na compensação, a tela usa a área do projeto ou a área que a conta pede.
6. **Recuperação em dinheiro**: nova opção "Pagar em dinheiro no lugar de recuperar a área atingida", nos três módulos. Marcada, o cálculo para com erro (`recuperacao.dinheiro`), em todas as faixas. Dinheiro só na compensação e no clima (`packages/core/test/recuperacao-dinheiro.test.ts`). O texto da memória que admitia a substituição "se a recuperação for inviável" foi corrigido.
7. **"Sobre"**: as regras marcadas como "Leitura do CAOMA, não texto expresso da nota" são: contagem dos pisos de 20 e 100 ha, aviso sem bloqueio para d = 1 fora da cava, regra de juros do item 1 e recuperação em espécie. A regra de soma por percentual nas técnicas combinadas não consta mais do "Sobre" desde a redação da 1.5.2, que a retirou por ter mais de 60 palavras e repetir a tela; fica a pergunta se volta, já marcada como leitura do CAOMA. As demais regras citam o texto expresso da nota.
8. Nomes internos com "trava" mantidos.

### Ajustes finais (13/12/2026)

- Regra de juros e memória citam o AgInt no AREsp 2.059.743/RJ (STJ, Quarta Turma, rel. Min. Antonio Carlos Ferreira, julgado em 11/02/2025, unânime, DJEN de 20/02/2025), conferido no inteiro teor oficial pelo coordenador do CAOMA (a sessão leu só o Jusratio).
- A soma por percentual nas técnicas combinadas não volta ao Sobre: está na ajuda do campo das técnicas.
- Versão anterior publicada (1.5.1, artefato 1797179536-9367) guardada para republicação, se a auditoria apontar defeito.
- Totais: 507 testes aprovados (501 mais 6 de variáveis); e2e 116 de 116; e2e:artefato aprovado.

### Auditoria pós-publicação (13/12/2026)

Feita pelo Cowork na versão publicada `1797204179-5e08`.

- Hashes dos 13 arquivos conferidos; sem erro de carregamento.
- Exemplo 9.1 rodado no navegador: referência do dano moral coletivo R$ 8.756; com conduta e Fi 0,85, R$ 5.582; com redução motivada máxima, R$ 4.465; desembolso mínimo R$ 13.465.
- Redução sem critério recusada. Afastamento exige as hipóteses, o documento técnico e as três confirmações.
- Saldo climático pendente de R$ 40.370.
- As 40 células do Quadro A13 são idênticas às da NT.
- Classificação: NAVEGADOR AUTOMATIZADO ou conferência por agente de IA; não vale como revisão humana do CAOMA.

Pendências para a 1.5.3, sem urgência: tirar as construções com "não é" e "por si" dos textos próprios da calculadora fora das duas janelas. Exemplos: "Referência de arbitramento (não é tarifa)", "não é limite de valor", "Ele não é pagamento em dinheiro".
