# Registro de decisões

Formato: cada decisão traz hipótese, motivo, impacto, risco e teste. Uma decisão só muda por nova entrada que a substitua.

## DEC-001 — Arquitetura do núcleo (03/10/2026)

### Opções comparadas

| Critério | (a) Máximo nativo ArcGIS | (b) ArcGIS com extensão mínima | (c) Núcleo independente com adaptadores |
|---|---|---|---|
| Descrição | Feature Services, Survey123, Field Maps, Experience Builder e regras em Arcade/Python Notebooks | ArcGIS para dados, campo e mapas; pequeno serviço próprio só para protocolo e relatório | Núcleo próprio (domínio, estados, protocolo, auditoria, relatório); ArcGIS conectado por adaptadores |
| Pode ser testado hoje? | Não. Exige organização ArcGIS e Client ID (FC-08) | Parcialmente; a maior parte depende de ArcGIS | Sim, integralmente, sem rede externa |
| Offline em campo | Bom, nativo (FC-09, FC-11) | Bom, nativo | Precisa de app próprio **ou** do adaptador Survey123/Field Maps |
| Conflito de edição | "Última edição sincronizada vence" em camada hospedada (FC-12) | Igual a (a) | Controle próprio: versão + chave idempotente; conflito vira estado explícito |
| Reprodutibilidade do diagnóstico | Difícil: regras espalhadas em formulários e expressões | Média | Alta: protocolo versionado, entradas brutas preservadas |
| Auditoria | Rastreamento de edição nativo, sem encadeamento | Mista | Trilha encadeada por hash no núcleo |
| Dependência de fornecedor | Total | Alta | Baixa; ArcGIS continua como canal preferencial |
| Custo de integração posterior | Nenhum | Baixo | Médio (adaptadores, mapeamento de campos) |

### Recomendação: opção (c)

- **Hipótese:** um núcleo independente, com contratos explícitos (JSON Schema) e adaptadores, permite desenvolver e testar todo o ciclo agora e ligar ArcGIS depois sem reescrever regras.
- **Motivo:** não há organização ArcGIS acessível (LA-05); as regras de protocolo, estados e auditoria precisam ser reproduzíveis e testáveis; a regra "última edição vence" (FC-12) não atende a exigência de nenhum dado perdido em silêncio.
- **Impacto:** todo o desenvolvimento das Fases 2 a 4 ocorre sem ArcGIS; a Fase 5 escreve adaptadores (XLSForm, Feature Services, Field Maps, Experience Builder, ArcGIS API for Python) como interface e documentação, sem execução.
- **Risco:** divergência entre o modelo do núcleo e os campos que a organização ArcGIS do MPTO venha a usar; duplicidade de esforço se o MPTO preferir solução 100% nativa. Mitigação: contratos em `schemas/`, mapeamento de campos documentado, XLSForm gerado a partir do mesmo esquema.
- **Teste:** (1) o núcleo instala e passa nos testes sem nenhuma biblioteca ArcGIS (verificado pela lista de dependências e pela suíte); (2) na Fase 5, um XLSForm gerado do esquema é validado pelo Survey123 Connect assim que houver ambiente — até lá, o item fica PENDENTE.
- **Nível:** ESPECIFICADO.

## DEC-002 — Pilha tecnológica (03/10/2026)

- **Hipótese:** Python 3.11 + SQLite + pytest + shapely bastam para o núcleo e rodam em qualquer computador do MPTO.
- **Motivo:** poucas dependências, sem servidor, arquivo único de banco, fácil backup; shapely é a referência para validade de geometria.
- **Impacto:** sem servidor web nesta fase; interface virá na Fase 3.
- **Risco:** SQLite tem concorrência limitada de escrita; aceitável para protótipo local. Migração para PostgreSQL/PostGIS fica como opção da Fase 5.
- **Teste:** suíte pytest roda limpa em ambiente novo com `scripts/testar.sh`.

## DEC-003 — Somente dados sintéticos (03/10/2026)

- **Hipótese:** nenhum dado real é necessário para construir e testar o núcleo.
- **Motivo:** sigilo (prompt §5).
- **Impacto:** fixtures com nomes fictícios, coordenadas genéricas e rótulo SINTÉTICO.
- **Risco:** dado real entrar por descuido. Mitigação: `.gitignore` bloqueia bancos e pastas de dados; teste automático varre fixtures por padrões de CPF, CNPJ, e-mail e número de procedimento.
- **Teste:** `tests/test_sigilo_fixtures.py`.

## DEC-004 — Protocolo em modo descritivo (03/10/2026)

- **Hipótese:** sem protocolo científico validado, o sistema só descreve e organiza observações; qualquer classificação usa protótipo rotulado.
- **Motivo:** lacunas LA-02, LA-03, LA-04; proibição de inventar limiares.
- **Impacto:** o protótipo de teste (Fase 3) carrega o rótulo "PROTÓTIPO DE TESTE, SEM VALIDADE CIENTÍFICA" em toda saída.
- **Risco:** leitor tomar resultado de protótipo como conclusão técnica. Mitigação: rótulo obrigatório, revisão técnica humana obrigatória antes de DIAGNOSTICO_EMITIDO.
- **Teste:** Fase 3 — teste que falha se um relatório de protótipo for gerado sem o rótulo.

## DEC-005 — Concorrência e sincronização (03/10/2026)

- **Hipótese:** controle otimista por número de versão e chave idempotente gerada no dispositivo evitam perda silenciosa e duplicidade.
- **Motivo:** FC-12 e prompt §10.
- **Impacto:** toda gravação informa a versão lida; versão desatualizada gera erro de conflito, nunca sobrescrita; reenvio com a mesma chave devolve o registro existente.
- **Risco:** mais conflitos visíveis para o usuário. É desejado.
- **Teste:** `tests/test_persistencia.py` (conflito e envio duplicado).

## DEC-006 — Fronteira entre técnica e conclusão jurídica (03/10/2026)

- **Hipótese:** o sistema não deve conter campos que sugiram autoria, ilicitude, dano jurídico, responsabilidade ou nexo causal.
- **Motivo:** prompt §7 e §11.
- **Impacto:** `Providencia` registra decisão humana em texto livre, com autor humano; `AreaInteresse` não é imóvel nem cadastro; pessoas vinculadas não existem no modelo desta fase.
- **Teste:** `tests/test_fronteira_juridica.py` varre os campos das entidades.

## DEC-007 — Condições das transições apuradas pelo núcleo (03/10/2026)

- **Hipótese:** se quem pede a transição informa as condições (ex.: "revisão aprovada"), a revisão humana pode ser pulada.
- **Motivo:** revisão independente do código reproduziu uma demanda chegando a DIAGNOSTICO_EMITIDO sem diagnóstico nem revisão gravados.
- **Impacto:** `Nucleo.transitar` não recebe contexto; `estados/contexto.py` apura no banco e na trilha. A revisão que libera a emissão deve ser do próprio revisor que emite, e ele não pode ter participado da coleta (segregação de funções, AUTORAL). Reabertura só volta ao monitoramento se a demanda já teve diagnóstico emitido.
- **Risco:** consulta ao banco a cada transição (lista e filtra registros); aceitável no protótipo, otimizar com índices na Fase 4.
- **Teste:** `tests/test_regressao_revisao.py` (fluxo real pelo banco até DIAGNOSTICO_EMITIDO).

## DEC-008 — Relatório em HTML (Jinja2) e PDF (reportlab), mapa em SVG próprio (03/10/2026)

- **Hipótese:** HTML acessível e PDF idêntico a cada emissão atendem ao relatório reproduzível sem serviço externo.
- **Motivo:** Jinja2 já estava no ambiente e escapa texto automaticamente; reportlab gera PDF determinístico (`invariant=1`); weasyprint não estava disponível. Mapa em SVG gerado da geometria evita depender de serviço de mapas.
- **Impacto:** dependências novas fixadas (reportlab 4.2.5, pillow, chardet, Jinja2, MarkupSafe). Mapa é esquemático, sem escala cartográfica (dito no relatório).
- **Risco:** visual simples; mapa sem base cartográfica. Aceitável no protótipo; mapa base fica para a Fase 5 (ArcGIS ou camada autorizada).
- **Teste:** `tests/test_relatorio.py` (mesmos dados → mesmos bytes; seções; escape; acessibilidade básica).

## DEC-009 — Diagnóstico só pelo motor, com fotografia das entradas (03/10/2026)

- **Hipótese:** guardar no diagnóstico a fotografia canônica das entradas e o resultado completo do motor permite reprodução histórica mesmo após correções nos dados de campo.
- **Motivo:** §11 do prompt (reproduzir resultados históricos) e impedir diagnóstico "digitado".
- **Impacto:** `Nucleo.registrar` recusa `Diagnostico`; só `Nucleo.computar_diagnostico` grava. Novo cálculo substitui o anterior por vínculo (`substitui_diagnostico_id`), sem apagar.
- **Teste:** `tests/test_protocolo.py` e `tests/test_regressao_revisao.py`.

## DEC-010 — Fechamento de brechas apontadas na revisão da Fase 3 (03/10/2026)

- **Hipótese:** todo artefato com arquivo (relatório, evidência) só deve existir no banco junto com o arquivo correspondente, e vice-versa.
- **Motivo:** revisão independente reproduziu relatório e evidência gravados sem arquivo, e arquivo sem registro.
- **Impacto:** `Nucleo.registrar` recusa `Relatorio`, `Evidencia` e `Diagnostico`; cada um tem método próprio. Arquivo gravado em temporário e renomeado de forma atômica; se o registro falha, o arquivo é removido. Revisões ordenadas pela gravação no banco, não pela data declarada; data de revisão no futuro é recusada. Parâmetros operacionais usados entram na fotografia do diagnóstico.
- **Teste:** `tests/test_regressao_fase3.py`.

## DEC-011 — Sincronização: fila no dispositivo, aplicação só pelo núcleo da central (03/10/2026)

- **Hipótese:** o dispositivo grava no SQLite local e enfileira; a central aplica cada item por `Nucleo.receber_sincronizacao`, que mantém a regra única de escrita (acesso → validação → gravação → auditoria na mesma transação).
- **Motivo:** DEC-005 já previa versão otimista e chave de idempotência; faltava o caminho entre dois bancos. Duas versões divergentes não podem ser decididas por máquina.
- **Impacto:**
  - Envia-se como o técnico dono do dispositivo (nova ação `SINCRONIZAR`, só TECNICO_CAMPO); a autoria do registro na central é sempre quem enviou.
  - Item novo igual ao já gravado = reenvio idempotente. Item com mesmo id/chave e conteúdo diferente, ou correção a partir de versão que a central já ultrapassou com conteúdo diferente = **conflito**: a versão do dispositivo fica guardada em `conflitos_sincronizacao`, a da central não muda e, se a demanda estava em AGUARDANDO_SINCRONIZACAO, vai a CONFLITO_SINCRONIZACAO (por `Nucleo.transitar`, ator interno SISTEMA).
  - Resolução só por COORDENADOR (`resolver_conflito_sincronizacao`, nova ação), com motivo: MANTER_CENTRAL ou ACEITAR_DISPOSITIVO (nova versão; histórico preservado). Evidência é imutável: só MANTER_CENTRAL. A demanda não volta sozinha; o coordenador transita depois.
  - Conflito aberto conta em `conflitos_abertos` e bloqueia a validação mesmo que a demanda não esteja em CONFLITO_SINCRONIZACAO.
  - Tentativas máximas e espera inicial (dobra a cada tentativa) ficam em `config/parametros.json`, rotulados AUTORAL; não têm fundamento externo.
