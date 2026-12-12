# Nota de versão 1.5.0 (12/12/2026)

Calculadora CAOMA de Dano Ambiental, versão 1.5.0, conforme as NT 026, 027 e 028/2026 nas revisões de 12/12/2026. As notas prevalecem sobre o pedido; as divergências estão no fim.

## O que muda

- **Memória e ficha.** A memória traz entradas, fontes, fórmulas, o valor integral de cada parcela, as formas de cumprir, os hectares, o saldo garantido, a garantia e a conciliação, com os totais sem o dano moral coletivo; o dano moral coletivo aparece como valor arbitrado, com a motivação, ou "a arbitrar pelo órgão de execução". Tudo o que é margem de negociação (referência do dano moral coletivo com Fi, conduta, trava e piso; limite de viabilidade, R1 e R2; Quadro A12; acordo × ação civil pública; outras referências; configuração mais onerosa; contabilidade não adotada; arrendamento; sensibilidade) foi para a ficha, que sai como CONFIDENCIAL, com o aviso da Lei nº 12.527/2011, art. 7º, § 3º, e o Quadro A13 da NT 026 transcrito. Varredura automática no Word e no PDF dos seis exemplos: nenhum dos termos trava, piso, Fi, componentes de conduta, R1, R2, limite de viabilidade, margem, desconto.
- **Totais em duas linhas** (sem e com o dano moral coletivo), iguais na síntese, na linguagem simples, nas três formas, no pacote e na ficha (teste `coerencia-totais.test.ts`).
- **Câmbio, correção e juros.** Séries embutidas (`packages/params/tabelas/series.json`): PTAX de venda diária (SGS 1), IPCA (SIDRA 1737), taxa legal (SGS 29543) e Selic (SGS 4390), desde jan/2008, extraídas em 12/12/2026. Câmbio da data do evento (último dia útil anterior, sem cotação no dia); IPCA do mês do câmbio à data-base; juros simples pela taxa legal sobre o valor corrigido, do evento ao fim do mês da data-base; antes de ago/2024, Selic menos IPCA, com piso zero. Correção e juros em linhas separadas, fora dos totais. Data-base padrão: nov/2026.
- **Incêndio × supressão.** Supressão da mesma área e formação calculada em segundo plano; se o incêndio passar dela por hectare, a memória do incêndio traz o alerta "Rever severidade, perda que não volta e estoque (NT 027/2026, seção 1)". No exemplo da NT 027: R$ 771/ha contra R$ 6.617/ha.
- **Campos.** Inventário dos 402 campos em `docs/Inventario_campos_calculadora-caoma.md`. "Fonte e prova" por passo, com lista; pergunta sobre outras supressões no imóvel (a soma é da calculadora); regime "área de preservação permanente e reserva legal"; índices manuais, pesos, demais gases e unidade de M recolhidos; sem campo de variação de teste.
- **Tela.** Linha de 70 caracteres, títulos mais claros, quadros com cabeçalho fixo e algarismos tabulares. No celular: Voltar e Avançar numa barra fixa, com 44 px e margem segura; passo 1 em três partes; explicações em "Saiba mais"; resultado abrindo com o resumo e os totais; sem hifenização; texto à esquerda abaixo de 600 px; topo que não empurra a página ao carregar a fonte.
- **Documentos.** Palavra composta com hífen não se parte no PDF; o Encerramento nunca fica sozinho na última página; quadros mais compactos. Páginas: 9.1 de 17 para 14; NT 027, 9; NT 028, de 11 para 10.

## Divergências entre o pedido e as notas

1. Câmbio no incêndio e na mineração: as NT 027 e 028 falam em câmbio "da data-base que a memória declarar"; a calculadora declara como essa data a do evento, como sugere a NT 026, seção 3.5.
2. Alerta de coerência do incêndio: o pedido o punha na ficha; a NT 027, seção 1, diz que "a memória revê as premissas", e o incêndio não tem ficha. O alerta vai à memória do incêndio.
3. Juros antes de ago/2024: o pedido manda Selic menos IPCA do mês; a taxa legal oficial deduz o IPCA-15 do mês anterior (Resolução CMN nº 5.171/2024, art. 2º). Registrado nas regras de aplicação.
4. Correção dos custos: os custos da Portaria seguem a data-base da tabela (set/2026); a data-base das séries vale para a parcela climática.

## Pendências

- Páginas: 9.1 com 14 (meta 12) e NT 028 com 10 (meta 9). O que resta é conteúdo exigido (fórmula, conta, entradas e fonte de cada número). Opções: tirar a linha "Fonte:" de cada quadro, ou levar a linguagem simples para documento à parte.
- Nome das séries 29541, 29542 e 29543 no portal do Banco Central: não aberto; identificação por conferência da fórmula.
- Uso dentro do Claude e download: NÃO EXECUTADO. Aparelho real (toque, teclado, margem segura): NÃO EXECUTADO.
