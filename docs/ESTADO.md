# Estado do projeto

Atualizado em: 05/10/2026, Rodada 1 (abrir no navegador pelo Codespaces), depois da Fase 6 e do PR 6.

## Feito

### Fase 1 — ESPECIFICADO
- Inventário, fontes F1–F13, matriz fatos/inferências/lacunas/decisões (`docs/fontes.md`), arquitetura (c) (`docs/decisoes.md`), requisitos com proveniência, riscos, estrutura.
- Vídeos do SIPADE (F11, F12) analisados a partir de cópias do usuário (`docs/sipade-videos.md`).
- Passo 0: Portaria GAEMA nº 001/2026, arts. 16 a 20, incorporada como fonte INSTITUCIONAL (F13, RQ-60 a RQ-71), sem cópia do documento e sem dados pessoais. Gatilho de 40% em "degradação severa" PENDENTE.

### Fase 2 — TESTADO LOCALMENTE
- 20 entidades, máquina de estados (23 estados, 79 transições), validações, auditoria encadeada, política de acesso, repositório SQLite com conflito e idempotência, fachada `Nucleo`. Revisão independente: 8 falhas corrigidas.

### Fase 3 — TESTADO LOCALMENTE
- **Motor de protocolo** (`src/gaema_sd/protocolo/`): definições versionadas em `config/protocolos/` (descritivo e "PROTÓTIPO DE TESTE, SEM VALIDADE CIENTÍFICA"); só presença/ausência, operador numérico recusado; resultado por ponto com regras disparadas, não disparadas e não avaliáveis (com motivo); penetrometria descritiva; limitações automáticas; `hash_entradas` independente da ordem.
- **Diagnóstico só pelo motor**, com fotografia das entradas e dos parâmetros usados; reprodução histórica (`Nucleo.reproduzir_diagnostico`); protocolo alterado exige nova versão.
- **Relatório** (`src/gaema_sd/relatorio/`): HTML acessível (Jinja2, escape automático, sem script nem recurso externo) e PDF determinístico (reportlab); 16 seções do §12; mapa esquemático em SVG; avisos de limitação; reemissão versionada, versão anterior preservada; só emitido após revisão aprovada, usando a revisão de quem autorizou a emissão.
- **Evidências**: arquivo original guardado pelo hash, nunca sobrescrito; validação antes de gravar; conferência de integridade com caminho derivado do hash.
- **Portaria (Passo 0) no modelo**: origem "Peça de Informação Técnica" e "encaminhamento de Promotoria"; critério de priorização do art. 17 registrado por pessoa, com motivo.
- **Protótipo local ponta a ponta**: `scripts/demo.sh` (área candidata → … → monitoramento → reemissão), só dados sintéticos; operação por linha de comando.
- **Revisão independente da Fase 3**: 7 defeitos reproduzidos e corrigidos, cada um com teste (`tests/test_regressao_fase3.py`): relatório e evidência gravados sem arquivo; caminho de arquivo manipulável na verificação; ordem de revisões pela data declarada; registro sem arquivo em falha de disco; arquivo órfão após recusa; parâmetro de GPS fora da fotografia; rótulo livre no modo descritivo.

### Fase 4 — TESTADO LOCALMENTE (rede simulada)
- **Sincronização** (`src/gaema_sd/sincronizacao/`): fila local por dispositivo (SQLite próprio, sobrevive a reinício), `CanalSimulado` com perda antes/depois do envio, serviço indisponível e interrupção do processo; reenvio idempotente; espera crescente (parâmetros AUTORAIS); retomada do ponto em que parou; registro gravado e não enfileirado é recuperado. Central aplica só por `Nucleo.receber_sincronizacao` (ação `SINCRONIZAR`, só TECNICO_CAMPO).
- **Conflito:** versões divergentes não sobrescrevem; as duas ficam guardadas (`conflitos_sincronizacao`), a demanda vai a CONFLITO_SINCRONIZACAO, só o COORDENADOR resolve com motivo (`resolver_conflito_sincronizacao`). DEC-011.
- **Concorrência:** SQLite em WAL com `busy_timeout`; testes com várias conexões ao mesmo arquivo (escritas distintas, mesmo envio, mesma versão, mesma chave). `PRAGMA user_version` = 1. DEC-012.
- **Segurança básica:** acesso indevido na sincronização (7 papéis, todos auditados), item adulterado em trânsito, tipo/operação inválidos, anexo inválido (assinatura, hash, nome inseguro, vazio) sem registro nem arquivo, autoria (`criado_por`) não forjável; `sanear_texto` em motivo, detalhes, fila e log; filtro de log. DEC-014.
- **Backup e rollback** (`src/gaema_sd/backup/`): cópia consistente, manifesto com SHA-256, verificação (adulteração, ausência, arquivo extra, trilha corrompida, esquema mais novo), restauração só para caminhos novos e conferida, rollback que guarda o estado desfeito. DEC-013.
- **Acessibilidade do relatório HTML:** link de salto, foco visível, sem estilo em atributo; testes automáticos de estrutura e de contraste (fórmula WCAG 2.x). DEC-015.
- **Dependências:** `pip-audit -r requirements-dev.txt` executado em 03/10/2026: "No known vulnerabilities found". Foi uma execução única, sem rotina automática.

