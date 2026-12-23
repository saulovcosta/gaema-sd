"""Telas de diagnóstico, revisão, providências, plano e marcos (DEC-044). Dados sintéticos."""

import re
from datetime import timedelta

import pytest

from gaema_sd.dominio import entidades as E
from gaema_sd.dominio.enums import Estado, Papel, ResultadoRevisao, SituacaoMarco, TipoPlano, TipoProvidencia
from gaema_sd.erros import ErroGaema, ValidacaoFalhou
from gaema_sd.interface import linguagem as L
from gaema_sd.interface.app import Aplicacao

from .test_interface import HOST, Cliente, _demanda_id, cliente, modelo, sistema  # noqa: F401  (fixtures)
from .test_interface_uso import _etapa1, com_campo  # noqa: F401  (fixture)

S = Estado
FUND = "Conferência sintética dos registros de campo e das medições."
AMANHA = (L.hoje_local() + timedelta(days=1)).isoformat()


@pytest.fixture
def fluxo(com_campo, atores):  # noqa: F811
    """Demanda com um ponto coletado pela tela, já em conferência; um navegador por papel."""
    amb, app, campo = com_campo
    app = Aplicacao(amb.central, hosts_permitidos={HOST}, campo=campo, usuarios=dict(atores))
    c = {q: Cliente(app).entrar(q) for q in ("tecnico", "coord", "revisor", "membro")}
    _etapa1(c["tecnico"], amb)
    for caminho, dados in (("visto", {"PLANTAS_INVASORAS": "sim", "restantes": "nao_observado"}), ("ambiente", {}),
                           ("conferir", {}), ("salvar", {})):
        c["tecnico"].post(f"/campo/coleta/{caminho}", dados)
    c["tecnico"].post("/campo/sincronizar")
    f = Fluxo(amb.central, amb.demanda_id, amb.c["CampanhaVistoria"][0].id, c, atores)
    f.mover("tecnico", S.AGUARDANDO_SINCRONIZACAO)
    f.mover("coord", S.EM_VALIDACAO)
    return f


class Fluxo:
    def __init__(self, nucleo, did, vistoria, c, atores):
        self.n, self.did, self.vistoria, self.c, self.a = nucleo, did, vistoria, c, atores

    def ver(self, quem, tela=""):
        r = self.c[quem].get(f"/demanda/{self.did}{tela}")
        assert r.status == 200, r.texto
        return r.texto

    def enviar(self, quem, rota, **dados):
        r = self.c[quem].post(f"/demanda/{self.did}/{rota}", dados)
        assert r.status == 303, r.texto
        return r.cab["location"][0]

    def estado(self):
        return self.n.repo.obter(E.Demanda, self.did).estado

    def mover(self, quem, destino, motivo=""):
        self.enviar(quem, "transitar", destino=destino.value, motivo=motivo)
        assert self.estado() is destino, self.ver(quem)

    def lista(self, cls):
        return self.n.repo.listar(cls)

    def ate_revisao(self):
        self.enviar("coord", "diagnostico", vistoria=self.vistoria)
        self.mover("coord", S.AGUARDANDO_REVISAO)
        return self.lista(E.Diagnostico)[-1]

    def ate_tratativa(self):
        diag = self.ate_revisao()
        self.enviar("revisor", "revisao", diagnostico=diag.id, resultado="APROVADO", fundamentacao=FUND)
        self.mover("revisor", S.DIAGNOSTICO_EMITIDO)
        self.enviar("coord", "relatorio", formato="HTML")
        self.mover("membro", S.EM_TRATATIVA, "Início da tratativa sintética")
        return diag