- **Risco:** o canal é simulado (`CanalSimulado`); nada foi testado em rede real, aplicativo de campo ou Survey123. O dispositivo não recebia de volta a versão resolvida pela central (resolvido na Fase 5; ver DEC-016). Itens dependentes de um registro em conflito seguem o envio normal.
- **Teste:** `tests/test_sincronizacao.py`.

## DEC-012 — Concorrência: SQLite em WAL e versão de esquema (03/10/2026)

- **Hipótese:** WAL, `busy_timeout` e `BEGIN IMMEDIATE` bastam para várias conexões ao mesmo arquivo neste protótipo.
- **Motivo:** o `Repositorio` só era exercitado com uma conexão em memória.
- **Impacto:** arquivo em modo WAL; `PRAGMA user_version` = 1 (base para recusar backup de esquema mais novo). Banco em memória não muda.
- **Risco:** testes usam threads em uma máquina; não são prova de carga nem de sistema de arquivos em rede.
- **Teste:** `tests/test_concorrencia.py`.

## DEC-013 — Backup lógico, restauração e rollback por arquivos (03/10/2026)

- **Hipótese:** pasta com cópia consistente do banco (API de backup do SQLite), arquivos de evidência e relatório e manifesto com SHA-256 atende a RQ-44.
- **Motivo:** restauração só vale se for conferida: o backup é verificado antes de restaurar e o resultado é conferido depois (trilha de auditoria, contagens, hash dos arquivos).
- **Impacto:** `python -m gaema_sd.backup criar|verificar|restaurar|rollback`. Rollback move o estado atual para `<saida>.descartado-<hora>` (nunca apaga) e desfaz a troca se a restauração falhar. Backup anterior não é sobrescrito.
- **Risco:** manifesto não é assinado; quem controla a pasta pode refazê-lo (a cadeia da trilha ainda denuncia alteração de eventos). Ancoragem externa do último hash segue PENDENTE. Retenção (RQ-45, LA-06) segue PENDENTE. Não há agendamento nem armazenamento institucional.
- **Teste:** `tests/test_backup.py`.

## DEC-014 — Logs sem dado sensível por construção, filtro como segunda barreira (03/10/2026)

- **Hipótese:** o mais seguro é não logar conteúdo; o filtro mascara padrões óbvios (CPF, e-mail, `senha=`) e remove traceback.
- **Motivo:** mensagens de erro e o campo `motivo` da trilha podiam repetir texto digitado.
- **Impacto:** `auditoria.trilha.sanear_texto` aplicado a `motivo` e aos detalhes da trilha, ao erro guardado na fila e ao log (`observabilidade.py`). O log da sincronização leva só contagens e nomes de erro.
- **Risco:** nome de pessoa em texto livre não é detectável por padrão. Mascaramento por padrão pode, em tese, ocultar um número de 11 dígitos legítimo no motivo.
- **Teste:** `tests/test_seguranca.py`.

## DEC-015 — Acessibilidade do relatório: o que foi verificado (03/10/2026)

- **Hipótese:** verificações automáticas pegam as falhas estruturais mais comuns; não substituem leitor de tela.
- **Impacto:** link de salto, foco visível, estilo só na folha (sem atributo `style`), contraste calculado pela fórmula pública do WCAG 2.x (critério AA como referência, AUTORAL).
- **Risco:** leitor de tela e pessoas usuárias NÃO foram testados (RQ-74).
- **Teste:** `tests/test_acessibilidade.py`.

## DEC-016 — Reconciliação no dispositivo e retenção de envios em conflito (03/10/2026)

- **Hipótese:** a decisão do coordenador volta ao aparelho por consulta (o dispositivo pergunta pelos itens que enviou e ficaram em conflito), e a numeração de versões do aparelho pode diferir da central por um deslocamento fixo por registro.
- **Motivo:** (1) fechar a lacuna R-18 da Fase 4; (2) **defeito da Fase 4 reproduzido**: depois de um conflito, uma segunda correção do mesmo registro, já na fila, tinha base igual à versão atual da central e era aplicada por cima dela, sobrescrevendo a edição da central sem aviso.
- **Impacto:**
  - Envios posteriores da mesma entidade ficam **retidos** enquanto houver conflito sem decisão; o aparelho não corrige o registro nesse intervalo.
  - `Nucleo.consultar_decisoes_conflito` (ação `SINCRONIZAR`, auditada) devolve só conflitos RESOLVIDOS, com o motivo saneado, a versão atual e a versão resultante.
  - MANTER_CENTRAL: o aparelho grava a versão da central (uma gravação local), descarta os envios retidos (com registro) e guarda o deslocamento. ACEITAR_DISPOSITIVO: o aparelho só realinha versões (deslocamento) e reajusta a base dos retidos, que então são enviados. `Evidencia` (imutável) só registra a decisão.
  - Tabelas novas no aparelho (`decisoes_conflito`, `deslocamento_versao`), criadas sem mudar `VERSAO_ESQUEMA`.
  - A central não guarda de quem veio o conflito: a consulta é pelo hash do item, e qualquer técnico que o conheça pode vê-lo (RESTRITA, auditado).
- **Risco:** rede simulada; sem teste em aparelho. Decisão tomada enquanto o aparelho tem edições novas só em registros diferentes é tratada; edição local nova no mesmo registro é bloqueada até a decisão.
- **Teste:** `tests/test_reconciliacao.py` (inclui a reprodução do defeito; duas mutações no código foram pegas pelos testes).

## DEC-017 — Adaptadores ArcGIS só como interface; XLSForm gerado do domínio (03/10/2026)

- **Hipótese:** é possível preparar a integração sem declará-la: interfaces (`Protocol`), implementações que recusam, tradução pura e um XLSForm gerado dos mesmos enums e unidades do núcleo.
- **Motivo:** DEC-001 e LA-05 (nenhuma organização ArcGIS acessível); R-06 (modelo divergir do ArcGIS).
- **Impacto:**
  - Código em `src/gaema_sd/adaptadores/`; documentação, XLSForm em CSV e exemplo sintético em `adapters/arcgis/`. O CSV é gerado por `scripts/gerar_contratos.py` e conferido por teste; o `.xlsx` sai sob demanda.
  - Uma submissão = um ponto; só repetições de um nível. O formulário não define profundidade, repetições nem limiar; GPS ruim é alerta do núcleo, não bloqueio.
  - Formato de entrada da tradução **neutro** (definido aqui), porque o formato real de exportação do Survey123 não foi verificado.
  - Dependências de desenvolvimento novas, fixadas: `openpyxl` e `pyxform` (e as que ele exige). `pip-audit` sem achados em 03/10/2026.
- **Risco:** pyxform confere sintaxe XLSForm/ODK, não o comportamento no Survey123 Connect (R-23, R-24, R-27). O único aviso conhecido do pyxform (tamanho máximo de imagem) fica registrado, porque um valor seria invenção.
- **Teste:** `tests/test_xlsform.py`, `tests/test_adaptadores.py`.

## DEC-018 — Pacote de exportação em formato próprio, sem dados sensíveis (03/10/2026)

- **Hipótese:** um pacote JSON aberto com identificadores técnicos, estados, contagens, rótulos de validade e hashes serve de base de conversa com a equipe do Radar sem expor geometria ou texto livre.
- **Motivo:** RQ-67; o formato do Painel é desconhecido (LA-10); classificação de sigilo e base legal pendentes (LA-06, RQ-70).
- **Impacto:** `Nucleo.exportar_painel` (ação `EXPORTAR`, COORDENADOR e MEMBRO_MP; auditada com o hash do pacote); esquema em `schemas/exportacao-painel.schema.json`, gerado e conferido. Sem geometria, coordenadas, títulos, objetivos, referência interna nem pessoas. O critério de priorização é repetido como registrado por pessoa.
- **Risco:** pode ser lido como integração ou formato oficial (R-25); o pacote leva o campo `aviso`. Conteúdo dos relatórios dos marcos do art. 20 não está coberto (RQ-71 parcial).
- **Teste:** `tests/test_exportacao.py`.

## DEC-019 — Checklist de homologação sem aprovação; documentos conferidos por teste (03/10/2026)

- **Hipótese:** documentos institucionais só são confiáveis se algo os impede de ficar defasados ou otimistas.
- **Impacto:** `docs/homologacao.md`, `docs/pendencias.md`, `docs/integracao-radar-painel.md` e `docs/guia-capacitacao.md`. Teste exige: nenhuma linha do checklist aprovada, situação só `NÃO EXECUTADO`/`PENDENTE`/`EXECUTADO LOCALMENTE`, todo LA de `fontes.md` em `pendencias.md`, arquivos citados existentes, avisos obrigatórios no guia, gabarito do guia igual ao resultado da demonstração, e ausência das expressões vedadas.
- **Risco:** o teste de linguagem cobre só estes documentos; a regra continua valendo para os demais.
- **Teste:** `tests/test_documentos.py`.

## DEC-020 — Revisão independente das Fases 4 e 5: achados e correções (03/10/2026)

- **Hipótese:** um revisor separado, instruído a quebrar o que foi feito, acha o que os testes do autor não acharam.
- **Método:** um agente separado (de IA, não humano) rodou mais de mil cenários de falha e 35 mutações em cópia do repositório, sem editar nada. Cada achado foi reproduzido por um teste novo que **falhou no código anterior** e passa agora; 20 mutações nas correções novas foram todas pegas pelos testes.
- **Corrigidos (número do achado do relatório):**
  1. (alta) dado de campo aceito sem ponto/campanha, de usuário fora da equipe e com a demanda já adiante (alterava o que sustenta o diagnóstico) → origem, equipe e estado conferidos em `receber_sincronizacao`; reenvio idempotente segue valendo.
  2. (alta) erro de acesso transformava todo o campo em REJEITADO definitivo → `AcessoNegado` interrompe a rodada sem rejeitar; `reenfileirar_rejeitados` (não reenfileira o que a decisão do coordenador descartou).
  3. item sem arquivo de evidência travava a fila → vira REJEITADO e a fila segue.
  4. ACEITAR_DISPOSITIVO apagava alteração posterior da central do estado corrente → recusado se a versão mudou depois do conflito.
  5. e 16. backup "conferia" sem arquivos e confiava no manifesto → confere hashes contra o banco, contagens, eventos, conflitos, lista fechada, sem link simbólico, `-wal` órfão no destino, manifesto malformado e CLI com banco inexistente; `criar_backup` verifica o que criou.
  6. e 11. tradução descartava fotos e nota de acesso em silêncio, e repetição de penetrometria duplicada colidia → erro explícito (`ignorar_nao_traduzidos`, `campos_de_campanha`).
  7. id de registro formava caminho do relatório → UUID obrigatório e conferência do caminho.
  8. pacote de exportação levava id de usuário e texto livre do protocolo → só papéis; categoria e rótulo só em padrão fechado; código de categoria do protocolo restrito; id opaco.
  9. `observador_id` forjável (alimentava a regra de independência do revisor) → autoria imutável e igual ao usuário.
  10. XLSForm obrigava sim/não e usava `now()` → presença não obrigatória ("não observado" = em branco); sem valor padrão.
  12. CRIAR reenviado após alteração da central virava conflito falso → compara com a versão 1 do histórico.
  13. falha ao mover a demanda perdia o conflito → conflito gravado e auditado antes; a transição é tentada depois e a cada reenvio.
  14. técnico B lia decisão de A → coluna `enviado_por`; **esquema 2** com migração do 1 (17).
  15. aplicar a mesma decisão duas vezes desfazia trabalho novo → idempotente; descartes passam a ser auditados.
  18. integração ATIVA em ambiente de desenvolvimento → recusada.
  19. e 20. guia e gabarito imprecisos (ponto da interrupção; conflito só muda a demanda em AGUARDANDO_SINCRONIZACAO; papéis; mascaramento) → corrigidos e conferidos por teste; mascaramento de CPF cobre mais formatos e a chave sensível não casa pedaço de palavra; testes novos para contagens e último hash do manifesto e para a permissão no caminho de conflito.