### Fase 5 — TESTADO LOCALMENTE (preparação; nada integrado)
- **Mescla:** o PR 2 (Fase 4) foi mesclado na `main` por squash antes de começar a Fase 5, com 221 testes verdes.
- **Decisão do coordenador volta ao aparelho** (fecha R-18): `Nucleo.consultar_decisoes_conflito`, `Sincronizador.reconciliar`, `Dispositivo.aplicar_decisao`, tabelas `decisoes_conflito` e `deslocamento_versao` (sem mudar `VERSAO_ESQUEMA`). **Defeito da Fase 4 reproduzido e corrigido:** depois de um conflito, correção posterior do mesmo registro, já na fila, sobrescrevia a versão da central; agora fica retida até a decisão (DEC-016, RQ-75, RQ-76).
- **Adaptadores ArcGIS só como interface** (`src/gaema_sd/adaptadores/`): `Protocol`s, `NaoConfigurado*`, `ConfigArcGIS` (só informa se as variáveis existem), tradução pura de submissão de campo. Teste confere que não há módulo de rede, URL nem credencial (DEC-017, RQ-77, RQ-78).
- **XLSForm do formulário de vistoria**, gerado do domínio (`adapters/arcgis/xlsform/*.csv`, `.xlsx` sob demanda): 7 variáveis de presença do protótipo, outras observações, penetrometria sem profundidade nem repetições padrão (LA-04), fotos, condição de acesso. Estrutura conferida por testes próprios e sintaxe XLSForm/ODK por `pyxform` (RQ-24).
- **Pacote de exportação em formato próprio** (`Nucleo.exportar_painel`, `schemas/exportacao-painel.schema.json`): sem geometria, coordenadas, textos livres nem pessoas; auditado (DEC-018, RQ-79). `docs/integracao-radar-painel.md` lista os pontos de troca e as perguntas à equipe.
- **Documentos:** `docs/homologacao.md` (35 itens, nenhum aprovado), `docs/pendencias.md` (LA-01 a LA-10 e pendências de ambiente), `docs/guia-capacitacao.md` (com exercícios e gabarito conferido pela demonstração), todos conferidos por `tests/test_documentos.py` (DEC-019, RQ-80, RQ-81).
- **Dependências de desenvolvimento novas:** `openpyxl`, `pyxform` e as que ele exige, versões fixadas; `pip-audit` sem achados em 03/10/2026.

### Revisão independente das Fases 4 e 5 — EXECUTADA por agente separado (DEC-020)
- Um agente separado, de IA, instruído a quebrar o que foi feito, reproduziu **20 achados** (2 de gravidade alta) em scripts próprios, sem editar o repositório. Cada achado virou teste de regressão que **falhou no código anterior**; as correções estão nos mesmos commits da fase.
- **Altos:** (1) dado de campo aceito sem ponto/campanha, de usuário fora da equipe e com a demanda já adiante, alterando o que sustenta o diagnóstico; (2) um erro de acesso rejeitava em definitivo todo o campo. **Médios:** item sem arquivo travava a fila; "aceitar o aparelho" apagava alteração posterior da central; backup "conferia" sem os arquivos e confiando só no manifesto; tradução descartava fotos e nota de acesso em silêncio; id de registro formava caminho do relatório; exportação levava id de usuário e texto livre do protocolo; `observador_id` forjável; XLSForm obrigava sim/não e usava `now()`. **Baixos:** conflito falso em reenvio, conflito perdido se a transição falhasse, decisão visível a outro técnico, decisão aplicada duas vezes, integração ATIVA em desenvolvimento, esquema sem versão nova, guia e gabarito imprecisos, mutantes sobreviventes.
- **Esquema do banco passou a 2** (`conflitos_sincronizacao.enviado_por`), com migração do 1 sem perda.
- 20 mutações nas correções novas foram todas pegas pelos testes.
- **Não corrigidos (registrados):** `Nucleo.registrar` direto na central não confere origem/equipe/estado (R-28, H-S07); a fila do aparelho é estado local fora da trilha (os descartes por decisão agora são auditados); trilha truncada e banco trocado com manifesto refeito seguem possíveis para quem controla a pasta (R-19); conflitos do esquema 1 ficam visíveis a qualquer técnico (R-29).
- **O revisor não é humano nem terceiro** (R-30, H-S02).

### Fase 6 — TESTADO LOCALMENTE (interface local; dados sintéticos; sem autenticação real)
- **Mescla:** o PR 3 (Fase 5) foi mesclado na `main` por squash a pedido do usuário.
- **R-28 fechado localmente** (DEC-021): `Nucleo` em modo "central" confere origem, equipe e estado em toda entrada de dado de campo, inclusive do registro gravado; vínculo ponto/campanha imutável; modo somente leitura.
- **R-19 mitigado em parte** (DEC-022): âncora externa da trilha (gerar, conferir, conferir backup com âncora). Guardar a âncora fora da máquina é decisão institucional (PENDENTE).
- **Rotina do aparelho** (DEC-023): `Sincronizador.rodada()` consulta decisões e envia a fila; `scripts/demo_sincronizacao.sh`.
- **Interface local** (DEC-024, DEC-025): `scripts/interface.sh` abre em http://127.0.0.1:8765/. Início com "O que fazer agora" e "Exige atenção"; demanda com situação em linguagem comum, mudanças possíveis (desabilitadas com motivo quando o papel não pode), mapa esquemático com escala aproximada e lista sincronizada, histórico, relatórios; conflitos com comparação campo a campo; auditoria com âncora; exportação; backup; Campo (aparelho simulado) com barra de rede/fila/última sincronização, coleta em 4 etapas com rascunho salvo, desfazer e conferência; ajuda e limites; temas claro e escuro.
- **Relatório A4** (RQ-95): bloco de identificação, datas legíveis, hashes em grupos (copiáveis inteiros), tabelas sem corte; 6 páginas A4 no cenário de demonstração (antes: 8 páginas Carta).
- **Revisão independente da Fase 6 por agente separado** (DEC-026): 15 achados (1 alto: técnico movia dado de campo de outra demanda), todos corrigidos com teste de regressão e reproduzidos de novo contra a árvore corrigida.
- **Verificação com navegador real automatizado** (Chromium + axe-core 4.13, `scripts/verificar_interface.js`): achou um defeito que os testes não pegavam — o navegador mandava `Origin: null` e a interface recusava o próprio login (corrigido, DEC-026). Depois das correções: 83 telas (360 e 1280 px, claro e escuro, tema escolhido na tela, zoom 200%), **0 violações** do axe-core, nenhuma rolagem horizontal, próxima ação e faixa de protótipo em todas, títulos sem salto, foco visível em todas as paradas de Tab.

