# CLAUDE.md — GAEMA SD

Usuário: Promotor de Justiça, não programa. Responder em português claro e curto. Uma pergunta por vez, só se bloqueado. Nunca pedir senha/token/chave. Nunca pedir que ele edite arquivo técnico.

## Comandos
- Testes: `scripts/testar.sh` (ou `python3 -m pytest`)
- Teste único: `python3 -m pytest tests/test_estados.py -k nome`
- Demonstração ponta a ponta: `scripts/demo.sh` (saída em `saida/`, fora do git)
- Interface local: `scripts/interface.sh` (http://127.0.0.1:8765/, dados sintéticos). Verificação visual/axe fora da suíte: `scripts/verificar_interface.js` (precisa de playwright-core e axe-core instalados fora do projeto)
- Backup: `python -m gaema_sd.backup criar|verificar|restaurar|rollback` (restauração e rollback só sobre caminhos fechados/novos)
- Após mudar entidades, estados ou fixtures: `python3 scripts/gerar_contratos.py` (regera `schemas/`, `docs/estados.md`, `docs/dominio.md`, `fixtures/sinteticos/`; `tests/test_contratos.py` falha se esquecer)
- Textos de `docs/dominio.md` ficam em `src/gaema_sd/dominio/documento.py`; nunca editar os arquivos gerados à mão

## Regras que não podem ser quebradas
- IMPORTANTE: não inventar fórmulas, pesos, limiares (NDVI, penetrometria etc.), protocolos validados, APIs ou textos oficiais. Parâmetro sem fonte fica sem valor padrão ou é rotulado AUTORAL/PENDENTE.
- Só dados SINTÉTICOS. Nenhum dado real de pessoa, imóvel ou procedimento.
- Segredos só em `.env` (ignorado pelo git).
- Sem campos ou saídas de autoria, ilicitude, dano jurídico, responsabilidade ou nexo causal (`tests/test_fronteira_juridica.py`).
- Sinal remoto ≠ vistoria ≠ resultado computado ≠ revisão técnica ≠ providência.
- Não declarar integração ArcGIS/MPTO sem ambiente real. Adaptadores em `adapters/` são só interface.
- Não usar "perfeito", "produção", "homologado", "integrado ao MPTO". Classificar entregas pelo nível de pronto (ver `docs/requisitos.md`).
- Não marcar teste como aprovado sem executá-lo.
- Todo requisito novo leva etiqueta de proveniência.

## Fluxo
- Ao fim de cada fase: testes, atualizar README.md, CLAUDE.md, `docs/ESTADO.md`; commit; push na branch designada.
- Decisões novas: `docs/decisoes.md`. Riscos: `docs/riscos.md`.
- Código em `src/gaema_sd/`. Toda escrita passa por `nucleo.Nucleo` (acesso → validação → gravação → auditoria na mesma transação). Não gravar direto no `Repositorio` fora de testes.
- Estado da Demanda só muda por `Nucleo.transitar`. Tabela única em `estados/maquina.py`.
- Evidencia, VersaoProtocolo, Relatorio, RevisaoTecnica e Diagnostico são imutáveis: correção = novo registro vinculado.
- Diagnóstico só por `Nucleo.computar_diagnostico` (motor em `protocolo/`); relatório só por `Nucleo.emitir_relatorio`; evidência com arquivo só por `Nucleo.registrar_evidencia`.
- Protocolos em `config/protocolos/`: versão publicada não muda; alteração = nova versão. Só operadores de presença/ausência até haver protocolo validado.
- Parâmetros operacionais em `config/parametros.json`, sempre com proveniência.
- Sincronização em `src/gaema_sd/sincronizacao/`: o dispositivo grava local e enfileira; a central só aplica por `Nucleo.receber_sincronizacao`. Divergência = conflito (nunca sobrescrever); só COORDENADOR resolve (`resolver_conflito_sincronizacao`). `CanalSimulado` é simulação, não rede real.
- Texto que vai para trilha, fila ou log passa por `auditoria.trilha.sanear_texto`; log não leva conteúdo de registro. Em testes, montar CPF/e-mail fictícios em tempo de execução (o varredor `test_sigilo_fixtures` proíbe literais).
- Leitura: `Repositorio.listar_por(cls, campo, valores)` e `trilha.eventos_de(ids)` em vez de `listar`/`eventos` filtrados em Python (DEC-039). Mudou a regra de visibilidade do técnico: alterar `_demandas_de` E `_listar_da_equipe` (`tests/test_desempenho.py` compara). Arquivo gravado dentro de transação: registrar `Repositorio.ao_desfazer`.
- Esquema do banco: `VERSAO_ESQUEMA = 2` (`persistencia/sqlite.py`, migração em `Repositorio._migrar`). Tabela ou coluna nova: subir a versão, migrar o banco antigo e manter o backup coerente; esquema mais novo que o código é recusado.
- Acessibilidade do relatório: `tests/test_acessibilidade.py` é automático; leitor de tela segue NÃO EXECUTADO.
- Adaptadores ArcGIS: código só em `src/gaema_sd/adaptadores/` (interface, tradução pura, XLSForm gerado); documentação e CSV gerado em `adapters/arcgis/`. Sem módulo de rede, URL ou credencial (teste confere). Não declarar integração com ArcGIS, Radar ou Painel; formato de exportação (`Nucleo.exportar_painel`) é PRÓPRIO e sem geometria nem texto livre.
- XLSForm e esquema de exportação são gerados por `scripts/gerar_contratos.py`; não editar `adapters/arcgis/xlsform/*.csv` nem `schemas/exportacao-painel.schema.json` à mão.
- Conflito de sincronização: envios posteriores da mesma entidade ficam retidos até a decisão; o dispositivo consulta a decisão (`Sincronizador.reconciliar`) e usa `deslocamento_versao` para a base das correções.
- Documentos de homologação, pendências, integração e capacitação são conferidos por `tests/test_documentos.py`: nenhum item de `docs/homologacao.md` pode constar como aprovado; todo LA novo em `docs/fontes.md` entra em `docs/pendencias.md`.
- `Nucleo(modo="central")` (padrão) confere origem, equipe e estado de coleta em TODA entrada de dado de campo, inclusive do registro gravado; vínculo (`campanha_id`, `ponto_id`, `observacao_id`) não muda; `modo` é somente leitura. Aparelho usa `modo="dispositivo"`; `"livre"` só em testes. Técnico só lê, lista e move demanda (e campanhas, pontos, observações, medições, evidências, relatórios) da própria equipe. Correção nenhuma (atualizar ou "aceitar o aparelho") troca autoria, chave de envio ou vínculo. Identificadores são UUID; `criado_por`, `observador_id`, `registrado_por` etc. são o usuário logado e não mudam.
- Erro de acesso na sincronização é recuperável (a rodada para, nada é rejeitado); item REJEITADO volta por `reenfileirar_rejeitados` (nunca o descartado por decisão do coordenador). Item sem arquivo não pode travar a fila.
- Conflito: "aceitar o aparelho" só vale se o registro não mudou na central depois do conflito; a decisão só chega ao técnico que originou o conflito (`enviado_por`).
- Backup: `verificar_backup` confere contra o banco do próprio backup (hash de evidências e relatórios, contagens, trilha) e recusa link simbólico e arquivo fora do formato; `criar_backup` verifica o que criou. A fila do aparelho é estado local fora da trilha (descartes por decisão são auditados).
- Exportação: só papéis (nunca id de usuário); texto de categoria e rótulo só em padrão fechado; código de categoria do protocolo é restrito. Tradução de campo recusa o que não leva ao núcleo (fotos, condição e nota de acesso) em vez de descartar.
- Revisão independente feita por agente de IA não vale como revisão humana ou de terceiros: não escrever que o código foi "revisado por terceiros". Nível de pronto de cada entrega está em `docs/ESTADO.md`; o XLSForm não foi aberto no Survey123 Connect.
- Interface (`src/gaema_sd/interface/`): só apresenta; regra, acesso e auditoria ficam no `Nucleo`. Textos para leigos em `interface/linguagem.py` (sem código técnico na tela). Toda tela: faixa "PROTÓTIPO DE TESTE, SEM VALIDADE CIENTÍFICA", bloco "O que fazer agora", botão sem permissão desabilitado com motivo. Sem JavaScript, sem `style=` em atributo, sem recurso externo. Não copiar identidade visual, textos ou telas do SIPADE nem do Radar Ambiental.
- Coleta: todo botão da etapa (seguir, voltar, anexar, retirar, desfazer) envia o mesmo formulário e salva o que foi digitado antes de agir; o primeiro botão de envio no HTML é o que o Enter aciona, então nunca pode ser retirar, desfazer ou voltar (`tests/test_critica_design.py`).
- Nomes comuns dos códigos: só em `src/gaema_sd/dominio/rotulos.py` (tela, relatório e XLSForm); valor novo em enum exibido precisa de nome lá, e o relatório não pode imprimir código interno (`tests/test_rotulos_e_unidade.py`). Unidade da resistência nunca vem pré-escolhida (DEC-042).
- Segurança da interface: só 127.0.0.1; Host e Origin conferidos; `Referrer-Policy: same-origin` (com `no-referrer` o navegador manda `Origin: null` e o login quebra); token CSRF; campo repetido recusado; âncora é colada, nunca lida por caminho; servidor com threads e trava única em volta do núcleo (sem ela há erro 500 com usuários simultâneos; teste `test_pr4_3`). Não há autenticação real (R-31).
- Histórico de registro para quem não tem `VERIFICAR_AUDITORIA`: só mudanças de situação, sem pessoa nem motivo.
- Relatório: `relatorio/modelo.html.j2` imprime em A4; datas pelo filtro `data_br`, hashes pelo filtro `blocos` (`<data value=hash>`); manter `@page`, sem `style=`.
- Acessibilidade da interface: axe-core e navegador automatizado cobrem só o automático; não declarar conformidade WCAG; leitor de tela e pessoas usuárias seguem NÃO EXECUTADOS.
- Cabeçalho do relatório (DEC-027): logo `assets/logo-mpto-gaema.png` só no relatório (a interface mantém identidade própria); frase institucional só por `relatorio/institucional.py::linha_institucional`. Endosso só por `config/endosso.json` (vazio = sem endosso; parcial ou inválido = sem endosso); nunca escrever "endosso" sem a negativa enquanto o campo estiver vazio (`tests/test_relatorio_institucional.py`).
- Codespaces (DEC-029): `.devcontainer/devcontainer.json` (Python 3.12) roda `scripts/interface.sh`. A interface só aceita o endereço encaminhado `<CODESPACE_NAME>-<porta>.<domínio>` (origem https) quando `CODESPACES=true`. O encaminhamento real entrega Host = localhost:PORTA: a origem pública é aceita mesmo com Host local, calculada só das variáveis do GitHub, nunca de `X-Forwarded-Host` (DEC-031). Textos de "onde roda" vêm de `linguagem.onde_atende`, `como_usar_botoes` e `rodape_local`; nunca trocar o bind 127.0.0.1 nem tornar a porta pública.
- Rodada 1 (DEC-030): cookie de sessão com `Secure` só quando o pedido vem pelo https do Codespaces (`self._https`); cabeçalho `Server: GAEMA-SD` (sem versão do Python). A porta 8765 fica `"visibility": "private"`. CI em `.github/workflows/testes.yml` (pytest, demo, pip-audit; sem segredos): manter verde.
- Classificar toda verificação como UNITÁRIO, NAVEGADOR AUTOMATIZADO, CODESPACE REAL ou NÃO EXECUTADO.
- Rodada 2 (DEC-033): coleta em 5 etapas (`TOTAL_ETAPAS`). Ambiente do ponto sem lista, faixa ou limite (solo e geologia em texto livre com fonte). Multipart só em `ROTA_FOTO` (`/campo/coleta/foto`), lido fora da trava com `limite_foto()`; só JPEG/PNG conferidos por `validar_anexo`; foto vira `Evidencia` só ao salvar o ponto (fila → `Nucleo.registrar_evidencia`). Contrastes "a revisar" do mapa em `docs/acessibilidade-contraste.md` (teste recalcula). `verificar_interface.js` percorre as 5 etapas e anexa foto.
- Rodada 3 (DEC-034): demanda criada pela tela só por `Nucleo.registrar_em_lote` (tudo ou nada). `PedidoAcesso` (21ª entidade) só muda por `Nucleo.decidir_acesso_teste` (ADMINISTRADOR, motivo); pedido entra pelo `ATOR_PEDIDO_ACESSO`; a lista de entrada vem de `_usuarios_atuais()`. Equipe só por `Nucleo.definir_equipe`; técnico só agenda vistoria da própria equipe. `autoatribuicao_tecnico` fica false salvo decisão institucional. Filtros do painel só recortam o que o núcleo devolveu.
- Rodada 4 (DEC-035): áreas candidatas importadas só por `Nucleo.importar_candidatas` (leitura em `importacao/`, sem rede, sem imagem, sem NDVI); duplicidade por `chave_geometria`; origem e incerteza são texto declarado. Importar não cria alerta nem demanda. Multipart só nas rotas de `limite_multipart` (foto e importação). Não escrever que há triagem por satélite.
- Rodada 5 (DEC-036): `docs/auditoria-comparativa.md` só compara função (sem copiar o SIPADE); todo teste citado precisa existir (`tests/test_rodada5.py`); divergência 3 (F11) × 4 (F1) não se concilia. ABRAMPA SOLOS: sem o PDF no repositório, não listar itens. Decisões do coordenador ficam em `docs/pendencias.md` seção 4 até haver ordem.
- Rodada 6 (DEC-037): login no Codespace real confirmado (coleta, foto e relatório lá: NÃO EXECUTADOS). `--demo` monta o cenário por `criar_cenario_demo` (inclui 3 áreas candidatas sintéticas importadas). Itens do menu com `white-space:nowrap`. Nenhum texto de tela pode dizer que a área veio de satélite.
- Correções de tela (DEC-043): próxima ação sem tela entra em `linguagem.FORA_DA_TELA` (e sai quando a tela nascer). "O que foi visto" nunca volta a ter resposta pré-marcada. Cancelar exige `confirmo=sim`. Menu só com o que o papel abre; o resto na Ajuda. Hora de tela por `linguagem.hora_local` (Tocantins); auditoria e relatório em UTC.
- Telas de etapa (DEC-044): `interface/etapas.py` (`/analise`, `/acompanhamento`) só encaminha; a etapa certa é conferida em `Nucleo._exigir_etapa`. Registrar não move a demanda. Nenhuma escolha vem marcada nem sugerida. Marco decidido não muda e exige `nota_verificacao`. Data de hoje na tela por `linguagem.hoje_local`. Botão de etapa vem de `linguagem.ETAPA_NA_TELA`.
- Complemento das telas (DEC-045): formulário novo de etapa grava por `_gravar_uma_vez` (campo `envio`, sem duplicar). Foto que vale: só por `relatorio.montagem.evidencias_trocadas` (tela e relatório). Validade do diagnóstico: `Nucleo.diagnostico_atual`. Arquivo de evidência só por `Nucleo.abrir_evidencia`.
- Acréscimos (DEC-046): prazo vencido só por `TelasDeEtapa._marcos_vencidos` (conta de calendário, sem efeito nem juízo); "Refazer a conta" só chama `Nucleo.reproduzir_diagnostico`. A demonstração tem uma demanda esperando revisão (`preparar_revisao_pendente`), sem revisão pronta.
- Antes de começar trabalho novo, `git fetch` e conferir os PRs recentes: já houve sessões paralelas fazendo a mesma coisa (PRs 16, 20 e 22).