- **Não corrigidos (limites aceitos e registrados):** `Nucleo.registrar` direto na central não aplica as regras de origem/equipe/estado, porque o aparelho usa o mesmo método sem ter a campanha (R-28, H-S07); a fila do aparelho é estado local e grava fora da trilha (os descartes por decisão agora são auditados); trilha truncada e banco trocado com manifesto refeito seguem possíveis para quem controla a pasta (R-19, ancoragem externa PENDENTE); conflitos antigos (esquema 1) ficam visíveis a qualquer técnico (`enviado_por` vazio).
- **Risco:** o revisor foi um agente de IA; não substitui revisão humana ou de terceiros (H-S02, R-30).
- **Teste:** `tests/test_regressao_revisao_f4f5.py`, `tests/test_regressao_revisao_f4f5_b.py`.

## DEC-021 — Modo da instalação: a central confere toda entrada de campo (03/10/2026)

- **Contexto:** R-28: `Nucleo.registrar` direto não conferia origem, equipe e estado, porque o aparelho usa o mesmo método sem ter a campanha.
- **Decisão:** `Nucleo(..., modo="central" | "dispositivo" | "livre")`. Em "central" (padrão) toda escrita de dado de campo confere origem, equipe e estado de coleta; "dispositivo" grava local e enfileira; "livre" só em testes. O modo é somente leitura depois de criado. Na revisão da Fase 6 (DEC-026) a regra passou a valer também para o registro **gravado** e o vínculo (ponto/campanha) ficou imutável.
- **Risco:** quem cria o `Nucleo` escolhe o modo; a interface recusa qualquer modo que não seja "central".
- **Teste:** `tests/test_modo_central.py`, `tests/test_regressao_fase6.py`.

## DEC-022 — Âncora externa da trilha (03/10/2026)

- **Contexto:** R-19: quem controla a pasta pode truncar a trilha ou refazê-la inteira com o manifesto do backup.
- **Decisão:** âncora = número de eventos + último hash + data, com selo de forma; gerada pelo sistema (`Nucleo.gerar_ancora`, CLI `backup ancorar`, botão na tela de auditoria) só se a cadeia confere; conferida em `verificar_auditoria` e `verificar_backup`. Na interface a âncora é **colada** (até 4 KiB), nunca lida por caminho do servidor.
- **Limite:** a âncora só protege se for guardada por quem não controla o banco; o selo é recalculável por quem tem o arquivo. Quem guarda e onde é decisão institucional (PENDENTE).
- **Teste:** `tests/test_ancora.py`, `tests/test_regressao_fase6.py`.

## DEC-023 — Rodada do aparelho (03/10/2026)

- **Decisão:** `Sincronizador.rodada()` = consulta as decisões de conflito e depois envia a fila; resume em `ResumoRodada`. Comando de simulação: `python -m gaema_sd.sincronizacao simular PASTA` (`scripts/demo_sincronizacao.sh`). Na interface, o botão "Sincronizar agora" chama a rodada.
- **Limite:** canal e aparelho simulados (R-17).
- **Teste:** `tests/test_rodada.py`.

## DEC-024 — Interface local de operação (03/10/2026)

- **Decisão:** WSGI da biblioteca padrão, só em 127.0.0.1; Jinja2 com escape; sem JavaScript; CSP `default-src 'none'`; conferência de Host (contra DNS rebinding) e de Origin; token CSRF; cookie HttpOnly e SameSite=Strict; `Referrer-Policy: same-origin`; uma thread por conexão com **uma trava única** em volta do núcleo (o corpo é lido antes da trava, com limite de 64 KiB e tempo máximo de conexão); sessões anônimas com teto próprio e expiração por tempo (8 h, AUTORAL). Toda regra, acesso e auditoria seguem no `Nucleo`.
- **Login:** escolhe-se um usuário SINTÉTICO de teste. **Não há autenticação real** (R-31).
- **Alternativa descartada:** framework web completo (mais dependências, sem ganho para um protótipo local).
- **Teste:** `tests/test_interface.py`, `tests/test_interface_uso.py`, `tests/test_regressao_fase6.py`.

## DEC-025 — Redesenho para quem não programa (03/10/2026)

- **Decisão:** linguagem comum (`interface/linguagem.py`: 23 situações com nome, tom e próxima ação; papéis; mensagens "o que houve / como resolver"); identidade visual própria (verde sóbrio, temas claro e escuro, contraste AA calculado; nada copiado do SIPADE nem do Radar Ambiental); situação por ícone + texto; escala tipográfica fixa; botões sem permissão desabilitados com motivo; Campo com barra de rede/fila/última sincronização e coleta em 4 etapas com rascunho local; mapa SVG com escala aproximada e lista sincronizada; relatório em A4.
- **Verificação:** navegador real automatizado (`scripts/verificar_interface.js`: 83 telas em 360 e 1280 px, claro e escuro, zoom 200%, axe-core 4.13). Só verificações automáticas; leitor de tela e pessoas usuárias NÃO EXECUTADOS.

## DEC-026 — Revisão independente da Fase 6 e verificação com navegador (03/10/2026)

- **Método:** agente de IA separado revisou o commit 542dd82 (interface, modo central, âncora, rodada, backup), com scripts próprios e 74 mutações (47 mortas). 15 achados (1 alto, 6 médios, 8 baixos), todos reproduzidos de novo contra a árvore corrigida.
- **Corrigidos:** (1, alto) atualização movia dado de campo de outra demanda e não conferia o registro gravado → vínculo imutável e conferência do gravado; (2) conflito aceito depois da coleta e "sequestro" de ponto por CRIAR com id alheio → recusados; (3) campo da âncora lia caminho do servidor antes da permissão → âncora colada, permissão primeiro, limite de tamanho; (4) `Content-Length` negativo e conexão parada travavam o servidor → recusa, threads com trava única, tempo máximo; (5) GETs anônimos derrubavam sessões → teto para anônimas e prazo; (6) técnico movia e listava demanda de outra equipe → recusado e filtrado; (7) histórico expunha trilha a quem não audita → só mudanças de situação, sem pessoas nem motivo; (8) evidência com observação de outra campanha → recusada; (9) modo do núcleo mutável → somente leitura; (10) CLI da âncora com traceback e ancorando trilha adulterada → mensagens e recusa; (11) token não ASCII dava 500 → 403; (13) backups no mesmo segundo e simultâneos → mensagem clara e reserva atômica; (14) banco legado sem versão → migração da coluna; (15) textos que prometiam demais → "cadeia conferida; sem âncora não exclui reescrita" e "o aparelho só sabe quando consultar". Também: campo repetido no formulário recusado; `/sair` encerra a sessão no servidor; mutantes sobreviventes de permissão e auditoria cobertos por teste.
- **Achado da verificação com navegador (não da revisão):** com `Referrer-Policy: no-referrer` o Chromium manda `Origin: null` em todo formulário, e a interface recusava o próprio login. Os testes sem navegador não pegavam. Corrigido para `same-origin`, com teste.
- **Não corrigido (registrado):** a trilha é lida inteira a cada página (12; R-34); pontos do mapa com ~32 px a 360 px (R-35).
- **Risco:** o revisor é um agente de IA (R-30).
- **Teste:** `tests/test_regressao_fase6.py` (mutações nas correções: 5 de 6 mortas; a sobrevivente é equivalente).

## DEC-027 — Cabeçalho institucional e endosso configurável (03/10/2026)

- **Contexto:** pedido do usuário: o relatório deve trazer a identificação do MPTO, do CAOMA e do GAEMA, sem sugerir chancela que não existe.
- **Decisão:**
  - O logo fornecido pelo usuário fica em `assets/logo-mpto-gaema.png`, com o hash conferido por teste. No HTML ele vai embutido (`data:`), porque o relatório não tem recurso externo; no PDF, como imagem.
  - O logo aparece **só no cabeçalho do relatório**; a interface mantém a identidade própria (DEC-025).
  - A frase institucional vem de uma única função, `relatorio/institucional.py::linha_institucional`.
  - O endosso vem só de `config/endosso.json`, vazio por padrão, e só vale com número e data do ato válidos e não futuros em relação à emissão. **Na dúvida (campo vazio, parcial ou malformado, arquivo ausente), o relatório sai como não endossado.**
  - O estado do endosso ("sem endosso" ou "ato X de DD/MM/AAAA") fica **impresso no próprio arquivo**, cujo hash é registrado na emissão. `config/endosso.json` não é auditado nem entra no backup: mudar o arquivo só afeta relatórios emitidos depois (R-36).
  - O número do ato precisa ter ao menos um dígito; a data, ano a partir de 2000 (AUTORAL).
- **Também:** tabela de pontos com coordenadas em uma linha; mapa do relatório maior e centralizado (640×420 no HTML, largura útil no PDF); títulos do PDF presos ao conteúdo seguinte; tabelas curtas do HTML não se partem.
- **Risco:** R-36.
- **Teste:** `tests/test_relatorio_institucional.py`.

## DEC-028 — Revisão do PR 4 antes da mescla (03/10/2026)

- **Método:** agente de IA separado revisou todo o PR 4 em cópia, com scripts próprios e mutações.
- **Corrigidos, com teste de regressão:**
  1. "Aceitar o aparelho" podia trocar a autoria e a chave de envio → mesma conferência de `atualizar` (`_exigir_identidade_inalterada`).
  2. O técnico de outra equipe lia, pelo id, a demanda, o resumo, o histórico, os pontos e as campanhas → recusa e filtro de equipe em `ler`, `resumo_demanda`, `historico_de` e `listar` dos tipos ligados à demanda.
  3. Nenhum teste garantia a trava única do servidor (sem ela, dezenas de erros 500 com 8 usuários) → teste com servidor real e usuários em paralelo.
  4. Número do ato sem dígito e ano 0001 aceitos → exigidos dígito e ano a partir de 2000.
  5. A DEC-027 dizia mais do que o código fazia sobre o registro do endosso → texto corrigido.
  6. Mutações sobreviventes (data do endosso na emissão, frase com endosso incompleto, reserva do backup) → agora pegas.
- **Risco:** revisor é agente de IA (R-30).
- **Teste:** `tests/test_regressao_fase6.py` (`test_pr4_*`), `tests/test_relatorio_institucional.py`.

## DEC-029 — Teste pelo navegador no GitHub Codespaces (03/10/2026)

- **Contexto:** o usuário quer testar a interface no navegador sem instalar nada. O Codespace dele estava na `main` antes do PR 4, sem a interface.
- **Achado (reproduzido):** o encaminhamento do Codespaces entra no contêiner por 127.0.0.1, então a interface continua escutando só ali. Mas o navegador chega com o endereço público (`<codespace>-8765.app.github.dev`, em https). A conferência de Host recusava esse endereço ("400 – Endereço não permitido") e a de Origin esperava `http://`.
- **Decisão (mudança mínima):** `interface/app.py::hosts_codespaces`.
  - Só quando `CODESPACES=true` e existem `CODESPACE_NAME` e `GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN` (valores conferidos por expressão regular), a interface aceita **exatamente** `<CODESPACE_NAME>-<porta>.<domínio>`, com origem `https://` desse endereço.
  - Fora do Codespaces nada muda.
  - Continuam valendo: servidor só em 127.0.0.1, CSRF, cookie restrito, mesma origem, recusa de outros endereços e origens. A porta segue **privada** (padrão do Codespaces).
