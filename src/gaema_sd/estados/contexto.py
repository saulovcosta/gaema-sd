"""Monta o ContextoTransicao a partir do banco e da trilha de auditoria.

O chamador não informa fatos: o núcleo os apura. Isso impede, por exemplo,
declarar "revisão aprovada" sem existir RevisaoTecnica gravada.
"""

from __future__ import annotations

from typing import Iterable, Optional

from ..acesso.politica import Ator
from ..config import parametro
from ..dominio import entidades as E
from ..dominio.enums import (
    CondicaoAcesso,
    Estado,
    Papel,
    ResultadoRevisao,
    SituacaoDiagnostico,
    SituacaoMarco,
    StatusSincronizacao,
)
from ..erros import RegistroNaoEncontrado
from ..validacao.entidades import validar
from ..validacao.geometria import validar_poligono_wkt
from ..validacao.problemas import tem_erro
from .maquina import ContextoTransicao

APROVACOES = (ResultadoRevisao.APROVADO, ResultadoRevisao.APROVADO_COM_RESSALVAS)
MARCOS_ABERTOS = (SituacaoMarco.PREVISTO, SituacaoMarco.VERIFICACAO_PENDENTE)


def _obter(repo, cls, id_: Optional[str]):
    if not id_:
        return None
    try:
        return repo.obter(cls, id_)
    except RegistroNaoEncontrado:
        return None


def _computados_apos_ultimo_recebimento(eventos: list[E.EventoAuditoria], demanda_id: str) -> set[str]:
    """Diagnósticos gravados depois da última entrada de dados de campo (AGUARDANDO_SINCRONIZACAO → EM_VALIDACAO).
    Diagnóstico anterior a ela não considerou a coleta nova e não sustenta revisão nem emissão."""
    ultimo = max((ev.sequencia for ev in eventos
                  if ev.acao == "TRANSICAO" and ev.entidade == "Demanda" and ev.entidade_id == demanda_id
                  and ev.estado_origem == Estado.AGUARDANDO_SINCRONIZACAO.value
                  and ev.estado_destino == Estado.EM_VALIDACAO.value), default=0)
    return {ev.entidade_id for ev in eventos
            if ev.acao == "CRIAR" and ev.entidade == "Diagnostico" and ev.sequencia > ultimo}


def montar_contexto(repo, demanda: E.Demanda, ator: Ator,
                    eventos: Iterable[E.EventoAuditoria]) -> ContextoTransicao:
    eventos = list(eventos)
    candidata = _obter(repo, E.AreaCandidata, demanda.area_candidata_id)
    area = _obter(repo, E.AreaInteresse, demanda.area_interesse_id)
    equipe = _obter(repo, E.Equipe, demanda.equipe_id)

    geometrias = [g.geometria_wkt for g in (candidata, area) if g is not None]
    geometria_valida = bool(geometrias) and not any(tem_erro(validar_poligono_wkt(g)) for g in geometrias)
    fonte_registrada = bool(candidata and candidata.fonte_ids) and all(
        _obter(repo, E.FonteDado, f) is not None for f in candidata.fonte_ids)

    campanhas = repo.listar_por(E.CampanhaVistoria, "demanda_id", [demanda.id])
    ids_campanha = {c.id for c in campanhas}
    pontos = repo.listar_por(E.PontoAmostral, "campanha_id", ids_campanha)
    ids_ponto = {p.id for p in pontos}
    observacoes = repo.listar_por(E.Observacao, "ponto_id", ids_ponto)
    medicoes = repo.listar_por(E.MedicaoPenetracao, "ponto_id", ids_ponto)
    evidencias = repo.listar_por(E.Evidencia, "campanha_id", ids_campanha)
    coleta = [*pontos, *observacoes, *medicoes, *evidencias]

    coletores = {r.criado_por for r in coleta}
    coletores |= {o.observador_id for o in observacoes} | {e.registrado_por for e in evidencias}

    todos_diag = repo.listar_por(E.Diagnostico, "demanda_id", [demanda.id])
    substituidos = {d.substitui_diagnostico_id for d in todos_diag if d.substitui_diagnostico_id}
    atuais = _computados_apos_ultimo_recebimento(eventos, demanda.id)
    diagnosticos = [d for d in todos_diag if d.situacao is not SituacaoDiagnostico.SUBSTITUIDO
                    and d.id not in substituidos and d.id in atuais]
    ids_diag = {d.id for d in diagnosticos}
    # ordem de gravação no banco, não a data declarada pelo revisor
    revisoes = repo.listar_por(E.RevisaoTecnica, "diagnostico_id", ids_diag)
    ultima = revisoes[-1] if revisoes else None

    planos = repo.listar_por(E.PlanoRecuperacao, "demanda_id", [demanda.id])
    ids_plano = {p.id for p in planos}
    marcos = repo.listar_por(E.MarcoMonitoramento, "plano_id", ids_plano)

    percorridos = frozenset(
        ev.estado_destino for ev in eventos
        if ev.acao == "TRANSICAO" and ev.entidade == "Demanda" and ev.entidade_id == demanda.id)

    # só COORDENADOR e TECNICO_CAMPO atribuem: outro papel acumulado pelo técnico não dispensa a regra
    como_tecnico = Papel.TECNICO_CAMPO in ator.papeis and Papel.COORDENADOR not in ator.papeis
    autoatribuicao = not como_tecnico or (parametro("autoatribuicao_tecnico") is True and equipe is not None
                                          and ator.id in {m.usuario_id for m in equipe.membros})

    return ContextoTransicao(
        geometria_valida=geometria_valida,
        fonte_registrada=fonte_registrada,
        area_interesse_definida=area is not None,
        equipe_definida=equipe is not None,
        campanha_planejada=any(c.equipe_id == demanda.equipe_id for c in campanhas),
        protocolo_definido=any(_obter(repo, E.VersaoProtocolo, c.versao_protocolo_id) for c in campanhas),
        missao_baixada=any(c.pacote_offline.strip() for c in campanhas),
        nota_acesso_registrada=any(c.condicao_acesso is CondicaoAcesso.SEM_ACESSO and c.nota_acesso.strip()
                                   for c in campanhas),
        pontos_coletados=len(pontos),
        pendencias_sincronizacao=sum(r.status_sincronizacao is StatusSincronizacao.PENDENTE for r in coleta),
        conflitos_abertos=sum(r.status_sincronizacao is StatusSincronizacao.CONFLITO for r in coleta)
        + repo.conflitos_abertos(demanda.id),
        diagnostico_computado=bool(diagnosticos),
        erros_validacao=sum(tem_erro(validar(r)) for r in coleta),
        revisao_aprovada=bool(ultima and ultima.resultado in APROVACOES and ultima.revisor_id == ator.id),
        revisor_participou_da_coleta=ator.id in coletores,
        relatorio_emitido=any(r.diagnostico_id in ids_diag for r in repo.listar_por(E.Relatorio, "demanda_id", [demanda.id])),
        providencia_registrada=bool(repo.listar_por(E.Providencia, "demanda_id", [demanda.id])),
        marcos_monitoramento=len(marcos),
        marcos_pendentes=sum(m.situacao in MARCOS_ABERTOS for m in marcos),
        estados_percorridos=percorridos,
        autoatribuicao_permitida=autoatribuicao,
    )