def test_demanda_vai_do_campo_ao_encerramento_so_pela_interface(fluxo):
    f = fluxo
    assert "Abrir o diagnóstico" in f.ver("coord") and "ainda não foi calculado" in f.ver("coord", "/analise")
    diag = f.ate_revisao()
    t = f.ver("revisor", "/analise")
    assert "Leia o resultado e registre a sua revisão" in t and "Plantas invasoras" in t and "SEM VALIDADE" in t
    destino = f.enviar("revisor", "revisao", diagnostico=diag.id, resultado="APROVADO_COM_RESSALVAS", fundamentacao=FUND,
                       ressalvas="Só um ponto")
    assert destino.endswith("#mudar-situacao") and "mova a demanda para “Diagnóstico revisado”" in f.ver("revisor")
    assert f.estado() is S.AGUARDANDO_REVISAO                       # registrar a revisão não move a demanda sozinho
    f.mover("revisor", S.DIAGNOSTICO_EMITIDO)
    f.enviar("coord", "relatorio", formato="HTML")
    f.enviar("membro", "providencia", tipo="REUNIAO_TRATATIVA", descricao="Reunião sintética de tratativa", base=diag.id)
    f.mover("membro", S.EM_TRATATIVA, "Início da tratativa sintética")
    f.enviar("coord", "plano", tipo="RECUPERACAO", objetivos="Recuperar a pastagem sintética",
             acoes="Controlar invasoras\n\nConter erosão", prazo="12")
    plano = f.lista(E.PlanoRecuperacao)[-1]
    assert plano.acoes == ["Controlar invasoras", "Conter erosão"] and plano.prazo_meses == 12 and plano.sintetico
    f.enviar("coord", "marco", plano=plano.id, descricao="Verificar cobertura do solo", data_prevista=AMANHA)
    marco = f.lista(E.MarcoMonitoramento)[-1]
    f.mover("coord", S.EM_MONITORAMENTO)
    assert "Registre o resultado de cada marco" in f.ver("coord", "/acompanhamento")
    f.enviar("coord", "marco/verificar", marco=marco.id, versao="1", situacao="CUMPRIDO",
             data_verificada=L.hoje_local().isoformat(), nota="Cobertura refeita <b>na área</b>")
    t = f.ver("membro", "/acompanhamento")
    assert "Nenhum marco pendente" in t and "Cumprido" in t and "&lt;b&gt;na área" in t and "Registrar verificação" not in t
    f.enviar("coord", "relatorio", formato="HTML", motivo="Inclusão da verificação do marco")
    rel = f.lista(E.Relatorio)[-1]
    assert "Cobertura refeita &lt;b&gt;na área" in f.c["coord"].get(f"/relatorio/{rel.id}").texto
    f.mover("membro", S.ENCERRADA, "Marcos resolvidos (sintético)")
    prov = f.lista(E.Providencia)[-1]
    assert prov.base_tecnica_ids == [diag.id] and prov.decidido_por == f.a["membro"].id
    assert "reabra antes" in f.ver("membro", "/acompanhamento")
    f.n.verificar_auditoria(f.a["auditor"])


def test_nada_vem_escolhido_nem_sugerido(fluxo):
    f = fluxo
    f.ate_revisao()
    assert not re.search(r'type="radio"[^>]*\bchecked', f.ver("revisor", "/analise"))
    t = f.ver("membro", "/acompanhamento").split("<main", 1)[1]
    assert '<option value="">Escolha</option>' in t and " selected" not in t and " checked" not in t


def test_quem_nao_pode_ve_o_motivo_e_e_recusado_no_servidor(fluxo):
    f = fluxo
    assert "quem faz isso é o coordenador" in f.ver("revisor", "/analise")
    f.enviar("revisor", "diagnostico", vistoria=f.vistoria)
    assert not f.lista(E.Diagnostico) and "Seu papel não pode fazer isso" in f.ver("revisor", "/analise")
    diag = f.ate_revisao()
    f.enviar("coord", "revisao", diagnostico=diag.id, resultado="APROVADO", fundamentacao=FUND)
    f.enviar("coord", "providencia", tipo="OUTRA", descricao="Providência sintética")
    f.enviar("tecnico", "plano", tipo="RECUPERACAO", objetivos="Plano sintético qualquer")
    assert not f.lista(E.RevisaoTecnica) + f.lista(E.Providencia) + f.lista(E.PlanoRecuperacao)
    for tela in ("/analise", "/acompanhamento"):
        assert "Só consulta" in f.ver("tecnico", tela)