- **Ambiente:** `.devcontainer/devcontainer.json` (Python 3.12, `pip install -r requirements-dev.txt`, porta 8765 com abertura do navegador, início por `scripts/interface.sh`). O script não abre duas vezes na mesma porta.
- **Regras de negócio, acesso e auditoria:** inalteradas.
- **Limite:** testado simulando o encaminhamento (conexão em 127.0.0.1 com o Host público). **Não testado num Codespace real.**
- **Teste:** `tests/test_codespaces.py`; suíte completa também em Python 3.12 (475 testes; um aviso interno do reportlab sobre Python 3.14).

## DEC-030 — Rodada 1: abrir de verdade (05/10/2026)

- **PRs:** PR 6 mesclado depois da suíte (481 testes passaram, 1 pulado). PR 5, de outra sessão, fechado com comentário. Os itens exclusivos dele vieram para esta rodada: porta 8765 marcada `"visibility": "private"` e CSS da tabela da interface.
- **Cookie:** recebe `Secure` quando o pedido chega pelo endereço https do Codespaces. No acesso local por http fica sem `Secure`, senão o navegador descarta o cookie e o login falha. Seguem `HttpOnly`, `SameSite=Strict` e `Path=/`.
- **Cabeçalho `Server`:** passa a ser `GAEMA-SD`, sem a versão do Python. O `wsgiref` só escreve o dele quando a aplicação não define um.
- **Tabela de pontos da interface:**
  - cabeçalho sem quebra no meio da palavra ("Longitude");
  - números sem quebra em tela larga;
  - selos ("selecionado", "acima do limite") na linha de baixo e com quebra permitida.
  - Medido no navegador: a tabela cabe na coluna a 360 e 1280 px. O roteiro `scripts/verificar_interface.js` passou a medir isso.
- **CI:** `.github/workflows/testes.yml` roda a cada push e pull request: testes, demonstração e `pip-audit`. Só leitura, sem segredos.
- **Teste:** `tests/test_rodada1.py`, `tests/test_codespaces.py`.

## DEC-031 — Login recusado no Codespace real: origem pública com Host local (05/10/2026)

- **Sintoma (CODESPACE REAL, testado pelo usuário):** a página abriu em `https://<codespace>-8765.app.github.dev/entrar`. Ao tocar em "Entrar como Coordenador", apareceu "Pedido recusado: veio de outra página que não esta interface".
- **Causa (confirmada pelo código e pelo sintoma):**
  - A página abriu, então o Host recebido estava na lista aceita.
  - Se o Host fosse o endereço público, a origem esperada seria a mesma do navegador e o login passaria.
  - Logo, o encaminhamento do Codespaces entrega `Host: localhost:8765` (ou `127.0.0.1:8765`). A conferência esperava `http://localhost:8765` e recebia `Origin: https://<codespace>-8765.app.github.dev`.
  - A documentação pública do GitHub sobre encaminhamento de portas não informa o Host entregue. O teste simulado da DEC-029 supôs o Host público e por isso não pegou o caso.
- **Correção (mínima):**
  - Dentro de um Codespace, a origem `https://` do endereço calculado por `hosts_codespaces` também é aceita quando o Host é local. O endereço vem **só** das variáveis do GitHub, nunca de `X-Forwarded-Host` nem de outro cabeçalho do cliente. Fora do Codespace nada muda.
  - **Cookie:** `Secure` também quando o Host é local e `X-Forwarded-Proto: https`. Esse cabeçalho só **acrescenta** proteção, nunca aceita endereço nem origem. Sem ele, o cookie sai sem `Secure` e o login continua funcionando.
  - **Redirecionamentos e links:** já eram relativos (`/painel`), sem endereço absoluto a corrigir.
  - **Textos** (`interface/linguagem.py`): no Codespace, a mensagem de erro e o rodapé falam do "endereço do seu Codespace" em vez de "127.0.0.1" e "só neste computador".
- **Teste:** `tests/test_codespaces.py` (`test_caso_real_*`, `test_cabecalhos_do_cliente_nao_ampliam_o_que_e_aceito`, `test_cookie_secure_pelo_encaminhamento_com_host_local`, `test_textos_no_codespace_*`, `test_fora_do_codespace_*`). Os 4 primeiros falharam no código anterior.

## DEC-032 — Login ainda recusado no Codespace real: origem tolerante e diagnóstico na tela (05/10/2026)
- **Fato:** com o código da DEC-031 já rodando (textos novos na tela), o login continuou recusado no Codespace real. A origem que o navegador/encaminhamento entrega ainda não é conhecida com certeza; a DEC-031 foi um palpite.
- **Decisão:** só dentro do Codespace (variáveis do GitHub presentes), a conferência de `Origin` aceita também `null` e o endereço do próprio Codespace/localhost em `http` ou `https`. Outro site, outro Codespace, endereço com sufixo, `usuario@` ou caminho continuam recusados. Fora do Codespace nada muda.
- **Por que é aceitável:** o token CSRF e o cookie `SameSite=Strict` seguem exigidos; um site de fora não tem nenhum dos dois. A porta é privada e os dados são sintéticos. Ainda é uma conferência a menos (R-39).
- **Diagnóstico:** no Codespace, a mensagem de recusa mostra o endereço e a origem recebidos (texto escapado, limitado a 120 caracteres). Serve para descobrir o valor real se ainda falhar; remover quando houver Codespace real validado.
- **Teste:** `tests/test_codespaces.py` (`test_codespace_aceita_origem_nula_*`, `test_codespace_recusado_mostra_*`, `test_fora_do_codespace_origem_nula_*`). CODESPACE REAL: reteste pendente.

## DEC-033 — Rodada 2: coleta de campo completa (05/10/2026)
- **Ambiente do ponto (etapa 3 de 5):** altura do pasto (número + unidade cm/m/mm), tipo de solo e formação geológica (texto livre "como consta no mapa consultado", com a fonte em campo próprio, que vai para a nota), chuva nas últimas 48 h (sim/não/não sei + nota). Usa as variáveis que já existiam no domínio (`ALTURA_PASTO`, `TIPO_SOLO`, `FORMACAO_GEOLOGICA`, `PRECIPITACAO_RECENTE`). **Sem lista de solos ou de formações, sem faixa de altura e sem limite de chuva**: não há fonte validada (LA-04). Campo em branco ou "não sei" não gera registro.
- **Fotos por ponto:** `multipart/form-data` aceito **só** em `POST /campo/coleta/foto`, lido fora da trava com limite próprio (`interface_foto_maximo_bytes`, AUTORAL, 10 MiB) e interpretado pela biblioteca padrão (`email.parser`), sem dependência nova. Conteúdo conferido por `validar_anexo` (assinatura do arquivo, tipo declarado, extensão); só JPEG e PNG (PDF não é foto). Nome com caminho vira só o nome final; o arquivo no aparelho é gravado pelo hash. No máximo `interface_fotos_por_ponto` (AUTORAL, 5) por ponto. Ao salvar, cada foto vira `Evidencia` com `ponto_id` e `campanha_id`, enviada pela fila (`Dispositivo.coletar`) e gravada na central por `Nucleo.registrar_evidencia`. Retirar foto ou descartar o rascunho apaga o arquivo local.
- **Sim / não / não observado:** o rótulo inteiro é o alvo de toque (≥ 44 px, medido 92×44 px no navegador), foco visível e estado marcado também por borda grossa e negrito (não só cor).
- **Mapa:** link "Ir para a lista de pontos (alternativa ao mapa…)" antes do mapa; a tabela passa a se chamar "Lista de pontos (alternativa ao mapa)".
- **Contrastes "a revisar":** são os textos do SVG do mapa; conta à mão em `docs/acessibilidade-contraste.md` (todos ≥ 4,5:1 ou ≥ 3:1); teste recalcula a partir das cores.
- **Relatório:** "Longitude" confirmada em uma linha (A4 e 360 px); o mapa passava 2 px da largura por causa da borda — corrigido (`box-sizing: border-box`). Em tela de 360 px as tabelas do relatório rolam de lado: o relatório é documento A4 (R-40).

## DEC-034 — Rodada 3: telas do escritório (05/10/2026)
- **Criar demanda pela tela (só ANALISTA_TRIAGEM):** uma ação grava, **numa transação só** (`Nucleo.registrar_em_lote`), a fonte (`FonteDado` REGISTRO_MANUAL), a área indicada (`AreaCandidata`), o `Alerta`, a `AreaInteresse` (DE_CANDIDATA) e a `Demanda` (nasce CANDIDATA). Cada criação é auditada. Se uma falhar, nada fica gravado e a recusa do lote é auditada. Recorte por retângulo (latitude/longitude mínima e máxima). O método diz "registro manual na interface (sem triagem por satélite)". Para o coordenador, o botão aparece desabilitado com o motivo, porque só o analista registra área candidata (matriz de acesso, inalterada).
- **Município:** campo opcional `Demanda.municipio`, em texto como informado. Não há cadastro de municípios e o campo não identifica imóvel; também não entra na exportação. Contratos regerados.
- **Usuários de teste:** entidade nova `PedidoAcesso` (21ª), na tabela genérica `registros`, sem mudar a versão do esquema.
  - O visitante pede pela página de entrada por meio do processo `visitante-pedido-acesso` (papel SISTEMA, ação `PEDIR_ACESSO_TESTE`). Identificador obrigatoriamente `usuario-sintetico-…`. ADMINISTRADOR e SISTEMA não podem ser pedidos.
  - Pedidos pendentes têm limite AUTORAL: `interface_pedidos_acesso_pendentes_max` = 20.
  - Só o ADMINISTRADOR decide (`DECIDIR_ACESSO_TESTE`), com motivo, e a decisão não volta atrás. Alteração por fora é recusada.
  - Aprovado, o usuário aparece na lista de entrada.
  - **Sem autenticação real (R-31)**, dito na entrada e na tela de acessos.
- **Equipe e vistoria:**
  - `Nucleo.definir_equipe`: só o coordenador (`GERIR_EQUIPE`), antes da atribuição.
  - "Agendar vistoria" cria `CampanhaVistoria` com a equipe da demanda, quando ela está ATRIBUIDA. O protocolo descritivo vem primeiro na lista; a interface publica o protocolo descritivo no cenário de demonstração.
  - "Missão baixada" é declarada pela pessoa (aparelho simulado): sem a declaração, a demanda não vai para EM_CAMPO.
  - O técnico só agenda vistoria da própria equipe (regra nova no núcleo).
- **Filtros do painel:** situação, equipe, município (parte do nome) e data de criação, por GET. Só recortam a lista que o núcleo já devolve ao usuário; o técnico continua vendo só a própria equipe.
- **Autoatribuição pelo técnico:** parâmetro `autoatribuicao_tecnico` = **false** (AUTORAL; visto em protótipo público, V-14; decisão institucional pendente).
  - DEMANDA_ABERTA → ATRIBUIDA aceita também TECNICO_CAMPO, com a pré-condição nova `autoatribuicao_permitida`: parâmetro ligado **e** técnico na equipe definida. O coordenador não é afetado.
  - `docs/estados.md` foi regerado.

