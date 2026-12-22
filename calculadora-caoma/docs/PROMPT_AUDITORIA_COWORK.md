# Pedido de auditoria independente: Calculadora CAOMA de Dano Ambiental, versão 0.3.0

Copie o texto abaixo, inteiro, para o Claude Cowork. Anexe os arquivos das três notas técnicas (NT 026/2026, NT 027/2026 e NT 028/2026), que não ficam no repositório.

---

Preciso de uma auditoria independente de um aplicativo feito por outra sessão do Claude. Sou Promotor de Justiça, não programo, e vou apresentar este aplicativo ao centro de apoio ambiental do Ministério Público. Minha credibilidade depende de que cada número, cada citação e cada afirmação sobre o que foi testado esteja certa. Quero que você procure o que está errado, e não que confirme o que o autor disse.

## O que é

A "Calculadora CAOMA de Dano Ambiental" calcula a reparação de dano à vegetação nativa segundo uma nota técnica (minuta) que vai em anexo. Ela pergunta área, datas, percentuais de perda, técnica de recuperação, compensação, carbono e proveito econômico, e devolve três cenários com obrigações de fazer e valores em dinheiro, além de memória de cálculo, ficha de negociação e cláusulas.

## Onde está cada parte

1. Código: repositório `saulovcosta/gaema-sd`, branch `claude/elegant-fermat-j0ysar`, pasta `calculadora-caoma/`. O resto do repositório é outro projeto e fica fora desta auditoria. Comece por `calculadora-caoma/README.md`, `CHANGELOG.md` e `docs/Matriz_conferencia_citacoes_calculadora-caoma.md`.
2. Node: dentro da pasta, `npm install` e depois `npm run verificar` (tipos, testes do núcleo, build e conferências em navegador). `npm run build:artefato` gera a versão publicada como artefato. Exige Node 20 ou mais novo; as conferências em navegador exigem Playwright com Chromium.
3. Artefato do Claude: https://claude.ai/artifact/3an5xFW9wFuDzgJ5EU12hT (privado; abra pela minha conta).
4. Nota técnica: o arquivo .docx anexado. É a fonte de verdade para fórmulas, quadros, exemplos e textos.

Se você não tiver terminal, leia o código e os testes e diga claramente que não executou nada. Se não conseguir abrir o repositório ou o artefato, pare e me diga o que falta, em vez de auditar por suposição.

## O que o autor afirma (trate como alegação a conferir)

- 137 testes do núcleo aprovados; 82 de 82 conferências em navegador; 18 de 18 na versão de artefato servida localmente.
- Os exemplos das seções 9.1 e 9.2 da NT 026/2026 e da seção 6 das NT 027 e 028/2026, e os Quadros A4, A5, A10 e A11, são reproduzidos sem ajuste de constante.
- Sete frases do vocabulário e as cláusulas do Anexo IV são literais da nota.
- O REsp 2.200.069/MT, as Recomendações CNJ nº 145/2023 e nº 156/2024, os parâmetros do Protocolo do CNJ e dois dispositivos da Constituição foram lidos em portal oficial.
- Toda variável da tela altera o resultado ou é só registro.
- Nada sai do aparelho: sem servidor, sem telemetria, sem recurso externo.
- O uso dentro do Claude (salvar PDF, DOCX e JSON, guardar casos, instalar como aplicativo) não foi testado.

## O que auditar

**1. Contas.** Refaça por conta própria, em planilha ou script seu, sem usar o código do aplicativo, os exemplos das seções 9.1 e 9.2 da NT 026 e da seção 6 das NT 027 e 028 e ao menos seis células do Quadro A5. Compare com o que o aplicativo mostra na tela e com o que os testes esperam. Confira em especial: a perda futura com espera até o início da recuperação (seção 5.3); o fator com desconto de 3% ao ano; a conta de carbono e o saldo; os três cenários; o incêndio com o acréscimo de 6%. Verifique se algum teste foi escrito para passar (tolerância larga demais, valor esperado copiado do próprio código).

**2. Fidelidade à nota.** Leia a nota inteira e procure o que o aplicativo faz diferente, o que omite e o que inventa. O aplicativo não pode ter redutor temporal do carbono, abatimento por conduta, fração do valor da terra, valores em salários mínimos nem multa abatendo a reparação. O README, seção 7, lista escolhas que não estão na nota; diga quais são aceitáveis e quais mudam resultado. A seção 12 lista o que o autor deixou sem tratar; diga se falta algo nessa lista.

**3. Textos literais e citações.** Compare por programa, e não por leitura, cada frase que o aplicativo apresenta como texto da nota (vocabulário em `packages/core/src/simples.ts`, cláusulas em `packages/core/src/documentos.ts`). Abra você mesmo, no portal oficial, cada precedente e cada norma citados em tela, documento gerado ou tabela de parâmetros, e confira número, relator, órgão, datas e o conteúdo atribuído. A matriz de citações do autor é ponto de partida, não prova. A Portaria Ibama nº 118/2022 ficou sem abrir: tente abrir e confira se os custos do Quadro A7 partem dela.

**4. Variáveis e entradas ruins.** Em cada campo, teste zero, valor enorme, negativo, vírgula e ponto, texto no lugar de número, datas invertidas e campo vazio. Diga onde o aplicativo aceita o que deveria recusar, recusa o que deveria aceitar, ou muda o resultado sem avisar.

**5. Uso por leigos.** Percorra todas as telas como um promotor sem formação técnica e depois como um produtor rural lendo o resultado. Aponte palavra que não se entende, número sem explicação, aviso que assusta sem orientar e passo em que a pessoa não sabe o que responder. Repita em tela de celular.

**6. Artefato dentro do Claude.** Abra o artefato, carregue um exemplo, salve PDF, DOCX e JSON, feche, reabra e veja se o caso continua lá, importe o JSON e tente instalar como aplicativo de computador. Esta é a parte que o autor não pôde testar.

**7. Repositório e documentação.** Confira se há dado real de pessoa, imóvel ou procedimento, segredo, cópia da nota ou marca do Ministério Público; se os números de testes escritos no README, no CHANGELOG e em `docs/ESTADO.md` batem com a execução; se alguma frase promete mais do que foi verificado; se as dependências têm vulnerabilidade conhecida (`npm audit`) e licença compatível.

## Regras

- Só auditoria. Não corrija, não faça commit, não publique e não altere o artefato.
- Use só os exemplos hipotéticos da nota. Nenhum dado real.
- Não envie a nota nem trechos dela a serviço de terceiros.
- Para cada verificação, diga o que você fez: executou, leu o código, abriu a fonte, ou não conseguiu verificar.
- Cada achado vem com a evidência: arquivo e linha, tela e passo para reproduzir, saída do comando ou endereço da fonte aberta.
- Não escreva que está aprovado ou pronto. Revisão feita por IA não vale como revisão humana.

## O que quero receber

Um relatório em português simples, com:

1. Os três problemas mais graves, em uma frase cada.
2. Tabela de achados: gravidade (crítico, relevante, menor), onde está, o que a nota ou a fonte diz, o que o aplicativo faz, evidência e correção sugerida.
3. Tabela das alegações do autor: confirmada, refutada ou não verificada, com o motivo.
4. Tabela de citações: como citada, o que consta da fonte oficial, endereço aberto e resultado.
5. O que você não conseguiu verificar e o que eu preciso fazer para destravar.
6. As decisões que cabem a mim ou ao centro de apoio, separadas das correções técnicas.
