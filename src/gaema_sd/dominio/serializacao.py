"""Conversão entre entidades e dicionários JSON, sem perda de tipo."""

from __future__ import annotations

import dataclasses
import hashlib
import json
import types
import typing
from datetime import date, datetime
from enum import Enum
from functools import lru_cache
from typing import Any, Callable


def para_dict(obj: Any) -> Any:
    if dataclasses.is_dataclass(obj) and not isinstance(obj, type):
        return {f.name: para_dict(getattr(obj, f.name)) for f in dataclasses.fields(obj)}
    if isinstance(obj, Enum):
        return obj.value
    if isinstance(obj, datetime):
        return obj.isoformat()
    if isinstance(obj, date):
        return obj.isoformat()
    if isinstance(obj, (list, tuple)):
        return [para_dict(x) for x in obj]
    if isinstance(obj, dict):
        return {str(k): para_dict(v) for k, v in obj.items()}
    return obj


def json_canonico(dados: Any) -> str:
    """JSON determinístico (chaves ordenadas, sem espaços) para cálculo de hash."""
    return json.dumps(para_dict(dados), sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def sha256_texto(texto: str) -> str:
    return hashlib.sha256(texto.encode("utf-8")).hexdigest()


@lru_cache(maxsize=None)
def _dicas(cls: type) -> dict[str, Any]:
    return typing.get_type_hints(cls)


def _identidade(valor: Any) -> Any:
    return valor


@lru_cache(maxsize=None)
def _conversor(tipo: Any) -> Callable[[Any], Any]:
    """Função que converte um valor JSON não nulo para `tipo`. O tipo é analisado uma vez só, não a cada registro lido."""
    origem = typing.get_origin(tipo)
    args = typing.get_args(tipo)
    if origem in (typing.Union, types.UnionType):
        nao_nulos = [a for a in args if a is not type(None)]
        return _conversor(nao_nulos[0]) if len(nao_nulos) == 1 else _identidade
    if origem in (list, tuple):
        interno = _conversor(args[0]) if args else _identidade
        return lambda valor: origem([None if v is None else interno(v) for v in valor])
    if origem is dict or tipo is dict:
        return dict
    if isinstance(tipo, type):
        if issubclass(tipo, Enum):
            return tipo
        if issubclass(tipo, (datetime, date)):
            return tipo.fromisoformat
        if dataclasses.is_dataclass(tipo):
            return lambda valor: de_dict(tipo, valor)
        if tipo is float:
            return lambda valor: float(valor) if isinstance(valor, int) else valor
    return _identidade


@lru_cache(maxsize=None)
def _conversores(cls: type) -> dict[str, Callable[[Any], Any]]:
    dicas = _dicas(cls)
    return {f.name: _conversor(dicas[f.name]) for f in dataclasses.fields(cls)}


def de_dict(cls: type, dados: dict) -> Any:
    conversores = _conversores(cls)
    desconhecidos = dados.keys() - conversores.keys()
    if desconhecidos:
        raise ValueError(f"{cls.__name__}: campos desconhecidos {sorted(desconhecidos)}")
    return cls(**{k: None if v is None else conversores[k](v) for k, v in dados.items()})
