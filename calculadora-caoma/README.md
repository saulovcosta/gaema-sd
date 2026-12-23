# Calculadora CAOMA de Dano Ambiental

Aplicativo de apoio ao cálculo do dano ambiental conforme três notas técnicas do CAOMA (MPTO), uma por módulo:

| Módulo | Nota | O que calcula |
|---|---|---|
| Desmatamento ilegal | NT 026/2026 | Recomposição no local, restauração adicional (compensação do tempo de perda), dano residual, dano climático, proveito, dano moral coletivo, conta de carbono e revisão nos marcos |
| Incêndio florestal | NT 027/2026 | Perda interina por estrato, dano residual, emissão pela equação de incêndio, custos de combate, proveito, dano moral coletivo |
| Mineração ilegal | NT 028/2026 | Plano de recuperação, perda interina por componente e atributo, dano residual, dano hídrico (ficha), contaminação (perícia), emissão da vegetação suprimida, proveito e restituição à União, dano moral coletivo |

Funciona no navegador, pode ser instalado e trabalha sem internet. Os dados ficam só no aparelho. Nos três módulos, a faixa do rito e a atribuição sugerida aparecem separadas, cada uma com a regra e a fonte, e a memória de cálculo sai junto com o resultado, com cada fórmula, conta, entrada e fonte.

A calculadora faz as contas e mostra de onde vem cada número. Ela não substitui o parecer técnico: as respostas vêm do diagnóstico e seguem os critérios técnicos de cada nota.

## 1. Nível de pronto

**Protótipo funcional, verificado por testes automáticos.** Ainda não foi conferido pelo CAOMA nem usado em caso real.

| Verificação | Classe | Resultado |
|---|---|---|
| Fórmulas dos três módulos, travas, esquema, tabelas, documentos, exportação e teste de variáveis (`npm test`) | UNITÁRIO | 1.049 aprovados (versão 1.5.18) |
| Tipos (`npm run typecheck`) | UNITÁRIO | sem erros |
| Fluxo completo no Chromium, com números, PDF, DOCX, JSON, uso sem internet, teclado, celular a 390 px e axe-core (`npm run e2e`) | NAVEGADOR AUTOMATIZADO | 124 de 124 conferências aprovadas (versão 1.5.18) |
| Peças com entrada incoerente e sete larguras de tela, nos três módulos (`npm run e2e:pecas`) | NAVEGADOR AUTOMATIZADO | 93 de 93 conferências aprovadas (versão 1.5.18) |
| Abertura do arquivo de caso, cálculo incompleto na tela, incêndio sem nexo, exemplos e regras das notas revistas, com sete larguras e axe-core (`npm run e2e:arquivo`) | NAVEGADOR AUTOMATIZADO | 239 de 239 conferências aprovadas (versão 1.5.18) |
| Versão para página de artefato do Claude (`npm run build:artefato`), aberta FORA do Claude por servidor local (`npm run e2e:artefato`): Word, PDF e caso baixados pelo navegador; canal do Claude simulado (aceito e recusado); botões Tela anterior e Tela seguinte; seis tamanhos de tela, na vertical e na horizontal | NAVEGADOR AUTOMATIZADO | 30 de 30 conferências aprovadas |
| Uso da página de artefato dentro do Claude: salvar PDF, DOCX e JSON, guardar casos, instalar como aplicativo de computador | NÃO EXECUTADO | só o dono do artefato pode testar |
| Citações (nota, precedente, normas e parâmetros): [`docs/Matriz_conferencia_citacoes_calculadora-caoma.md`](docs/Matriz_conferencia_citacoes_calculadora-caoma.md) | comparação por programa e leitura em portal oficial | 109 itens, nenhum divergente; pendências listadas na matriz |
| Mapa dos critérios técnicos das três notas na calculadora: [`docs/Mapa_criterios_tecnicos_calculadora-caoma.docx`](docs/Mapa_criterios_tecnicos_calculadora-caoma.docx) | extração e cruzamento por agentes de IA, trechos conferidos por programa; amostra de 6 itens conferida (1 corrigido) | 685 critérios: 163 variáveis, 301 regras, 141 só texto, 80 faltas (versão 1.2.0) |
| Criação do projeto Android (Capacitor) e do projeto de computador (Tauri) pelos scripts | UNITÁRIO (só a criação dos projetos) | executada |
| Compilação e uso do aplicativo de celular e do aplicativo de computador | NÃO EXECUTADO | exige Android Studio, Xcode ou as bibliotecas do Tauri |
| Leitor de tela e teste com pessoas usuárias | NÃO EXECUTADO | |
| Navegadores além do Chromium e celular físico | NÃO EXECUTADO | |
| Conferência dos números e dos textos pelo CAOMA | NÃO EXECUTADO | |