def test_recusa_devolve_o_que_foi_digitado(fluxo):
    f = fluxo
    diag = f.ate_revisao()
    f.enviar("revisor", "revisao", diagnostico=diag.id, resultado="APROVADO_COM_RESSALVAS", fundamentacao=FUND + " </textarea>")
    t = f.ver("revisor", "/analise")
    assert "Faltou escrever as ressalvas" in t and FUND + " &lt;/textarea&gt;</textarea>" in t
    assert re.search(r'value="APROVADO_COM_RESSALVAS" checked', t)
    assert FUND not in f.ver("revisor", "/analise")                 # aparece uma vez só
    assert not f.lista(E.RevisaoTecnica)


@pytest.mark.parametrize("rota,dados", [
    ("providencia", {"tipo": "", "descricao": "Providência sintética"}), ("providencia", {"tipo": "OUTRA", "descricao": "curta"}),
    ("providencia", {"tipo": "OUTRA", "descricao": "Providência sintética", "base": "0" * 8}),
    ("plano", {"tipo": "RECUPERACAO", "objetivos": "Plano sintético", "prazo": "-3"}),
    ("plano", {"tipo": "RECUPERACAO", "objetivos": "Plano sintético", "prazo": "0"}),
    ("plano", {"tipo": "RECUPERACAO", "objetivos": "x" * 2001}),
    ("marco", {"plano": "nao-existe", "descricao": "Verificar cobertura", "data_prevista": AMANHA}),
    ("marco/verificar", {"marco": "nao-existe", "situacao": "CUMPRIDO"})])
def test_dado_invalido_nao_grava(fluxo, rota, dados):
    f = fluxo
    f.ate_tratativa()
    f.enviar("membro", rota, **dados)
    assert 'class="aviso erro"' in f.ver("membro", "/acompanhamento")
    assert not f.lista(E.Providencia) + f.lista(E.PlanoRecuperacao) + f.lista(E.MarcoMonitoramento)


def test_verificacao_do_marco_exige_data_nota_e_e_definitiva(fluxo):
    f = fluxo
    f.ate_tratativa()
    f.enviar("coord", "plano", tipo="A_DEFINIR", objetivos="Plano sintético")
    plano = f.lista(E.PlanoRecuperacao)[-1]
    f.enviar("coord", "marco", plano=plano.id, descricao="Marco no passado", data_prevista="2020-01-01")
    assert not f.lista(E.MarcoMonitoramento)
    f.enviar("coord", "marco", plano=plano.id, descricao="Verificar cobertura", data_prevista=AMANHA)
    marco = f.lista(E.MarcoMonitoramento)[-1]
    hoje = L.hoje_local().isoformat()
    certo = {"marco": marco.id, "versao": "1", "situacao": "NAO_CUMPRIDO", "data_verificada": hoje, "nota": "Sem cobertura refeita"}
    for errado in ({"situacao": "PREVISTO"}, {"data_verificada": ""}, {"data_verificada": AMANHA}, {"nota": "curta"}, {"versao": "7"}):
        f.enviar("coord", "marco/verificar", **(certo | errado))
        assert f.n.repo.obter(E.MarcoMonitoramento, marco.id).situacao is SituacaoMarco.PREVISTO, errado
    f.enviar("coord", "marco/verificar", **certo)
    f.enviar("coord", "marco/verificar", **(certo | {"versao": "2", "situacao": "CUMPRIDO"}))
    assert f.n.repo.obter(E.MarcoMonitoramento, marco.id).situacao is SituacaoMarco.NAO_CUMPRIDO
    assert "já foi decidido e não muda" in f.ver("coord", "/acompanhamento")