### Fase 6 (complemento) — cabeçalho institucional do relatório
- Relatório HTML e PDF com o logo (`assets/logo-mpto-gaema.png`) e "Ministério Público do Estado do Tocantins · CAOMA · GAEMA" no topo da primeira página; faixa de protótipo; linha "Protótipo em desenvolvimento no âmbito do CAOMA. Sem endosso institucional formal." (DEC-027).
- Endosso só por `config/endosso.json` (vazio); sem número e data válidos, o relatório nunca afirma endosso (teste com configuração vazia, parcial, inválida, futura e válida).
- Tabela de pontos com coordenadas em uma linha; mapa maior e centralizado.
- Interface: nome por extenso, faixa curta, "Papel em teste" e entrada em um toque (a partir dos artefatos enviados pelo usuário).
- **Revisão do PR 4 antes da mescla** (DEC-028): 6 achados (3 médios, 3 baixos), todos corrigidos com teste; o técnico agora só lê demandas e registros da própria equipe.
- Primeira página do HTML impresso pelo Chromium e do PDF do reportlab convertida em imagem e conferida. O PDF ficou com espaço livre no fim da página 1, porque o mapa maior começa na página 2 junto com o título da seção 3.

### Teste por Codespaces (DEC-029)
- `.devcontainer/devcontainer.json`: Python 3.12, dependências instaladas automaticamente, porta 8765 encaminhada com abertura do navegador, início por `scripts/interface.sh`.
- A interface aceita o endereço encaminhado só dentro de um Codespace; continua escutando só em 127.0.0.1.
- Suíte completa executada também em Python 3.12 nesta máquina: 475 testes passaram.
- **NÃO EXECUTADO:** abertura num Codespace real. Foi simulado o pedido que o encaminhamento faz.

### Rodada 1 — abrir de verdade (DEC-030, 05/10/2026)
| Verificação | Classe | Resultado |
|---|---|---|
| Suíte completa (`scripts/testar.sh`), Python 3.11 | UNITÁRIO | 486 passed, 1 skipped (o pulado tenta conexão por endereço que esta máquina não tem) |
| Suíte completa em Python 3.12 (versão do Codespaces), instalação limpa de `requirements-dev.txt` | UNITÁRIO | 486 passed, 1 skipped; 1 aviso interno do reportlab |
| Pedido como o encaminhamento do Codespaces faz (127.0.0.1 com Host público): login, `Secure` no https, sem `Secure` no http local, outros endereços e origens recusados | UNITÁRIO (servidor real) | passou |
| Cabeçalho `Server` sem versão do Python, inclusive em página de erro | UNITÁRIO (servidor real) | passou |
| `scripts/demo.sh`; `gerar_contratos.py`; `pip-audit` | UNITÁRIO | OK; sem diferença; sem vulnerabilidade conhecida |
| 83 telas a 360 e 1280 px, claro e escuro, zoom 200%: axe-core, rolagem lateral, tabela dentro da coluna, "Longitude" inteira | NAVEGADOR AUTOMATIZADO (Chromium) | 0 violações; 12 contrastes "a revisar" (Rodada 2); sem rolagem; nenhuma tabela passa da coluna |
| GitHub Actions (`.github/workflows/testes.yml`), Python 3.12.14 no GitHub, push e pull request do PR 7 | UNITÁRIO (no GitHub) | verde nas duas execuções: **487 passed**, inclusive o teste pulado aqui, que confirma que a porta não responde fora de 127.0.0.1; demonstração "Resultado: OK"; pip-audit sem vulnerabilidade |
| Abrir num Codespace real | CODESPACE REAL (executado pelo usuário, 05/10/2026) | **a página abre**; o **login falhou** antes da correção da DEC-031 ("Pedido recusado: veio de outra página"); reteste feito em 05/10/2026: login funciona (Rodada 6) |
| Caso real reproduzido (Host local + origem pública do Codespace): login aceito; outras origens recusadas; fora do Codespace sem mudança | UNITÁRIO (servidor real) | passou; os testes novos falham no código anterior |

### Rodada 2 — coleta de campo completa (DEC-033, 05/10/2026)
| Verificação | Classe | Resultado |
|---|---|---|
| Suíte completa, Python 3.11 | UNITÁRIO | 514 passed, 1 skipped (19 testes novos em `tests/test_rodada2.py`) |
| Suíte completa, Python 3.12 | UNITÁRIO | 514 passed, 1 skipped |
| `scripts/demo.sh`; `gerar_contratos.py`; `pip-audit` | UNITÁRIO | OK; sem diferença; sem vulnerabilidade conhecida |
| 91 telas (coleta em 5 etapas, com foto anexada), 360 e 1280 px, claro e escuro, zoom 200% | NAVEGADOR AUTOMATIZADO (Chromium + axe-core) | 0 violações; sem rolagem; nenhuma tabela passa da coluna; botões de opção ≥ 92×44 px; foto anexada nas 4 combinações |
| 48 nós "a revisar" (textos do SVG do mapa) | UNITÁRIO (conta à mão + teste) | todos acima do mínimo; ver `docs/acessibilidade-contraste.md` |
| Relatório: "Longitude" em uma linha; mapa dentro da largura | NAVEGADOR AUTOMATIZADO | 1 linha a 360 px e em A4; mapa passava 2 px (corrigido); a 360 px tabelas do relatório rolam (R-40) |
| GitHub Actions do PR da Rodada 2 | UNITÁRIO (no GitHub) | ver o PR |
| Codespace real (login, coleta, foto) | NÃO EXECUTADO na Rodada 2 | login confirmado depois, em 05/10/2026 (Rodada 6); coleta e foto seguem NÃO EXECUTADAS |

### Rodada 3 — telas do escritório (DEC-034, 05/10/2026)
| Verificação | Classe | Resultado |
|---|---|---|
| Suíte completa, Python 3.11 e 3.12 | UNITÁRIO | 547 passed, 1 skipped (33 testes novos em `tests/test_rodada3.py`) |
| `scripts/demo.sh`; `pip-audit` | UNITÁRIO | OK; sem vulnerabilidade conhecida |
| `gerar_contratos.py` | UNITÁRIO | mudança esperada: `PedidoAcesso` (esquema e domínio), `municipio` na Demanda, transição de autoatribuição em `estados.md` |
| 115 telas (inclui demanda nova com erro e criada, pedido de acesso, acessos com pedido pendente, painel filtrado) | NAVEGADOR AUTOMATIZADO | 0 violações; sem rolagem; nenhuma tabela passa da coluna; campos de data do filtro com 21 px corrigidos para ≥ 44 px |
| GitHub Actions do PR da Rodada 3 | UNITÁRIO (no GitHub) | ver o PR |
| Codespace real | NÃO EXECUTADO | |
| Autenticação real | NÃO EXECUTADO | não existe (R-31); usuário de teste aprovado é só um papel de teste |