O axe-core cobre só as regras automáticas de acessibilidade. Não se declara conformidade com a WCAG.

A versão 0.2.0 passou por duas leituras críticas feitas por agentes de IA (fidelidade à nota e uso por leigos). Elas não valem como revisão humana nem como revisão de terceiros. O que foi corrigido está no [`CHANGELOG.md`](CHANGELOG.md); o que ficou em aberto está na seção 12.

### Valores de teste reproduzidos (sem ajuste de constante)

| Módulo | Valores da nota | Teste |
|---|---|---|
| Desmatamento (NT 026/2026) | Os da versão anterior: 112,5 ha-ano; fatores 0,67 e 0,50; R$ 40.370; cenários de R$ 37.500, R$ 59.720 e R$ 77.870; marco 101,7 ha-ano; e os novos: referência de arbitramento de R$ 8.756, R$ 6.567 e R$ 5.691; R1 entre 0,15 e 0,85 | `exemplos-das-notas.test.ts`, `nt026-complementos.test.ts` |
| Incêndio (NT 027/2026) | perda ponderada de 9,53 ha-ano; 0,388 ha; compensação de R$ 736; 249,6 tCO₂e; R$ 6.865 (câmbio de R$ 5,50); subtotal de R$ 7.601; com r = 0,2: 3,26 ha e R$ 13.061. Sem proteção permanente: 0,444 ha e 2,81 ha | `nt027-incendio.test.ts`, `bateria.test.ts` |
| Mineração (NT 028/2026) | perda ponderada de 36,02 ha-ano, com o residual; 1,465 ha; 293,6 tCO₂; R$ 8.074 (C = 40); subtotal de R$ 70.854, ou R$ 96.449 com plantio (a nota traz R$ 96.450, pela soma de parcelas arredondadas). Sem proteção permanente: 2,148 ha | `nt028-mineracao.test.ts`, `bateria.test.ts` |

### Formatação dos documentos gerados

Word e PDF seguem o padrão das notas técnicas do CAOMA: Times New Roman 12 (no PDF, Liberation Serif, de métricas iguais, licença SIL OFL 1.1), texto justificado com recuo de 1,25 cm, entrelinha 1,15, margens de 3 cm (superior e esquerda) e 2 cm (inferior e direita), títulos numerados em negrito, quadros numerados com cabeçalho cinza, bordas pretas e "Fonte:" abaixo. Os documentos levam o cabeçalho e o endereço das notas técnicas do CAOMA (logotipo do Caoma e do Ministério Público do Estado do Tocantins), com uso autorizado pelo coordenador do CAOMA em 11/12/2026 (DEC-045). A tela da calculadora não usa a marca.

Regras de aplicação das notas (onde o texto pede escolha de leitura): [`docs/Regras_de_aplicacao_calculadora-caoma.md`](docs/Regras_de_aplicacao_calculadora-caoma.md), também na página "Sobre a calculadora".

## 2. Como usar

Requisitos: Node.js 20 ou mais novo.

```bash
npm install
```

```bash
npm test
```

```bash
npm run dev
```

```bash
npm run build
```

```bash
npm run e2e
```

```bash
npm run build:artefato
```

```bash
npm run e2e:artefato
```

Para só abrir a calculadora, sem os comandos acima, há um script que instala, gera e serve em `http://127.0.0.1:4173/`:

```bash
scripts/abrir.sh
```

Capturas de tela em [`docs/telas/`](docs/telas/): início com os três módulos, resultado do desmatamento, do incêndio e da mineração, compensação, origem de um número (captura da versão 0.1.0) e resultado no celular.

