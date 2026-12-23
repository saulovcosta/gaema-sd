# Inventário de campos da Calculadora CAOMA de Dano Ambiental

Gerado por teste (packages/params/test/inventario.test.ts), por mutação dos exemplos das notas: cada campo é alterado e classificado pelo que muda. Entra na conta: muda algum número calculado. Condiciona parcela: muda o estado de parcela, a faixa, a atribuição ou os avisos, sem mudar número. Só descreve: muda só o texto dos documentos. A decisão segue a parte F do pedido da versão 1.5.0. Parâmetros (valor, fonte, data-base e tabela) e respostas (sim, não, não apurado, com a evidência) contam como um campo só. Campo sem efeito nos exemplos não marca nenhuma coluna: o efeito aparece em outras situações, conferidas pelo teste de variáveis.

## Desmatamento (NT 026/2026)

224 campos.

| Campo | Passo | Entra na conta | Condiciona parcela | Só descreve | Decisão |
|---|---|---|---|---|---|
| atualizacao.fatorIpca | Clima e carbono | sim |  |  | ocultar no modo completo (substituição das séries) |
| atualizacao.fatorIpcaProveito | Clima e carbono | sim |  |  | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosPercentual | Clima e carbono | sim |  |  | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosProveito | Clima e carbono | sim |  |  | manter |
| atualizacao.mesBase | Clima e carbono | sim |  |  | manter (data-base editável; padrão: fim das séries) |
| atualizacao.selicPreCorte | Clima e carbono | sim |  |  | manter |
| atualizacao.selicPreCorteProveito | Clima e carbono | sim |  |  | manter |
| clima.cambio | Clima e carbono | sim |  |  | ocultar no modo completo (substituição das séries) |
| clima.incendio.acrescimoDemaisGases | Clima e carbono |  |  |  | ocultar (legado: o incêndio tem módulo próprio; lido em arquivo antigo) |
| clima.incendio.fatorCombustao | Clima e carbono |  |  |  | ocultar (legado: o incêndio tem módulo próprio; lido em arquivo antigo) |
| clima.incendio.fatorEmissao | Clima e carbono |  |  |  | ocultar (legado: o incêndio tem módulo próprio; lido em arquivo antigo) |
| clima.incendio.materialCombustivel | Clima e carbono |  |  |  | ocultar (legado: o incêndio tem módulo próprio; lido em arquivo antigo) |
| clima.incendio.unidadeMaterial | Clima e carbono |  |  |  | ocultar (legado: o incêndio tem módulo próprio; lido em arquivo antigo) |
| clima.preco | Clima e carbono | sim |  |  | manter |
| clima.supressao.estoqueCarbono | Clima e carbono | sim |  |  | manter |
| contaCarbono.areaRecuperada.declaracaoNaoComercializacao | Clima e carbono | sim |  |  | manter |
| contaCarbono.areaRecuperada.fracaoEstoqueRecomposta | Clima e carbono | sim |  |  | manter |
| contaCarbono.areaRecuperada.linhaDeBaseTCO2 | Clima e carbono |  |  |  | manter |
| contaCarbono.areaRecuperada.regimeProtecao | Clima e carbono | sim |  |  | manter |
| contaCarbono.areaRecuperada.usoNaDataDoAcordo | Clima e carbono |  |  | sim | manter (só descreve) |
| contaCarbono.medidasPrevencaoManejo | Clima e carbono |  |  |  | manter |
| contaCarbono.projeto.declaracaoNaoComercializacao | Clima e carbono | sim |  |  | manter |
| contaCarbono.projeto.fixacaoPrevistaTCO2PorHa | Clima e carbono | sim |  |  | manter |
| contaCarbono.projeto.linhaDeBaseTCO2 | Clima e carbono |  |  |  | manter |
| contaCarbono.projeto.regimeProtecao | Clima e carbono | sim |  |  | manter |
| contaCarbono.projeto.usoNaDataDoAcordo | Clima e carbono |  |  | sim | manter (só descreve) |
| autorizacaoPosterior.areaCobertaHa | Como recuperar |  | sim |  | manter |
| autorizacaoPosterior.conferida | Como recuperar |  |  |  | manter |
| autorizacaoPosterior.data | Como recuperar |  | sim |  | manter |
| autorizacaoPosterior.documento | Como recuperar |  |  |  | manter |
| correcaoCustos.indiceFinal | Como recuperar |  |  |  | ocultar no modo completo (substituição das séries) |
| correcaoCustos.mesFinal | Como recuperar |  | sim |  | ocultar no modo completo (substituição das séries) |
| recuperacao.custoPorHa | Como recuperar | sim |  |  | manter |
| recuperacao.emDinheiro | Como recuperar |  | sim |  | manter |
| recuperacao.monitoramento | Como recuperar | sim |  |  | manter |
| recuperacao.projetoAprovado.existe | Como recuperar |  | sim |  | manter |
| recuperacao.projetoAprovado.orcamento | Como recuperar |  |  |  | manter |
| recuperacao.projetoAprovado.orgao | Como recuperar |  |  |  | manter |
| recuperacao.projetoAprovado.prazoAnos | Como recuperar |  |  |  | manter |
| recuperacao.projetoAprovado.processo | Como recuperar |  |  |  | manter |
| recuperacao.tecnica | Como recuperar |  |  | sim | manter (só descreve) |
| restauracaoAtiva.areaLesadaHa | Como recuperar |  | sim |  | manter |
| restauracaoAtiva.areaReceptoraHa | Como recuperar |  | sim |  | manter |
| restauracaoAtiva.custoComprovado | Como recuperar |  |  |  | manter |
| restauracaoAtiva.diagnosticoReceptora | Como recuperar |  |  |  | manter |
| restauracaoAtiva.ganhoRelativo | Como recuperar |  |  |  | manter |
| restauracaoAtiva.marcos | Como recuperar |  |  |  | manter |
| restauracaoAtiva.parecerGanho | Como recuperar |  |  |  | manter |
| restauracaoAtiva.receptoraPedeIntervencao | Como recuperar |  |  |  | manter |
| restauracaoAtiva.tecnica | Como recuperar |  | sim |  | manter |
| conferencia.custoPlantioPorHa | Conferência | sim |  |  | manter |
| conferencia.multaInformada | Conferência |  | sim |  | manter |
| conferencia.valorServicos | Conferência | sim |  |  | manter |
| conferencia.valorTerra | Conferência | sim |  |  | manter |
| conferencia.vExcluiEmissao | Conferência | sim |  |  | manter |
| viabilidade.caixaDocumentado | Conferência | sim |  |  | mover para a ficha |
| viabilidade.conversao.clima.converter | Conferência |  |  | sim | manter (só descreve) |
| viabilidade.conversao.clima.motivacao | Conferência |  |  |  | manter |
| viabilidade.conversao.compensacao.converter | Conferência |  |  | sim | manter (só descreve) |
| viabilidade.conversao.compensacao.motivacao | Conferência |  |  |  | manter |
| viabilidade.conversao.dano_moral.converter | Conferência |  |  | sim | manter (só descreve) |
| viabilidade.conversao.dano_moral.motivacao | Conferência |  |  |  | manter |
| viabilidade.justificativa | Conferência |  |  |  | ocultar no modo completo (ficha) |
| viabilidade.limiteAlterado | Conferência | sim |  |  | ocultar no modo completo (ficha) |
| marcos.fonteT0 | Desde quando |  |  | sim | fundir em "Fonte e prova" do passo |
| marcos.fonteT1 | Desde quando |  |  | sim | fundir em "Fonte e prova" do passo |
| marcos.t0 | Desde quando | sim |  |  | manter |
| marcos.t1 | Desde quando | sim |  |  | manter |
| marcos.tipoT1 | Desde quando |  |  | sim | manter (só descreve) |
| pacote.isolamento.data | Desde quando | sim |  |  | manter |
| pacote.isolamento.inicioRecuperacao | Desde quando |  |  |  | manter |
| pacote.isolamento.naoIsolada | Desde quando |  |  |  | manter |
| pacote.isolamento.prova | Desde quando |  |  |  | manter |
| pacote.recuperacaoPactuada | Desde quando | sim |  |  | manter |
| pacote.alegaIncapacidade | Faixa e atribuição |  | sim |  | mover para a ficha |
| pacote.aptidao | Faixa e atribuição |  |  | sim | manter (só descreve) |
| pacote.climaEmDinheiro | Faixa e atribuição | sim |  |  | manter |
| pacote.marcoCobertura | Faixa e atribuição |  |  |  | manter |
| pacote.municipio | Faixa e atribuição |  |  | sim | manter (só descreve) |
| pacote.prePrecificar | Faixa e atribuição |  |  |  | manter |
| pacote.quadroA5 | Faixa e atribuição |  | sim |  | manter |
| pacote.usoAtual | Faixa e atribuição | sim |  |  | manter |
| rito.appEmNascente | Faixa e atribuição |  |  |  | manter |
| rito.areaAppHa | Faixa e atribuição | sim |  |  | manter |
| rito.areaIrregularImovelHa | Faixa e atribuição |  |  | sim | retirar (substituído pela pergunta sobre outras supressões; lido em arquivo antigo) |
| rito.areaReservaLegalHa | Faixa e atribuição |  | sim |  | manter |
| rito.areaSemAutorizacaoHa | Faixa e atribuição |  |  | sim | manter (só descreve) |
| rito.emBloco.aplicado | Faixa e atribuição |  |  |  | manter |
| rito.emBloco.evidencia | Faixa e atribuição |  |  |  | manter |
| rito.emBloco.fonte | Faixa e atribuição |  |  |  | fundir em "Fonte e prova" do passo |
| rito.fogoAssociado | Faixa e atribuição |  | sim |  | manter |
| rito.fogoEscapou | Faixa e atribuição |  | sim |  | manter |
| rito.fogoLimpeza | Faixa e atribuição |  | sim |  | manter |
| rito.fonteAreas | Faixa e atribuição |  |  | sim | fundir em "Fonte e prova" do passo |
| rito.fraudeDocumental | Faixa e atribuição | sim |  |  | manter |
| rito.imovelAcima1000ha | Faixa e atribuição |  |  |  | manter |
| rito.lavouraSemRegenerantes | Faixa e atribuição | sim |  |  | manter |
| rito.maisDeUmaComarca | Faixa e atribuição |  | sim |  | manter |
| rito.outrasNoImovel | Faixa e atribuição |  |  | sim | manter (pergunta sim/não; a soma é da calculadora) |
| rito.potencialRegeneracao | Faixa e atribuição | sim |  |  | manter |
| rito.quebraEmbargo | Faixa e atribuição | sim |  |  | manter |
| rito.reincidencia | Faixa e atribuição | sim |  |  | manter |
| rito.ucProtecaoIntegral | Faixa e atribuição | sim |  |  | manter |
| rito.ucUsoSustentavel | Faixa e atribuição | sim |  |  | manter |
| rito.veredaAreaUmida | Faixa e atribuição | sim |  |  | manter |
| id | id |  |  |  | manter (identifica o arquivo) |
| evento | Identificação | sim |  |  | manter |
| identificacao.observacoes | Identificação |  |  | sim | manter (só descreve) |
| identificacao.poligono | Identificação |  |  | sim | manter (só descreve) |
| identificacao.procedimento | Identificação |  |  | sim | manter (só descreve) |
| identificacao.versaoCalculo | Identificação |  |  | sim | manter (só descreve) |
| modo | Identificação | sim |  |  | manter |
| revisoes.compensacaoSatisfeitaHaAno | Marcos | sim |  |  | manter |
| revisoes.data | Marcos | sim |  |  | manter |
| revisoes.deficitMedioObservado | Marcos | sim |  |  | manter |
| revisoes.deficitNoMarco | Marcos | sim |  |  | manter |
| revisoes.deficitResidualProjetado | Marcos | sim |  |  | manter |
| revisoes.fonte | Marcos |  |  |  | fundir em "Fonte e prova" do passo |
| revisoes.id | Marcos |  |  |  | manter |
| revisoes.prazoRestanteAnos | Marcos | sim |  |  | manter |
| revisoes.rotulo | Marcos |  |  | sim | manter (só descreve) |
| revisoes.trocaTecnica.custoPorHa | Marcos |  | sim |  | manter |
| revisoes.trocaTecnica.motivo | Marcos |  |  |  | manter |
| revisoes.trocaTecnica.nova | Marcos |  | sim |  | manter |
| modulo | modulo |  |  |  | manter (identifica o arquivo) |
| nota | nota |  |  |  | manter (identifica o arquivo) |
| area.fonte | Onde e quanto |  |  | sim | fundir em "Fonte e prova" do passo |
| area.hectares | Onde e quanto | sim |  |  | manter |
| area.jaDegradadaHa | Onde e quanto |  | sim |  | manter |
| area.obrigacoesPreexistentes | Onde e quanto |  |  |  | manter |
| fitofisionomia.descricao | Onde e quanto |  |  | sim | ocultar quando a fitofisionomia estiver selecionada |
| fitofisionomia.formacao | Onde e quanto |  |  |  | manter |
| fitofisionomia.id | Onde e quanto |  |  |  | manter |
| orcamentos.compensacao.art | orcamentos |  |  |  | manter |
| orcamentos.compensacao.fonte | orcamentos |  | sim |  | fundir em "Fonte e prova" do passo |
| orcamentos.compensacao.incluiManutencaoMonitoramento | orcamentos |  |  |  | manter |
| orcamentos.compensacao.insumosProprios | orcamentos |  |  |  | manter |
| orcamentos.compensacao.orcamentoTerceiro | orcamentos |  |  |  | manter |
| orcamentos.compensacao.prazoAnos | orcamentos |  |  |  | manter |
| orcamentos.compensacao.quadroA7PorHa | orcamentos |  |  |  | manter |
| orcamentos.compensacao.referenciaRegional | orcamentos |  |  |  | manter |
| orcamentos.compensacao.responsavelTecnico | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.art | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.fonte | orcamentos |  | sim |  | fundir em "Fonte e prova" do passo |
| orcamentos.recuperacao.incluiManutencaoMonitoramento | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.insumosProprios | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.orcamentoTerceiro | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.prazoAnos | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.quadroA7PorHa | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.referenciaRegional | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.responsavelTecnico | orcamentos |  |  |  | manter |
| pacote.alternativaEscolhida | pacote |  |  | sim | manter (só descreve) |
| pacote.marcosCobertura.data | pacote |  |  |  | manter |
| pacote.marcosCobertura.id | pacote |  |  |  | manter |
| pacote.marcosCobertura.indicador | pacote |  |  |  | manter |
| pacote.marcosCobertura.limiar | pacote |  |  |  | manter |
| pacote.marcosCobertura.metodo | pacote |  |  |  | manter |
| pacote.marcosCobertura.responsavelTecnico | pacote |  |  |  | manter |
| pacote.parcelamento.parcelas | pacote |  |  |  | manter |
| pacote.parcelamento.periodicidade | pacote |  |  |  | manter |
| pacote.parcelamento.primeiroVencimento | pacote |  |  |  | manter |
| danoMoral.afastamento.afastar | Proveito e dano moral |  | sim |  | manter |
| danoMoral.afastamento.documento | Proveito e dano moral |  |  |  | manter |
| danoMoral.afastamento.foraBiomaDoArt225 | Proveito e dano moral |  |  |  | manter |
| danoMoral.afastamento.hipotese | Proveito e dano moral |  |  |  | manter |
| danoMoral.afastamento.motivacao | Proveito e dano moral |  |  |  | manter |
| danoMoral.afastamento.naoSoRecomposicao | Proveito e dano moral |  |  |  | manter |
| danoMoral.afastamento.semFimEconomico | Proveito e dano moral |  |  |  | manter |
| danoMoral.contribuicaoCausal | Proveito e dano moral |  |  | sim | manter (só descreve) |
| danoMoral.dataBase | Proveito e dano moral | sim |  |  | manter |
| danoMoral.extensaoPerenidade | Proveito e dano moral |  |  | sim | manter (só descreve) |
| danoMoral.gravidadeCulpa | Proveito e dano moral |  |  | sim | manter (só descreve) |
| danoMoral.proveitoObtido | Proveito e dano moral |  |  | sim | manter (só descreve) |
| danoMoral.referencia.classes.areaHa | Proveito e dano moral | sim |  |  | mover para a ficha |
| danoMoral.referencia.classes.ff | Proveito e dano moral | sim |  |  | mover para a ficha |
| danoMoral.referencia.classes.fg | Proveito e dano moral | sim |  |  | mover para a ficha |
| danoMoral.referencia.classes.id | Proveito e dano moral |  |  |  | mover para a ficha |
| danoMoral.referencia.classes.regime | Proveito e dano moral | sim |  |  | mover para a ficha |
| danoMoral.referencia.conduta.adesaoVoluntaria | Proveito e dano moral | sim |  |  | mover para a ficha |
| danoMoral.referencia.conduta.carRetificado | Proveito e dano moral | sim |  |  | mover para a ficha |
| danoMoral.referencia.conduta.compensacaoPrimeiroAno | Proveito e dano moral | sim |  |  | mover para a ficha |
| danoMoral.referencia.conduta.isolamento60dias | Proveito e dano moral | sim |  |  | mover para a ficha |
| danoMoral.referencia.fi | Proveito e dano moral | sim |  |  | mover para a ficha |
| danoMoral.referencia.fv | Proveito e dano moral | sim |  |  | mover para a ficha |
| danoMoral.referencia.pisoReais | Proveito e dano moral | sim |  |  | mover para a ficha |
| danoMoral.referencia.reducao.motivacao | Proveito e dano moral |  |  |  | mover para a ficha |
| danoMoral.referencia.reducao.valor | Proveito e dano moral |  | sim |  | mover para a ficha |
| danoMoral.situacaoSocioeconomica | Proveito e dano moral |  |  | sim | manter (só descreve) |
| danoMoral.valorArbitrado | Proveito e dano moral | sim |  |  | manter |
| dissuasao.anos | Proveito e dano moral |  |  |  | mover para a ficha |
| dissuasao.arrendamentoPorHaAno | Proveito e dano moral |  |  |  | mover para a ficha |
| proveito.anos | Proveito e dano moral | sim |  |  | manter |
| proveito.estado | Proveito e dano moral | sim |  |  | manter |
| proveito.medida | Proveito e dano moral |  |  | sim | manter (só descreve) |
| proveito.prova | Proveito e dano moral |  |  | sim | manter (só descreve) |
| proveito.rendaPorHaAno | Proveito e dano moral | sim |  |  | manter |
| perda.deficitInicial | Quanto se perdeu | sim |  |  | manter |
| perda.deficitResidual | Quanto se perdeu | sim |  |  | manter |
| perda.esperaAnos | Quanto se perdeu | sim |  |  | manter |
| perda.fonte | Quanto se perdeu |  |  | sim | fundir em "Fonte e prova" do passo |
| perda.inicioAntecipado.data | Quanto se perdeu |  | sim |  | manter |
| perda.inicioAntecipado.deficitNoAcordo | Quanto se perdeu |  | sim |  | manter |
| perda.inicioAntecipado.prova | Quanto se perdeu |  | sim |  | manter |
| perda.prazoRecuperacaoAnos | Quanto se perdeu | sim |  |  | manter |
| perda.referencia.duracaoAnos | Quanto se perdeu | sim |  |  | manter |
| perda.referencia.esperaAnos | Quanto se perdeu | sim |  |  | manter |
| perda.referencia.fonte | Quanto se perdeu |  |  |  | fundir em "Fonte e prova" do passo |
| perda.residualIncluiCarbono | Quanto se perdeu |  | sim |  | manter |
| compensacao.areaProjetoHa | Restauração adicional | sim |  |  | manter |
| compensacao.contabilidade | Restauração adicional |  |  |  | manter |
| compensacao.custoPorHa | Restauração adicional | sim |  |  | manter |
| compensacao.custosAdicionais.garantia | Restauração adicional | sim |  |  | manter |
| compensacao.custosAdicionais.monitoramento | Restauração adicional | sim |  |  | manter |
| compensacao.custosAdicionais.terraOuServidao | Restauração adicional | sim |  |  | manter |
| compensacao.fonte | Restauração adicional |  |  | sim | fundir em "Fonte e prova" do passo |
| compensacao.forma | Restauração adicional | sim |  |  | manter |
| compensacao.ganho | Restauração adicional | sim |  |  | manter |
| compensacao.permanencia | Restauração adicional | sim |  |  | manter |
| compensacao.prazoAnos | Restauração adicional | sim |  |  | manter |
| compensacao.snuc.areaCumpridaHa | Restauração adicional |  | sim |  | manter |
| compensacao.snuc.perdaSatisfeita | Restauração adicional |  |  |  | manter |
| compensacao.snuc.prova | Restauração adicional |  |  |  | manter |
| compensacao.tecnica | Restauração adicional |  |  | sim | manter (só descreve) |
| schemaVersion | schemaVersion |  |  |  | manter (identifica o arquivo) |