### Rodada 4 — áreas candidatas (DEC-035, 05/10/2026)
| Verificação | Classe | Resultado |
|---|---|---|
| Suíte completa, Python 3.11 e 3.12 | UNITÁRIO | 582 passed, 1 skipped (35 testes novos em `tests/test_rodada4.py`) |
| `scripts/demo.sh`; `pip-audit` | UNITÁRIO | OK; sem vulnerabilidade conhecida |
| `gerar_contratos.py` | UNITÁRIO | mudança esperada: `origem_declarada` e `incerteza` na AreaCandidata |
| 124 telas (inclui importação de arquivo com 1 aceito e 1 recusado) | NAVEGADOR AUTOMATIZADO | 0 violações; sem rolagem; campo de arquivo com 21 px corrigido para ≥ 44 px |
| GitHub Actions do PR da Rodada 4 | UNITÁRIO (no GitHub) | ver o PR |
| Triagem por satélite, processamento de imagem, NDVI | NÃO EXECUTADO | não existe (LA-03) |
| Codespace real | NÃO EXECUTADO | |

### Rodada 5 — auditoria escrita (DEC-036, 05/10/2026)
| Verificação | Classe | Resultado |
|---|---|---|
| Suíte completa, Python 3.11 e 3.12 | UNITÁRIO | 588 passed, 1 skipped (6 testes novos em `tests/test_rodada5.py`: colunas, testes citados existem, divergência 3 × 4, ABRAMPA sem lista, linguagem, decisões do coordenador) |
| ABRAMPA SOLOS | NÃO EXECUTADO | PDF não está no repositório; nenhum item listado |
| Decisões do coordenador | NÃO EXECUTADO | registradas em `docs/pendencias.md`, seção 4; nada implementado |

### Rodadas 2 a 5 mescladas em `main` (05/10/2026, por ordem do usuário)
Mescladas em ordem, com commit de mescla: saulovcosta/gaema-sd#9 (Rodada 2), saulovcosta/gaema-sd#10 (Rodada 3), saulovcosta/gaema-sd#11 (Rodada 4) e saulovcosta/gaema-sd#12 (Rodada 5). O CI do GitHub estava verde no head de cada uma.

Login no Codespace real: confirmado pelo usuário em 05/10/2026 (Rodada 6).

### Rodada 6 (DEC-037, 06/10/2026)
| Verificação | Classe | Resultado |
|---|---|---|
| Página abre e login do Coordenador funciona no Codespace (feito pelo usuário em 05/10/2026) | CODESPACE REAL | executado: funciona |
| Coleta, foto e relatório no Codespace | NÃO EXECUTADO | |
| Suíte completa, Python 3.11 e 3.12 | UNITÁRIO | 593 passed, 1 skipped (4 testes novos em `tests/test_rodada6.py`) |
| 120 telas a 360 e 1280 px; menu sem quebra interna; capturas de Início, Coleta e Relatório a 360 px | NAVEGADOR AUTOMATIZADO | 0 violações; nenhum item do menu com mais de uma linha; o relatório a 360 px rola de lado nas tabelas (R-40, documento A4) |

## Nível de pronto real de cada entrega

| Entrega | Nível de pronto real | O que limita |
|---|---|---|
| Núcleo, estados, auditoria, acesso (Fase 2) | TESTADO LOCALMENTE | Sem autenticação real: o usuário é informado pelo chamador |
| Motor de protocolo, diagnóstico, relatório HTML/PDF (Fase 3) | TESTADO LOCALMENTE | Só o protótipo "sem validade científica"; protocolo validado PENDENTE |
| Sincronização: fila, reenvio, conflito, decisão de volta ao aparelho, rodada (Fases 4 a 6) | TESTADO LOCALMENTE | Rede e aparelho simulados |
| Entrada de dado de campo na central (origem, equipe, estado, vínculo) | TESTADO LOCALMENTE | Em todos os caminhos (modo central); sem ambiente real |
| Concorrência, segurança básica, logs | TESTADO LOCALMENTE | Threads em uma máquina; mascaramento parcial (alguns formatos de CPF e e-mail; não pega nome nem CNPJ/telefone com máscara) |
| Backup, restauração, rollback e âncora da trilha | TESTADO LOCALMENTE | Manifesto sem assinatura; sem rotina agendada, destino ou retenção; quem guarda a âncora fora da máquina: PENDENTE |
| Cabeçalho institucional e endosso configurável do relatório | TESTADO LOCALMENTE | Sem ato de endosso (H-I08); autorização de uso da marca PENDENTE |
| Relatório HTML acessível, impressão em A4 | TESTADO LOCALMENTE (verificações automáticas; PDF A4 renderizado e conferido visualmente) | Leitor de tela e pessoas usuárias: NÃO EXECUTADO |
| Interface local de operação (escritório e campo simulado) | TESTADO LOCALMENTE (testes automáticos + navegador automatizado + axe-core) | Sem autenticação real (R-31); só 127.0.0.1; aparelho e rede simulados; leitor de tela e pessoas usuárias NÃO EXECUTADOS; não há conformidade WCAG declarada |
| Adaptadores ArcGIS | IMPLEMENTADO LOCALMENTE (interface; recusam por padrão) | Nada integrado; sem organização ArcGIS (LA-05) |
| XLSForm da vistoria | TESTADO LOCALMENTE (estrutura + sintaxe pelo pyxform) | **Não foi aberto no Survey123 Connect**; formato real de exportação não verificado |
| Tradução de submissão de campo | TESTADO LOCALMENTE | Formato de entrada neutro, não o do Survey123 |
| Pacote de exportação | TESTADO LOCALMENTE | Formato próprio; formato do Painel desconhecido (LA-10); nenhuma integração |
| Checklist, pendências, integração (documentos) | IMPLEMENTADO LOCALMENTE | Dependem de decisões institucionais; nenhum item aprovado |
| Guia de capacitação | IMPLEMENTADO LOCALMENTE | Nenhuma turma atendida; gabarito conferido por teste contra a demonstração |
| Revisões independentes das Fases 4, 5 e 6 | EXECUTADAS por agente de IA separado | Revisão humana ou de terceiros: NÃO EXECUTADA |