def test_nucleo_recusa_registro_fora_da_etapa(fluxo):
    f = fluxo
    n, a = f.n, f.a
    d1 = n.computar_diagnostico(a["coord"], f.did, f.vistoria)
    rev = lambda diag, **k: E.RevisaoTecnica(diagnostico_id=diag.id, revisor_id="", resultado=ResultadoRevisao.APROVADO,  # noqa: E731
                                             fundamentacao=FUND, **k)
    plano = E.PlanoRecuperacao(demanda_id=f.did, tipo=TipoPlano.RECUPERACAO, objetivos="Plano sintético")
    with pytest.raises(ErroGaema, match="AGUARDANDO_REVISAO"):
        n.registrar(a["revisor"], rev(d1))
    with pytest.raises(ErroGaema, match="depois do diagnóstico revisado"):
        n.registrar(a["coord"], plano)
    d2 = n.computar_diagnostico(a["coord"], f.did, f.vistoria)
    f.mover("coord", S.AGUARDANDO_REVISAO)
    with pytest.raises(ErroGaema, match="substituído"):
        n.registrar(a["revisor"], rev(d1))
    coletor = type(a["tecnico"]).de(a["tecnico"].id, Papel.TECNICO_CAMPO, Papel.REVISOR_TECNICO)
    with pytest.raises(ErroGaema, match="participou da coleta"):
        n.registrar(coletor, rev(d2))
    with pytest.raises(ValidacaoFalhou):
        n.registrar(a["revisor"], E.RevisaoTecnica(diagnostico_id=d2.id, revisor_id="", fundamentacao=FUND,
                                                   resultado=ResultadoRevisao.APROVADO_COM_RESSALVAS))
    assert sum(e.acao == "CRIACAO_RECUSADA" for e in n.trilha.eventos) >= 4
    n.registrar(a["revisor"], rev(d2))


def test_tela_nao_mistura_demandas(sistema):  # noqa: F811
    """Diagnóstico, plano e marco de uma demanda não entram pela página de outra."""
    n = sistema[1]
    outra = n.registrar(cliente_ator("coord"), E.Demanda(titulo="Outra sintética", objetivo="Teste de mistura", sintetico=True))[0].id
    diag, plano = n.repo.listar(E.Diagnostico)[0], n.repo.listar(E.PlanoRecuperacao)[0]
    marco = n.repo.listar(E.MarcoMonitoramento)[0]
    antes = len(n.repo.listar(E.Providencia)), len(n.repo.listar(E.MarcoMonitoramento))
    m = cliente(sistema, "membro")
    m.post(f"/demanda/{outra}/providencia", {"tipo": "OUTRA", "descricao": "Providência sintética", "base": diag.id})
    m.post(f"/demanda/{outra}/marco", {"plano": plano.id, "descricao": "Marco de outra demanda", "data_prevista": AMANHA})
    m.post(f"/demanda/{outra}/marco/verificar", {"marco": marco.id, "versao": str(marco.versao), "situacao": "CANCELADO",
                                                 "nota": "Tentativa por outra demanda"})
    assert (len(n.repo.listar(E.Providencia)), len(n.repo.listar(E.MarcoMonitoramento))) == antes
    assert n.repo.obter(E.MarcoMonitoramento, marco.id).situacao is marco.situacao
    with pytest.raises(ErroGaema, match="desta demanda"):
        n.registrar(cliente_ator("membro"), E.Providencia(demanda_id=outra, tipo=TipoProvidencia.OUTRA, decidido_por="",
                                                          descricao="Providência sintética", base_tecnica_ids=[diag.id]))


def cliente_ator(nome):
    from gaema_sd.interface.app import USUARIOS_DE_TESTE
    return USUARIOS_DE_TESTE[nome]


def test_telas_em_todas_as_situacoes_abrem_para_cada_papel(sistema):  # noqa: F811
    did = _demanda_id(sistema[1])
    con = sistema[1].repo.con
    for estado in Estado:
        con.execute("UPDATE registros SET dados = json_set(dados, '$.estado', ?) WHERE id = ?", (estado.value, did))
        for quem in ("coord", "membro", "revisor"):
            c = cliente(sistema, quem)
            for tela in ("", "/analise", "/acompanhamento"):
                r = c.get(f"/demanda/{did}{tela}")
                assert r.status == 200 and "PROTÓTIPO DE TESTE" in r.texto, (estado, quem, tela)
                assert "None" not in r.texto and "style=" not in r.texto
