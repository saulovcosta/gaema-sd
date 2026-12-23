"""Correções da crítica de design (DEC-043): a tela só promete o que faz. Dados sintéticos."""

import re

import pytest

from gaema_sd.backup.backup import criar_backup, verificar_backup
from gaema_sd.dominio import entidades as E
from gaema_sd.dominio.enums import Estado, Papel
from gaema_sd.importacao.candidatas import ler_candidatas
from gaema_sd.interface import linguagem as L
from gaema_sd.interface.app import VARIAVEIS_PRESENCA
from gaema_sd.persistencia.sqlite import Repositorio
from gaema_sd.sinteticos import POLIGONO

from .test_interface import Cliente, _demanda_id, cliente, modelo, sistema  # noqa: F401  (fixtures)
from .test_interface_uso import _etapa1, com_campo  # noqa: F401  (fixture)

RESTANTES = {"restantes": "nao_observado"}


def _pagina(sistema, quem):
    return cliente(sistema, quem).get(f"/demanda/{_demanda_id(sistema[1])}").texto


def test_aviso_de_etapa_sem_tela_so_para_o_que_falta(sistema):
    """Diagnóstico, revisão, providência, plano e marcos ganharam tela (DEC-044); só o desenho da área segue sem."""
    assert set(L.FORA_DA_TELA) == {Estado.GEOMETRIA_INCONSISTENTE}
    assert "Esta etapa ainda não é feita por aqui" not in _pagina(sistema, "membro")
    rotas = [r[1] for r in sistema[0].rotas]
    for pagina, _, _ in L.ETAPA_NA_TELA.values():
        assert any(r.endswith("/" + pagina) for r in rotas)
    assert not any("geometria" in r for r in rotas)


def test_cancelar_exige_confirmacao_no_servidor(sistema):
    _, nucleo, _ = sistema
    did, c = _demanda_id(nucleo), cliente(sistema, "coord")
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
    filtro = r'<details class="recolhido"( open)?><summary id="t-filtros">'
    assert not re.search(filtro, c.get("/painel").texto).group(1)
    assert re.search(filtro, c.get("/painel", cabecalhos={"QUERY_STRING": "municipio=x"}).texto).group(1)


# ---------------------------------------------------------------- defeitos pequenos achados na revisão geral

def test_mensagem_que_so_cita_equipe_nao_vira_falta_de_equipe():
    from gaema_sd.interface import linguagem as L
    for texto in ("Erro interno. Nada foi gravado pela metade; tente de novo ou chame a equipe técnica.",
                  "a equipe só é escolhida antes da atribuição (até a demanda aberta ou reaberta)"):
        assert "não faz parte" not in L.explicar(texto).o_que_houve
    assert "não faz parte" in L.explicar("o usuário não faz parte da equipe desta campanha").o_que_houve


def test_falha_ao_confirmar_a_transacao_nao_trava_as_gravacoes_seguintes(tmp_path):
    import sqlite3
    r = Repositorio(str(tmp_path / "g.db"))
    real = r.con

    class Conexao:
        falhar = True

        def execute(self, sql, *a):
            if sql == "COMMIT" and self.falhar:
                self.falhar = False
                raise sqlite3.OperationalError("database or disk is full")
            return real.execute(sql, *a)

        def __getattr__(self, nome):
            return getattr(real, nome)
    r.con = Conexao()
    eq = E.Equipe(nome="Equipe A", membros=[E.MembroEquipe(usuario_id="t", papel=Papel.TECNICO_CAMPO)])
    with pytest.raises(sqlite3.OperationalError, match="full"):
        r.inserir(eq)
    assert r.listar(E.Equipe) == []
    r.inserir(eq)
    assert [e.id for e in r.listar(E.Equipe)] == [eq.id]
    r.fechar()


def test_disco_cheio_no_meio_da_transacao_mostra_o_erro_original(tmp_path):
    import sqlite3
    r = Repositorio(str(tmp_path / "g.db"))
    r.con.execute(f"PRAGMA max_page_count={r.con.execute('PRAGMA page_count').fetchone()[0] + 3}")
    with pytest.raises(sqlite3.OperationalError, match="full"), r.transacao():
        for i in range(500):
            r.con.execute("INSERT INTO historico VALUES ('x', ?, 1, ?, '')", (str(i), "y" * 3000))
    r.fechar()


def test_csv_com_fim_de_linha_antigo_e_lido():
    texto = f'geometria_wkt,data_deteccao,origem_declarada\r"{POLIGONO}",2026-01-01,camada sintética\r'
    item, = ler_candidatas(texto, "csv")
    assert item.aceito


def test_manifesto_corrompido_e_problema_e_nao_excecao(tmp_path):
    r = Repositorio(str(tmp_path / "g.db"))
    criar_backup(r, tmp_path / "s", tmp_path / "bk")
    r.fechar()
    m = tmp_path / "bk" / "manifesto.json"
    m.write_bytes(m.read_bytes()[:10] + b"\xff" + m.read_bytes()[11:])
    assert verificar_backup(tmp_path / "bk") == ["manifesto ilegível"]