Nenhuma entrega passou de TESTADO LOCALMENTE: nada está INTEGRÁVEL, VALIDADO EM HOMOLOGAÇÃO nem PRONTO PARA SUBMISSÃO INSTITUCIONAL.

## Testes executados

Fase 6, em 03/10/2026:
- `scripts/testar.sh` → **492 passed, 1 skipped** depois da correção do login no Codespace (DEC-031); 486 passed, 1 skipped na Rodada 1 (481 + 1 skipped com o PR 6; **475 passed** depois da revisão do PR 4 (DEC-028; 463 após o cabeçalho institucional; 443 antes dele: 329 do fim da Fase 5 + testes de modo central, âncora, rodada, interface, uso da interface, relatório A4 e 31 de regressão da revisão da Fase 6)).
- `scripts/demo.sh` → "Resultado: OK". `scripts/demo_sincronizacao.sh` → "Resultado: OK" (conflito, decisão, aparelho converge).
- `python3 scripts/gerar_contratos.py` → nenhum arquivo gerado mudou. `pip-audit -r requirements-dev.txt` → "No known vulnerabilities found".
- `scripts/interface.sh` → a interface abriu em http://127.0.0.1:8765/ (resposta 200 em `/entrar`); login, navegação e coleta em etapas feitos por Chromium automatizado.
- `scripts/verificar_interface.js` (Chromium + axe-core 4.13, fora da suíte): 83 telas, 0 violações; 12 itens de contraste que a ferramenta não decide (rótulos do mapa sobre a área) conferidos por cálculo em teste; sem rolagem horizontal a 360 px; alvos de toque ≥ 44 px, exceto os pontos do mapa (~32 px, R-35); foco visível; zoom 200% sem rolagem lateral.
- O relatório HTML foi impresso em PDF A4 pelo Chromium e conferido visualmente (6 páginas, sem linha de tabela cortada).

**NÃO EXECUTADOS:** teste da interface e do relatório com **leitor de tela** e com **pessoas usuárias** (campo e escritório); **autenticação real**; uso fora de 127.0.0.1; **abertura, validação e publicação do XLSForm no Survey123 Connect**; formato real de exportação do Survey123; qualquer acesso a ArcGIS, Radar Ambiental ou Painel do art. 18; sincronização em rede ou aparelho reais (GPS real); mapa base offline; carga e desempenho; backup agendado, retenção e guarda institucional da âncora; **revisão independente humana ou de terceiros**; capacitação de turma; varredura de dependências em rotina automática; teste em navegadores além do Chromium e em celular físico.

## Subprojeto: Calculadora CAOMA de Dano Ambiental (DEC-038 a DEC-041)

Atualizado em 13/12/2026, versão 1.5.2 (dano moral coletivo com piso e redução motivada, Quadro A13 de 10 linhas, fonte do orçamento, faixa 1 com APP até 2 ha, excedente motivado, clima pendente; UNITÁRIO: 507 testes aprovados (501 mais 6 do teste de variáveis); NAVEGADOR AUTOMATIZADO: e2e 116 de 116 e e2e:artefato aprovado; memória do 9.1 com 13 páginas; publicada no artefato como 1797204179-5e08; auditoria pós-publicação feita pelo Cowork em 13/12/2026 nessa versão (hashes conferidos, sem erro de carregamento; exemplo 9.1 rodado no navegador: dano moral coletivo R$ 8.756, R$ 5.582 com conduta e Fi 0,85, R$ 4.465 com redução motivada máxima, desembolso mínimo R$ 13.465; redução sem critério recusada; afastamento com hipóteses, documento técnico e três confirmações; saldo climático pendente R$ 40.370; 40 células do Quadro A13 idênticas à NT; auditoria por agente de IA, não vale como revisão humana do CAOMA); pendência para a 1.5.3, sem urgência: tirar "não é" e "por si" dos textos próprios fora das duas janelas; detalhes em calculadora-caoma/docs/Nota_de_versao_1.5.2.md). Versão 1.5.1 (1.5.1: correção e juros só sobre o que é pago em dinheiro, projeto de recuperação aprovado, órgão de execução nos documentos, passos no celular, selos de efeito nos campos e ficha remota da faixa 1; correção da convenção das NT 027 e 028 alterada na 1.5.0; 1.5.0: memória sem margens de negociação, ficha confidencial com o Quadro A13, câmbio do evento com correção e juros pelas séries do Banco Central e do IBGE, incêndio comparado à supressão, campos enxutos e tela de celular; 1.4.0: pacote da faixa 1, menos digitação e linguagem simples, conforme as notas de 12/12/2026; 1.3.1: deduções por tipo, Encerramento, rodapé das notas, esforço por hectare e resultados finais das notas conferidos; 1.3.0: auditoria da 1.2.1, com custos da Portaria corrigidos pelo IPCA, memória com síntese e anexo, restauração ativa, regras de aplicação fora dos documentos; 1.2.2: cabeçalho e endereço das notas do CAOMA nos documentos, com autorização do coordenador do CAOMA; 1.2.1: formatação do Word e do PDF; 1.2.0: dez faltas do mapa; 1.1.0: quadro "O que move o resultado"). Projeto separado, em `calculadora-caoma/`, com três módulos: desmatamento (NT 026/2026), incêndio (NT 027/2026) e mineração (NT 028/2026). Nível de pronto: **protótipo funcional verificado por testes automáticos**; nada foi conferido pelo CAOMA.

