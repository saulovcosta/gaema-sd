# Calculadora CAOMA de Dano Ambiental

Aplicativo de apoio ao cálculo do dano ambiental conforme a **Nota Técnica CAOMA sobre quantificação do dano ambiental, versão 8.2** (MPTO). Funciona no navegador, pode ser instalado e trabalha sem internet. Os dados ficam só no aparelho.

A calculadora faz as contas e mostra de onde vem cada número. Ela não substitui o parecer técnico: as respostas vêm do diagnóstico, salvo as que dependem de escolha jurídica do órgão de execução.

## 1. Nível de pronto

**Protótipo funcional, verificado por testes automáticos.** Ainda não foi conferido pelo CAOMA nem usado em caso real.

| Verificação | Classe | Resultado |
|---|---|---|
| Fórmulas, travas, esquema, tabelas, documentos e exportação (`npm test`) | UNITÁRIO | 112 testes aprovados |
| Tipos (`npm run typecheck`) | UNITÁRIO | sem erros |
| Fluxo completo no Chromium, com números, PDF, DOCX, JSON, uso sem internet, teclado, celular a 390 px e axe-core (`npm run e2e`) | NAVEGADOR AUTOMATIZADO | 70 de 70 conferências aprovadas |
| Criação do projeto Android (Capacitor) e do projeto de computador (Tauri) pelos scripts | UNITÁRIO (só a criação dos projetos) | executada |
| Compilação e uso do aplicativo de celular e do aplicativo de computador | NÃO EXECUTADO | exige Android Studio, Xcode ou as bibliotecas do Tauri |
| Leitor de tela e teste com pessoas usuárias | NÃO EXECUTADO | |
| Navegadores além do Chromium e celular físico | NÃO EXECUTADO | |
| Conferência dos números e dos textos pelo CAOMA | NÃO EXECUTADO | |

O axe-core cobre só as regras automáticas de acessibilidade. Não se declara conformidade com a WCAG.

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

Para só abrir a calculadora, sem os comandos acima, há um script que instala, gera e serve em `http://127.0.0.1:4173/`:

```bash
scripts/abrir.sh
```

Capturas de tela em [`docs/telas/`](docs/telas/): resultado, origem de um número e tela no celular.

- `npm run dev` abre a calculadora em `http://localhost:5173`.
- `npm run build` gera a versão de distribuição em `apps/web/dist` (arquivos estáticos; basta hospedá-los em qualquer servidor com HTTPS para que o navegador ofereça a instalação).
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

| Nº | Conta | Função | Nota Técnica v8.2 |
|---|---|---|---|
| 1 | Perda passada = A × d × (t1 − t0); perda futura = A × (d + r)/2 × tR | `perdaPassada`, `perdaPassadaPorIntervalos`, `perdaFutura` | Seção 5.3; Anexo V, letras "c" e "e" |
| 2 | Fator simples = [td + (1 + r)/2 × tR] ÷ [g × tp/2 + g × (30 − tp)], mais r ÷ g | `fatorSimples` | Seções 5.3 e 5.6; Quadros A5 e A10 |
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

| Parte | Onde está | Nota Técnica v8.2 |
|---|---|---|
| Travas de não duplicidade | `calculo.ts` (códigos `trava.*`) | Seção 7.1, Quadro 2 |
| Comparação com o valor da terra | `calculo.ts` (`terra.aviso`) | Seção 7.2 |
| Multa: só registro | `calculo.ts` (`multa.registro`) | Seção 7.4 |
| Três cenários e configuração mais onerosa | `calculo.ts` | Seção 9.1; Quadro A4 (propostas C e A) |
| Memória de cálculo | `documentos.ts`, `gerarMemoria` | Anexo I, Quadro A1 |
| Ficha de negociação | `documentos.ts`, `gerarFicha` | Anexo III, Quadro A2 |
| Cláusulas | `documentos.ts`, `gerarClausulas` | Anexo IV (texto literal, com os números do caso) |
| Perguntas dos passos | `apps/web/src/passos.tsx` | Anexo V |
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