- `npm run dev` abre a calculadora em `http://localhost:5173`.
- `npm run build` gera a versão de distribuição em `apps/web/dist` (arquivos estáticos; basta hospedá-los em qualquer servidor com HTTPS para que o navegador ofereça a instalação).
- `npm run build:artefato` gera em `apps/web/dist-artefato` a versão para publicar como página de artefato do Claude: sem service worker, sem troca de endereço, e com o salvamento de arquivos pelo recurso do próprio Claude. As contas e as telas são as mesmas.
- `npm run e2e` precisa do Playwright e do Chromium instalados na máquina; sem eles, a verificação fica NÃO EXECUTADA.
- `npm run verificar` roda tudo em sequência.

## 3. Arquitetura

```
calculadora-caoma/
  packages/core     TypeScript puro: fórmulas, travas, textos da memória, esquema do arquivo.
                    Sem interface, sem rede, sem relógio (as datas entram como parâmetro).
                    É o único lugar onde existe conta.
  packages/params   Tabelas de triagem em JSON, versionadas, com fonte e data-base.
  apps/web          React + Vite. PWA (manifesto e service worker). Só chama o núcleo.
  apps/mobile       Invólucro Capacitor (celular). Sem lógica própria. Scripts e README.
  apps/desktop      Invólucro Tauri (computador). Sem lógica própria. Scripts e README.
```

Regras que o código segue:

- A interface não faz conta: nem a de percentual (10% vira 0,10 no núcleo, em `entrada.ts`).
- Cada número devolvido pelo núcleo carrega fórmula, conta com as entradas, fonte, data-base, tabela e versão, e a seção da nota.
- Os documentos (memória, ficha e cláusulas) são montados no núcleo; a interface só os desenha na tela, em PDF e em DOCX.
- Sem login, sem servidor, sem telemetria, sem recurso externo. A verificação no navegador confere que nenhum pedido sai para outro endereço.
- O caso se identifica por número de procedimento e polígono. Nenhum campo pede dado pessoal.

## 4. Correspondência entre as fórmulas e a nota

Arquivo: `packages/core/src/formulas.ts` (constantes em `constantes.ts`).

| Nº | Conta | Função | NT 026/2026 (desmatamento) |
|---|---|---|---|
| 1 | Perda passada = A × d × (t1 − t0); perda futura = A × [d × D + (d − r) × tR/2 + r × tR], em que D é a espera até o início da recuperação (com D = 0, é A × (d + r)/2 × tR) | `perdaPassada`, `perdaPassadaPorIntervalos`, `perdaFutura` | Seção 5.3; Anexo V, letras "c" e "e" |
| 1 | Cenário de referência: a mesma perda com outra espera e outra duração, só para comparar (120 ha-ano e diferença de 31,5 no exemplo) | `comparacaoDeCenarios` | Seção 5.3, Quadro 4 |
| 2 | Fator simples = [td + (1 + r)/2 × tR] ÷ [g × tp/2 + g × (30 − tp)], mais r ÷ g. A nota não escreve essa expressão: ela foi deduzida da conta do Quadro A10 (11,25 ÷ 20,25) e reproduz os Quadros A5 e A10 | `fatorSimples` | Seções 5.3 e 5.6; Quadros A5 e A10 |
| 3 | Fator com desconto de 3% ao ano, data-base em t1, ponto médio de cada ano | `fatorComDesconto` | Seção 5.5; Quadros A5 e A10 |
| 4 | Conversão: projeto em área; custo do projeto; valor dos serviços só para conferência | `areaExigida`, `custoDoProjeto`, `valorDosServicos` | Seção 5.5 |
| 5 | Clima, supressão: A × C × 3,67 × preço × câmbio | `emissaoSupressao`, `valorClima` | Seção 5.7; seção 6.1 |
| 5 | Clima, incêndio: A × M × FC × FE × 10⁻³, com opção de mais 6% | `emissaoIncendio` | Seção 5.7; seção 6.2 |
| 6 | Conta de carbono: débito, créditos medidos, saldo, preço do saldo | `creditosPrevistos`, `fixadoAlemDaLinhaDeBase`, `saldoDaConta`, `precoDoSaldoNoMarco` | Seção 5.7; Quadro A11; cláusula "Conta de carbono" do Anexo IV |
| 6 | Simulação: toneladas-ano de defasagem (indicador opcional) | `simulacaoDefasagem` | Anexo III, texto após o Quadro A11 |
| 7 | Proveito = A × renda provada × anos | `proveitoEconomico` | Seção 5.8 |
| 7 | Dano moral coletivo: texto motivado, sem fórmula | campos do caso; `calculo.ts` exige a motivação | Seções 3.4 e 5.9 (critérios do REsp 2.200.069/MT) |
| 8 | Revisão no marco: saldo = perda observada + perda projetada − compensação já satisfeita | `revisaoNoMarco` | Seção 8.2; seção 9.2; cláusula "Revisão do saldo" do Anexo IV |

