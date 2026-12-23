"""Montagem do pacote de exportação (somente leitura sobre o repositório).

O que NÃO entra, de propósito (sensibilidade e retenção pendentes, LA-06; RQ-70 base legal): geometria,
coordenadas, títulos e textos livres, referência interna (pode ser número de procedimento), nomes e
identificadores de pessoas, imóvel ou proprietário. Entram identificadores técnicos, estados, contagens,
rótulos de validade e hashes. Critério de priorização é registro humano; nada aqui o calcula.
"""

from __future__ import annotations

import hashlib
import re
from collections import Counter, defaultdict
from datetime import datetime

from ..dominio import entidades as E
from ..dominio.entidades import ROTULO_PROTOTIPO
from ..dominio.serializacao import json_canonico

FORMATO = "gaema-sd-exportacao"
VERSAO_FORMATO = "0.1"
AVISO = ("Formato PRÓPRIO do GAEMA SD, não é o do Painel do art. 18 nem o do Radar Ambiental. Protótipo; sem validade "
         "científica ou jurídica. Sem geometria, coordenadas, nomes ou textos livres. Nenhuma integração declarada.")


NAO_EXPORTADO = "[FORA DO PADRÃO; NÃO EXPORTADO]"
_UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", re.IGNORECASE)
_CATEGORIAS = re.compile(r"(?:[A-Z][A-Z0-9_-]{0,19}: \d+ ponto\(s\)(?:; [A-Z][A-Z0-9_-]{0,19}: \d+ ponto\(s\))*)?")
_ROTULOS = {ROTULO_PROTOTIPO, "MODO DESCRITIVO: sem classificação"}


def _id_seguro(id_: str) -> str:
    """Identificador técnico (UUID) ou, se fugir do formato, um código opaco: id é texto e não pode vazar nada."""
    return id_ if _UUID.fullmatch(id_ or "") else "id-opaco-" + hashlib.sha256(str(id_).encode("utf-8")).hexdigest()[:16]


def _so_se_padrao(texto: str, padrao) -> str:
    """Texto livre não sai. Só sai o que segue o padrão fechado que o sistema mesmo produz."""
    return texto if isinstance(texto, str) and padrao(texto) else NAO_EXPORTADO


def _contagem(itens) -> dict[str, int]:
    return dict(sorted(Counter(itens).items()))


def _demanda(repo, d: E.Demanda, alertas, campanhas, pontos, obs, med, evid, diag, rels, planos, marcos, provs) -> dict:
    ids_campanha = {c.id for c in campanhas if c.demanda_id == d.id}
    ids_ponto = {p.id for p in pontos if p.campanha_id in ids_campanha}
    substituidos = {x.substitui_diagnostico_id for x in diag if x.demanda_id == d.id and x.substitui_diagnostico_id}
    vigente = next((x for x in diag if x.demanda_id == d.id and x.id not in substituidos), None)
    ultimos: dict[str, E.Relatorio] = {}
    for r in sorted((r for r in rels if r.demanda_id == d.id), key=lambda r: r.numero_versao):
        ultimos[r.formato.value] = r
    ids_plano = {p.id for p in planos if p.demanda_id == d.id}
    return {
        "demanda_id": _id_seguro(d.id),
        "sintetico": d.sintetico,
        "estado": d.estado.value,
        "criterio_priorizacao": d.criterio_priorizacao.value if d.criterio_priorizacao else None,
        "origens_alerta": sorted({a.origem.value for a in alertas if a.id in d.alerta_ids}),
        "campanhas": len(ids_campanha),
        "pontos": len(ids_ponto),
        "observacoes": sum(o.ponto_id in ids_ponto for o in obs),
        "medicoes_penetracao": sum(m.ponto_id in ids_ponto for m in med),
        "evidencias": sum(e.campanha_id in ids_campanha for e in evid),
        "diagnostico": None if vigente is None else {
            "categoria_descritiva": _so_se_padrao(vigente.categoria_descritiva, _CATEGORIAS.fullmatch),
            "rotulo_validade": _so_se_padrao(vigente.rotulo_validade, _ROTULOS.__contains__),
            "hash_definicao_protocolo": vigente.hash_definicao_protocolo,
            "hash_entradas": vigente.hash_entradas},
        "relatorios": [{"formato": f, "numero_versao": r.numero_versao, "hash_conteudo": r.hash_conteudo,
                        "gerado_em": r.gerado_em.isoformat()} for f, r in sorted(ultimos.items())],
        "providencias_por_tipo": _contagem(p.tipo.value for p in provs if p.demanda_id == d.id),
        "marcos": [{"situacao": m.situacao.value, "data_prevista": m.data_prevista.isoformat(),
                    "data_verificada": m.data_verificada.isoformat() if m.data_verificada else None}
                   for m in marcos if m.plano_id in ids_plano],
    }