`packages/core/test/nota-8.2.test.ts` reproduz os valores do exemplo de 10 ha (seções 9.1 a 9.3 e Quadros A4, A10 e A11), com tolerância de 0,01 nos fatores e de R$ 1 nos valores. Todos passaram na primeira execução, sem ajuste de constante: 112,5 ha-ano; fatores 0,67 e 0,50; 1.468 tCO₂ e R$ 40.370; conta de carbono 660 + 1.321 = 1.981, excedente 513; saldo de 808 tCO₂ = R$ 22.220; cenários de R$ 37.500, R$ 59.720 e R$ 77.870; mais oneroso R$ 464.370; incêndio 235,5 tCO₂, 249,6 tCO₂e e R$ 6.865; marco 28,2 + 73,5 = 101,7, acréscimo 19,2; arquivo do esquema anterior com o mesmo resultado.

### Diferença encontrada no Quadro A5 (para o CAOMA conferir)

O teste do Quadro A5 recalcula os 24 valores do quadro. Vinte e três batem com o arredondamento da nota. Na célula **"1 ano entre o evento e o acordo, recuperação em 10 anos", contabilidade com desconto**, a fórmula dá **0,3449** (arredonda para 0,34) e a nota traz **0,35**. A diferença fica dentro da tolerância de 0,01 e nenhuma constante foi ajustada. Vale conferir se a nota arredondou para cima ou se usou convenção diferente nessa célula.

## 7. Escolhas de implementação (não estão na nota; conferir)

1. **Prazo fracionário na contabilidade com desconto.** A nota calcula com anos inteiros. Quando o prazo tem fração de ano, o pedaço que sobra é contado pelo ponto médio dele mesmo. Com prazos inteiros o resultado é igual ao do Quadro A10. A tela avisa (`desconto.fracao`).
2. **Déficit inicial diferente de 100% no fator simples.** A expressão da nota supõe supressão total. O código usa d × td + (d + r)/2 × tR, que se reduz à expressão da nota quando d = 1.
3. **Perda passada por intervalos.** Opcional, pela soma A × d × Δt da seção 5.3, para casos em que o déficit variou antes do acordo (como no incêndio da seção 9.3).
4. **Área do projeto informada menor que a calculada.** No exemplo, 5,0 ha informados contra 5,03 ha calculados: só aviso (`projeto.menor`), porque a nota apresenta a área com uma casa decimal.
5. **Crédito previsto da área recuperada.** É a fração do estoque original que a área deve recompor, multiplicada pela emissão (hipótese do Quadro A11). A fração é entrada do caso, com fonte.
6. **Crédito do projeto.** Além de permanente, o projeto precisa de regime de proteção informado (reserva legal, APP ou servidão averbada).
7. **Demais gases do incêndio (6%).** Ficam sempre em dinheiro; a rebrota não os abate (seção 9.3).
8. **Valor da terra.** A calculadora mostra a razão e o aviso da seção 7.2. Não há limiar numérico, porque a nota não fixa nenhum.
9. **Esquema 1 do arquivo.** Definido como o formato inicial, plano, com percentuais de 0 a 100. A migração para o esquema 2 está em `esquema.ts` e é testada.

## 8. Tabelas de triagem

Ficam em `packages/params/tabelas/`, versão `2026.12-nt8.2`:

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

## 9. Arquivo do caso

O caso é exportado em JSON com envelope `{ aplicativo, schemaVersion, caso }`. A versão atual do esquema é a 2. `importarCaso` (em `packages/core/src/esquema.ts`) lê versões anteriores, migra e avisa; recusa arquivo de versão mais nova que a do aplicativo.

Para criar uma versão 3: subir `VERSAO_ESQUEMA`, escrever `migrar2para3`, incluí-la em `MIGRACOES` e acrescentar um arquivo de exemplo da versão 2 nos testes.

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

## 11. Identidade visual

A interface usa a paleta e a tipografia Archivo do sistema visual "Argos Inteligência Ambiental" indicado no pedido. O símbolo do Argos e a marca do MPTO **não** foram usados: o ícone do aplicativo é próprio e provisório. A definição da marca cabe à instituição.

## 12. Pendências

- Conferência pelo CAOMA: números, textos da memória, da ficha e das cláusulas, e a diferença do Quadro A5.
- Data-base dos custos do Quadro A7.
- Leitor de tela, pessoas usuárias, outros navegadores e celular físico.
- Compilação e teste dos aplicativos de celular e de computador; identificador e assinatura institucionais.
- Salvamento dos arquivos exportados (PDF, DOCX e JSON) de dentro dos aplicativos empacotados: não testado; pode exigir plugin de arquivos no invólucro. No navegador e no aplicativo instalado pelo navegador, a exportação foi verificada.
- Hospedagem em endereço institucional com HTTPS.

Histórico de mudanças: [`CHANGELOG.md`](CHANGELOG.md).
