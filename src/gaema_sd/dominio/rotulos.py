"""Nomes em linguagem comum para os códigos do domínio. Fonte única para a tela, o relatório e o formulário de campo.

SÓ apresentação: o banco, a trilha e os cálculos continuam com os códigos.
"""

from __future__ import annotations

import re

from .enums import (CategoriaEvidencia, CondicaoAcesso, Estado, ModoProtocolo, Papel, Proveniencia, ResultadoRevisao,
                    SituacaoMarco, TipoFonte, TipoPlano, TipoProvidencia, VariavelCampo)

P = Papel
S = Estado
V = VariavelCampo
_C = CategoriaEvidencia

PAPEL = {
    P.ANALISTA_TRIAGEM: "Analista de triagem", P.COORDENADOR: "Coordenador", P.TECNICO_CAMPO: "Técnico de campo",
    P.REVISOR_TECNICO: "Revisor técnico", P.MEMBRO_MP: "Membro do Ministério Público", P.AUDITOR: "Auditor",
    P.ADMINISTRADOR: "Administrador", P.SISTEMA: "Processo automático do sistema",
}

NOME_ESTADO = {
    S.CANDIDATA: "Área indicada (sem conclusão)",
    S.ALERTA: "Alerta aguardando triagem",
    S.EM_TRIAGEM: "Em triagem",
    S.DEMANDA_ABERTA: "Averiguação aberta",
    S.ATRIBUIDA: "Equipe designada",
    S.PLANEJADA: "Vistoria planejada",
    S.EM_CAMPO: "Vistoria em campo",
    S.COLETA_PARCIAL: "Vistoria interrompida",
    S.AGUARDANDO_SINCRONIZACAO: "Aguardando envio dos dados de campo",
    S.EM_VALIDACAO: "Dados em conferência",
    S.AGUARDANDO_REVISAO: "Aguardando revisão técnica",
    S.DIAGNOSTICO_EMITIDO: "Diagnóstico revisado",
    S.EM_TRATATIVA: "Em tratativa institucional",
    S.EM_MONITORAMENTO: "Em acompanhamento",
    S.ENCERRADA: "Encerrada",
    S.REABERTA: "Reaberta",
    S.DUPLICADA: "Duplicada de outra demanda",
    S.DADOS_INSUFICIENTES: "Faltam dados",
    S.SEM_ACESSO: "Sem acesso à área",
    S.GEOMETRIA_INCONSISTENTE: "Área com desenho inválido",
    S.CONFLITO_SINCRONIZACAO: "Conflito: aguardando decisão do coordenador",
    S.CANCELADA_JUSTIFICADA: "Cancelada (com justificativa)",
    S.DEVOLVIDA_COMPLEMENTACAO: "Devolvida para completar",
}

CRITERIO = {"ART17_I": "Art. 17, I — erosão de grande porte (registro humano)",
            "ART17_II": "Art. 17, II — impacto supramunicipal (registro humano)",
            "ART17_III": "Art. 17, III — degradação severa (registro humano; o sistema não calcula)",
            "ART17_IV": "Art. 17, IV — encaminhamento de Promotoria (registro humano)",
            "OUTRO": "Outro critério (registro humano)"}

ORIGEM_ALERTA = {"SINAL_REMOTO": "Sinal remoto (imagem ou camada)", "PECA_INFORMACAO_TECNICA": "Peça de Informação Técnica",
                 "ENCAMINHAMENTO_PROMOTORIA": "Encaminhamento de Promotoria", "NOTICIA_EXTERNA": "Notícia ou comunicação externa",
                 "DEMANDA_INTERNA": "Demanda interna", "MONITORAMENTO": "Monitoramento de caso anterior"}

ROTULO_VARIAVEL = {
    V.COBERTURA_FORRAGEIRA: "Cobertura forrageira", V.VIGOR_FORRAGEIRA: "Vigor da forrageira",
    V.ALTURA_PASTO: "Altura do pasto", V.SOLO_EXPOSTO: "Solo exposto", V.PLANTAS_INVASORAS: "Plantas invasoras",
    V.CUPINS_MONTICULO: "Cupins (montículo)", V.EROSAO_LAMINAR: "Erosão laminar", V.SULCOS: "Sulcos",
    V.RAVINAS: "Ravinas", V.VOCOROCAS: "Voçorocas", V.UMIDADE_SOLO: "Umidade do solo",
    V.PRECIPITACAO_RECENTE: "Precipitação recente", V.TIPO_SOLO: "Tipo de solo",
    V.FORMACAO_GEOLOGICA: "Formação geológica", V.ANIMAIS_PASTEJO: "Animais em pastejo",
    V.CONTEXTO_SAZONAL: "Contexto sazonal", V.DRENAGEM: "Drenagem", V.DECLIVIDADE: "Declividade",
    V.MANEJO_INFORMADO: "Manejo informado", V.HIPOTESE_ALTERNATIVA: "Hipótese alternativa", V.OUTRA: "Outra",
}