## Incêndio florestal e queimada ilegal (NT 027/2026)

144 campos.

| Campo | Passo | Entra na conta | Condiciona parcela | Só descreve | Decisão |
|---|---|---|---|---|---|
| alternativaEscolhida | alternativaEscolhida |  |  |  | manter |
| estratos.areaHa | Áreas e perda | sim |  |  | manter |
| estratos.atributo | Áreas e perda |  |  | sim | manter (só descreve) |
| estratos.confianca | Áreas e perda |  |  | sim | manter (só descreve) |
| estratos.d | Áreas e perda | sim |  |  | manter |
| estratos.esperaAnos | Áreas e perda | sim |  |  | manter |
| estratos.fatorCombustao | Áreas e perda | sim |  |  | manter |
| estratos.fatorEmissao | Áreas e perda | sim |  |  | manter |
| estratos.fonte | Áreas e perda |  |  | sim | fundir em "Fonte e prova" do passo |
| estratos.formacao | Áreas e perda | sim |  |  | manter |
| estratos.id | Áreas e perda |  | sim |  | manter |
| estratos.material | Áreas e perda | sim |  |  | manter |
| estratos.nome | Áreas e perda |  |  | sim | manter (só descreve) |
| estratos.r | Áreas e perda | sim |  |  | manter |
| estratos.sobrepostaHa | Áreas e perda | sim |  |  | manter |
| estratos.T | Áreas e perda | sim |  |  | manter |
| estratos.unidadeMaterial | Áreas e perda | sim |  |  | ocultar no modo completo |
| atualizacao.fatorIpca | Clima | sim |  |  | ocultar no modo completo (substituição das séries) |
| atualizacao.fatorIpcaProveito | Clima |  |  |  | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosPercentual | Clima | sim |  |  | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosProveito | Clima |  |  |  | manter |
| atualizacao.mesBase | Clima | sim |  |  | manter (data-base editável; padrão: fim das séries) |
| atualizacao.selicPreCorte | Clima | sim |  |  | manter |
| atualizacao.selicPreCorteProveito | Clima |  |  |  | manter |
| clima.acrescimoDemaisGases | Clima | sim |  |  | ocultar no modo completo |
| clima.cambio | Clima | sim |  |  | ocultar no modo completo (substituição das séries) |
| clima.demaisGasesEmSeparado | Clima | sim |  |  | ocultar no modo completo |
| clima.demaisGasesTCO2e | Clima |  |  |  | ocultar no modo completo |
| clima.ganhoAdicional.medidaDoTermo | Clima |  |  |  | manter |
| clima.ganhoAdicional.parecer | Clima |  |  |  | manter |
| clima.ganhoAdicional.tCO2 | Clima |  | sim |  | manter |
| clima.preco | Clima | sim |  |  | manter |
| clima.remocoesTCO2 | Clima | sim |  |  | manter |
| danoMoral.afastamento.afastar | Dano moral e conciliação |  | sim |  | manter |
| danoMoral.afastamento.documento | Dano moral e conciliação |  |  |  | manter |
| danoMoral.afastamento.foraBiomaDoArt225 | Dano moral e conciliação |  |  |  | manter |
| danoMoral.afastamento.hipotese | Dano moral e conciliação |  |  |  | manter |
| danoMoral.afastamento.motivacao | Dano moral e conciliação |  |  |  | manter |
| danoMoral.afastamento.naoSoRecomposicao | Dano moral e conciliação |  |  |  | manter |
| danoMoral.afastamento.semFimEconomico | Dano moral e conciliação |  |  |  | manter |
| danoMoral.circunstancias.adesao | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.apoioCombate | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.comunicacao | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.fumaca | Dano moral e conciliação |  | sim |  | manter |
| danoMoral.circunstancias.proibicao | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.reincidencia | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.ucTerritorio | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.contribuicaoCausal | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.dataBase | Dano moral e conciliação | sim |  |  | manter |
| danoMoral.extensaoPerenidade | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.gravidadeCulpa | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.poluicaoAtmosferica | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.proveitoObtido | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.situacaoSocioeconomica | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.valorArbitrado | Dano moral e conciliação |  | sim |  | manter |
| multaInformada | Dano moral e conciliação |  | sim |  | manter |
| reparacaoOutraEsfera | Dano moral e conciliação |  | sim |  | manter |
| datas.acordo | Evento e datas | sim |  |  | manter |
| datas.fogo | Evento e datas | sim |  |  | manter |
| datas.fonteAcordo | Evento e datas |  |  | sim | fundir em "Fonte e prova" do passo |
| datas.fonteFogo | Evento e datas |  |  | sim | fundir em "Fonte e prova" do passo |
| datas.tipoT1 | Evento e datas |  |  | sim | manter (só descreve) |
| mortandadeFauna | Faixa, nexo e atribuição |  | sim |  | manter |
| nexo.deverDeAgir | Faixa, nexo e atribuição |  |  | sim | manter (só descreve) |
| nexo.fundamentacao | Faixa, nexo e atribuição |  |  | sim | manter (só descreve) |
| nexo.origem | Faixa, nexo e atribuição |  | sim |  | manter |
| nexo.propagacao | Faixa, nexo e atribuição |  |  | sim | manter (só descreve) |
| nexo.provasPrevencao | Faixa, nexo e atribuição |  |  | sim | manter (só descreve) |
| queimaAutorizada | Faixa, nexo e atribuição |  |  | sim | manter (só descreve) |
| queimaRestrita | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.appCursoPrincipal | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.areaCumulativaHa | Faixa, nexo e atribuição |  |  | sim | manter (só descreve) |
| rito.fogoTresAnos | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.fonteAreaCumulativa | Faixa, nexo e atribuição |  |  | sim | fundir em "Fonte e prova" do passo |
| rito.gramineasExoticas | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.imagemDistingue | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.mataGaleria | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.outraApp | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.rebrotaIndicada | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.reservaLegal | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.savanicaOuCampestre | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.sobrepostoDesmatamento | Faixa, nexo e atribuição |  | sim |  | manter |
| rito.ucProtecaoIntegral | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.ucUsoSustentavel | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.vereda | Faixa, nexo e atribuição | sim |  |  | manter |
| id | Identificação |  |  |  | manter (identifica o arquivo) |
| identificacao.observacoes | Identificação |  |  | sim | manter (só descreve) |
| identificacao.poligono | Identificação |  |  | sim | manter (só descreve) |
| identificacao.procedimento | Identificação |  |  | sim | manter (só descreve) |
| identificacao.versaoCalculo | Identificação |  |  | sim | manter (só descreve) |
| modulo | Identificação |  |  |  | manter (identifica o arquivo) |
| nota | Identificação |  |  |  | manter (identifica o arquivo) |
| schemaVersion | Identificação |  |  |  | manter (identifica o arquivo) |
| municipio | municipio |  |  | sim | manter (só descreve) |
| orcamentos.compensacao.art | orcamentos |  |  |  | manter |
| orcamentos.compensacao.fonte | orcamentos |  | sim |  | fundir em "Fonte e prova" do passo |
| orcamentos.compensacao.incluiManutencaoMonitoramento | orcamentos |  |  |  | manter |
| orcamentos.compensacao.insumosProprios | orcamentos |  |  |  | manter |
| orcamentos.compensacao.orcamentoTerceiro | orcamentos |  |  |  | manter |
| orcamentos.compensacao.prazoAnos | orcamentos |  |  |  | manter |
| orcamentos.compensacao.quadroA7PorHa | orcamentos |  |  |  | manter |
| orcamentos.compensacao.referenciaRegional | orcamentos |  |  |  | manter |
| orcamentos.compensacao.responsavelTecnico | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.art | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.fonte | orcamentos |  | sim |  | fundir em "Fonte e prova" do passo |
| orcamentos.recuperacao.incluiManutencaoMonitoramento | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.insumosProprios | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.orcamentoTerceiro | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.prazoAnos | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.quadroA7PorHa | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.referenciaRegional | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.responsavelTecnico | orcamentos |  |  |  | manter |
| combate.houve | Proveito e custos |  |  | sim | manter (só descreve) |
| proveito.estado | Proveito e custos |  | sim |  | manter |
| proveito.medida | Proveito e custos |  |  |  | manter |
| proveito.prova | Proveito e custos |  |  |  | manter |
| proveito.valor | Proveito e custos |  |  |  | manter |
| compensacao.correcao.indiceFinal | Recuperar e compensar | sim |  |  | ocultar no modo completo (substituição das séries) |
| compensacao.correcao.mesFinal | Recuperar e compensar |  | sim |  | ocultar no modo completo (substituição das séries) |
| compensacao.custoPorHa | Recuperar e compensar | sim |  |  | manter |
| compensacao.forma | Recuperar e compensar |  |  | sim | manter (só descreve) |
| compensacao.formacao | Recuperar e compensar | sim |  |  | manter |
| compensacao.permanencia | Recuperar e compensar | sim |  |  | manter |
| compensacao.tecnica | Recuperar e compensar | sim |  |  | manter |
| recuperacao.areaIntervencaoHa | Recuperar e compensar |  |  |  | manter |
| recuperacao.custoPorHa | Recuperar e compensar |  |  |  | manter |
| recuperacao.emDinheiro | Recuperar e compensar |  | sim |  | manter |
| recuperacao.orcamentoTotal | Recuperar e compensar | sim |  |  | manter |
| recuperacao.projetoAprovado.existe | Recuperar e compensar |  | sim |  | manter |
| recuperacao.projetoAprovado.orcamento | Recuperar e compensar |  |  |  | manter |
| recuperacao.projetoAprovado.orgao | Recuperar e compensar |  |  |  | manter |
| recuperacao.projetoAprovado.prazoAnos | Recuperar e compensar |  |  |  | manter |
| recuperacao.projetoAprovado.processo | Recuperar e compensar |  |  |  | manter |
| recuperacao.referencia | Recuperar e compensar | sim |  |  | manter |
| recuperacao.tecnica | Recuperar e compensar |  |  | sim | manter (só descreve) |
| restauracaoAtiva.areaLesadaHa | Recuperar e compensar |  | sim |  | manter |
| restauracaoAtiva.areaReceptoraHa | Recuperar e compensar |  | sim |  | manter |
| restauracaoAtiva.custoComprovado | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.diagnosticoReceptora | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.ganhoRelativo | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.marcos | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.parecerGanho | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.receptoraPedeIntervencao | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.tecnica | Recuperar e compensar |  | sim |  | manter |

