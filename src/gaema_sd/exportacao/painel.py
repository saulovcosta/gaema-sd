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
from ..protocolo.motor import NAO_CLASSIFICADO

FORMATO = "gaema-sd-exportacao"
VERSAO_FORMATO = "0.1"
AVISO = ("Formato PRÓPRIO do GAEMA SD, não é o do Painel do art. 18 nem o do Radar Ambiental. Protótipo; sem validade "
         "científica ou jurídica. Sem geometria, coordenadas, nomes ou textos livres. Nenhuma integração declarada.")


NAO_EXPORTADO = "[FORA DO PADRÃO; NÃO EXPORTADO]"
_UUID = re.compile(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", re.IGNORECASE)
_CATEGORIA = rf"(?:[A-Z][A-Z0-9_-]{{0,19}}|{re.escape(NAO_CLASSIFICADO)}): \d+ ponto\(s\)"   # códigos do protocolo ou a constante do motor
_CATEGORIAS = re.compile(rf"(?:{_CATEGORIA}(?:; {_CATEGORIA})*)?")
_ROTULOS = {ROTULO_PROTOTIPO, "MODO DESCRITIVO: sem classificação"}


def _id_seguro(id_: str) -> str:
    """Identificador técnico (UUID) ou, se fugir do formato, um código opaco: id é texto e não pode vazar nada."""
    return id_ if _UUID.fullmatch(id_ or "") else "id-opaco-" + hashlib.sha256(str(id_).encode("utf-8")).hexdigest()[:16]


def _so_se_padrao(texto: str, padrao) -> str:
    """Texto livre não sai. Só sai o que segue o padrão fechado que o sistema mesmo produz."""
    return texto if isinstance(texto, str) and padrao(texto) else NAO_EXPORTADO


def _contagem(itens) -> dict[str, int]:
    return dict(sorted(Counter(itens).items()))


def _por(itens, chave) -> dict:
    """Agrupa preservando a ordem de leitura."""
    grupos: dict = defaultdict(list)
    for x in itens:
        grupos[chave(x)].append(x)
    return grupos


class _Indices:
    """Lê cada tabela UMA vez e agrupa por demanda: o custo não se multiplica pelo número de demandas."""

    def __init__(self, repo):
        campanhas = repo.listar(E.CampanhaVistoria)
        demanda_da_campanha = {c.id: c.demanda_id for c in campanhas}
        pontos = repo.listar(E.PontoAmostral)
        demanda_do_ponto = {p.id: demanda_da_campanha.get(p.campanha_id) for p in pontos}
        planos = {p.id: p.demanda_id for p in repo.listar(E.PlanoRecuperacao)}
        self.origem_do_alerta = {a.id: a.origem.value for a in repo.listar(E.Alerta)}
        self.campanhas = Counter(demanda_da_campanha.values())
        self.pontos = Counter(demanda_do_ponto.values())
        self.observacoes = Counter(demanda_do_ponto.get(o.ponto_id) for o in repo.listar(E.Observacao))
        self.medicoes = Counter(demanda_do_ponto.get(m.ponto_id) for m in repo.listar(E.MedicaoPenetracao))
        self.evidencias = Counter(demanda_da_campanha.get(e.campanha_id) for e in repo.listar(E.Evidencia))
        self.diagnosticos = _por(repo.listar(E.Diagnostico), lambda x: x.demanda_id)
        self.relatorios = _por(repo.listar(E.Relatorio), lambda x: x.demanda_id)
        self.providencias = _por(repo.listar(E.Providencia), lambda x: x.demanda_id)
        self.marcos = _por(repo.listar(E.MarcoMonitoramento), lambda m: planos.get(m.plano_id))


def _demanda(d: E.Demanda, ix: _Indices) -> dict:
    diag = ix.diagnosticos.get(d.id, [])
    substituidos = {x.substitui_diagnostico_id for x in diag if x.substitui_diagnostico_id}
    vigente = next((x for x in diag if x.id not in substituidos), None)
    ultimos: dict[str, E.Relatorio] = {}
    for r in sorted(ix.relatorios.get(d.id, []), key=lambda r: r.numero_versao):
        ultimos[r.formato.value] = r
    return {
        "demanda_id": _id_seguro(d.id),
        "sintetico": d.sintetico,
        "estado": d.estado.value,
        "criterio_priorizacao": d.criterio_priorizacao.value if d.criterio_priorizacao else None,
        "origens_alerta": sorted({ix.origem_do_alerta[i] for i in d.alerta_ids if i in ix.origem_do_alerta}),
        "campanhas": ix.campanhas[d.id],
        "pontos": ix.pontos[d.id],
        "observacoes": ix.observacoes[d.id],
        "medicoes_penetracao": ix.medicoes[d.id],
        "evidencias": ix.evidencias[d.id],
        "diagnostico": None if vigente is None else {
            "categoria_descritiva": _so_se_padrao(vigente.categoria_descritiva, _CATEGORIAS.fullmatch),
            "rotulo_validade": _so_se_padrao(vigente.rotulo_validade, _ROTULOS.__contains__),
            "hash_definicao_protocolo": vigente.hash_definicao_protocolo,
            "hash_entradas": vigente.hash_entradas},
        "relatorios": [{"formato": f, "numero_versao": r.numero_versao, "hash_conteudo": r.hash_conteudo,
                        "gerado_em": r.gerado_em.isoformat()} for f, r in sorted(ultimos.items())],
        "providencias_por_tipo": _contagem(p.tipo.value for p in ix.providencias.get(d.id, [])),
        "marcos": [{"situacao": m.situacao.value, "data_prevista": m.data_prevista.isoformat(),
                    "data_verificada": m.data_verificada.isoformat() if m.data_verificada else None}
                   for m in ix.marcos.get(d.id, [])],
    }


def montar_pacote(repo, *, gerado_por_papeis: list[str], gerado_em: datetime, demanda_ids: list[str] | None = None,
                  demandas: list[E.Demanda] | None = None) -> dict:
    """`demandas`: lista já lida (e já filtrada por acesso) por quem chama; sem ela, lê todas ou as de `demanda_ids`."""
    todas = repo.listar(E.Demanda) if demandas is None else demandas
    if demanda_ids is not None:
        pedidas = set(demanda_ids)
        todas = [d for d in todas if d.id in pedidas]
    ix = _Indices(repo)
    resumos = [_demanda(d, ix) for d in todas]
    marcos = [m for d in resumos for m in d["marcos"]]
    return {
        "formato": FORMATO, "versao_formato": VERSAO_FORMATO, "aviso": AVISO,
        "gerado_em": gerado_em.isoformat(), "gerado_por_papeis": sorted(gerado_por_papeis),
        "todos_sinteticos": all(d["sintetico"] for d in resumos),
        "demandas": resumos,
        "agregados": {
            "demandas": len(resumos),
            "por_estado": _contagem(d["estado"] for d in resumos),
            "por_criterio_priorizacao": _contagem(d["criterio_priorizacao"] or "NAO_REGISTRADO" for d in resumos),
            "por_origem_alerta": _contagem(o for d in resumos for o in d["origens_alerta"]),
            "marcos_por_situacao": _contagem(m["situacao"] for m in marcos),
            "com_relatorio_emitido": sum(bool(d["relatorios"]) for d in resumos),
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
