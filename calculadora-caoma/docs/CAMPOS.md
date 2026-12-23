# Campos da Calculadora CAOMA de Dano Ambiental

Gerado por teste (packages/params/test/inventario.test.ts), pela mesma mutação dos exemplos das notas que gera o inventário. Efeito: entra na conta (muda algum número calculado), condiciona parcela (muda estado de parcela, faixa, atribuição, enquadramento ou avisos, sem mudar número; entre parênteses, o que muda), só registra (muda só o texto dos documentos) ou sem efeito nos exemplos (o campo vale em situação que os exemplos não cobrem, ou é lido de arquivo antigo). A tela mostra o mesmo efeito num selo ao lado do campo.

| Campo | Passo | Módulo | Efeito | Decisão |
|---|---|---|---|---|
| atualizacao.fatorIpca | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| atualizacao.fatorIpcaProveito | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosPercentual | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosProveito | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter |
| atualizacao.mesBase | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter (data-base editável; padrão: fim das séries) |
| atualizacao.selicPreCorte | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter |
| atualizacao.selicPreCorteProveito | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter |
| clima.cambio | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| clima.incendio.acrescimoDemaisGases | Clima e carbono | Desmatamento (NT 026/2026) | sem efeito nos exemplos | ocultar (legado: o incêndio tem módulo próprio; lido em arquivo antigo) |
| clima.incendio.fatorCombustao | Clima e carbono | Desmatamento (NT 026/2026) | sem efeito nos exemplos | ocultar (legado: o incêndio tem módulo próprio; lido em arquivo antigo) |
| clima.incendio.fatorEmissao | Clima e carbono | Desmatamento (NT 026/2026) | sem efeito nos exemplos | ocultar (legado: o incêndio tem módulo próprio; lido em arquivo antigo) |
| clima.incendio.materialCombustivel | Clima e carbono | Desmatamento (NT 026/2026) | sem efeito nos exemplos | ocultar (legado: o incêndio tem módulo próprio; lido em arquivo antigo) |
| clima.incendio.unidadeMaterial | Clima e carbono | Desmatamento (NT 026/2026) | sem efeito nos exemplos | ocultar (legado: o incêndio tem módulo próprio; lido em arquivo antigo) |
| clima.preco | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter |
| clima.supressao.estoqueCarbono | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter |
| contaCarbono.areaRecuperada.declaracaoNaoComercializacao | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter |
| contaCarbono.areaRecuperada.fracaoEstoqueRecomposta | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter |
| contaCarbono.areaRecuperada.linhaDeBaseTCO2 | Clima e carbono | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| contaCarbono.areaRecuperada.regimeProtecao | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter |
| contaCarbono.areaRecuperada.usoNaDataDoAcordo | Clima e carbono | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| contaCarbono.medidasPrevencaoManejo | Clima e carbono | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| contaCarbono.projeto.declaracaoNaoComercializacao | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter |
| contaCarbono.projeto.fixacaoPrevistaTCO2PorHa | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter |
| contaCarbono.projeto.linhaDeBaseTCO2 | Clima e carbono | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| contaCarbono.projeto.regimeProtecao | Clima e carbono | Desmatamento (NT 026/2026) | entra na conta | manter |
| contaCarbono.projeto.usoNaDataDoAcordo | Clima e carbono | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| autorizacaoPosterior.areaCobertaHa | Como recuperar | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| autorizacaoPosterior.conferida | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| autorizacaoPosterior.data | Como recuperar | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| autorizacaoPosterior.documento | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| correcaoCustos.indiceFinal | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | ocultar no modo completo (substituição das séries) |
| correcaoCustos.mesFinal | Como recuperar | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | ocultar no modo completo (substituição das séries) |
| recuperacao.custoPorHa | Como recuperar | Desmatamento (NT 026/2026) | entra na conta | manter |
| recuperacao.emDinheiro | Como recuperar | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| recuperacao.monitoramento | Como recuperar | Desmatamento (NT 026/2026) | entra na conta | manter |
| recuperacao.projetoAprovado.existe | Como recuperar | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| recuperacao.projetoAprovado.orcamento | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| recuperacao.projetoAprovado.orgao | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| recuperacao.projetoAprovado.prazoAnos | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| recuperacao.projetoAprovado.processo | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| recuperacao.tecnica | Como recuperar | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| restauracaoAtiva.areaLesadaHa | Como recuperar | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| restauracaoAtiva.areaReceptoraHa | Como recuperar | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| restauracaoAtiva.custoComprovado | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.diagnosticoReceptora | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.ganhoRelativo | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.marcos | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.parecerGanho | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.receptoraPedeIntervencao | Como recuperar | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.tecnica | Como recuperar | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| conferencia.custoPlantioPorHa | Conferência | Desmatamento (NT 026/2026) | entra na conta | manter |
| conferencia.multaInformada | Conferência | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| conferencia.valorServicos | Conferência | Desmatamento (NT 026/2026) | entra na conta | manter |
| conferencia.valorTerra | Conferência | Desmatamento (NT 026/2026) | entra na conta | manter |
| conferencia.vExcluiEmissao | Conferência | Desmatamento (NT 026/2026) | entra na conta | manter |
| viabilidade.caixaDocumentado | Conferência | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| viabilidade.conversao.clima.converter | Conferência | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| viabilidade.conversao.clima.motivacao | Conferência | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| viabilidade.conversao.compensacao.converter | Conferência | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| viabilidade.conversao.compensacao.motivacao | Conferência | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| viabilidade.conversao.dano_moral.converter | Conferência | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| viabilidade.conversao.dano_moral.motivacao | Conferência | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| viabilidade.justificativa | Conferência | Desmatamento (NT 026/2026) | sem efeito nos exemplos | ocultar no modo completo (ficha) |
| viabilidade.limiteAlterado | Conferência | Desmatamento (NT 026/2026) | entra na conta | ocultar no modo completo (ficha) |
| marcos.fonteT0 | Desde quando | Desmatamento (NT 026/2026) | só registra | fundir em "Fonte e prova" do passo |
| marcos.fonteT1 | Desde quando | Desmatamento (NT 026/2026) | só registra | fundir em "Fonte e prova" do passo |
| marcos.t0 | Desde quando | Desmatamento (NT 026/2026) | entra na conta | manter |
| marcos.t1 | Desde quando | Desmatamento (NT 026/2026) | entra na conta | manter |
| marcos.tipoT1 | Desde quando | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| pacote.isolamento.data | Desde quando | Desmatamento (NT 026/2026) | entra na conta | manter |
| pacote.isolamento.inicioRecuperacao | Desde quando | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.isolamento.naoIsolada | Desde quando | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.isolamento.prova | Desde quando | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.recuperacaoPactuada | Desde quando | Desmatamento (NT 026/2026) | entra na conta | manter |
| pacote.alegaIncapacidade | Faixa e atribuição | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | mover para a ficha |
| pacote.aptidao | Faixa e atribuição | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| pacote.climaEmDinheiro | Faixa e atribuição | Desmatamento (NT 026/2026) | entra na conta | manter |
| pacote.marcoCobertura | Faixa e atribuição | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.municipio | Faixa e atribuição | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| pacote.prePrecificar | Faixa e atribuição | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.quadroA5 | Faixa e atribuição | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| pacote.usoAtual | Faixa e atribuição | Desmatamento (NT 026/2026) | entra na conta | manter |
| rito.appEmNascente | Faixa e atribuição | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| rito.areaAppHa | Faixa e atribuição | Desmatamento (NT 026/2026) | entra na conta | manter |
| rito.areaIrregularImovelHa | Faixa e atribuição | Desmatamento (NT 026/2026) | só registra | retirar (substituído pela pergunta sobre outras supressões; lido em arquivo antigo) |
| rito.areaReservaLegalHa | Faixa e atribuição | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| rito.areaSemAutorizacaoHa | Faixa e atribuição | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| rito.emBloco.aplicado | Faixa e atribuição | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| rito.emBloco.evidencia | Faixa e atribuição | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| rito.emBloco.fonte | Faixa e atribuição | Desmatamento (NT 026/2026) | sem efeito nos exemplos | fundir em "Fonte e prova" do passo |
| rito.fogoAssociado | Faixa e atribuição | Desmatamento (NT 026/2026) | condiciona parcela (atribuição) | manter |
| rito.fogoEscapou | Faixa e atribuição | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| rito.fogoLimpeza | Faixa e atribuição | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| rito.fonteAreas | Faixa e atribuição | Desmatamento (NT 026/2026) | só registra | fundir em "Fonte e prova" do passo |
| rito.fraudeDocumental | Faixa e atribuição | Desmatamento (NT 026/2026) | entra na conta | manter |
| rito.imovelAcima1000ha | Faixa e atribuição | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| rito.lavouraSemRegenerantes | Faixa e atribuição | Desmatamento (NT 026/2026) | entra na conta | manter |
| rito.maisDeUmaComarca | Faixa e atribuição | Desmatamento (NT 026/2026) | condiciona parcela (atribuição) | manter |
| rito.outrasNoImovel | Faixa e atribuição | Desmatamento (NT 026/2026) | só registra | manter (pergunta sim/não; a soma é da calculadora) |
| rito.potencialRegeneracao | Faixa e atribuição | Desmatamento (NT 026/2026) | entra na conta | manter |
| rito.quebraEmbargo | Faixa e atribuição | Desmatamento (NT 026/2026) | entra na conta | manter |
| rito.reincidencia | Faixa e atribuição | Desmatamento (NT 026/2026) | entra na conta | manter |
| rito.ucProtecaoIntegral | Faixa e atribuição | Desmatamento (NT 026/2026) | entra na conta | manter |
| rito.ucUsoSustentavel | Faixa e atribuição | Desmatamento (NT 026/2026) | entra na conta | manter |
| rito.veredaAreaUmida | Faixa e atribuição | Desmatamento (NT 026/2026) | entra na conta | manter |
| id | id | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| evento | Identificação | Desmatamento (NT 026/2026) | entra na conta | manter |
| identificacao.observacoes | Identificação | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| identificacao.poligono | Identificação | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| identificacao.procedimento | Identificação | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| identificacao.versaoCalculo | Identificação | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| modo | Identificação | Desmatamento (NT 026/2026) | entra na conta | manter |
| revisoes.compensacaoSatisfeitaHaAno | Marcos | Desmatamento (NT 026/2026) | entra na conta | manter |
| revisoes.data | Marcos | Desmatamento (NT 026/2026) | entra na conta | manter |
| revisoes.deficitMedioObservado | Marcos | Desmatamento (NT 026/2026) | entra na conta | manter |
| revisoes.deficitNoMarco | Marcos | Desmatamento (NT 026/2026) | entra na conta | manter |
| revisoes.deficitResidualProjetado | Marcos | Desmatamento (NT 026/2026) | entra na conta | manter |
| revisoes.fonte | Marcos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | fundir em "Fonte e prova" do passo |
| revisoes.id | Marcos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| revisoes.prazoRestanteAnos | Marcos | Desmatamento (NT 026/2026) | entra na conta | manter |
| revisoes.rotulo | Marcos | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| revisoes.trocaTecnica.custoPorHa | Marcos | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| revisoes.trocaTecnica.motivo | Marcos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| revisoes.trocaTecnica.nova | Marcos | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| modulo | modulo | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| nota | nota | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| area.fonte | Onde e quanto | Desmatamento (NT 026/2026) | só registra | fundir em "Fonte e prova" do passo |
| area.hectares | Onde e quanto | Desmatamento (NT 026/2026) | entra na conta | manter |
| area.jaDegradadaHa | Onde e quanto | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| area.obrigacoesPreexistentes | Onde e quanto | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| fitofisionomia.descricao | Onde e quanto | Desmatamento (NT 026/2026) | só registra | ocultar quando a fitofisionomia estiver selecionada |
| fitofisionomia.formacao | Onde e quanto | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| fitofisionomia.id | Onde e quanto | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.art | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.fonte | orcamentos | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | fundir em "Fonte e prova" do passo |
| orcamentos.compensacao.incluiManutencaoMonitoramento | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.insumosProprios | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.orcamentoTerceiro | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.prazoAnos | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.quadroA7PorHa | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.referenciaRegional | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.responsavelTecnico | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.art | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.fonte | orcamentos | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | fundir em "Fonte e prova" do passo |
| orcamentos.recuperacao.incluiManutencaoMonitoramento | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.insumosProprios | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.orcamentoTerceiro | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.prazoAnos | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.quadroA7PorHa | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.referenciaRegional | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.responsavelTecnico | orcamentos | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.alternativaEscolhida | pacote | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| pacote.marcosCobertura.data | pacote | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.marcosCobertura.id | pacote | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.marcosCobertura.indicador | pacote | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.marcosCobertura.limiar | pacote | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.marcosCobertura.metodo | pacote | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.marcosCobertura.responsavelTecnico | pacote | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.parcelamento.parcelas | pacote | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.parcelamento.periodicidade | pacote | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| pacote.parcelamento.primeiroVencimento | pacote | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.afastar | Proveito e dano moral | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| danoMoral.afastamento.documento | Proveito e dano moral | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.foraBiomaDoArt225 | Proveito e dano moral | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.hipotese | Proveito e dano moral | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.motivacao | Proveito e dano moral | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.naoSoRecomposicao | Proveito e dano moral | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.semFimEconomico | Proveito e dano moral | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| danoMoral.contribuicaoCausal | Proveito e dano moral | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| danoMoral.dataBase | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | manter |
| danoMoral.extensaoPerenidade | Proveito e dano moral | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| danoMoral.gravidadeCulpa | Proveito e dano moral | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| danoMoral.proveitoObtido | Proveito e dano moral | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| danoMoral.referencia.classes.areaHa | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| danoMoral.referencia.classes.ff | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| danoMoral.referencia.classes.fg | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| danoMoral.referencia.classes.id | Proveito e dano moral | Desmatamento (NT 026/2026) | sem efeito nos exemplos | mover para a ficha |
| danoMoral.referencia.classes.regime | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| danoMoral.referencia.conduta.adesaoVoluntaria | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| danoMoral.referencia.conduta.carRetificado | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| danoMoral.referencia.conduta.compensacaoPrimeiroAno | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| danoMoral.referencia.conduta.isolamento60dias | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| danoMoral.referencia.fi | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| danoMoral.referencia.fv | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| danoMoral.referencia.pisoReais | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | mover para a ficha |
| danoMoral.referencia.reducao.motivacao | Proveito e dano moral | Desmatamento (NT 026/2026) | sem efeito nos exemplos | mover para a ficha |
| danoMoral.referencia.reducao.valor | Proveito e dano moral | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | mover para a ficha |
| danoMoral.situacaoSocioeconomica | Proveito e dano moral | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| danoMoral.valorArbitrado | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | manter |
| dissuasao.anos | Proveito e dano moral | Desmatamento (NT 026/2026) | sem efeito nos exemplos | mover para a ficha |
| dissuasao.arrendamentoPorHaAno | Proveito e dano moral | Desmatamento (NT 026/2026) | sem efeito nos exemplos | mover para a ficha |
| proveito.anos | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | manter |
| proveito.estado | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | manter |
| proveito.medida | Proveito e dano moral | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| proveito.prova | Proveito e dano moral | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| proveito.rendaPorHaAno | Proveito e dano moral | Desmatamento (NT 026/2026) | entra na conta | manter |
| perda.deficitInicial | Quanto se perdeu | Desmatamento (NT 026/2026) | entra na conta | manter |
| perda.deficitResidual | Quanto se perdeu | Desmatamento (NT 026/2026) | entra na conta | manter |
| perda.esperaAnos | Quanto se perdeu | Desmatamento (NT 026/2026) | entra na conta | manter |
| perda.fonte | Quanto se perdeu | Desmatamento (NT 026/2026) | só registra | fundir em "Fonte e prova" do passo |
| perda.inicioAntecipado.data | Quanto se perdeu | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| perda.inicioAntecipado.deficitNoAcordo | Quanto se perdeu | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| perda.inicioAntecipado.prova | Quanto se perdeu | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| perda.prazoRecuperacaoAnos | Quanto se perdeu | Desmatamento (NT 026/2026) | entra na conta | manter |
| perda.referencia.duracaoAnos | Quanto se perdeu | Desmatamento (NT 026/2026) | entra na conta | manter |
| perda.referencia.esperaAnos | Quanto se perdeu | Desmatamento (NT 026/2026) | entra na conta | manter |
| perda.referencia.fonte | Quanto se perdeu | Desmatamento (NT 026/2026) | sem efeito nos exemplos | fundir em "Fonte e prova" do passo |
| perda.residualIncluiCarbono | Quanto se perdeu | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| compensacao.areaProjetoHa | Restauração adicional | Desmatamento (NT 026/2026) | entra na conta | manter |
| compensacao.contabilidade | Restauração adicional | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| compensacao.custoPorHa | Restauração adicional | Desmatamento (NT 026/2026) | entra na conta | manter |
| compensacao.custosAdicionais.garantia | Restauração adicional | Desmatamento (NT 026/2026) | entra na conta | manter |
| compensacao.custosAdicionais.monitoramento | Restauração adicional | Desmatamento (NT 026/2026) | entra na conta | manter |
| compensacao.custosAdicionais.terraOuServidao | Restauração adicional | Desmatamento (NT 026/2026) | entra na conta | manter |
| compensacao.fonte | Restauração adicional | Desmatamento (NT 026/2026) | só registra | fundir em "Fonte e prova" do passo |
| compensacao.forma | Restauração adicional | Desmatamento (NT 026/2026) | entra na conta | manter |
| compensacao.ganho | Restauração adicional | Desmatamento (NT 026/2026) | entra na conta | manter |
| compensacao.permanencia | Restauração adicional | Desmatamento (NT 026/2026) | entra na conta | manter |
| compensacao.prazoAnos | Restauração adicional | Desmatamento (NT 026/2026) | entra na conta | manter |
| compensacao.snuc.areaCumpridaHa | Restauração adicional | Desmatamento (NT 026/2026) | condiciona parcela (avisos) | manter |
| compensacao.snuc.perdaSatisfeita | Restauração adicional | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| compensacao.snuc.prova | Restauração adicional | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter |
| compensacao.tecnica | Restauração adicional | Desmatamento (NT 026/2026) | só registra | manter (só descreve) |
| schemaVersion | schemaVersion | Desmatamento (NT 026/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| alternativaEscolhida | alternativaEscolhida | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| estratos.areaHa | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| estratos.atributo | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| estratos.confianca | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| estratos.d | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| estratos.esperaAnos | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| estratos.fatorCombustao | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| estratos.fatorEmissao | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| estratos.fonte | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | fundir em "Fonte e prova" do passo |
| estratos.formacao | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| estratos.id | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| estratos.material | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| estratos.nome | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| estratos.r | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| estratos.sobrepostaHa | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| estratos.T | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| estratos.unidadeMaterial | Áreas e perda | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | ocultar no modo completo |
| atualizacao.fatorIpca | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| atualizacao.fatorIpcaProveito | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosPercentual | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosProveito | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| atualizacao.mesBase | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter (data-base editável; padrão: fim das séries) |
| atualizacao.selicPreCorte | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| atualizacao.selicPreCorteProveito | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| clima.acrescimoDemaisGases | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | ocultar no modo completo |
| clima.cambio | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| clima.demaisGasesEmSeparado | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | ocultar no modo completo |
| clima.demaisGasesTCO2e | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | ocultar no modo completo |
| clima.ganhoAdicional.medidaDoTermo | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| clima.ganhoAdicional.parecer | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| clima.ganhoAdicional.tCO2 | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| clima.preco | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| clima.remocoesTCO2 | Clima | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| danoMoral.afastamento.afastar | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| danoMoral.afastamento.documento | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.foraBiomaDoArt225 | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.hipotese | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.motivacao | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.naoSoRecomposicao | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.semFimEconomico | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| danoMoral.circunstancias.adesao | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.apoioCombate | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.comunicacao | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.fumaca | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| danoMoral.circunstancias.proibicao | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.reincidencia | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.ucTerritorio | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.contribuicaoCausal | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.dataBase | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| danoMoral.extensaoPerenidade | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.gravidadeCulpa | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.poluicaoAtmosferica | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.proveitoObtido | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.situacaoSocioeconomica | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| danoMoral.valorArbitrado | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| multaInformada | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| reparacaoOutraEsfera | Dano moral e conciliação | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| datas.acordo | Evento e datas | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| datas.fogo | Evento e datas | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| datas.fonteAcordo | Evento e datas | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | fundir em "Fonte e prova" do passo |
| datas.fonteFogo | Evento e datas | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | fundir em "Fonte e prova" do passo |
| datas.tipoT1 | Evento e datas | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| mortandadeFauna | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos, estado da parcela) | manter |
| nexo.deverDeAgir | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| nexo.fundamentacao | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| nexo.origem | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (forma de cumprir) | manter |
| nexo.propagacao | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| nexo.provasPrevencao | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| queimaAutorizada | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| queimaRestrita | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.appCursoPrincipal | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.areaCumulativaHa | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| rito.fogoTresAnos | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.fonteAreaCumulativa | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | fundir em "Fonte e prova" do passo |
| rito.gramineasExoticas | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.imagemDistingue | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.mataGaleria | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.outraApp | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.rebrotaIndicada | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.reservaLegal | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.savanicaOuCampestre | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.sobrepostoDesmatamento | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (atribuição) | manter |
| rito.ucProtecaoIntegral | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.ucUsoSustentavel | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| rito.vereda | Faixa, nexo e atribuição | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| id | Identificação | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| identificacao.observacoes | Identificação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| identificacao.poligono | Identificação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| identificacao.procedimento | Identificação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| identificacao.versaoCalculo | Identificação | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| modulo | Identificação | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| nota | Identificação | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| schemaVersion | Identificação | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| municipio | municipio | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| orcamentos.compensacao.art | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.fonte | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | fundir em "Fonte e prova" do passo |
| orcamentos.compensacao.incluiManutencaoMonitoramento | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.insumosProprios | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.orcamentoTerceiro | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.prazoAnos | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.quadroA7PorHa | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.referenciaRegional | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.responsavelTecnico | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.art | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.fonte | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | fundir em "Fonte e prova" do passo |
| orcamentos.recuperacao.incluiManutencaoMonitoramento | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.insumosProprios | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.orcamentoTerceiro | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.prazoAnos | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.quadroA7PorHa | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.referenciaRegional | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.responsavelTecnico | orcamentos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| combate.houve | Proveito e custos | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| proveito.estado | Proveito e custos | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| proveito.medida | Proveito e custos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| proveito.prova | Proveito e custos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| proveito.valor | Proveito e custos | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| compensacao.correcao.indiceFinal | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| compensacao.correcao.mesFinal | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | ocultar no modo completo (substituição das séries) |
| compensacao.custoPorHa | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| compensacao.forma | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| compensacao.formacao | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| compensacao.permanencia | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| compensacao.tecnica | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| recuperacao.areaIntervencaoHa | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| recuperacao.custoPorHa | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| recuperacao.emDinheiro | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| recuperacao.orcamentoTotal | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| recuperacao.projetoAprovado.existe | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| recuperacao.projetoAprovado.orcamento | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| recuperacao.projetoAprovado.orgao | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| recuperacao.projetoAprovado.prazoAnos | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| recuperacao.projetoAprovado.processo | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| recuperacao.referencia | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | entra na conta | manter |
| recuperacao.tecnica | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | só registra | manter (só descreve) |
| restauracaoAtiva.areaLesadaHa | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| restauracaoAtiva.areaReceptoraHa | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| restauracaoAtiva.custoComprovado | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.diagnosticoReceptora | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.ganhoRelativo | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.marcos | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.parecerGanho | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.receptoraPedeIntervencao | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.tecnica | Recuperar e compensar | Incêndio florestal e queimada ilegal (NT 027/2026) | condiciona parcela (avisos) | manter |
| alternativaEscolhida | alternativaEscolhida | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| agregacao.justificativa | Áreas e perda | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | ocultar no modo completo |
| agregacao.regra | Áreas e perda | Mineração ilegal (NT 028/2026) | só registra | ocultar no modo completo |
| componentes.areaHa | Áreas e perda | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| componentes.fonte | Áreas e perda | Mineração ilegal (NT 028/2026) | só registra | fundir em "Fonte e prova" do passo |
| componentes.id | Áreas e perda | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| componentes.nome | Áreas e perda | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| componentes.tipo | Áreas e perda | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| componentes.vegetacaoSuprimidaHa | Áreas e perda | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| linhas.atributo | Áreas e perda | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| linhas.componenteId | Áreas e perda | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| linhas.confianca | Áreas e perda | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| linhas.d | Áreas e perda | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| linhas.fonte | Áreas e perda | Mineração ilegal (NT 028/2026) | só registra | fundir em "Fonte e prova" do passo |
| linhas.id | Áreas e perda | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| linhas.inicioLavra | Áreas e perda | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| linhas.peso | Áreas e perda | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | ocultar no modo completo |
| linhas.r | Áreas e perda | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| linhas.T | Áreas e perda | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| volumes.aproveitavelM3 | Áreas e perda | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| volumes.conversoes | Áreas e perda | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| volumes.incerteza | Áreas e perda | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| volumes.metodo | Áreas e perda | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| volumes.movimentadoM3 | Áreas e perda | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| volumes.vendidoM3 | Áreas e perda | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| atribuicao.anuenciaPromotorNatural | atribuicao | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| atribuicao.descricao.extensaoDireta | atribuicao | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| atribuicao.descricao.extensaoIndireta | atribuicao | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| atribuicao.descricao.frentes | atribuicao | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| atribuicao.descricao.magnitude | atribuicao | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| atribuicao.descricao.volume | atribuicao | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| atribuicao.grandeEscala | atribuicao | Mineração ilegal (NT 028/2026) | condiciona parcela (atribuição) | manter |
| atribuicao.grandePorte | atribuicao | Mineração ilegal (NT 028/2026) | condiciona parcela (atribuição) | manter |
| atribuicao.supressaoAppHa | atribuicao | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| atribuicao.supressaoSemAutorizacaoHa | atribuicao | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| atualizacao.fatorIpca | Clima | Mineração ilegal (NT 028/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| atualizacao.fatorIpcaProveito | Clima | Mineração ilegal (NT 028/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosPercentual | Clima | Mineração ilegal (NT 028/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosProveito | Clima | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| atualizacao.mesBase | Clima | Mineração ilegal (NT 028/2026) | entra na conta | manter (data-base editável; padrão: fim das séries) |
| atualizacao.selicPreCorte | Clima | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| atualizacao.selicPreCorteProveito | Clima | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| clima.cambio | Clima | Mineração ilegal (NT 028/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| clima.contaCarbono.declaracaoNaoDuplaImputacao | Clima | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| clima.contaCarbono.fixacaoPrevistaTCO2 | Clima | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| clima.contaCarbono.metodo | Clima | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| clima.contaCarbono.protecaoPermanente | Clima | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| clima.estoqueC | Clima | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| clima.preco | Clima | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| danoMoral.afastamento.afastar | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| danoMoral.afastamento.documento | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.foraBiomaDoArt225 | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.hipotese | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.motivacao | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.naoSoRecomposicao | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| danoMoral.afastamento.semFimEconomico | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| danoMoral.circunstancias.adesao | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.appLeito | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.cavaAbandonada | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.contencao | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.escalaComercial | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.mercurio | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.paralisacao | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.circunstancias.reincidencia | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.contribuicaoCausal | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.dataBase | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| danoMoral.extensaoPerenidade | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.gravidadeCulpa | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.proveitoObtido | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.situacaoSocioeconomica | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| danoMoral.valorArbitrado | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| multaInformada | Dano moral e conciliação | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| atividade.condicaoInfringida | Evento e datas | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| atividade.descricao | Evento e datas | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| atividade.licenca | Evento e datas | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| atividade.substancia | Evento e datas | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| atividade.tituloMinerario | Evento e datas | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| datas.acordo | Evento e datas | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| datas.fonteAcordo | Evento e datas | Mineração ilegal (NT 028/2026) | só registra | fundir em "Fonte e prova" do passo |
| datas.fonteInicio | Evento e datas | Mineração ilegal (NT 028/2026) | só registra | fundir em "Fonte e prova" do passo |
| datas.inicioLavra | Evento e datas | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| datas.tipoT1 | Evento e datas | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| reconformacao.DAnos | Evento e datas | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| reconformacao.dataConclusao | Evento e datas | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| reconformacao.fonte | Evento e datas | Mineração ilegal (NT 028/2026) | só registra | fundir em "Fonte e prova" do passo |
| rito.agregadosCeuAberto | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.app | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.beneficiamentoDocumentado | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| rito.efeitoExterno | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.eia | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.explosivo | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.garimpo | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.leito | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.lencol | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.quimico | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.reservaLegal | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.taludeErosao | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.territorioTradicional | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| rito.uc | Faixa, nexo e atribuição | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| id | Identificação | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| identificacao.observacoes | Identificação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| identificacao.poligono | Identificação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| identificacao.procedimento | Identificação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| identificacao.versaoCalculo | Identificação | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| modulo | Identificação | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| nota | Identificação | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| schemaVersion | Identificação | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter (identifica o arquivo) |
| municipio | municipio | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| orcamentos.compensacao.art | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.fonte | orcamentos | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | fundir em "Fonte e prova" do passo |
| orcamentos.compensacao.incluiManutencaoMonitoramento | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.insumosProprios | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.orcamentoTerceiro | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.prazoAnos | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.quadroA7PorHa | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.referenciaRegional | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.compensacao.responsavelTecnico | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.art | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.fonte | orcamentos | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | fundir em "Fonte e prova" do passo |
| orcamentos.recuperacao.incluiManutencaoMonitoramento | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.insumosProprios | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.orcamentoTerceiro | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.prazoAnos | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.quadroA7PorHa | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.referenciaRegional | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| orcamentos.recuperacao.responsavelTecnico | orcamentos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| proveito.custosEvitados | Proveito e custos | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| proveito.estado | Proveito e custos | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| proveito.medida | Proveito e custos | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| proveito.origemPreco | Proveito e custos | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| proveito.precoPorM3 | Proveito e custos | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| proveito.prova | Proveito e custos | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| proveito.volumeVendidoProvado | Proveito e custos | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| agua.atingida | Recuperar e compensar | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos, estado da parcela) | manter |
| agua.contaminacao | Recuperar e compensar | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| agua.rejeitos | Recuperar e compensar | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| agua.toxico | Recuperar e compensar | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| cavaAlagada.estabilidadeMargens | Recuperar e compensar | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| cavaAlagada.seguranca | Recuperar e compensar | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| cavaAlagada.semContaminacaoLencol | Recuperar e compensar | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| compensacao.correcao.indiceFinal | Recuperar e compensar | Mineração ilegal (NT 028/2026) | entra na conta | ocultar no modo completo (substituição das séries) |
| compensacao.correcao.mesFinal | Recuperar e compensar | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | ocultar no modo completo (substituição das séries) |
| compensacao.custoPorHa | Recuperar e compensar | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| compensacao.forma | Recuperar e compensar | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| compensacao.formacao | Recuperar e compensar | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| compensacao.permanencia | Recuperar e compensar | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| compensacao.tecnica | Recuperar e compensar | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| recuperacao.emDinheiro | Recuperar e compensar | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| recuperacao.orcamentoPorHa | Recuperar e compensar | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| recuperacao.orcamentoTotal | Recuperar e compensar | Mineração ilegal (NT 028/2026) | entra na conta | manter |
| recuperacao.plano | Recuperar e compensar | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| recuperacao.planoAprovado | Recuperar e compensar | Mineração ilegal (NT 028/2026) | só registra | manter (só descreve) |
| restauracaoAtiva.areaLesadaHa | Recuperar e compensar | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| restauracaoAtiva.areaReceptoraHa | Recuperar e compensar | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| restauracaoAtiva.custoComprovado | Recuperar e compensar | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.diagnosticoReceptora | Recuperar e compensar | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.ganhoRelativo | Recuperar e compensar | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.marcos | Recuperar e compensar | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.parecerGanho | Recuperar e compensar | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.receptoraPedeIntervencao | Recuperar e compensar | Mineração ilegal (NT 028/2026) | sem efeito nos exemplos | manter |
| restauracaoAtiva.tecnica | Recuperar e compensar | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| uniao.rioFederal | uniao | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| uniao.terraIndigena | uniao | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
| uniao.ucFederal | uniao | Mineração ilegal (NT 028/2026) | condiciona parcela (avisos) | manter |