## DEC-035 — Rodada 4: entrada de áreas candidatas por importação (05/10/2026)
- **Importação:** `Nucleo.importar_candidatas(ator, texto, formato)`, só para ANALISTA_TRIAGEM (`REGISTRAR_AREA_CANDIDATA`, matriz inalterada).
  - **Formatos:** GeoJSON (FeatureCollection de Polygon/MultiPolygon) ou CSV com `geometria_wkt`.
  - **Leitura pura** em `src/gaema_sd/importacao/` (sem rede).
  - **Cada item é conferido:**
    - geometria por `validar_poligono_wkt`;
    - data AAAA-MM-DD não futura;
    - origem declarada obrigatória;
    - duplicidade pelo hash da geometria normalizada (shapely `normalize`, 7 casas), no próprio arquivo e contra o banco. O hash fica gravado em `chave_deduplicacao`.
  - **Gravação:** os aceitos entram numa transação, cada um com CRIAR. A importação gera o evento `IMPORTACAO_CANDIDATAS`, com contagens e o hash do arquivo. Os recusados aparecem um a um, com motivo.
  - **Fonte:** uma `FonteDado` por fonte declarada, com proveniência PENDENTE.
  - **Limites AUTORAIS:** `importacao_max_bytes` (1 MiB) e `importacao_max_itens` (200).
  - **Envio:** multipart também nesta rota, com limite próprio (`limite_multipart`).
- **Campos novos (opcionais) na AreaCandidata:** `origem_declarada` e `incerteza`, ambos em texto declarado; o sistema não calcula nem inventa número. Contratos regerados. Exemplos sintéticos em `fixtures/sinteticos/importacao/`.
- **Ação humana:** a tela "Áreas candidatas" mostra origem, incerteza, fonte e data. Uma área só vira alerta ("Gerar alerta desta área", com origem e justificativa) e depois demanda ("Abrir demanda desta área", que cria a área de interesse e a demanda juntas) por decisão de uma pessoa, auditada. A importação não cria alerta nem demanda.
  - **Quem decide:** a matriz atual dá isso a quem tem `REGISTRAR_ALERTA` e `REGISTRAR_DEMANDA`, ou seja, analista e coordenador.
- **Lacuna registrada:** README e `docs/pendencias.md` (LA-03) dizem que **não existe triagem por satélite**, processamento de imagem nem NDVI.

## DEC-036 — Rodada 5: auditoria escrita (05/10/2026)
- **`docs/auditoria-comparativa.md`:** 25 funções públicas do SIPADE, cada uma com as colunas fonte (F1, F2, F11 e F12, com as observações V-xx), o que o GAEMA SD tem, teste que cobre, lacuna e prioridade sugerida. A prioridade é AUTORAL; quem decide é o coordenador. Compara-se só função; nada foi copiado. Teste confere que cada teste citado existe.
- **Divergência 3 × 4 mantida sem conciliar:** são 3 estados no vídeo F11 e 4 cenários no site F1. O pedido falava em "artigo", mas as 3 categorias vêm do vídeo F11 e não do artigo F2; isso ficou anotado.
- **`docs/pendencias.md`, seção 4, "Decisões do coordenador (não implementadas)":**
  - vínculo opcional com imóvel ou procedimento (DEC-006 é a fronteira técnica e jurídica; ver DE-07 e V-08);
  - quem faz a vistoria e curso (H-I01, V-10, V-13);
  - protocolo científico (LA-02, LA-04);
  - ArcGIS (LA-05, LA-10);
  - marca e endosso (H-I08);
  - autoatribuição;
  - autenticação real;
  - revisão humana;
  - leitor de tela;
  - teste com pessoas do CAOMA.
- **ABRAMPA SOLOS:** o PDF não está no repositório. Nenhum item foi listado, e um teste impede lista sem o documento.

## DEC-037 — Rodada 6: Codespace real, demonstração com áreas candidatas, GPS e menu (06/10/2026)
- **Codespace real (teste do usuário, 05/10/2026):** a página abre e o login do Coordenador funciona. Coleta, foto e relatório no Codespace seguem NÃO EXECUTADOS. A origem tolerante da DEC-032 continua ativa (R-39), porque o valor real de `Origin` não foi registrado; voltar à regra estrita fica para quando ele for conhecido.
- **Demonstração (`--demo`):** passa a criar 3 áreas candidatas SINTÉTICAS (`cenario.preparar_areas_candidatas`), com origem e incerteza declaradas. Elas entram pelo caminho auditado `Nucleo.importar_candidatas` e não viram alerta nem demanda. A preparação foi extraída para `interface/__main__.py::criar_cenario_demo`.
- **GPS:** o limite de 10 m (`gps_precisao_maxima_m`) foi listado em `docs/pendencias.md`, seção 5, como valor provisório sem fonte, a validar.
- **Menu:** os itens não quebram mais por dentro (`white-space:nowrap`); a lista continua quebrando entre itens. Medido a 360 e 1280 px.
- **Achado na captura a 360 px:** a situação inicial dizia "Área indicada por satélite", mas não existe triagem por satélite (DEC-035). Passou a "Área indicada (sem conclusão)", com teste.

## DEC-038 — Calculadora CAOMA de Dano Ambiental em subpasta própria (11/12/2026)
- **Onde fica:** `calculadora-caoma/`, como projeto separado dentro deste repositório, porque é o único repositório e a única branch em que a sessão podia gravar. Pode ser movida para repositório próprio sem alteração: não depende de nada do GAEMA SD.
- **Arquitetura:** `packages/core` (TypeScript puro; único lugar onde existe conta; datas entram como parâmetro), `packages/params` (tabelas de triagem versionadas em JSON), `apps/web` (React + Vite, PWA), `apps/mobile` (Capacitor) e `apps/desktop` (Tauri) só com scripts e README.
- **Fonte:** Nota Técnica CAOMA sobre quantificação do dano ambiental, versão 8.2 (minuta entregue pelo usuário; não foi copiada para o repositório). Tabelas de triagem transcrevem os Quadros A5 e A7 e a seção 5.7; a data-base dos custos do Quadro A7 ficou PENDENTE; câmbio e material combustível não têm padrão.
- **Método:** testes primeiro. Os valores dos exemplos das seções 9.1 a 9.3 foram reproduzidos sem ajuste de constante. Achado relatado: no Quadro A5, a célula "1 ano, recuperação em 10 anos" (com desconto) dá 0,3449 pela fórmula e a nota traz 0,35.
- **Escolhas de implementação** (prazo fracionário no desconto, déficit inicial diferente de 100% no fator simples, perda passada por intervalos e outras): listadas no README da pasta, seção 7, para conferência do CAOMA.
- **Identidade:** paleta e tipografia do sistema visual indicado pelo usuário; sem a marca do MPTO e sem o símbolo desse sistema; ícone próprio e provisório.
- **Só dados sintéticos:** os exemplos são os hipotéticos da própria nota.

## DEC-039 — Calculadora CAOMA, versão 0.2.0: espera até a recuperação, esquema 3, versão de artefato (11/12/2026)
- **Espera D (seção 5.3 da nota):** a perda futura passa a ser A × [d × D + (d − r) × tR/2 + r × tR]. Com D = 0, o resultado é o da versão anterior. O cenário de referência do Quadro 4 entra só para comparar, fora dos subtotais. O arquivo do caso sobe para o esquema 3, com migração testada.
- **Área do projeto:** em branco, segue a área que a conta pede; informada e menor, gera aviso com o que falta. Diferença só de arredondamento a uma casa não gera aviso.
- **Compensação em dinheiro:** não há projeto executado; o crédito de carbono do projeto é zero.
- **Triagem:** incêndio e mata ciliar ou de galeria em modo de triagem geram aviso (seções 1 e 5.1 da nota), sem bloquear.
- **Fator 3,67 mantido.** Os valores em tCO₂ por hectare do Quadro A7 fecham com 44/12; o texto da nota, o Protocolo do CNJ e o exemplo da seção 9.1 usam 3,67. Nenhuma constante foi ajustada; a diferença (146,5 contra 146,4 no cerrado típico) foi relatada para o CAOMA decidir.
- **Linguagem:** rótulos em palavras comuns; símbolos só na ajuda. Frases literais do Anexo V ficam separadas das explicações da calculadora, e um teste acusa alteração nas literais, que foram comparadas com a nota na matriz de citações.
- **Dois alvos de distribuição:** `npm run build` (aplicativo instalável, funciona sem internet) e `npm run build:artefato` (página de artefato do Claude, sem service worker, com salvamento pelo recurso do Claude). As contas e as telas são as mesmas. O uso corrente indicado é o aplicativo instalável em endereço com HTTPS; o artefato serve para mostrar e testar.
- **Citações:** matriz de conferência em `calculadora-caoma/docs/`. REsp 2.200.069/MT lido no portal do STJ; Recomendações CNJ nº 145/2023 e nº 156/2024 lidas no portal de atos do CNJ; parâmetros do Protocolo lidos no PDF do Anexo II; Constituição lida no portal da Câmara. Texto da Portaria Ibama nº 118/2022: não aberto (pendência).
- **Limite:** as leituras críticas desta rodada foram feitas por agentes de IA e não valem como revisão humana nem de terceiros.

## DEC-040 — Calculadora CAOMA, versão 0.3.0: três módulos (NT 026, 027 e 028/2026) (11/12/2026)
- **Módulos:** desmatamento (NT 026/2026), incêndio (NT 027/2026) e mineração (NT 028/2026), cada um com caso, cálculo, passos, resultado e documentos próprios; o incêndio saiu do desmatamento, e os casos antigos de incêndio são convertidos com aviso.
- **Nomes das notas:** "NT 026/2026", "NT 027/2026", "NT 028/2026", sem versão; teste com expressão que detecta versão de nota e não alcança ferramenta externa.
- **Rito e atribuição separados**, com regra e fonte; circunstâncias em três estados; "não apurado" mantém a faixa mais exigente possível e registra a diligência.
- **Estados de parcela** (quantificada, não aplicável, zero comprovado, pendente de prova, exige perícia); parcela sem prova nunca vale R$ 0.
- **Compensação dos módulos novos:** 20,25 ha-ano por hectare de projeto, sem desconto; resíduo ÷ 0,9. Custos de referência de 2018 (TNC), editáveis, com o orçamento do caso prevalecendo.
- **Desmatamento:** valores mantidos; tE, tA e dA; restauração adicional; recomposição no local separada após 22/7/2008; duas moedas; limite de viabilidade com justificativa; referência de arbitramento do dano moral coletivo só no bloco do dano moral (decisão do usuário, que substitui, só nesse bloco, a trava anterior contra fração do valor da terra e ajustes de conduta; nenhum fator toca parcela material).
- **Documentos:** memória de cálculo com fórmulas e critérios gerada com o resultado; Word e PDF no padrão de formatação das notas do CAOMA (Times New Roman 12, justificado, recuo de 1,25 cm, quadros numerados), sem a marca do MPTO; fonte do PDF Liberation Serif (SIL OFL 1.1).
- **Conflitos:** registrados na tela, na memória e em `conflitos.ts`; nenhum escolhido em silêncio. Dois aguardam decisão.
- **Limite:** atribuição conferida só contra as notas; os atos do MPTO não foram abertos.