Outras correspondências:

| Parte | Onde está | NT 026/2026 |
|---|---|---|
| Travas de não duplicidade | `calculo.ts` (códigos `trava.*`) | Seção 7.1, Quadro 2 |
| Comparação com o valor da terra | `calculo.ts` (`terra.aviso`) | Seção 7.2 |
| Multa: só registro | `calculo.ts` (`multa.registro`) | Seção 7.4 |
| Três cenários e configuração mais onerosa | `calculo.ts` | Seção 9.1; Quadro A4 (propostas C e A) |
| Memória de cálculo | `documentos.ts`, `gerarMemoria` | Anexo I, Quadro A1 |
| Ficha de negociação | `documentos.ts`, `gerarFicha` | Anexo III, Quadro A2 |
| Cláusulas | `documentos.ts`, `gerarClausulas` | Anexo IV (texto literal, com os números do caso) |
| Perguntas dos passos | `apps/web/src/passos.tsx` | Anexo V (seis perguntas literais, duas junções de letras e uma redação própria; ver a matriz de citações) |
| Vocabulário e resumo em linguagem simples | `simples.ts` | Anexo V: sete frases literais, comparadas com a nota por programa fora do repositório (matriz de citações); um teste acusa alteração nelas. As demais explicações são da calculadora e aparecem com essa indicação |
| Desenho da perda ao longo do tempo | `trajetoria.ts` (pontos) e `apps/web/src/figura.tsx` (desenho) | Seção 5.3 |
| Tabelas de triagem | `packages/params/tabelas/*.json` | Quadros A5 e A7; seção 5.7 |

### O que a calculadora não tem, de propósito

Não existem no código: redutor temporal do carbono, fatores de abatimento por conduta e fração do valor da terra (VTN). Arquivo importado com campo desse tipo é lido, o campo é ignorado e a tela avisa.

## 5. Travas

| Trava | Efeito |
|---|---|
| Custo da recuperação executada não se soma à pecúnia | Aparece só em "obrigações de fazer" |
| Valor dos serviços (v) exclui a emissão | Sem a declaração, bloqueia |
| Carbono fora do dano residual quando a emissão foi cobrada | Bloqueia se o resíduo incluir carbono |
| A mesma tonelada não entra em duas parcelas nem em dois acordos | Sem a declaração de não comercialização, crédito zero |
| Multa não abate nem serve de teto | Só registro na memória |
| Valores em reais com data-base, nunca em salários mínimos | Exige data-base; avisa se a fonte citar salário mínimo |
| Comparação com o valor da terra | Só gera aviso de revisão de premissas |
| Material combustível em matéria seca | Bloqueia se o número estiver em carbono |
| Crédito do projeto exige permanência; crédito da área recuperada exige proteção permanente | Sem isso, crédito zero |
| Incêndio: crédito de rebrota só com medidas de prevenção e manejo | Sem isso, crédito zero |
| Projeção nunca conta como cumprimento | Só a medição no marco gera crédito aceito |

## 6. Testes obrigatórios

`packages/core/test/exemplos-das-notas.test.ts` reproduz os valores do exemplo de 10 ha (seções 9.1 e 9.2 da NT 026/2026; incêndio da NT 027/2026, seção 6; Quadros A4, A10 e A11), com tolerância de 0,01 nos fatores e de R$ 1 nos valores. Todos passaram na primeira execução, sem ajuste de constante: 112,5 ha-ano; fatores 0,67 e 0,50; 1.468 tCO₂ e R$ 40.370; conta de carbono 660 + 1.321 = 1.981, excedente 513; saldo de 808 tCO₂ = R$ 22.220; cenários de R$ 37.500, R$ 59.720 e R$ 77.870; mais oneroso R$ 464.370; incêndio 235,5 tCO₂, 249,6 tCO₂e e R$ 6.865; marco 28,2 + 73,5 = 101,7, acréscimo 19,2; arquivo do esquema anterior com o mesmo resultado.

