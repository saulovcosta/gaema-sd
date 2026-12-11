# Histórico de mudanças

O formato segue a ideia do "Keep a Changelog". As versões do aplicativo, do esquema do arquivo e das tabelas são independentes.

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