def montar_pacote(repo, *, gerado_por_papeis: list[str], gerado_em: datetime, demanda_ids: list[str] | None = None) -> dict:
    todas = repo.listar(E.Demanda) if demanda_ids is None else repo.listar_por(E.Demanda, "id", demanda_ids)

    def ler(cls, campo: str, valores) -> dict[str, list]:
        """Registros agrupados por `campo`; com poucas demandas pedidas, só os delas são lidos do banco."""
        grupos: dict[str, list] = defaultdict(list)
        for x in repo.listar(cls) if demanda_ids is None else repo.listar_por(cls, campo, valores):
            grupos[getattr(x, campo)].append(x)
        return grupos

    def dos(grupos: dict[str, list], chaves) -> list:
        return [x for c in chaves for x in grupos.get(c, ())]

    ids = [d.id for d in todas]
    alertas = ler(E.Alerta, "id", [a for d in todas for a in d.alerta_ids])
    campanhas, diag, rels, planos, provs = (ler(c, "demanda_id", ids) for c in (
        E.CampanhaVistoria, E.Diagnostico, E.Relatorio, E.PlanoRecuperacao, E.Providencia))
    ids_campanha = [c.id for g in campanhas.values() for c in g]
    pontos, evid = ler(E.PontoAmostral, "campanha_id", ids_campanha), ler(E.Evidencia, "campanha_id", ids_campanha)
    ids_ponto = [p.id for g in pontos.values() for p in g]
    obs, med = ler(E.Observacao, "ponto_id", ids_ponto), ler(E.MedicaoPenetracao, "ponto_id", ids_ponto)
    demanda_do_plano = {p.id: p.demanda_id for g in planos.values() for p in g}
    marcos: dict[str, list] = defaultdict(list)   # por demanda, na ordem de gravação
    for m in repo.listar_por(E.MarcoMonitoramento, "plano_id", demanda_do_plano):
        marcos[demanda_do_plano[m.plano_id]].append(m)
    demandas = []
    for d in todas:
        camp = campanhas.get(d.id, [])
        pts = dos(pontos, [c.id for c in camp])
        demandas.append(_demanda(
            repo, d, alertas=dos(alertas, set(d.alerta_ids)), campanhas=camp, pontos=pts,
            obs=dos(obs, [p.id for p in pts]), med=dos(med, [p.id for p in pts]), evid=dos(evid, [c.id for c in camp]),
            diag=diag.get(d.id, []), rels=rels.get(d.id, []), planos=planos.get(d.id, []),
            marcos=marcos.get(d.id, []), provs=provs.get(d.id, [])))
    situacoes = [m["situacao"] for d in demandas for m in d["marcos"]]
    return {
        "formato": FORMATO, "versao_formato": VERSAO_FORMATO, "aviso": AVISO,
        "gerado_em": gerado_em.isoformat(), "gerado_por_papeis": sorted(gerado_por_papeis),
        "todos_sinteticos": all(d["sintetico"] for d in demandas),
        "demandas": demandas,
        "agregados": {
            "demandas": len(demandas),
            "por_estado": _contagem(d["estado"] for d in demandas),
            "por_criterio_priorizacao": _contagem(d["criterio_priorizacao"] or "NAO_REGISTRADO" for d in demandas),
            "por_origem_alerta": _contagem(o for d in demandas for o in d["origens_alerta"]),
            "marcos_por_situacao": _contagem(situacoes),
            "com_relatorio_emitido": sum(bool(d["relatorios"]) for d in demandas),
        },
    }