## DEC-041 — Calculadora CAOMA, versão 1.0.0: correções da auditoria (11/12/2026)
- **Número:** preparada como 0.3.1 e publicada como 1.0.0 a pedido do usuário. O número não indica conferência do CAOMA nem uso em caso real; a faixa "Versão de teste" continua.
- **Downloads:** no build de artefato, sem `window.claude` ou sem resposta do canal "downloads" em 6 s, usa-se o download comum do navegador; recusa ("declined") no Claude não cai no download comum. Teste `apps/web/e2e/artefato.mjs`.
- **Custos de referência:** incêndio e mineração usam a Portaria Ibama nº 118/2022 (DOU, seção 1, n. 193, p. 71, 10/10/2022), Tabela 3, Cerrado, sem atualização, tabela `custos-ibama-118-cerrado`; técnica (condução, plantio total, semeadura) e formação (savânica, florestal) separadas; atualização monetária só com índice e período. Desmatamento mantém os valores da NT 026/2026 (Portaria × 1,201, conforme a orientação do CAOMA informada pelo usuário). Esquema dos módulos de incêndio e de mineração = 2.
- **Desmatamento, pisos (NT 026/2026, seção 8.7):** soma de toda a supressão irregular do evento, cada hectare uma vez; limite da área de preservação permanente como hipótese adicional; Gaema pela soma das supressões irregulares do imóvel (campo `areaIrregularImovelHa`), pendente sem ela.
- **Mineração, agregação (NT 028/2026, seção 3.3):** padrão = maior perda por componente; alternativa = pesos declarados que somam 1, com justificativa; soma diferente de 1 bloqueia.
- **Incêndio, faixa 3:** mantida conforme a NT 027/2026; conflito tratado.
- **Interface:** botões Voltar e Avançar com histórico próprio; opção de floresta de transição Cerrado-Amazônia sem estoque sugerido; "média" com acento; ajuda do campo "Fonte da área"; "0.444" lido como decimal.

## DEC-042 — Calculadora CAOMA, versão 1.1.0: sensibilidade, circunstâncias do dano moral coletivo e mapa dos critérios (11/12/2026)
- **Quadro "O que move o resultado"** (`packages/core/src/sensibilidade.ts`): recalcula o caso com uma variável técnica por vez, para cima e para baixo, e mostra o valor de cada hipótese com a diferença por extenso. Variação de teste de 10% (AUTORAL, convenção de exibição, editável). Só variáveis que medem o dano; conduta e colaboração ficam fora (NT 026/2026, seção 2, i).
- **Dano moral coletivo:** circunstâncias da NT 027/2026 (seção 3.7) e da NT 028/2026 (seção 3.8), sem peso numérico, na memória; esquema 3 dos dois módulos.
- **Restauração:** cumpre parcelas em espécie (recomposição, compensação, conta de carbono nos marcos; no incêndio, só o CO₂ adicional com parecer) e não abate perda passada; técnica pelo diagnóstico, sem preferência prévia (NT 026/2026, seção 5.4).
- **Mapa dos critérios:** 685 critérios cruzados com o código; o repositório guarda o mapa sem os trechos literais das notas (as notas não ficam no repositório). As faltas que mudam valor aguardam decisão do usuário sobre a ordem de implementação.

## DEC-043 — Calculadora CAOMA, versão 1.2.0: dez faltas do mapa (11/12/2026)
- **Com efeito no valor (NT 026/2026):** início antecipado da recuperação (seções 4 e 8.1, i; perda futura parte de dA, "o déficit em tA", pelo prazo restante, como na seção 5.3); autorização válida posterior (seção 5.2; não se combina com intervalos nem com início antecipado no mesmo caso); compensação do SNUC em área de projeto equivalente (seção 3.7); orçamento completo (Anexo III; seção 8.2); troca de técnica no marco (seção 5.4).
- **Sem fórmula na nota:** área já degradada antes do evento (seção 5.1), cava alagada (NT 028/2026, seção 3.4) e queima autorizada (NT 027/2026, seção 1) entram como aviso, trava e registro.
- **Deduções:** pagamentos ou execuções em outra esfera abatem pelo mesmo objeto, na extensão demonstrada e até o valor da parcela; a multa nunca; não mudam o valor do dano (NT 026/2026, seção 7.1; NT 027/2026, seção 2.2).
- **Fogos sucessivos:** intervalos por estrato que somam tₑ (NT 027/2026, seção 3.3).
- **Esquemas:** desmatamento 5, incêndio 4, mineração 4.

## DEC-044 — Calculadora CAOMA, versão 1.2.1: formatação dos documentos e marca institucional (11/12/2026)
- **Visual law dentro do padrão das notas:** cabeçalho e rodapé de identificação com filete, quadro "Em resumo", situação das parcelas com cor e nome escrito, avisos em caixa sombreada, quadros dentro da largura útil (girados quando largos), colunas estreitas à esquerda, hifenização em português no Word.
- **Marca institucional:** o logotipo do Caoma e do Ministério Público (cabeçalho das notas técnicas) não entra nos documentos gerados pela página pública, porque a ferramenta não foi conferida pelo CAOMA e qualquer pessoa com o link geraria documento com a marca. Entra só com autorização do CAOMA, por decisão registrada.
- **Teste do usuário dentro do Claude:** salvar Word, PDF e caso funcionou (informado pelo usuário em 11/12/2026).

## DEC-045 — Calculadora CAOMA, versão 1.2.2: marca institucional nos documentos (11/12/2026)
- **Autorização:** o usuário, Promotor de Justiça e coordenador do CAOMA, autorizou o uso da marca nos documentos gerados, porque a calculadora é do órgão (mensagem de 11/12/2026). Substitui, nesse ponto, a DEC-044.
- **Onde:** só no Word e no PDF: a imagem do cabeçalho das NT 026, 027 e 028/2026 (logotipo do Caoma e do Ministério Público do Estado do Tocantins, com o filete), idêntica nas três notas, e o endereço do rodapé delas. A tela da calculadora continua sem a marca.
- **O que não muda:** a faixa "Versão de teste, ainda não conferida pelo CAOMA" na tela e a menção "versão de teste" no rodapé dos documentos ficam até decisão em contrário; a autorização da marca não equivale à conferência dos números.


## DEC-046 — Calculadora CAOMA, versão 1.3.0: auditoria da 1.2.1 (11/12/2026)
- **Custos:** uma tabela só, a Portaria Ibama nº 118/2022 (Cerrado) corrigida pelo IPCA de out/2022 a set/2026 (6.407,93 e 7.695,82, conferidos no SIDRA, tabela 1737); outra data-base só com o número-índice do mês informado. A NT 026 arredonda ao real; a calculadora mantém os centavos.
- **Regras de aplicação** saem dos documentos de caso e ficam na página "Sobre" e em `docs/Regras_de_aplicacao_calculadora-caoma.md`, sem histórico.
- **Restauração ativa** é cumprimento em espécie, nunca abatimento: não altera parcela; o ganho maior só com parecer e só reduz a área de projeto exigida (área ÷ ganho relativo, leitura da calculadora para "na proporção do ganho demonstrado", NT 026/2026, seção 5.4).
- **Memória:** síntese + anexo; nenhum número perde fórmula, conta, entrada ou fonte (teste). A meta de 12 páginas do exemplo 9.1 não foi alcançada (16): o que falta cortar seria conteúdo, e isso depende de decisão do usuário.
- **Não aplicado** da primeira revisão colada pelo usuário: 40 tC e 293,6 tCO₂ na NT 028, 12 hectares-ano e 2,22 ha na NT 027, e troca de tE/tA, porque as notas dizem o contrário.

## DEC-047 — Calculadora CAOMA, versão 1.3.1: deduções por tipo e fecho dos documentos (11/12/2026)
- **Deduções:** só tipos reparatórios abatem, cada um com a base legal conferida no Planalto (Lei nº 9.605/1998, arts. 12, 20, 27 e 28, I; Decreto nº 6.514/2008, art. 141 e art. 143, § 1º); sanções ficam bloqueadas com mensagem. Arquivo antigo recebe o tipo pela esfera e pela marca de multa, com aviso.
- **Documentos:** terminam sempre no "Encerramento" em prosa; rodapé igual ao das notas (endereço e página).
- **Páginas:** exemplo 9.1 com 15 páginas; a meta de cerca de 13 depende de cortar conteúdo, o que fica para decisão do usuário.

## DEC-048 — Calculadora CAOMA, versão 1.4.0: pacote da faixa 1 (12/12/2026)
- **Fonte de verdade:** NT 026, 027 e 028/2026 de 12/12/2026; divergências com o pedido registradas em `calculadora-caoma/docs/Nota_de_versao_1.4.0.md`, seção 3.
- **Tabelas:** Quadro A5 (fatores com desconto e simples), Valores de Terra Nua 2026 da Receita Federal (PDF publicado em 25/09/2026, sha256 a0f0c059…) e câmbio de referência pela PTAX de venda do último dia útil do mês anterior (pendente de decisão sobre fonte e periodicidade).
- **Regras:** linha seguinte do Quadro A5 para tempo entre linhas; convenção temporal decorre da proteção permanente; dano moral coletivo entra no desembolso e no R1 do desmatamento, nunca nas parcelas materiais; nenhuma parcela material recebe percentual de redução (varredura em teste).
- **Exemplo 9.1** abre como pacote da faixa 1 (VTN de R$ 5.837/ha, fatores neutros), com os números da nota.


## DEC-049 — Calculadora CAOMA, versão 1.5.0: memória sem margens, ficha confidencial e câmbio do evento (12/12/2026)

- Proveniência: pedido do usuário de 12/12/2026 (partes 0 a J) e NT 026, 027 e 028/2026 nas revisões de 12/12/2026; as notas prevalecem.
- Memória: sem margem de negociação (varredura por teste de trava, piso, Fi, componentes de conduta, R1, R2, limite de viabilidade, margem e desconto no Word e no PDF dos seis exemplos). A conta de compensação "com desconto" passa a chamar-se "com ponderação temporal de 3% ao ano" (NT 026/2026, seção 5.5); o Quadro A13, transcrito na ficha, mantém o texto literal da nota.
- Ficha: título e pé de página com CONFIDENCIAL (pedido do usuário) e o aviso da Lei nº 12.527/2011, art. 7º, § 3º; o pé de página da ficha ganha a marca ao lado do número da página, exceção à DEC-047.
- Câmbio, correção e juros: `series.json` gerado por `scripts/atualizar-series.mjs` (fora do núcleo, que segue sem rede); regras e divergências em `conflitos.ts` (cambio-evento, correcao-juros).
- Incêndio: alerta de coerência na memória (NT 027/2026, seção 1), não na ficha.
- Esquemas: desmatamento 8, incêndio 6, mineração 6.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA.

## DEC-050 — Calculadora CAOMA, versão 1.5.1: juros só na pecúnia, projeto aprovado e celular (13/12/2026)

- Proveniência: auditoria do usuário sobre a 1.5.0 e pedido de 12/12/2026 (partes 0 a K), com as NT 026, 027 e 028/2026 entregues às 19h30; as notas prevalecem. Renomear o módulo de incêndio: pedido do usuário de 13/12/2026, com o título da NT 027/2026.
- Correção e juros só sobre o que é pago em dinheiro, por forma de cumprir e fora dos totais (NT 026/2026, seção 3.5 e Quadro A13; NT 027/2026, seção 3.5; NT 028/2026, seção 3.6). Exemplos com câmbio hipotético de R$ 5,50 na data-base, sem correção nem juros.
- Projeto de recuperação aprovado substitui o custo de referência da recuperação (NT 026/2026, seção 2; NT 027/2026, seção 3.2), sem mudar as demais parcelas. Esquemas: desmatamento 9, incêndio 7.
- Rodapé dos documentos: órgão de execução informado em "Meus casos", ou só nome e versão da calculadora; a margem do PDF cresce com as linhas do rodapé. Fonte genérica dos quadros vai uma vez ao Encerramento.
- Selos de efeito e `docs/CAMPOS.md` gerados pelo teste do inventário; ficha remota em formato próprio da calculadora (a nota não descreve o formato do Radar Ambiental).
- Erro da 1.5.0 corrigido: a convenção das NT 027 e 028 volta ao texto literal e fica travada por teste.
- Complemento (13/12/2026): corte entre regimes em 30/08/2024 (Lei nº 14.905/2024, art. 5º, II; Lei Complementar nº 95/1998, art. 8º, § 1º; Resolução CMN nº 5.171/2024, art. 8º, parágrafo único). Até 29/08/2024, Selic sem cumulação com o IPCA (STJ, Tema Repetitivo 1.368 e REsp 1.795.982/SP, conferidos no site do STJ; intervalo só de juros como no AgInt no AREsp 2.995.256/BA), porque a convenção anterior superava a Selic em 10,24% num evento de 2020. Esquemas: desmatamento 10, incêndio 8, mineração 7. Botões só para endereços conferidos; o SGS ficou como caminho escrito.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA.