### Quadro A5

O teste do Quadro A5 recalcula os 24 valores do quadro, e todos batem com o arredondamento da nota de 22/12/2026. A célula de 1 ano entre o evento e o acordo, com recuperação em 10 anos, traz 0,34 (a fórmula dá 0,3449).

## 7. Escolhas de implementação (não estão na nota; conferir)

1. **Prazo fracionário na contabilidade com desconto.** A nota calcula com anos inteiros. Quando o prazo tem fração de ano, o pedaço que sobra é contado pelo ponto médio dele mesmo. Com prazos inteiros o resultado é igual ao do Quadro A10. A tela avisa (`desconto.fracao`).
2. **Déficit inicial diferente de 100% no fator simples.** A expressão da nota supõe supressão total. O código usa d × td + (d + r)/2 × tR, que se reduz à expressão da nota quando d = 1.
3. **Perda passada por intervalos.** Opcional, pela soma A × d × Δt da seção 5.3, para casos em que o déficit variou antes do acordo (como no incêndio da NT 027/2026).
4. **Área do projeto.** Em branco, a calculadora usa a área que a conta pede (`areaProjeto.pelaConta`). Informada e menor que a da conta, gera aviso (`projeto.menor`) com o que falta; diferença só de arredondamento a uma casa (5,0 ha contra 5,03 ha, como no exemplo da nota) não gera aviso.
5. **Crédito previsto da área recuperada.** É a fração do estoque original que a área deve recompor, multiplicada pela emissão (hipótese do Quadro A11). A fração é entrada do caso, com fonte.
6. **Crédito do projeto.** Além de permanente, o projeto precisa de regime de proteção informado (reserva legal, APP ou servidão averbada).
7. **Demais gases do incêndio (6%).** Ficam sempre em dinheiro; a rebrota não os abate (NT 027/2026).
8. **Valor da terra.** A calculadora mostra a razão e o aviso da seção 7.2. Não há limiar numérico, porque a nota não fixa nenhum.
9. **Esquema 1 do arquivo.** Definido como o formato inicial, plano, com percentuais de 0 a 100. As migrações (1 para 2 e 2 para 3) estão em `esquema.ts` e são testadas.
10. **Fator 3,67.** O texto da nota e o Protocolo do CNJ usam 3,67, e o exemplo da seção 9.1 (1.468 tCO₂) fecha com ele. Os valores em tCO₂ por hectare do Quadro A7 (146,4; 99,0; 182,5; 360,3) só fecham com 44/12. A calculadora usa 3,67 e dá 146,5 no cerrado típico. Nenhuma constante foi ajustada; a diferença foi relatada para o CAOMA decidir.
11. **Déficit inicial igual a zero** é aceito (a perda fica zero e a tela informa). Antes era recusado.
12. **Compensação convertida em dinheiro:** não há projeto executado, então o crédito de carbono do projeto é zero.
13. **Triagem fora do alcance da nota:** incêndio e mata ciliar ou de galeria em modo de triagem geram aviso, porque a nota reserva a triagem a casos de pequena extensão, fora de áreas úmidas e de APP (seções 1 e 5.1).
14. **Fatores do fogo para formação florestal (0,32 e 1.580):** o Protocolo do CNJ os atribui à Amazônia e à Mata Atlântica; a nota só traz 0,73 e 1.613 para o Cerrado. A calculadora os sugere para cerradão e mata ciliar ou de galeria (AUTORAL); o usuário pode trocar.

15. **Módulos de incêndio e de mineração.** Compensação sem desconto: 20,25 ha-ano por hectare de projeto e resíduo ÷ 0,9 (seção 3.3 das duas notas). Três colunas de "formas de cumprir" são arranjo da calculadora para comparar, não estão nas notas.
16. **Faixa provisória.** Com circunstância "não apurado" capaz de mudar o enquadramento, a faixa aplicável é a mais exigente possível, e a menor fica registrada com a diligência que falta.
17. **Atribuição sugerida.** Calculada só pelos critérios objetivos dos quadros de atribuição das notas, separada da faixa. Os atos normativos (Resolução CPJ nº 003/2026; Portaria GAEMA nº 001/2026) não foram abertos: os critérios vêm das notas.
18. **Conflitos entre nota e especificação.** Ficam registrados na tela e em `packages/core/src/conflitos.ts`, com o tratamento adotado.

