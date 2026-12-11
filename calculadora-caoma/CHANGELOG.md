# Histórico de mudanças

O formato segue a ideia do "Keep a Changelog". As versões do aplicativo, do esquema do arquivo e das tabelas são independentes.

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