## DEC-061 — Calculadora CAOMA, versão 1.5.12: abatimento e forma escolhida em toda a proposta (22/12/2026)

- Proveniência: itens C-01 a C-04 do guia de edições de 22/12/2026, autorizados pelo usuário (NT 026, seções 7.1 e 8.1; NT 027, seção 2.2; NT 028, seção 3.9).
- O já pago ou executado pelo mesmo objeto reduz só o que falta cumprir. A parcela e o valor do dano ficam inteiros.
- Pagamento do clima abate primeiro o saldo em dinheiro e depois o pendente até a medição (convenção AUTORAL).
- Correção e juros só sobre o saldo. Os juros do valor já pago, do evento ao pagamento, ficam fora da conta, porque a data do pagamento não é pedida (convenção AUTORAL, pendente de decisão do CAOMA).
- A forma registrada para a compensação define a proposta nos três módulos. Compensação em dinheiro não gera crédito de carbono do projeto.
- Mineração com quadro de deduções; esquema 12.
- Risco: proposta já feita com a 1.5.11 com dedução ou compensação em dinheiro pode trazer outro total. Mitigação: nota de versão com os casos afetados.
- Teste: `packages/core/test/v1512.test.ts`.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana.

## DEC-060 — Calculadora CAOMA, versão 1.5.11: juros no lugar da ponderação e peças sem cálculo inválido (21/12/2026)

- Proveniência: pedido de 21/12/2026, com as NT 026, 027 e 028/2026 desta data (NT 026, seções 5.5 e 8.1; NT 027 e NT 028, Anexo III; NT 028, seção 3.6).
- Compensação do desmatamento paga em dinheiro: os juros por parcela anual substituem a ponderação de 3% ao ano da perda passada, com piso no custo do projeto em espécie. Os outros números só mudam pela correção do ano parcial, descrita abaixo.
- Erro de entrada decide por função única (`bloqueioDasPecas`) e fecha Resumo, Proposta e Cláusulas; a Ficha sai com "Cálculo incompleto".
- Parcela pendente de prova ou de perícia: soma das parcelas já apuradas, com a lista do que falta apurar.
- Limite registrado: a data do início da supressão na lavra (NT 028, seção 3.6) não tem campo próprio, por determinação de não criar campo novo; a prova de data anterior entra pelo câmbio informado, com a fonte.
- Prazo de zero ano com d maior que r: erro nos três módulos, salvo no evento de incêndio do módulo de desmatamento (exemplo da antiga seção 9.3 da NT 026, hoje na NT 027, usado só nos testes). Prazo acima de 1.000 anos: erro de digitação.
- Ano da perda cujo meio cai depois do mês da data-base: juros zero nesse ano, e os outros anos seguem. Antes, a linha inteira sumia (defeito desde a 1.5.9).
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana. Publicada em 22/12/2026, com autorização do usuário (versão 1797898112-a795).

## DEC-059 — Calculadora CAOMA, versão 1.5.10: cada módulo cita a própria nota (19/12/2026)

- Proveniência: pedido de 19/12/2026, com as NT 027 e 028/2026 desta data, que passaram a trazer a regra dos juros por parcela anual da perda passada paga em dinheiro (NT 027, seção 3.5; NT 028, seção 3.6).
- Nota do quadro de correção e juros e fonte da regra "Termos iniciais" com a seção da nota de cada módulo. A memória do incêndio deixa de mencionar o módulo de desmatamento na sobreposição e usa a frase da NT 027.
- Quadro do rito com "sujeita a revisão"; fauna com resposta "não" em "O que fica fora da conta" na proposta do incêndio, sem parcela nova.
- Juntada da ficha depois do acordo e controle do Conselho Superior: por decisão do usuário, a frase da NT 026 entrou nas NT 027 (seção 2.3) e 028 (seção 2.4); a ficha dos módulos cita a nota do próprio módulo.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana. Publicada em 19/12/2026, com autorização do usuário (versão 1797722659-8505).

## DEC-058 — Calculadora CAOMA, versão 1.5.9: sincronização com a versão publicada e juros da perda passada (18/12/2026)

- Proveniência: pedido de 18/12/2026 (noite), com o relato do Cowork sobre a 1.5.9 publicada no artefato (1797629574-8903) por edição do pacote compilado, e a NT 026/2026 anexada (versão 14), com frase nova na seção 5.5.
- Antes de mudar o código, os arquivos publicados foram comparados com a compilação da 1.5.8: três arquivos mudaram (pacote principal; incêndio e mineração só no número da versão).
- Fonte comum: ao mudar, preenche as respostas "sim" ou "não" sem fonte ou com a fonte comum anterior; fonte própria não se apaga.
- Juros da perda passada: a parte da compensação paga em dinheiro igual a P ÷ (PI + 22,5 × R) recebe juros por parcela anual, do meio de cada ano contado do evento (do início da lavra, na mineração) até o acordo, pela mesma função dos juros do dano moral coletivo na ação, com pesos pela perda acumulada da trajetória de cada módulo. Sem correção à parte. Exemplos das NTs sem mudança.
- Diferenças deliberadas em relação ao pacote publicado: citação por módulo na nota do quadro (incêndio e mineração não citam a NT 026); ponto final no lugar do ponto e vírgula da regra "Termos iniciais"; dados de cada módulo por tipo próprio (`BasePerdaPassada`), sem variável global; campos derivados (`atualizacao.jurosAno` e afins) aceitos na importação sem aviso.
- Ficam para a próxima rodada, por decisão do usuário: texto "provisória" do quadro do rito e fauna em "O que fica fora da conta" na proposta do incêndio.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana. Publicada a partir deste código em 19/12/2026, com autorização do usuário (versão 1797640401-3ddf).

## DEC-057 — Calculadora CAOMA, versão 1.5.8: faixa 1 que fecha e primeira tela mais leve (18/12/2026)

- Proveniência: pedido de 18/12/2026 (fim da tarde), com a auditoria do Cowork sobre a 1.5.7 e a leitura crítica de duas revisões externas; NT 026, 027 e 028/2026 desta data.
- Estados novos de parcela: "sem indício: fora da conta, sem quitação" (resposta "não" com fonte para combate, proveito e fauna) e "a arbitrar pelo órgão de execução" (dano moral coletivo). Nenhum deixa a memória parcial.
- Fonte comum por etapa, guardada no aparelho; respostas em bloco com a lista do que mudou e "Desfazer"; uma só lista de pendências por tela; selos internos fora da tela.
- Termos iniciais por parcela como leitura do CAOMA; data em que o proveito se realizou (padrão: o evento); coluna "Juros desde". O motor não aplica juros à perda passada convertida em dinheiro: a contagem por parcela anual fica para decisão do usuário.
- Decisões do usuário aplicadas: mercúrio "não se aplica" na extração de agregados sem garimpo e pendente de perícia no garimpo; campos além da seção 1 com "Usado na conta"; reconformação por data prevista.
- Recuperação por condução no incêndio pelo custo de referência da Portaria corrigida (NT 027/2026, seção 3.2); o exemplo da NT 027 não muda.
- Esquemas: desmatamento 14, incêndio 11, mineração 11 (campos opcionais preservados pelo importador).
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana. Publicada em 18/12/2026, com autorização do usuário (versão 1797626033-9ffe).

## DEC-056 — Calculadora CAOMA, versão 1.5.7: três etapas nos três módulos (18/12/2026)

- Proveniência: pedido de 18/12/2026 (noite), com as NT 026 (14h20), 027 e 028/2026 da tarde.
- Os três módulos mostram "Enquadrar", "Dados do caso" e "Proposta" em todas as faixas; o cálculo detalhado fica em "Ver o cálculo e ajustar". Na faixa 1, "Dados do caso" pede as entradas da seção 1 de cada NT, mais o município (e o nexo, no Enquadrar do incêndio); nas faixas 2 e 3, reúne os passos em blocos, sem mudar o que é exigido.
- Incêndio e mineração ganham respostas em bloco (`aplicarRespostasEmBlocoIncendio`, `aplicarRespostasEmBlocoMineracao`), "Para a reunião", página de rosto, resumo e ficha interna (`packages/core/src/reuniaoModulos.ts`), sem conta nova. Esquemas do incêndio e da mineração 10 (`municipio`, `alternativaEscolhida`).
- Mercúrio "não apurado": a parcela fica pendente de prova com diligência de triagem, e a perícia vem com o indício (NT 028/2026, seção 3.5). Registrada como divergência do pedido, para decisão do usuário.
- A tela de dados da faixa 1 pede também r e formação (incêndio), técnica e formação da compensação, orçamento do plano e estoque de carbono (mineração), porque a conta depende deles.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana. Publicada em 18/12/2026, com autorização do usuário (versão 1797621048-b0fc).

## DEC-055 — Calculadora CAOMA, versão 1.5.6: início da recuperação comprovado e documentos sem aparência de quitação (18/12/2026)

- Proveniência: auditoria do Cowork sobre a 1.5.5 publicada e pedido de 18/12/2026 (fim da tarde), com a NT 026 e a NT 027 das 13h30 (NT 026: frase da seção 8.2, cabeçalho e fonte do Quadro A5, alínea "e" das recomendações; NT 027: um ponto). A NT 028 das 13h30 não veio: vale a da tarde.
- Aprovadas pelo usuário as duas escolhas da 1.5.5: data-base da conferência no isolamento; proteção e declaração como obrigações do termo na faixa 1, com o campo em branco.
- A linha do isolamento exige "sim" com evidência para "Há regenerantes ou outro sinal de início da recuperação depois do isolamento?" (campo `pacote.isolamento.inicioRecuperacao`); sem a prova, a recuperação conta-se do acordo, com aviso e diligência. Esquema do desmatamento 13 (também `pacote.alternativaEscolhida`, só na ficha).
- Tempo entre duas linhas do Quadro A5: decisão do usuário, com a nota do quadro na NT 026 das 14h20, de interpolar linearmente (abaixo de 1 ano, primeira linha; acima de 10 anos, faixa 2 e fator pelas premissas do quadro). Substitui a regra da linha seguinte. Caso de 6 ha com "não": 3,01 ha.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana. Publicada em 18/12/2026, com autorização do usuário (versão 1797615432-196b).

## DEC-054 — Calculadora CAOMA, versão 1.5.5: isolamento na memória e pacote como conta que vale (18/12/2026)