## 8. Tabelas de triagem

### Séries de câmbio, IPCA e taxa legal (`series.json`)

`packages/params/tabelas/series.json` traz a PTAX de venda diária (Banco Central, SGS 1), o IPCA (IBGE, SIDRA 1737), a taxa legal mensal (Banco Central, SGS 29543) e a Selic mensal (SGS 4390), desde janeiro de 2008, com a fonte e o "atualizado até" de cada uma. A cada versão, troque o arquivo rodando, com acesso à internet:

```bash
node scripts/atualizar-series.mjs AAAA-MM-DD
```

A data é a da extração. Depois rode `npm test`: os testes de `packages/params/test/atualizacao.test.ts` têm valores fixados (PTAX de 13/03/2020, IPCA de nov/2026) e precisam ser revistos quando a série mudar.


Ficam em `packages/params/tabelas/`, versão `2026.12-nt026-027-028`:

| Arquivo | Conteúdo | Origem |
|---|---|---|
| `custos-recuperacao.json` | Custo por hectare, por formação e técnica | Quadro A7 da nota |
| `estoques-carbono.json` | Estoque de carbono por fitofisionomia | Quadro A7 da nota |
| `preco-carbono.json` | Preço mínimo de referência (US$ 5,00) | Protocolo do CNJ, conforme a nota |
| `fatores-fogo.json` | Fatores de combustão e de emissão | Seção 5.7 da nota |
| `premissas-triagem.json` | Premissas do Quadro A5 | Quadro A5 da nota |

Para atualizar um número: editar o JSON, subir o campo `versao` e rodar `npm test`. O código de cálculo não muda.

Rótulos de proveniência:

- **PENDENTE:** a data-base dos custos do Quadro A7 não consta da nota. O campo está vazio e a tela avisa que ela deve ser confirmada antes do uso em peça.
- **Sem padrão:** câmbio e material combustível do incêndio. O usuário informa, com fonte.
- **AUTORAL:** a sugestão de formação (savânica ou florestal) ao escolher a fitofisionomia. É conveniência da tela; o usuário confirma.

`custos-referencia-2018.json` (incêndio e mineração): condução R$ 1.522/ha, plantio florestal R$ 8.095/ha e plantio savânico R$ 11.177/ha, do estudo de 2018 da TNC (Tabela 1, cenário de condições favoráveis), com o rótulo "valores de 2018, sem atualização". São editáveis, e o orçamento do caso prevalece.

## 9. Arquivo do caso

O caso é exportado em JSON com envelope `{ aplicativo, schemaVersion, caso }`. Versões atuais do esquema: desmatamento 7, incêndio 5 e mineração 5 (a 1.3.0 acrescentou a data-base do IPCA, a restauração ativa e a substância lavrada). Os casos de incêndio e de mineração têm esquema próprio, com o campo `modulo`. Caso de incêndio feito no desmatamento por versão anterior é convertido para o módulo de incêndio, com aviso. `importarCaso` (em `packages/core/src/esquema.ts`) lê versões anteriores, migra e avisa; recusa arquivo de versão mais nova que a do aplicativo.

Para criar uma versão 5: subir `VERSAO_ESQUEMA`, escrever `migrar4para5`, incluí-la em `MIGRACOES` e acrescentar um arquivo de exemplo da versão 4 nos testes.

## 10. Aplicativo de celular e de computador

Os dois são invólucros do mesmo `apps/web/dist`. Nenhum tem regra de cálculo. O passo a passo completo está em:

- Celular (Android e iPhone, com Capacitor): [`apps/mobile/README.md`](apps/mobile/README.md)
- Computador (Windows, macOS e Linux, com Tauri): [`apps/desktop/README.md`](apps/desktop/README.md)

Resumo:

```bash
npm install
npm run build
```

Celular (Android):

```bash
cd apps/mobile
npm install
npm run android:criar
npm run sincronizar
npm run android:abrir
```

Computador:

```bash
cd apps/desktop
npm install
npm run criar
npm run gerar
```

