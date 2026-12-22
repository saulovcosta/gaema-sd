# Nota de versão 1.5.13 (22/12/2026)

Versão de apresentação. Nenhuma conta, tabela, esquema de arquivo ou texto de documento mudou em relação à 1.5.12.

## O que mudou em cada página

| Página | Antes | Agora |
| --- | --- | --- |
| Início | Casos guardados depois de exemplos e do órgão | Começar, casos guardados, exemplos em duas colunas e órgão |
| Enquadrar | A faixa sumia ao rolar; o campo de fonte ocupava cada pergunta | A faixa acompanha a rolagem no computador; a fonte fica resumida em uma linha e abre a pedido |
| Dados do caso | Um campo por linha | Datas e números lado a lado, com as entradas alinhadas |
| Proposta | Vãos na coluna da esquerda; nome do documento repetido em cada botão | Blocos seguidos; lista de documentos com botões PDF e Word; "Baixar documentos" na barra do celular |
| Ver o cálculo e ajustar | Sinais de abrir diferentes; grupos dentro de grupos com duas molduras | Um só sinal de abrir, com 44 px de altura; uma só moldura |
| Palavras usadas e Sobre | "Fechar" só no fim do texto | Título e "Fechar" sempre à vista |
| Cabeçalho | "Voltar" e "Avançar" com o mesmo nome dos botões da etapa | "Tela anterior" e "Tela seguinte"; uma linha no celular |

"Usar padrões das notas" responde junto do botão. Valores em reais não se separam do "R$" na proposta.

## Acessibilidade

- Contraste do aviso de cálculo incompleto sobre fundo claro corrigido.
- Botão desabilitado com texto legível.
- Rolagem lateral corrigida em "Quanto se perdeu", "Recuperar e compensar" e "Rito e atribuição", em telas de 320 a 360 px.
- Interrogação que só respondia ao mouse retirada; o mesmo texto já aparece abaixo do campo.

## Verificação

| Verificação | Classe | Resultado |
| --- | --- | --- |
| Fórmulas, travas, esquema, tabelas e documentos | UNITÁRIO | 758 aprovados |
| Todas as variáveis do caso produzem efeito | UNITÁRIO | 31 aprovados |
| Tipos | UNITÁRIO | sem erros |
| Fluxo completo, com axe-core (`npm run e2e`) | NAVEGADOR AUTOMATIZADO | 123 de 123 |
| Cliques (`npm run e2e:cliques`), no Chromium | NAVEGADOR AUTOMATIZADO | 40 de 40 |
| Peças em seis larguras (`npm run e2e:pecas`) | NAVEGADOR AUTOMATIZADO | 88 de 88 |
| Versão de artefato fora do Claude (`npm run e2e:artefato`) | NAVEGADOR AUTOMATIZADO | aprovada |
| Varredura dos sete casos (`npm run e2e:varredura`) | NAVEGADOR AUTOMATIZADO | 4.443 de 4.443 |
| Contraste calculado, nomes, ordem dos títulos, foco por teclado e rolagem lateral, em todos os passos de três casos simulados e larguras de 320 a 1280 px | NAVEGADOR AUTOMATIZADO | nenhum achado depois das correções |

O teste de todas as variáveis passou do limite de 120 s em duas rodadas (131 s e 135 s), sem apontar erro de cálculo. Foi dividido em quatro arquivos e em uma verificação por situação, com a mesma cobertura e o mesmo limite, e passou.

A varredura de um caso falhou uma vez com a máquina carregada: o teste lia a tela antes de ela carregar. O teste passou a esperar o título, e o caso foi aprovado em quatro rodadas seguidas.

NÃO EXECUTADO: Firefox e WebKit; aparelho celular real; leitor de tela; pessoas usuárias; uso dentro do Claude; conferência pelo CAOMA. Os testes automáticos não atestam conformidade com a WCAG.
