"""Exceção única na auditoria de dependências (DEC-041, R-45)."""

import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]


def test_auditoria_ignora_so_o_alerta_autorizado():
    y = (RAIZ / ".github/workflows/testes.yml").read_text(encoding="utf-8")
    assert re.findall(r"--ignore-vuln[ =](\S+)", y) == ["CVE-2026-137940"]
    assert "continue-on-error" not in y and "|| true" not in y


def test_codigo_nao_usa_a_funcao_com_falha():
    """A exceção só se sustenta enquanto ImageMath não for usado."""
    usos = [str(p) for d in ("src", "scripts") for p in (RAIZ / d).rglob("*.py") if "ImageMath" in p.read_text(encoding="utf-8")]
    assert usos == []