Sem empacotar nada, a calculadora já pode ser instalada pelo navegador (Chrome, Edge ou Safari) quando hospedada em HTTPS: o navegador oferece "Instalar aplicativo" ou "Adicionar à tela de início".

### Qual caminho usar

| Objetivo | Caminho | Estado |
|---|---|---|
| Mostrar e testar com colegas, sem instalar nada | Página de artefato do Claude (`npm run build:artefato`) | Publicada e privada ao dono; uso dentro do Claude NÃO EXECUTADO |
| Uso corrente em computador e celular, inclusive sem internet | Hospedar `apps/web/dist` em endereço com HTTPS e instalar pelo navegador | Verificado em navegador automatizado com servidor local; hospedagem NÃO EXECUTADA |
| Aplicativo com instalador próprio | `apps/desktop` (Tauri) e `apps/mobile` (Capacitor) | Só a criação dos projetos foi testada |

A página de artefato depende do Claude e de internet. O aplicativo instalado pelo navegador não depende de nenhum dos dois. Por isso o segundo caminho é o indicado para uso corrente.

## 11. Identidade visual

A interface usa a paleta e a tipografia Archivo do sistema visual "Argos Inteligência Ambiental" indicado no pedido. O símbolo do Argos e a marca do MPTO **não** foram usados: o ícone do aplicativo é próprio e provisório. A definição da marca cabe à instituição.

## 12. Pendências

- Conferência pelo CAOMA dos três módulos: números, textos das memórias, quesitos, minutas e cláusulas, e a diferença do Quadro A5. (O fator 3,67 diante do Quadro A7 foi resolvido pela NT 026/2026, que passou a usar 3,67.)
- Decisões pendentes registradas como conflito: soma da reserva legal com a supressão sem autorização nos limites de 20 e 100 ha; regra de agregação de atributos na mineração.
- Pendências de citação: ver a seção 6 da [matriz](docs/Matriz_conferencia_citacoes_calculadora-caoma.md) (Resolução CPJ nº 003/2026 e Portaria GAEMA nº 001/2026 não abertas; Portaria Ibama nº 118/2022 não aberta; redação vigente das leis no Planalto; MP 1.276/2024).
- Módulos de incêndio e de mineração: sem marcos de verificação nem revisão do saldo na tela (a memória registra que são fixados no termo); sem cenário de referência; sem perda passada por intervalos (fogos sucessivos pedem cálculo por intervalos, NT 027/2026, seção 3.3).
- Uso da página de artefato dentro do Claude (salvar arquivos, guardar casos, instalar como aplicativo): NÃO EXECUTADO.
- Apontamentos de fidelidade à nota ainda não tratados: condições da conta de carbono não conferidas uma a uma (método com parecer, garantia desde a assinatura, projeto adicional à reserva legal e às APPs); marcos M0 e M1, indicadores e faixa de tolerância da seção 8.2; no desmatamento, os cenários só saem com todas as parcelas preenchidas (nos módulos novos, a memória sai parcial, com o estado de cada parcela); sem campo para deduções da via penal ou administrativa nem para créditos já verificados; atributo medido não é registrado; déficit do evento e déficit na data do acordo no mesmo campo; regra do excedente da conta de carbono; rótulos fixos de "acordo" também no ajuizamento; proveito só como renda por hectare por ano; preço abaixo do mínimo gera só aviso; quesitos do Anexo II da NT 026/2026 não são gerados (os das NT 027 e 028/2026 são); aviso de subtotal mais curto que o da nota; fator total com projeto de 30 anos mostrado em uma só área.
- Apontamentos de uso por leigos ainda não tratados: títulos das colunas dos cenários; campos de fonte em uma só linha; campo de data em navegador sem português; foco ao remover um marco; textos longos de ajuda em alguns passos.
- Data-base dos custos do Quadro A7.
- Leitor de tela, pessoas usuárias, outros navegadores e celular físico.
- Compilação e teste dos aplicativos de celular e de computador; identificador e assinatura institucionais.
- Salvamento dos arquivos exportados (PDF, DOCX e JSON) de dentro dos aplicativos empacotados: não testado; pode exigir plugin de arquivos no invólucro. No navegador e no aplicativo instalado pelo navegador, a exportação foi verificada.
- Hospedagem em endereço institucional com HTTPS.

Histórico de mudanças: [`CHANGELOG.md`](CHANGELOG.md).