ROTULO_ACESSO = {CondicaoAcesso.NAO_INFORMADA: "Não informada", CondicaoAcesso.ACESSO_REALIZADO: "Acesso realizado",
                 CondicaoAcesso.ACESSO_PARCIAL: "Acesso parcial", CondicaoAcesso.SEM_ACESSO: "Sem acesso"}

CATEGORIA_FOTO = {_C.FOTO_PANORAMICA: "Foto panorâmica da área", _C.FOTO_SOLO: "Foto do solo",
                  _C.FOTO_FORRAGEIRA: "Foto do capim (forrageira)", _C.FOTO_INVASORA: "Foto de planta invasora",
                  _C.FOTO_CUPINZEIRO: "Foto de cupinzeiro", _C.FOTO_EROSAO: "Foto de erosão",
                  _C.FOTO_MEDICAO: "Foto da medição", _C.DOCUMENTO: "Documento", _C.OUTRA: "Outra"}

FONTE = {TipoFonte.CAMADA_RASTER: "Imagem ou camada em pixels", TipoFonte.CAMADA_VETORIAL: "Camada vetorial",
         TipoFonte.TABELA: "Tabela", TipoFonte.REGISTRO_MANUAL: "Registro manual"}
PROVENIENCIA = {Proveniencia.INSTITUCIONAL: "Institucional", Proveniencia.OBSERVACAO_PUBLICA: "Observação pública",
                Proveniencia.DOCUMENTACAO_OFICIAL: "Documentação oficial", Proveniencia.CIENTIFICO: "Científica",
                Proveniencia.AUTORAL: "Autoral", Proveniencia.PENDENTE: "Pendente"}
MODO = {ModoProtocolo.DESCRITIVO: "descritivo", ModoProtocolo.PROTOTIPO_TESTE: "protótipo de teste",
        ModoProtocolo.VALIDADO_CIENTIFICAMENTE: "validado cientificamente"}
REVISAO = {ResultadoRevisao.APROVADO: "Aprovado", ResultadoRevisao.APROVADO_COM_RESSALVAS: "Aprovado com ressalvas",
           ResultadoRevisao.DEVOLVIDO: "Devolvido", ResultadoRevisao.REJEITADO: "Rejeitado"}
PROVIDENCIA = {TipoProvidencia.ENCAMINHAMENTO_TECNICO: "Encaminhamento técnico",
               TipoProvidencia.REQUISICAO_INFORMACAO: "Requisição de informação",
               TipoProvidencia.REUNIAO_TRATATIVA: "Reunião de tratativa", TipoProvidencia.RECOMENDACAO: "Recomendação",
               TipoProvidencia.ACOMPANHAMENTO: "Acompanhamento",
               TipoProvidencia.ARQUIVAMENTO_DA_ANALISE: "Arquivamento da análise", TipoProvidencia.OUTRA: "Outra"}
PLANO = {TipoPlano.RECUPERACAO: "Recuperação", TipoPlano.RENOVACAO: "Renovação", TipoPlano.A_DEFINIR: "A definir"}
MARCO = {SituacaoMarco.PREVISTO: "Previsto", SituacaoMarco.VERIFICACAO_PENDENTE: "Verificação pendente",
         SituacaoMarco.CUMPRIDO: "Cumprido", SituacaoMarco.NAO_CUMPRIDO: "Não cumprido",
         SituacaoMarco.CANCELADO: "Cancelado"}
UNIDADE = {"kpa": "kPa", "mpa": "MPa", "kgf/cm2": "kgf/cm²", "presenca": "presença"}


def unidade(texto: str) -> str:
    """Unidade como se escreve; a que não está na lista volta como veio."""
    return UNIDADE.get(texto.strip().lower(), texto)


_VARIAVEL_NO_TEXTO = re.compile(r"\b(" + "|".join(sorted((v.value for v in V), key=len, reverse=True)) + r")\b")


def variaveis_no_texto(texto: str) -> str:
    """Troca códigos de variável por nomes. Só para texto montado pelo sistema, nunca para o que uma pessoa escreveu."""
    return _VARIAVEL_NO_TEXTO.sub(lambda m: ROTULO_VARIAVEL[V(m.group(1))], texto)