def serializar(pacote: dict) -> bytes:
    """JSON canônico (mesmo pacote → mesmos bytes)."""
    return (json_canonico(pacote) + "\n").encode("utf-8")


def esquema_json() -> dict:
    texto = {"type": "string"}
    inteiro = {"type": "integer", "minimum": 0}
    contagem = {"type": "object", "additionalProperties": inteiro}
    demanda = {
        "type": "object", "additionalProperties": False,
        "required": ["demanda_id", "sintetico", "estado", "criterio_priorizacao", "origens_alerta", "campanhas",
                     "pontos", "observacoes", "medicoes_penetracao", "evidencias", "diagnostico", "relatorios",
                     "providencias_por_tipo", "marcos"],
        "properties": {
            "demanda_id": texto, "sintetico": {"type": "boolean"}, "estado": texto,
            "criterio_priorizacao": {"type": ["string", "null"]},
            "origens_alerta": {"type": "array", "items": texto},
            "campanhas": inteiro, "pontos": inteiro, "observacoes": inteiro, "medicoes_penetracao": inteiro,
            "evidencias": inteiro,
            "diagnostico": {"type": ["object", "null"], "additionalProperties": False,
                            "required": ["categoria_descritiva", "rotulo_validade", "hash_definicao_protocolo",
                                         "hash_entradas"],
                            "properties": {k: texto for k in ("categoria_descritiva", "rotulo_validade",
                                                              "hash_definicao_protocolo", "hash_entradas")}},
            "relatorios": {"type": "array", "items": {
                "type": "object", "additionalProperties": False,
                "required": ["formato", "numero_versao", "hash_conteudo", "gerado_em"],
                "properties": {"formato": texto, "numero_versao": inteiro, "hash_conteudo": texto,
                               "gerado_em": texto}}},
            "providencias_por_tipo": contagem,
            "marcos": {"type": "array", "items": {
                "type": "object", "additionalProperties": False,
                "required": ["situacao", "data_prevista", "data_verificada"],
                "properties": {"situacao": texto, "data_prevista": texto,
                               "data_verificada": {"type": ["string", "null"]}}}},
        }}
    return {
        "$schema": "https://json-schema.org/draft/2020-12/schema",
        "title": "Pacote de exportação GAEMA SD (formato próprio)",
        "description": AVISO,
        "type": "object", "additionalProperties": False,
        "required": ["formato", "versao_formato", "aviso", "gerado_em", "gerado_por_papeis", "todos_sinteticos",
                     "demandas", "agregados"],
        "properties": {
            "formato": {"const": FORMATO}, "versao_formato": {"const": VERSAO_FORMATO}, "aviso": texto,
            "gerado_em": texto, "gerado_por_papeis": {"type": "array", "items": texto},
            "todos_sinteticos": {"type": "boolean"},
            "demandas": {"type": "array", "items": demanda},
            "agregados": {"type": "object", "additionalProperties": False,
                          "required": ["demandas", "por_estado", "por_criterio_priorizacao", "por_origem_alerta",
                                       "marcos_por_situacao", "com_relatorio_emitido"],
                          "properties": {"demandas": inteiro, "por_estado": contagem,
                                         "por_criterio_priorizacao": contagem, "por_origem_alerta": contagem,
                                         "marcos_por_situacao": contagem, "com_relatorio_emitido": inteiro}},
        }}