## Mineração ilegal (NT 028/2026)

164 campos.

| Campo | Passo | Entra na conta | Condiciona parcela | Só descreve | Decisão |
|---|---|---|---|---|---|
| alternativaEscolhida | alternativaEscolhida |  |  |  | manter |
| agregacao.justificativa | Áreas e perda |  |  |  | ocultar no modo completo |
| agregacao.regra | Áreas e perda |  |  | sim | ocultar no modo completo |
| componentes.areaHa | Áreas e perda | sim |  |  | manter |
| componentes.fonte | Áreas e perda |  |  | sim | fundir em "Fonte e prova" do passo |
| componentes.id | Áreas e perda | sim |  |  | manter |
| componentes.nome | Áreas e perda |  |  | sim | manter (só descreve) |
| componentes.tipo | Áreas e perda |  | sim |  | manter |
| componentes.vegetacaoSuprimidaHa | Áreas e perda | sim |  |  | manter |
| linhas.atributo | Áreas e perda |  |  | sim | manter (só descreve) |
| linhas.componenteId | Áreas e perda | sim |  |  | manter |
| linhas.confianca | Áreas e perda |  |  | sim | manter (só descreve) |
| linhas.d | Áreas e perda | sim |  |  | manter |
| linhas.fonte | Áreas e perda |  |  | sim | fundir em "Fonte e prova" do passo |
| linhas.id | Áreas e perda |  |  |  | manter |
| linhas.inicioLavra | Áreas e perda | sim |  |  | manter |
| linhas.peso | Áreas e perda |  |  |  | ocultar no modo completo |
| linhas.r | Áreas e perda | sim |  |  | manter |
| linhas.T | Áreas e perda | sim |  |  | manter |
| volumes.aproveitavelM3 | Áreas e perda |  |  | sim | manter (só descreve) |
| volumes.conversoes | Áreas e perda |  |  | sim | manter (só descreve) |
| volumes.incerteza | Áreas e perda |  |  | sim | manter (só descreve) |
| volumes.metodo | Áreas e perda |  |  | sim | manter (só descreve) |
| volumes.movimentadoM3 | Áreas e perda |  | sim |  | manter |
| volumes.vendidoM3 | Áreas e perda | sim |  |  | manter |
| atribuicao.anuenciaPromotorNatural | atribuicao |  |  | sim | manter (só descreve) |
| atribuicao.descricao.extensaoDireta | atribuicao |  |  |  | manter |
| atribuicao.descricao.extensaoIndireta | atribuicao |  |  |  | manter |
| atribuicao.descricao.frentes | atribuicao |  |  |  | manter |
| atribuicao.descricao.magnitude | atribuicao |  |  |  | manter |
| atribuicao.descricao.volume | atribuicao |  |  |  | manter |
| atribuicao.grandeEscala | atribuicao |  | sim |  | manter |
| atribuicao.grandePorte | atribuicao |  | sim |  | manter |
| atribuicao.supressaoAppHa | atribuicao |  |  | sim | manter (só descreve) |
| atribuicao.supressaoSemAutorizacaoHa | atribuicao |  |  | sim | manter (só descreve) |
| atualizacao.fatorIpca | Clima | sim |  |  | ocultar no modo completo (substituição das séries) |
| atualizacao.fatorIpcaProveito | Clima | sim |  |  | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosPercentual | Clima | sim |  |  | ocultar no modo completo (substituição das séries) |
| atualizacao.jurosProveito | Clima | sim |  |  | manter |
| atualizacao.mesBase | Clima | sim |  |  | manter (data-base editável; padrão: fim das séries) |
| atualizacao.selicPreCorte | Clima | sim |  |  | manter |
| atualizacao.selicPreCorteProveito | Clima | sim |  |  | manter |
| clima.cambio | Clima | sim |  |  | ocultar no modo completo (substituição das séries) |
| clima.contaCarbono.declaracaoNaoDuplaImputacao | Clima |  |  |  | manter |
| clima.contaCarbono.fixacaoPrevistaTCO2 | Clima |  | sim |  | manter |
| clima.contaCarbono.metodo | Clima |  |  | sim | manter (só descreve) |
| clima.contaCarbono.protecaoPermanente | Clima |  |  | sim | manter (só descreve) |
| clima.estoqueC | Clima | sim |  |  | manter |
| clima.preco | Clima | sim |  |  | manter |
| danoMoral.afastamento.afastar | Dano moral e conciliação |  | sim |  | manter |
| danoMoral.afastamento.documento | Dano moral e conciliação |  |  |  | manter |
| danoMoral.afastamento.foraBiomaDoArt225 | Dano moral e conciliação |  |  |  | manter |
| danoMoral.afastamento.hipotese | Dano moral e conciliação |  |  |  | manter |
| danoMoral.afastamento.motivacao | Dano moral e conciliação |  |  |  | manter |
| danoMoral.afastamento.naoSoRecomposicao | Dano moral e conciliação |  |  |  | manter |
| danoMoral.afastamento.semFimEconomico | Dano moral e conciliação |  |  |  | manter |
| danoMoral.circunstancias.adesao | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.appLeito | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.cavaAbandonada | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.contencao | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.escalaComercial | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.mercurio | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.paralisacao | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.circunstancias.reincidencia | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.contribuicaoCausal | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.dataBase | Dano moral e conciliação | sim |  |  | manter |
| danoMoral.extensaoPerenidade | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.gravidadeCulpa | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.proveitoObtido | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.situacaoSocioeconomica | Dano moral e conciliação |  |  | sim | manter (só descreve) |
| danoMoral.valorArbitrado | Dano moral e conciliação |  | sim |  | manter |
| multaInformada | Dano moral e conciliação |  | sim |  | manter |
| atividade.condicaoInfringida | Evento e datas |  |  | sim | manter (só descreve) |
| atividade.descricao | Evento e datas |  |  | sim | manter (só descreve) |
| atividade.licenca | Evento e datas |  |  | sim | manter (só descreve) |
| atividade.substancia | Evento e datas |  |  |  | manter |
| atividade.tituloMinerario | Evento e datas |  |  | sim | manter (só descreve) |
| datas.acordo | Evento e datas | sim |  |  | manter |
| datas.fonteAcordo | Evento e datas |  |  | sim | fundir em "Fonte e prova" do passo |
| datas.fonteInicio | Evento e datas |  |  | sim | fundir em "Fonte e prova" do passo |
| datas.inicioLavra | Evento e datas | sim |  |  | manter |
| datas.tipoT1 | Evento e datas |  |  | sim | manter (só descreve) |
| reconformacao.DAnos | Evento e datas | sim |  |  | manter |
| reconformacao.dataConclusao | Evento e datas |  | sim |  | manter |
| reconformacao.fonte | Evento e datas |  |  | sim | fundir em "Fonte e prova" do passo |
| rito.agregadosCeuAberto | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.app | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.beneficiamentoDocumentado | Faixa, nexo e atribuição |  |  | sim | manter (só descreve) |
| rito.efeitoExterno | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.eia | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.explosivo | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.garimpo | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.leito | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.lencol | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.quimico | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.reservaLegal | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.taludeErosao | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.territorioTradicional | Faixa, nexo e atribuição | sim |  |  | manter |
| rito.uc | Faixa, nexo e atribuição | sim |  |  | manter |
| id | Identificação |  |  |  | manter (identifica o arquivo) |
| identificacao.observacoes | Identificação |  |  | sim | manter (só descreve) |
| identificacao.poligono | Identificação |  |  | sim | manter (só descreve) |
| identificacao.procedimento | Identificação |  |  | sim | manter (só descreve) |
| identificacao.versaoCalculo | Identificação |  |  | sim | manter (só descreve) |
| modulo | Identificação |  |  |  | manter (identifica o arquivo) |
| nota | Identificação |  |  |  | manter (identifica o arquivo) |
| schemaVersion | Identificação |  |  |  | manter (identifica o arquivo) |
| municipio | municipio |  |  | sim | manter (só descreve) |
| orcamentos.compensacao.art | orcamentos |  |  |  | manter |
| orcamentos.compensacao.fonte | orcamentos |  | sim |  | fundir em "Fonte e prova" do passo |
| orcamentos.compensacao.incluiManutencaoMonitoramento | orcamentos |  |  |  | manter |
| orcamentos.compensacao.insumosProprios | orcamentos |  |  |  | manter |
| orcamentos.compensacao.orcamentoTerceiro | orcamentos |  |  |  | manter |
| orcamentos.compensacao.prazoAnos | orcamentos |  |  |  | manter |
| orcamentos.compensacao.quadroA7PorHa | orcamentos |  |  |  | manter |
| orcamentos.compensacao.referenciaRegional | orcamentos |  |  |  | manter |
| orcamentos.compensacao.responsavelTecnico | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.art | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.fonte | orcamentos |  | sim |  | fundir em "Fonte e prova" do passo |
| orcamentos.recuperacao.incluiManutencaoMonitoramento | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.insumosProprios | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.orcamentoTerceiro | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.prazoAnos | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.quadroA7PorHa | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.referenciaRegional | orcamentos |  |  |  | manter |
| orcamentos.recuperacao.responsavelTecnico | orcamentos |  |  |  | manter |
| proveito.custosEvitados | Proveito e custos |  |  |  | manter |
| proveito.estado | Proveito e custos | sim |  |  | manter |
| proveito.medida | Proveito e custos | sim |  |  | manter |
| proveito.origemPreco | Proveito e custos |  |  | sim | manter (só descreve) |
| proveito.precoPorM3 | Proveito e custos | sim |  |  | manter |
| proveito.prova | Proveito e custos |  |  | sim | manter (só descreve) |
| proveito.volumeVendidoProvado | Proveito e custos | sim |  |  | manter |
| agua.atingida | Recuperar e compensar |  | sim |  | manter |
| agua.contaminacao | Recuperar e compensar | sim |  |  | manter |
| agua.rejeitos | Recuperar e compensar | sim |  |  | manter |
| agua.toxico | Recuperar e compensar | sim |  |  | manter |
| cavaAlagada.estabilidadeMargens | Recuperar e compensar |  |  |  | manter |
| cavaAlagada.seguranca | Recuperar e compensar |  |  |  | manter |
| cavaAlagada.semContaminacaoLencol | Recuperar e compensar |  |  |  | manter |
| compensacao.correcao.indiceFinal | Recuperar e compensar | sim |  |  | ocultar no modo completo (substituição das séries) |
| compensacao.correcao.mesFinal | Recuperar e compensar |  | sim |  | ocultar no modo completo (substituição das séries) |
| compensacao.custoPorHa | Recuperar e compensar | sim |  |  | manter |
| compensacao.forma | Recuperar e compensar |  |  | sim | manter (só descreve) |
| compensacao.formacao | Recuperar e compensar | sim |  |  | manter |
| compensacao.permanencia | Recuperar e compensar | sim |  |  | manter |
| compensacao.tecnica | Recuperar e compensar | sim |  |  | manter |
| recuperacao.emDinheiro | Recuperar e compensar |  | sim |  | manter |
| recuperacao.orcamentoPorHa | Recuperar e compensar | sim |  |  | manter |
| recuperacao.orcamentoTotal | Recuperar e compensar | sim |  |  | manter |
| recuperacao.plano | Recuperar e compensar |  |  | sim | manter (só descreve) |
| recuperacao.planoAprovado | Recuperar e compensar |  |  | sim | manter (só descreve) |
| restauracaoAtiva.areaLesadaHa | Recuperar e compensar |  | sim |  | manter |
| restauracaoAtiva.areaReceptoraHa | Recuperar e compensar |  | sim |  | manter |
| restauracaoAtiva.custoComprovado | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.diagnosticoReceptora | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.ganhoRelativo | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.marcos | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.parecerGanho | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.receptoraPedeIntervencao | Recuperar e compensar |  |  |  | manter |
| restauracaoAtiva.tecnica | Recuperar e compensar |  | sim |  | manter |
| uniao.rioFederal | uniao |  | sim |  | manter |
| uniao.terraIndigena | uniao |  | sim |  | manter |
| uniao.ucFederal | uniao |  | sim |  | manter |