- Versão 1.5.6 (18/12/2026): UNITÁRIO `npm test` → 633 aprovados (inclui o caso de 6 ha nas três respostas e 20 casos aleatórios com a resposta variando); NAVEGADOR AUTOMATIZADO `npm run e2e` → 117 de 117, `npm run e2e:cliques` → 32 de 32, `npm run e2e:artefato` aprovado. Caso de 6 ha pelo rito expresso: 9 cliques; "sim" dá 2,52 ha e R$ 16.253, "não" dá 3,01 ha (interpolação entre as linhas de 3 e 5 anos) e R$ 17.180, iguais na tela, na memória, no resumo e na ficha. Capturas em `calculadora-caoma/docs/telas/1.5.6/`. NÃO EXECUTADOS: Firefox, WebKit, uso dentro do Claude, celular real, leitor de tela. Publicada em 18/12/2026, com autorização do usuário, no artefato público (versão 1797615432-196b; 14 arquivos conferidos por hash); a 1.5.5 (1797610182-38d2) fica no histórico.
- Versão 1.5.7 (18/12/2026): três etapas iguais nos três módulos ("Enquadrar", "Dados do caso", "Proposta"), em todas as faixas; incêndio e mineração com respostas em bloco, "Para a reunião", página de rosto, resumo e ficha interna. UNITÁRIO `npm test` → 656 aprovados (inclui `v157.test.ts`: exemplos das NT 027 e 028 sem mudança, casos novos de faixa 1, incêndio sem nexo, mercúrio não apurado, pagamentos à União); NAVEGADOR AUTOMATIZADO `npm run e2e` → 123 de 123, `npm run e2e:cliques` → 32 de 32, `npm run e2e:artefato` aprovado (36 conferências). Casos novos de faixa 1: incêndio em 9 cliques e mineração em 7, com os mesmos números na tela, no resumo, na memória e na ficha. Capturas em `calculadora-caoma/docs/telas/1.5.7/`. NÃO EXECUTADOS: Firefox, WebKit, uso dentro do Claude, celular real, leitor de tela. Publicada em 18/12/2026, com autorização do usuário, no artefato público (versão 1797621048-b0fc; 14 arquivos conferidos por hash); a 1.5.6 (1797615432-196b) fica no histórico.
- Versão 1.5.8 (18/12/2026): faixa 1 do incêndio e da mineração fecha sem "memória parcial" (estados "sem indício" e "a arbitrar"); primeira tela com uma só lista de pendências, fonte comum e "Desfazer"; textos de regra alinhados às NTs; juros do proveito desde a realização; recuperação por condução no incêndio; proposta com hectares e custo; documentos à vista. UNITÁRIO `npm test` → 685 aprovados, saída 0 (inclui `packages/core/test/v158.test.ts` e `apps/web/src/exportar/v158.test.ts`); NAVEGADOR AUTOMATIZADO `npm run e2e` → 123 de 123, `npm run e2e:cliques` → 32 de 32, `npm run e2e:artefato` aprovado; simulação dos casos novos: incêndio de 40 ha em 14 cliques e cascalheira de 1,5 ha em 11, memória sem "parcial", proposta e resumo sem página final só com o encerramento, nenhum documento dos módulos com "NT 026/2026"; caso em branco nos três módulos com uma lista só e "Desfazer" que volta ao estado anterior. Capturas em `calculadora-caoma/docs/telas/1.5.8/`. NÃO EXECUTADOS: Firefox, WebKit, uso dentro do Claude, celular real, leitor de tela. Publicada em 18/12/2026, com autorização do usuário, no artefato público (versão 1797626033-9ffe; 14 arquivos conferidos por hash); a 1.5.7 (1797621048-b0fc) fica no histórico.
- Versão 1.5.9 (18/12/2026, noite): código-fonte sincronizado com a 1.5.9 que o Cowork publicou no artefato (1797629574-8903) editando o pacote compilado. Fonte comum passa a valer para respostas já dadas, sem apagar fonte própria; parte da compensação paga em dinheiro que corresponde à perda passada com juros por parcela anual, do meio de cada ano (NT 026/2026, seção 5.5, frase nova, conferida contra a nota anexada). Antes da mudança, os arquivos publicados foram comparados com a compilação da 1.5.8 (três arquivos mudaram). NAVEGADOR AUTOMATIZADO: cinco casos abertos no pacote publicado e nesta compilação, memórias em PDF iguais salvo a citação por módulo da nota do quadro (incêndio de 40 ha: R$ 2.247,28 a 5,1404%); `npm run e2e` → 123 de 123; `npm run e2e:cliques` → 40 de 40 (inclui a fonte comum depois das respostas); `npm run e2e:artefato` aprovado. UNITÁRIO: `npx vitest run` → 693 aprovados, saída 0 (inclui `packages/core/test/v159.test.ts`); pytest da raiz → 593 aprovados, 1 pulado. Exemplos das NTs sem mudança; esquemas sem mudança. NÃO EXECUTADOS: Firefox, WebKit, uso dentro do Claude, celular real, leitor de tela. Publicada a partir deste código em 19/12/2026, com autorização do usuário (versão 1797640401-3ddf; 14 arquivos conferidos por hash); a 1.5.9 do Cowork (1797629574-8903) fica no histórico.
- Versão 1.5.10 (19/12/2026): cada módulo cita a própria nota para os juros da perda passada paga em dinheiro (NT 027, seção 3.5; NT 028, seção 3.6; frase conferida por programa contra as notas anexadas); quadro do rito com "sujeita a revisão"; fauna sem indício na proposta do incêndio; memória do incêndio sem menção ao módulo de desmatamento na sobreposição. Nenhum número muda. UNITÁRIO: `npx vitest run` → 700 aprovados, saída 0 (inclui `packages/core/test/v1510.test.ts`); pytest → 593 aprovados, 1 pulado. NAVEGADOR AUTOMATIZADO: `npm run e2e` → 123 de 123; `npm run e2e:cliques` → 40 de 40; `npm run e2e:artefato` aprovado. Ficha do incêndio e da mineração: juntada depois do acordo citada pela NT 027, seção 2.3, e pela NT 028, seção 2.4 (frase incluída nas notas por decisão do usuário). Comparação no navegador com a 1.5.9 no ar (recompilada, hashes iguais): mesmos números em cinco casos. NÃO EXECUTADOS: Firefox, WebKit, uso dentro do Claude, celular real, leitor de tela. Publicada em 19/12/2026, com autorização do usuário (versão 1797722659-8505; 14 arquivos conferidos por hash); a 1.5.9 (1797640401-3ddf) fica no histórico.
- Versão 1.5.16 (22/12/2026): arquivo de caso abre direto no caso, peças com cálculo incompleto sem valor calculado e ajuda dos campos conforme as notas, sem mudança de conta (DEC-065). Verificações em `calculadora-caoma/docs/Nota_de_versao_1.5.16.md`. Nível: protótipo funcional verificado por testes automáticos. Publicada em 22/12/2026, com autorização do usuário, na versão `1797978353-3a28` do artefato. Os 14 arquivos no ar têm o mesmo hash dos arquivos da compilação testada.
- Versão 1.5.17 (22/12/2026): incêndio sem nexo com resumo e proposta bloqueados, exemplos da NT 027 completos e tela da proposta com a mesma regra das peças, sem mudança de conta (DEC-066). Verificações em `calculadora-caoma/docs/Nota_de_versao_1.5.17.md`. Nível: protótipo funcional verificado por testes automáticos. Publicada em 22/12/2026, com autorização do usuário, na versão `1797986293-fc5a` do artefato. Os 14 arquivos no ar têm o mesmo hash dos arquivos da compilação testada.
- Versão 1.5.18 (22/12/2026): calculadora alinhada às NT 026, 027 e 028/2026 revistas na data: proveito da mineração pela receita da venda, Fi acima de 1 na faixa 3, fator do Quadro A5 levado do isolamento ao acordo e unidade de conservação com três respostas (DEC-067). Verificações e pontos para decisão do CAOMA em `calculadora-caoma/docs/Nota_de_versao_1.5.18.md`. Nível: protótipo funcional verificado por testes automáticos. Publicada em 23/12/2026, com autorização do usuário, na versão `1798041858-c323` do artefato. Os 14 arquivos no ar têm o mesmo hash dos arquivos da compilação testada.
- Versão 1.5.15 (22/12/2026): três correções, sem função nova e sem mudança de valor nos 71 casos (DEC-064). Verificações em `calculadora-caoma/docs/Nota_de_versao_1.5.15.md`. Nível: protótipo funcional verificado por testes automáticos. Publicada em 22/12/2026, com autorização do usuário, na versão `1797940196-8259` do artefato. Os 14 arquivos no ar têm o mesmo hash dos arquivos da compilação testada.
- Versão 1.5.14 (22/12/2026): uma só régua de perda e compensação nos três módulos, clima "a apurar" nas faixas 2 e 3 e bateria permanente de 71 casos (DEC-063). Verificações em `calculadora-caoma/docs/Nota_de_versao_1.5.14.md`. Nível: protótipo funcional verificado por testes automáticos. Publicada em 22/12/2026, com autorização do usuário, na versão `1797933448-7926` do artefato. Os 14 arquivos no ar têm o mesmo hash dos arquivos da compilação testada.
- Versão 1.5.13 (22/12/2026): melhorias de uso e de percurso em cada página, sem mudar conta nem documento (DEC-062). Verificações em `calculadora-caoma/docs/Nota_de_versao_1.5.13.md`. Nível: protótipo funcional verificado por testes automáticos. Publicada em 22/12/2026, com autorização do usuário: artefato público na versão 1797922002-bd92, 14 arquivos conferidos por hash. A 1.5.12 (1797901962-b2c6) fica no histórico.
- Versão 1.5.12 (22/12/2026): o já pago em outra esfera sai do que falta cumprir em todas as peças; a forma de cumprir registrada manda na proposta; quadro de deduções na mineração (DEC-061). Verificações em `calculadora-caoma/docs/Nota_de_versao_1.5.12.md`. Nível: protótipo funcional verificado por testes automáticos. Publicada em 22/12/2026, com autorização do usuário: artefato público na versão 1797901962-b2c6, 14 arquivos conferidos por hash. A 1.5.11 (1797898112-a795) fica no histórico.
- Versão 1.5.11 (21/12/2026): juros por parcela anual no lugar da ponderação de 3% na compensação do desmatamento paga em dinheiro; Resumo, Proposta e Cláusulas fechados quando há entrada ausente ou incoerente; soma parcial com a lista do que falta apurar; conta da taxa ponderada e fonte de cada número na memória; quadro das formas de cumprir sem vazar do cartão (DEC-060). Nível: protótipo funcional verificado por testes automáticos. Publicada em 22/12/2026, com autorização do usuário (versão 1797898112-a795).
- Versão 1.5.5 (18/12/2026): UNITÁRIO `npm test` → 611 aprovados (inclui as 12 células do Quadro A12 e o teste de coerência em 20 casos aleatórios de faixa 1); NAVEGADOR AUTOMATIZADO `npm run e2e` → 117 de 117, `npm run e2e:cliques` → 32 de 32, `npm run e2e:artefato` aprovado. Caso de 6 ha pelo rito expresso: 8 cliques, 2,52 ha e R$ 4.807 em todas as telas e documentos. Capturas em `calculadora-caoma/docs/telas/1.5.5/`. NÃO EXECUTADOS: Firefox, WebKit, uso dentro do Claude, celular real, leitor de tela. Publicada em 18/12/2026, com autorização do usuário, no artefato público (versão 1797610182-38d2; 14 arquivos conferidos por hash); a 1.5.4 (1797601071-adf9) fica no histórico.
- Versão 1.5.4 (18/12/2026): UNITÁRIO `npm test` (ver README); NAVEGADOR AUTOMATIZADO `npm run e2e` → 117 de 117, `npm test` → 558 aprovados, `npm run e2e:artefato` aprovado, `npm run e2e:cliques` → 32 de 32 no Chromium; Firefox e WebKit NÃO EXECUTADOS (não instalados). Quadro A13: 40 células comparadas com a NT 026 de 18/12/2026, 1 atualizada. Rito expresso: caso de 10 ha fecha em 8 cliques. Capturas em `calculadora-caoma/docs/telas/1.5.4/`. NÃO EXECUTADOS: uso dentro do Claude, celular real, leitor de tela. Publicada em 18/12/2026, com autorização do usuário, no artefato público (versão 1797601071-adf9; 14 arquivos conferidos por hash); a 1.5.3 (1797271686-4631) fica no histórico.
- Versão 1.5.3 (14/12/2026): UNITÁRIO `npm test` (ver README); NAVEGADOR AUTOMATIZADO `npm run e2e` → 116 de 116; `npm test` → 528 aprovados; `npm run e2e:artefato` aprovado; Quadro A13 (40 células) idêntico à NT 026 de 14/12/2026 por comparação programada; exemplo 9.1 reconferido (R$ 8.756, 5.582, 4.465, 13.465 e clima R$ 40.370). Capturas em `calculadora-caoma/docs/telas/1.5.3/`. NÃO EXECUTADOS: atualização real das séries (rede bloqueada nesta sessão), botão de busca automática (bloqueado pela regra do artefato), uso dentro do Claude, celular real. Rotina: rodar `npm run atualizar-series` e republicar todo mês, depois da divulgação do IPCA pelo IBGE, em geral até o dia 12. Aguarda autorização para publicar.
- Versão 1.5.1 (13/12/2026, com o complemento de correção, juros e botões): UNITÁRIO `npm test` → 394 testes aprovados (inclui J1 a J8 e C.2 a C.4 da nota de versão); NAVEGADOR AUTOMATIZADO `npm run e2e` → 116 de 116 e `npm run e2e:artefato` → todas aprovadas (canal do Claude simulado, seis tamanhos de tela); Python 593 aprovados e 1 pulado; seis resultados abertos no visualizador de artefatos em emulação, sem erro no console. Páginas do PDF: 9.1 com 12, 9.2 com 13, NT 027 até 9, NT 028 com 9. Corte de juros em 30/08/2024 e REsp 1.795.982/SP conferidos em fonte oficial. Quadro A13: 36 de 36 células idênticas à nota (por programa). NÃO EXECUTADOS: download dentro do Claude real, celular físico (roteiro em `calculadora-caoma/docs/TESTE_CELULAR.md`), leitura de arquivo real do Radar Ambiental. Página de artefato pública republicada com a 1.5.1 (com o complemento de correção, juros e botões) em 13/12/2026 (versão do artefato 1797179536-9367), com confirmação do usuário; publicação em modo de substituição, os 13 arquivos conferidos por hash com o build. Download dentro do Claude: NÃO EXECUTADO; celular físico: NÃO EXECUTADO (roteiro em `calculadora-caoma/docs/TESTE_CELULAR.md`).
- UNITÁRIO: `npm test` → 342 testes aprovados (inclui os números do pacote da faixa 1 da NT 026, seção 9.1, e a varredura contra percentual de redução de parcela material), entre eles a extração de texto do PDF gerado (pdftotext: nenhuma página termina em título, Encerramento na última, Word e PDF com o mesmo texto), a conferência de que cada número da memória mantém fórmula, conta, entradas e fonte, e os resultados finais das NT 026, 027 e 028. `npm run typecheck` sem erros.
- NAVEGADOR AUTOMATIZADO: `npm run e2e` → 115 de 115 conferências aprovadas no Chromium (inclui axe-core sem violações e nenhum pedido externo).
- NAVEGADOR AUTOMATIZADO: `npm run e2e:artefato` → todas as conferências aprovadas (build de artefato aberto fora do Claude; seis tamanhos de tela na vertical e na horizontal).
- Python (`scripts/testar.sh`): 593 aprovados, 1 pulado.
- Memória do exemplo 9.1 em PDF: 18 páginas, com o pacote, o Quadro A12 e a linguagem simples; a meta de cerca de 13 não foi alcançada sem cortar conteúdo.
- Página de artefato pública republicada com a 1.5.0 em 12/12/2026 (versão do artefato 1797112511-84dc), com confirmação do usuário; publicação em modo de substituição, os 13 arquivos conferidos por hash com o build; resultados dos seis exemplos abertos no visualizador real do Claude, sem erro no console. Download dentro do Claude: NÃO EXECUTADO.
- Página de artefato pública republicada com a 1.4.0 em 12/12/2026 (versão do artefato 1797101433-a9c5), com confirmação do usuário; publicação em modo de substituição, os 13 arquivos conferidos por hash com o build. Download dentro do Claude: NÃO EXECUTADO.
- Citações: `calculadora-caoma/docs/Matriz_conferencia_citacoes_calculadora-caoma.md`; IPCA de out/2022 e set/2026 conferido no SIDRA (tabela 1737).
- NÃO EXECUTADOS: compilação dos aplicativos de celular e de computador; hospedagem com HTTPS; leitor de tela; pessoas usuárias; outros navegadores; celular físico; conferência pelo CAOMA.
- Pendências: Resolução CPJ nº 003/2026 e Portaria GAEMA nº 001/2026 não abertas pela calculadora; data-base dos custos do Quadro A7; diferença de 0,01 numa célula do Quadro A5; estoque de carbono da floresta de transição Cerrado-Amazônia sem referência nas notas.

## Falta

- Os itens NÃO EXECUTADOS acima e o checklist de `docs/homologacao.md` (nenhum item aprovado).
- Capacitação de turma (existe guia, `docs/guia-capacitacao.md`); avaliação da interface local com pessoas usuárias e leitor de tela.
- Pendências científicas: protocolo validado, limiares, "degradação severa" (LA-02 a LA-04, LA-08).
- Pendências institucionais: quem exerce a vistoria, capacitação prévia, base legal para compartilhar dados (RQ-70), camadas autorizadas (LA-09), relação com o Painel do art. 18 (LA-10).

## Próximo passo exato

Fase 6 concluída como protótipo local; **nenhuma fase seguinte está definida**. O que destrava o resto (ver `docs/pendencias.md`): teste da interface com pessoas usuárias e leitor de tela; autenticação institucional; quem guarda a âncora da trilha; organização ArcGIS e Client ID (LA-05); formato de troca com o Painel (LA-10); protocolo de campo validado (LA-04); retenção e sigilo (LA-06).
