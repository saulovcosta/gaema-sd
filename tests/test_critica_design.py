"""Correções da crítica de design (DEC-039): a tela só promete o que faz. Dados sintéticos."""

import re

import pytest

from gaema_sd.dominio import entidades as E
from gaema_sd.dominio.enums import Estado
from gaema_sd.interface import linguagem as L
from gaema_sd.interface.app import VARIAVEIS_PRESENCA

from .test_interface import Cliente, _demanda_id, cliente, modelo, sistema  # noqa: F401  (fixtures)
from .test_interface_uso import _etapa1, com_campo  # noqa: F401  (fixture)

RESTANTES = {"restantes": "nao_observado"}


def _pagina(sistema, quem):
    return cliente(sistema, quem).get(f"/demanda/{_demanda_id(sistema[1])}").texto


def test_demanda_avisa_quando_a_proxima_acao_nao_tem_tela(sistema):
    t = _pagina(sistema, "membro")
    assert "Esta etapa ainda não é feita por aqui" in t and "registrar a verificação dos marcos" in t
    assert "Ainda não há tela para registrar a verificação dos marcos" in cliente(sistema, "coord").get("/painel").texto


def test_aviso_cobre_so_o_que_as_rotas_nao_fazem(sistema):
    """Se nascer rota para diagnóstico, revisão, providência, plano ou marco, este aviso precisa sair."""
    rotas = " ".join(r[1] for r in sistema[0].rotas)
    assert not re.search(r"diagnostico|revis|providencia|plano|marco|geometria", rotas)
    assert {Estado.EM_VALIDACAO, Estado.AGUARDANDO_REVISAO, Estado.EM_TRATATIVA, Estado.EM_MONITORAMENTO} <= set(L.FORA_DA_TELA)


def test_so_diz_que_pode_mudar_a_situacao_quem_pode_mais_do_que_cancelar(sistema):
    coord, membro, tec = (_pagina(sistema, q) for q in ("coord", "membro", "tecnico"))
    assert "aqui você só pode cancelar a demanda" in coord and "Você pode mudar a situação agora" not in coord
    assert "Você pode mudar a situação agora" in membro
    assert "Seu papel não muda esta situação" in tec


def test_cancelar_fica_separado_e_exige_confirmacao_no_servidor(sistema):
    _, nucleo, _ = sistema
    did, c = _demanda_id(nucleo), cliente(sistema, "coord")
    t = c.get(f"/demanda/{did}").texto
    assert "Mover para: Cancelada" not in t and '<button type="submit" class="perigo">Cancelar a demanda</button>' in t
    dados = {"destino": "CANCELADA_JUSTIFICADA", "motivo": "motivo sintético de teste"}
    c.post(f"/demanda/{did}/transitar", dados)
    assert "A demanda não foi cancelada" in c.get(f"/demanda/{did}").texto
    assert nucleo.repo.obter(E.Demanda, did).estado is Estado.EM_MONITORAMENTO
    c.post(f"/demanda/{did}/transitar", dados | {"confirmo": "sim"})
    assert nucleo.repo.obter(E.Demanda, did).estado is Estado.CANCELADA_JUSTIFICADA


def test_o_que_foi_visto_comeca_sem_resposta_e_exige_todas(com_campo):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    _etapa1(c, amb)
    t = c.get("/campo/coleta").texto
    assert not re.search(r'type="radio"[^>]*\bchecked', t) and t.count(" required>") >= 3 * len(VARIAVEIS_PRESENCA)
    c.post("/campo/coleta/visto", {"PLANTAS_INVASORAS": "sim"})
    t = c.get("/campo/coleta").texto
    assert "Etapa 2 de 5" in t and "Faltou responder:" in t
    assert re.search(r'id="PLANTAS_INVASORAS-sim"[^>]*\bchecked', t)                # o que foi marcado fica
    c.post("/campo/coleta/visto", {"PLANTAS_INVASORAS": "sim"} | RESTANTES)
    assert "Etapa 3 de 5" in c.get("/campo/coleta").texto
    p = campo.rascunho()["presenca"]
    assert p.pop("PLANTAS_INVASORAS") == "sim" and set(p.values()) == {"nao_observado"}
    assert len(p) == len(VARIAVEIS_PRESENCA) - 1


def test_voltar_e_deixar_item_sem_resposta_trava_a_conferencia(com_campo):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    _etapa1(c, amb)
    for caminho, d in (("visto", RESTANTES), ("ambiente", {}), ("conferir", {}), ("visto", {"PLANTAS_INVASORAS": "sim"}),
                       ("conferir", {}), ("salvar", {})):
        c.post(f"/campo/coleta/{caminho}", d)
    assert campo.rascunho() is not None and campo.status()["pendentes"] == 0


@pytest.mark.parametrize("valor", ["2026-12-23T03:06:00+00:00", "2026-12-23T00:06:00-03:00"])
def test_hora_da_tela_e_a_do_tocantins(valor):
    assert L.hora_local(valor) == "23/12/2026 00:06"


def test_coleta_grava_a_hora_digitada_como_hora_do_tocantins(com_campo):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    _etapa1(c, amb)                                                                # 03/10/2026 09:30
    for caminho, d in (("visto", RESTANTES), ("ambiente", {}), ("conferir", {}), ("salvar", {})):
        c.post(f"/campo/coleta/{caminho}", d)
    ponto = next(p for p in campo.dispositivo.nucleo.repo.listar(E.PontoAmostral) if p.codigo == "P09")
    assert ponto.capturado_em.isoformat() == "2026-10-03T09:30:00-03:00"


def test_telas_sem_utc_e_filtro_recolhido_que_abre_quando_usado(sistema):
    assert "UTC" not in _pagina(sistema, "coord")
    c = cliente(sistema, "coord")
    filtro = r'<details class="cartao"( open)?><summary id="t-filtros">'
    assert not re.search(filtro, c.get("/painel").texto).group(1)
    assert re.search(filtro, c.get("/painel", cabecalhos={"QUERY_STRING": "municipio=x"}).texto).group(1)