- Proveniência: auditoria do Cowork sobre a 1.5.4 publicada e pedido de 18/12/2026 (tarde), com as NT 026, 027 e 028/2026 na versão desta tarde (AgInt no REsp 1.990.643/PR acrescentado; "Ele e pode" corrigido; demais textos sem mudança, conferido por programa).
- Isolamento comprovado antes do acordo (NT 026/2026, seção 5.3): na faixa 1 e na faixa 2 pré-precificada, o isolamento do pacote é o início da recuperação em toda a memória. Sem vistoria, o déficit no acordo segue a trajetória pactuada (de d a r no prazo da coluna). Campo derivado `perda.inicio`, sem aumento de esquema.
- Na faixa 1, a área e o custo da compensação saem do Quadro A5 (linha do isolamento, coluna pactuada). A contabilidade detalhada fica como conferência, com data-base no isolamento (convenção da calculadora, registrada em `conflitos.ts`, regra "isolamento-pacote"). Efeito visível no exemplo 9.1: área exigida 5,00 ha em vez de 5,03 ha; nenhum valor em reais muda.
- Carbono previsto na faixa 1 pelas tabelas: estoque × 3,67 × 90% e fração 1 − r; proteção permanente e declaração tratadas como obrigações do termo (NT 026/2026, seção 5.1) quando o campo está em branco. Faixas 2 e 3: pendência com diligência e cenário pendente.
- Municípios: nome oficial do IBGE, tabela `municipios-ibge-to.json` (API de localidades, 18/12/2026); a chave da Receita segue na busca do VTN.
- Teste de coerência automático sobre os exemplos e 20 casos aleatórios de faixa 1 (`v155.test.ts`).
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana. Publicada em 18/12/2026, com autorização do usuário (versão 1797610182-38d2).

## DEC-053 — Calculadora CAOMA, versão 1.5.4: dano moral coletivo nas contas e rito expresso (18/12/2026)

- Proveniência: pedido de 18/12/2026, com as NT 026, 027 e 028/2026 na versão de 18/12/2026.
- O dano moral coletivo entra no desembolso, no esforço, nos dois desembolsos, no R1 e no R2, com rótulo da origem (arbitrado, referência a arbitrar, afastado). As três formas de cumprir mantêm os números da seção 9.1, rotulados como subtotal antes do dano moral coletivo, e mostram a soma logo abaixo.
- Divergência pedido × NT, resolvida pela NT: a página de rosto da memória não traz o R1, porque a NT 026, seção 8.1, põe R1, R2 e a referência na ficha, fora dos autos até a celebração. Pelo mesmo motivo, o resumo da reunião leva só o valor arbitrado.
- Linha da ação civil pública: juros desde o evento sobre o valor do dano moral coletivo, pela rotina do intervalo só de juros; campo derivado `atualizacao.jurosDmcAcao`, sem aumento de esquema.
- Rito expresso quando o caso pode ser da faixa 1 (`faixaMinima` 1). Prazo de recuperação padrão = recuperação pactuada (convenção da calculadora, registrada em `conflitos.ts`).
- Esquemas: desmatamento 12 (parcelamento, marcos de cobertura, respostas em bloco), mineração 9 (situação do pagamento à União, NT 028/2026, seção 3.7).
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana.

## DEC-052 — Calculadora CAOMA, versão 1.5.3: série na data certa e textos de uso público (14/12/2026)

- Proveniência: pedido de 14/12/2026, com as NT 026, 027 e 028/2026 na versão de 14/12/2026.
- A data do cálculo entra por parâmetro (`SeriesEmbutidas.hoje`); o núcleo continua sem ler o relógio. A web a fornece por `tabelasDeHoje()`.
- `atualizacao.limites` (mês-base, fim das séries, fim da PTAX) é campo derivado, regravado a cada preparação, sem aumento de `VERSAO_ESQUEMA`.
- Botão "Buscar séries mais recentes" NÃO implementado: o artefato publicado bloqueia pedidos a outros endereços (regra da página de artefato). O teste de acesso às APIs do Banco Central e do IBGE a partir desta sessão também falhou (proxy 503), então a atualização real das séries segue NÃO EXECUTADA.
- Rotina mensal: rodar `npm run atualizar-series` e republicar depois da divulgação do IPCA pelo IBGE, em geral até o dia 12.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana.

## DEC-051 — Calculadora CAOMA, versão 1.5.2: dano moral coletivo, orçamento por fonte e textos (13/12/2026)

- Proveniência: pedido de 13/12/2026 com as NT 026, 027 e 028/2026 na versão de 13/12/2026; as notas prevalecem sobre o pedido.
- Dano moral coletivo: piso de metade da referência; r = conduta até 0,25 + redução motivada até 0,15, total até 0,40; afastamento motivado; Súmula 362 do STJ. Nenhuma parcela material com redução.
- Orçamento por fonte (projeto aprovado, orçamento local, referência regional, Quadro A7); compensação em dinheiro nunca abaixo do esforço em espécie.
- Faixa 1 aceita APP até 2 ha fora de nascente. Excedente só se converte por decisão motivada, por parcela; o proveito nunca converte. Clima pendente em reais.
- Esquemas: desmatamento 11, incêndio 9, mineração 8. Memória do 9.1 com 13 páginas; limite do teste J7 ajustado para 13, registrado como pergunta ao CAOMA.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana.
- Complemento de 13/12/2026 (decisões do coordenador): regra de juros marcada como regra da calculadora, com fonte no AgInt no AREsp 2.059.743 (STJ, Quarta Turma, julgado em 11/02/2025; conferido só pelo Jusratio, SCON inacessível; o 2.995.256 foi retirado); itálico de "propter rem" no Quadro A13; custos de combate pagos em dinheiro entram na base de atualização (Súmulas 43 e 54 do STJ); hectares de cada trecho ao lado da fração por técnica; recuperação em dinheiro bloqueada por erro em todas as faixas (campo `recuperacao.emDinheiro`); "leitura do CAOMA" marcada no Sobre (pisos de 20 e 100 ha, d = 1 fora da cava, juros, recuperação em espécie). Nomes internos com "trava" mantidos. Não publicada.

## DEC-062 — Calculadora CAOMA, versão 1.5.13: usabilidade e percurso (22/12/2026)

- Proveniência: pedido do coordenador de 22/12/2026 (melhorias de design em cada página, com crítica de design e revisão de acessibilidade).
- Só apresentação: conta, tabelas, esquemas e documentos ficam como na 1.5.12.
- Da orientação visual para sites, só entrou o que serve a ferramenta de trabalho: consistência, alinhamento e movimento contido. Fotos, animações de entrada e texto promocional ficaram fora.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana.

## DEC-063 — Calculadora CAOMA, versão 1.5.14: uma só régua nos três módulos (22/12/2026)

- Proveniência: pedido do coordenador de 22/12/2026, com as NT 026, 027 e 028/2026 da mesma data e a bateria de 71 casos.
- Perda e compensação só por `regua.ts`. Padrão: proteção permanente (ponderada a 3% ao ano, 24,59). Sem ela, conta simples (20,25) e residual não satisfeito.
- Clima das faixas 2 e 3 sem parecer: "a apurar", fora da soma, com a emissão integral ao lado. Nunca R$ 0.
- Valor já pago com data: juros sobre o total até o pagamento e, depois, só sobre o saldo (NT 026, 7.1; NT 027, 2.2; NT 028, 3.9). A regra da DEC-061 sobre a data fica superada.
- A bateria (`packages/core/test/bateria/`) tem os esperados do incêndio e da mineração contados à parte, em Python.
- Depois desta versão, sem funções novas: piloto.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana.

## DEC-064 — Calculadora CAOMA, versão 1.5.15: três correções (22/12/2026)

- Proveniência: pedido do coordenador de 22/12/2026, sobre os três defeitos relatados na entrega da 1.5.14.
- Motivo da forma de cumprir repetida vem do caso. O mesmo texto fixo saía nas propostas de mineração e foi corrigido junto.
- Área zero ou negativa em componente da mineração: recuperação, compensação e clima ficam pendentes. Vegetação suprimida igual a zero continua dado válido, com emissão zero.
- Componente com início anterior ao da lavra: erro de entrada, porque a data da lavra também define o câmbio e os juros do clima. A calculadora pede a correção e não escolhe a data sozinha.
- Nenhum valor dos 71 casos da bateria mudou.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana.

## DEC-065 — Calculadora CAOMA, versão 1.5.16: abertura do arquivo, peças incompletas e ajuda dos campos (22/12/2026)

- Proveniência: pedido do coordenador de 22/12/2026, com a bateria e o relatório de ajustes feitos sobre a 1.5.15 e as três notas técnicas atualizadas.
- O arquivo de caso abre sempre no caso, e o aviso fica no topo até o fechamento manual. O aviso vive só na memória da página.
- Com erro de entrada, valor calculado sai como "a apurar" em toda peça que ainda pode ser gerada. A regra atua no texto pronto da peça, sem tocar no motor. Preço, câmbio, custo por hectare e Valor da Terra Nua ficam, porque são dado do caso ou referência de tabela com fonte.
- A mesma regra vale para a memória e a ficha na tela da proposta. A conta parcial ao lado dos campos, durante o preenchimento, continua.
- Duas revisões de tela, autorizadas pelo coordenador: o destaque da proposta passa a ser o desembolso dos documentos, sem a referência a arbitrar do dano moral coletivo, que continua visível em linha própria. A etapa fica "com aviso" até o arbitramento.
- A ajuda dos campos segue o sentido do Quadro 5 da NT 027 e da NT 028 (seção 6.3) e da seção 6 da NT 026, em redação própria.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana.

## DEC-066 — Calculadora CAOMA, versão 1.5.17: folhas ao responsável sem nexo e decisão única do cálculo incompleto (22/12/2026)

- Proveniência: pedido do coordenador de 22/12/2026, com a conferência da 1.5.16 publicada.
- No incêndio, proposta e resumo para a reunião só saem com o nexo fundamentado (Lei nº 14.944/2024, art. 45, § 2º; NT 027/2026, seção 2.2). Memória, ficha e quesitos estimam a extensão do dano sem imputá-lo e continuam disponíveis.
- O nexo dos exemplos da NT 027 é dado hipotético do aplicativo, identificado no próprio campo. A nota não o traz.
- Tela e peças decidem o cálculo incompleto pela mesma função, que no desmatamento soma os erros do cálculo e os do pacote.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana.

## DEC-067 — Calculadora CAOMA, versão 1.5.18: notas revistas em 22/12/2026 (proveito da lavra, Fi na faixa 3, isolamento antes do acordo, unidade de conservação)

- Proveniência: pedido do coordenador de 22/12/2026, com as NT 026, 027 e 028/2026 revistas depois da leitura integral das referências.
- Proveito da mineração pela receita da venda, sem desconto dos custos da lavra ilegal (NT 028/2026, seção 3.7; REsp 1.923.855/SC). O custo operacional sai do esquema, e o caso antigo abre com aviso.
- Na faixa 3 do desmatamento, a referência do dano moral coletivo usa o maior entre 1 e o Fi informado (NT 026/2026, seção 5.9).
- Com o isolamento comprovado antes do acordo, o pacote multiplica o fator do Quadro A5 por 1,03 para cada ano entre as duas datas, inclusive nas colunas do saldo garantido (NT 026/2026, seção 4, e nota do Quadro A5). A conta de conferência passa a valer na data do acordo. O pagamento em dinheiro já troca a ponderação de 3% por juros em toda a perda anterior ao acordo, e os anos entre o isolamento e o acordo entram uma vez só.
- Leitura a confirmar pelo CAOMA: a multiplicação vale para o fator com ponderação temporal. Na conta simples, sem proteção permanente, o fator segue o do quadro. A regra está em `conflitos.ts` como leitura do CAOMA.
- Unidade de conservação em uma pergunta com três respostas, guardada em duas circunstâncias do rito. Caso antigo com "não" para a proteção integral fica pendente só da confirmação do uso sustentável, sem mudar a faixa sozinho.
- Frases literais das notas comparadas por programa: Quadro A13, cláusulas do Anexo IV e quesito "j" da NT 028 atualizados.
- Nível de pronto: protótipo funcional verificado por testes automáticos; nada foi conferido pelo CAOMA; revisão por agente de IA não vale como revisão humana.
