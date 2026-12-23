"""DEC-042: a unidade da resistência é escolha de quem mede, e o relatório usa nomes comuns no lugar dos códigos."""

import re
from enum import Enum

import pytest

from gaema_sd import demo
from gaema_sd.dominio import entidades as E
from gaema_sd.dominio import enums, rotulos
from gaema_sd.interface.campo import Campo
from gaema_sd.nucleo import Nucleo
from gaema_sd.persistencia import Repositorio
from gaema_sd.relatorio import html as rhtml
from gaema_sd.relatorio import montagem
from gaema_sd.relatorio import pdf as rpdf

from .test_critica_design import MEDICAO, etapa3, tecnico  # noqa: F401  (fixtures)
from .test_interface import modelo, sistema  # noqa: F401  (fixtures)
from .test_interface_uso import com_campo  # noqa: F401  (fixtures)
from .test_relatorio import FIXO, _texto_pdf

# Todo código interno com sublinhado, mais os de uma palavra que aparecem em campos do relatório.
CODIGOS = {m.value for c in vars(enums).values() if isinstance(c, type) and issubclass(c, Enum) and c is not Enum
           for m in c if "_" in m.value} | {"RAVINAS", "SULCOS", "VOCOROCAS", "COORDENADOR", "PREVISTO", "APROVADO", "AUTORAL",
                                            "RECUPERACAO"}   # "MODO DESCRITIVO" é aviso fixo do relatório, não código solto


def _codigos_em(texto: str) -> list[str]:
    return sorted(set(re.findall(r"(?<![\w-])[A-Z][A-Z0-9_]+(?![\w-])", texto)) & CODIGOS)


def _unidade_marcada(html: str) -> str:
    lista = html[html.index('<select id="unidade_r"'):]
    return re.search(r'<option value="([^"]*)" selected>', lista[:lista.index("</select>")]).group(1)


# ---------------------------------------------------------------- unidade da resistência

def test_unidade_comeca_sem_escolha_e_e_obrigatoria(tecnico):
    c, campo = tecnico
    etapa3(c, "/campo/coleta/ambiente")
    t = c.get("/campo/coleta").texto
    assert _unidade_marcada(t) == "" and '<select id="unidade_r" name="unidade_r" required>' in t
    assert Campo.rascunho_novo()["ultima_unidade_r"] == ""


@pytest.mark.parametrize("rota", ["/campo/coleta/medicao", "/campo/coleta/conferir"])
def test_sem_unidade_nao_anota_e_guarda_o_valor(tecnico, rota):
    c, campo = tecnico
    etapa3(c, "/campo/coleta/ambiente")
    c.post(rota, {**MEDICAO, "unidade_r": ""})
    r = campo.rascunho()
    assert r["medicoes"] == [] and r["etapa"] == 4
    t = c.get("/campo/coleta").texto
    assert "escolha a unidade da resistência" in t and 'value="1500"' in t and _unidade_marcada(t) == ""


def test_unidade_escolhida_vale_para_as_proximas_repeticoes_do_ponto(tecnico):
    c, campo = tecnico
    etapa3(c, "/campo/coleta/ambiente")
    c.post("/campo/coleta/medicao", {**MEDICAO, "resistencia": "1,5", "unidade_r": "mpa"})
    assert campo.rascunho()["medicoes"][0]["unidade_r"] == "mpa" and _unidade_marcada(c.get("/campo/coleta").texto) == "mpa"


def test_rascunho_antigo_sem_medicao_perde_a_unidade_que_ninguem_escolheu(tecnico):
    c, campo = tecnico
    etapa3(c, "/campo/coleta/ambiente")
    campo.salvar_rascunho({**campo.rascunho(), "ultima_unidade_r": "kpa"})
    assert _unidade_marcada(c.get("/campo/coleta").texto) == ""


# ---------------------------------------------------------------- nomes no relatório

@pytest.mark.parametrize("tabela, enum", [
    (rotulos.PAPEL, enums.Papel), (rotulos.NOME_ESTADO, enums.Estado), (rotulos.ROTULO_VARIAVEL, enums.VariavelCampo),
    (rotulos.ROTULO_ACESSO, enums.CondicaoAcesso), (rotulos.CATEGORIA_FOTO, enums.CategoriaEvidencia),
    (rotulos.FONTE, enums.TipoFonte), (rotulos.PROVENIENCIA, enums.Proveniencia), (rotulos.MODO, enums.ModoProtocolo),
    (rotulos.REVISAO, enums.ResultadoRevisao), (rotulos.PROVIDENCIA, enums.TipoProvidencia),
    (rotulos.PLANO, enums.TipoPlano), (rotulos.MARCO, enums.SituacaoMarco)])
def test_todo_codigo_tem_nome(tabela, enum):
    assert set(tabela) == set(enum)


def test_criterio_e_origem_tem_nome():
    assert set(rotulos.CRITERIO) == {x.value for x in enums.CriterioPriorizacao}
    assert set(rotulos.ORIGEM_ALERTA) == {x.value for x in enums.OrigemAlerta}


def test_relatorio_sai_sem_codigo_interno_e_o_diagnostico_gravado_nao_muda(tmp_path):
    """Cenário completo da demonstração: alerta, fontes, vistoria, foto, revisão, providência, plano e marcos."""
    demo.executar(tmp_path, verbose=False)
    repo = Repositorio(str(tmp_path / "gaema-demo.db"))
    try:
        n = Nucleo(repo, tmp_path)
        demanda = next(d for d in repo.listar(E.Demanda) if d.estado is enums.Estado.EM_MONITORAMENTO)
        antes = montagem.diagnostico_vigente(repo, demanda.id).resultado_descritivo
        dados = montagem.montar(repo, demanda.id, numero_versao=1, gerado_em=FIXO, gerado_por="x", eventos=n.trilha.eventos)
        assert montagem.diagnostico_vigente(repo, demanda.id).resultado_descritivo == antes and "PLANTAS_INVASORAS" in antes
    finally:
        repo.fechar()
    corpo = re.sub(r"<style>.*?</style>|<[^>]+>", " ", rhtml.renderizar(dados).decode("utf-8"), flags=re.S)
    assert _codigos_em(corpo) == []
    for nome in ("Em acompanhamento", "Plantas invasoras: ausente", "Aprovado com ressalvas", "Reunião de tratativa",
                 "Técnico de campo", "Foto do solo", "1500 kPa", "1,4 MPa"):
        assert nome in corpo, nome
    pdf = tmp_path / "r.pdf"
    pdf.write_bytes(rpdf.renderizar(dados))
    assert _codigos_em(_texto_pdf(pdf)) == []
