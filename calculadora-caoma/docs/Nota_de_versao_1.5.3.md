# Nota de versão 1.5.3 (14/12/2026)

Calculadora CAOMA de Dano Ambiental. Protótipo funcional verificado por testes automáticos. Nada foi conferido pelo CAOMA.

## O que mudou
1. Faixa do topo: "Os números dependem dos dados do caso e não substituem o parecer técnico."
2. Rodapé dos documentos: "Documento de apoio gerado pela Calculadora CAOMA de Dano Ambiental, versão 1.5.3."
3. "Quadro de teste" virou "Quadro de sensibilidade"; ajustados os dois textos associados.
4. Textos próprios reescritos sem "não é" e "por si". Transcrições das notas ficaram como estão.
5. Sobre: "Versão das notas: 14/12/2026."
6. Data-base padrão pela data do aparelho; pendência "Falta" quando passa do fim das séries; memória e ficha dizem até quando a pecúnia foi atualizada.
7. PTAX obrigatória quando o evento passa do fim da série, com a mensagem e o botão do Banco Central.
8. Valor informado à mão registra fonte, data da consulta e "informado pelo técnico".
9. Ajuda do campo de câmbio e do bloco de correção e juros nos três módulos, no sentido do que as notas dizem.
10. `npm run atualizar-series` (rotina mensal).

## O que não mudou
Fórmulas, números das notas, Quadro A13 e regra de juros.

## Verificação
- Quadro A13: 40 de 40 células idênticas à NT 026 de 14/12/2026 (comparação programada).
- Exemplo 9.1: R$ 8.756, R$ 5.582, R$ 4.465, R$ 13.465 e saldo climático pendente de R$ 40.370 (UNITÁRIO).
- Testes novos: `series-153`, `diferenca-series`, `sem-marca-de-teste`.

## Não executado
- Atualização real das séries (rede bloqueada nesta sessão).
- Botão "Buscar séries mais recentes": não implementado, porque o artefato publicado não pode consultar outros endereços.
- Uso dentro do Claude, leitor de tela, celular real.
