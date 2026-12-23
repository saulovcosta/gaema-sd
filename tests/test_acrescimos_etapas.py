"""Prazo vencido, conta refeita e demanda de exemplo esperando revisão (DEC-046). Dados sintéticos."""

from datetime import timedelta

from gaema_sd.dominio import entidades as E
from gaema_sd.dominio.enums import Estado
from gaema_sd.interface import linguagem as L
from gaema_sd.interface.__main__ import criar_cenario_demo
from gaema_sd.persistencia.sqlite import Repositorio

from .test_interface import cliente, modelo, sistema  # noqa: F401  (fixtures)
from .test_interface_uso import com_campo  # noqa: F401  (fixture)
from .test_telas_de_etapa import AMANHA, fluxo  # noqa: F401  (fixture)

S = Estado
VENCIDO = "1 marco(s) com prazo vencido"


def _com_marco(f):
    f.ate_tratativa()
    f.enviar("coord", "plano", tipo="RECUPERACAO", objetivos="Recuperar a pastagem sintética")
    f.enviar("coord", "marco", plano=f.lista(E.PlanoRecuperacao)[-1].id, descricao="Verificar cobertura do solo", data_prevista=AMANHA)
    return f.lista(E.MarcoMonitoramento)[-1]


def test_prazo_vencido_avisa_so_depois_da_data_e_some_ao_verificar(fluxo, monkeypatch):  # noqa: F811
    f = fluxo
    marco = _com_marco(f)
    hoje = L.hoje_local()
    painel = lambda quem: f.c[quem].get("/painel").texto  # noqa: E731
    for dias in (0, 1):                                             # antes e no próprio dia previsto: sem aviso
        monkeypatch.setattr(L, "hoje_local", lambda d=dias: hoje + timedelta(days=d))
        assert "prazo vencido" not in painel("coord") + f.ver("coord") + f.ver("coord", "/acompanhamento")
    monkeypatch.setattr(L, "hoje_local", lambda: hoje + timedelta(days=2))
    for quem in ("coord", "membro"):
        assert VENCIDO in painel(quem) and VENCIDO in f.ver(quem) and "prazo vencido" in f.ver(quem, "/acompanhamento")
    assert "prazo vencido" not in painel("revisor")                 # o início só chama quem pode registrar
    assert f.estado() is S.EM_TRATATIVA                             # o aviso não muda nada
    f.enviar("coord", "marco/verificar", marco=marco.id, versao="1", situacao="NAO_CUMPRIDO",
             data_verificada=hoje.isoformat(), nota="Cobertura ainda não refeita")
    assert "prazo vencido" not in painel("coord") + f.ver("coord") + f.ver("coord", "/acompanhamento")


def test_demanda_cancelada_nao_avisa_prazo(fluxo, monkeypatch):  # noqa: F811
    f = fluxo
    _com_marco(f)
    futuro = L.hoje_local() + timedelta(days=5)
    monkeypatch.setattr(L, "hoje_local", lambda: futuro)
    d = f.n.repo.obter(E.Demanda, f.did)
    app = f.c["coord"].app
    assert app._marcos_vencidos(f.a["coord"], {d.id: d.estado}) == {d.id: 1}
    for encerrada in (S.ENCERRADA, S.CANCELADA_JUSTIFICADA):
        assert app._marcos_vencidos(f.a["coord"], {d.id: encerrada}) == {}


def test_refazer_a_conta_confere_registra_e_acusa_diferenca(fluxo, monkeypatch):  # noqa: F811
    f = fluxo
    assert "Refazer a conta" not in f.ver("coord", "/analise")      # sem diagnóstico não há o que refazer
    diag = f.ate_revisao()
    antes = len(f.lista(E.Diagnostico))
    assert "Refazer a conta" in f.ver("revisor", "/analise")
    f.enviar("revisor", "diagnostico/conferir", diagnostico=diag.id)
    assert "deu o mesmo resultado" in f.ver("revisor", "/analise")
    assert len(f.lista(E.Diagnostico)) == antes and f.estado() is S.AGUARDANDO_REVISAO
    assert any(e.acao == "REPRODUCAO_DIAGNOSTICO" for e in f.n.trilha.eventos_de(diag.id))
    real = f.n.reproduzir_diagnostico
    monkeypatch.setattr(f.n, "reproduzir_diagnostico", lambda a, i: real(a, i) | {"entradas_atuais_iguais": False})
    f.enviar("revisor", "diagnostico/conferir", diagnostico=diag.id)
    assert "os dados de campo mudaram" in f.ver("revisor", "/analise")
    monkeypatch.setattr(f.n, "reproduzir_diagnostico", lambda a, i: {"reproduzido": False, "divergencias": ["resultado do motor"]})
    f.enviar("revisor", "diagnostico/conferir", diagnostico=diag.id)
    t = f.ver("revisor", "/analise")
    assert "não confere" in t and "deu o mesmo resultado" not in t


def test_demonstracao_traz_demanda_esperando_revisao_sem_revisao_pronta(tmp_path):
    criar_cenario_demo(tmp_path)
    repo = Repositorio(str(tmp_path / "gaema-demo.db"))
    try:
        espera = [d for d in repo.listar(E.Demanda) if d.estado is S.AGUARDANDO_REVISAO]
        assert [d.titulo for d in espera] == ["Demanda sintética esperando revisão"] and espera[0].sintetico
        diags = repo.listar_por(E.Diagnostico, "demanda_id", [espera[0].id])
        assert len(diags) == 1 and not repo.listar_por(E.RevisaoTecnica, "diagnostico_id", [diags[0].id])
    finally:
        repo.fechar()
