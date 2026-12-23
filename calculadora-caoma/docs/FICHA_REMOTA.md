# Ficha remota: formato de importação da Calculadora CAOMA de Dano Ambiental

Versão 1.5.15. Documento de apoio interno.

## Para que serve

Na faixa 1 do desmatamento, a NT 026/2026 (seção 5.1) pede seis dados: a área por regime de proteção, a data do evento, a data do isolamento, a fitofisionomia, o uso atual e o município. A mesma seção diz que o diagnóstico mínimo é uma ficha remota preparada com o Radar Ambiental. A calculadora importa esses dados de um arquivo e mostra, antes de qualquer cálculo, o que veio da ficha, para conferência e correção na própria tela.

## Limite

O formato abaixo é próprio da calculadora. A nota técnica não descreve o formato de exportação do Radar Ambiental, e a calculadora não teve acesso a um arquivo exportado por ele. Por isso não há leitura direta do Radar: os dados da ficha remota precisam ser transcritos para este formato (planilha salva em CSV ou arquivo JSON). Quando houver um arquivo real exportado pelo Radar, a correspondência de colunas deve ser conferida e registrada aqui.

O arquivo é lido só no aparelho. Nada é enviado pela internet.

## Colunas (CSV) ou chaves (JSON)

| Coluna | Dado | Formato | O que a calculadora faz |
|---|---|---|---|
| poligono | Código do polígono | texto | Preenche a identificação do polígono |
| area_app_ha | Área suprimida em área de preservação permanente | hectares; vírgula ou ponto decimal | Preenche a área por regime e entra na soma da área do evento |
| area_reserva_legal_ha | Área suprimida em reserva legal | hectares | Idem |
| area_sem_autorizacao_ha | Área suprimida sem autorização, fora dessas áreas | hectares | Idem |
| data_evento | Data do evento (tE) | AAAA-MM-DD ou DD/MM/AAAA | Preenche tE, com a fonte da ficha |
| data_isolamento | Data do isolamento comprovado | AAAA-MM-DD ou DD/MM/AAAA | Preenche a data do isolamento. A linha do Quadro A5 sai dela só com o início da recuperação comprovado (coluna seguinte) |
| fitofisionomia | Vegetação que havia | identificador ou nome da lista da tabela de estoques (por exemplo, "Cerrado denso, típico e ralo") | Seleciona a fitofisionomia; o estoque padrão vem do Quadro A7 |
| uso_atual | Uso atual da área | pastagem, lavoura, abandono ou outro | Seleciona o uso atual |
| municipio | Município | nome, com ou sem acento | Seleciona o município da tabela de Valores de Terra Nua de 2026 (Receita Federal) embutida |
| inicio_recuperacao (opcional) | Há regenerantes ou outro sinal de início da recuperação depois do isolamento? | sim, nao ou nao_apurado, com a evidência na coluna evidencia_circunstancias | Com "sim", a recuperação conta-se do isolamento; sem a prova, do acordo (NT 026/2026, seção 5.3, e fonte do Quadro A5) |
| uc_protecao_integral (opcional) | A supressão atingiu unidade de conservação de proteção integral? | sim, nao ou nao_apurado, com a evidência na coluna evidencia_circunstancias | Preenche a circunstância. "Sim" leva o caso à faixa 3 (NT 026/2026, seção 5.1). Sem a coluna, fica "não apurado", com aviso |
| uc_uso_sustentavel (opcional) | A supressão atingiu unidade de conservação de uso sustentável? | sim, nao ou nao_apurado, com a evidência na coluna evidencia_circunstancias | Preenche a circunstância. "Sim" leva o caso à faixa 2 (NT 026/2026, seção 5.1). Sem a coluna, fica "não apurado". Na tela, as duas colunas formam uma só pergunta, com três respostas |
| fonte | Origem da ficha | texto (por exemplo, número da ficha e data) | Vai para a fonte de cada dado importado: "Ficha remota: ..." |

O CSV tem uma linha de cabeçalho e uma linha de dados (um polígono por arquivo), separado por ponto e vírgula ou vírgula. O JSON é um objeto com as mesmas chaves.

Exemplo de CSV (dados hipotéticos):

```
poligono;area_app_ha;area_reserva_legal_ha;area_sem_autorizacao_ha;data_evento;data_isolamento;fitofisionomia;uso_atual;municipio;fonte
P-EXEMPLO;0;2,5;7,5;10/12/2023;15/01/2024;Cerrado denso, típico e ralo;pastagem;Araguaína;ficha hipotética de teste
```

## Regras de leitura

1. Dado vazio não muda o caso.
2. Dado fora das listas (fitofisionomia, uso atual, município) ou em formato inválido (número, data) fica de fora, com mensagem; a calculadora não adivinha valor.
3. A área do evento passa a ser a soma das três áreas, cada hectare uma vez (NT 026/2026, seção 8.7).
4. A tela lista cada dado que mudou, com o valor anterior e o da ficha. Todos continuam editáveis.
5. Estoque de carbono: o padrão segue o Quadro A7. Se houver o resultado da calculadora de carbono do IPAM aplicada ao polígono, informe-o no passo "Clima e carbono", com a fonte (NT 026/2026, seção 5.1).

## Verificação

Teste unitário `packages/core/test/ficha-remota.test.ts` (UNITÁRIO): leitura do CSV com vírgula decimal e data brasileira, leitura do JSON, recusa de dados fora das tabelas e de arquivo com mais de um polígono. Leitura de arquivo real exportado pelo Radar Ambiental: NÃO EXECUTADO.
