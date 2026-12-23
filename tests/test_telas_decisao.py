"""Telas de diagnóstico, revisão técnica, providência, plano e marcos (DEC-043). Dados sintéticos; sem navegador real."""

import dataclasses
import re
from datetime import date, timedelta

import pytest

from gaema_sd.acesso.politica import Ator
from gaema_sd.demo import ATORES as A
from gaema_sd.dominio import entidades as E
from gaema_sd.dominio.enums import Estado as S
from gaema_sd.dominio.enums import (FormatoRelatorio, Papel, ResultadoRevisao, SituacaoMarco, TipoPlano, TipoProvidencia)
from gaema_sd.erros import AcessoNegado, ConflitoAtualizacao, ErroGaema, ValidacaoFalhou
from gaema_sd.interface import USUARIOS_DE_TESTE, Aplicacao
from gaema_sd.interface.campo import Campo
from gaema_sd.interface.cenario import preparar_vistoria_em_campo
from gaema_sd.protocolo.definicao import ler_arquivo

from .test_interface import HOST, Cliente, cliente, modelo, sistema  # noqa: F401  (fixtures)
from .test_rodada3 import criar_pela_tela

HOJE = date.today()
MOTIVO = "motivo sintético do teste"
FUND = "Conferidos pontos, medições e foto da vistoria sintética."


@pytest.fixture
def escritorio(sistema, tmp_path):
    """Todos os papéis e o aparelho simulado na mesma instalação."""
    _, n, pasta = sistema
    campo = Campo.criar(tmp_path / "aparelho", n, USUARIOS_DE_TESTE["tecnico"])
    app = Aplicacao(n, hosts_permitidos={HOST}, campo=campo)
    yield n, {p: Cliente(app).entrar(p) for p in ("analista", "coord", "tecnico", "revisor", "membro", "auditor")}
    campo.fechar()


def estado(n, did):
    return n.repo.obter(E.Demanda, did).estado


def mover(n, c, did, destino, motivo=""):
    c.get(f"/demanda/{did}")
    c.post(f"/demanda/{did}/transitar", {"destino": destino.value, "motivo": motivo})
    assert estado(n, did) is destino, c.get(f"/demanda/{did}").texto[-3000:]


def coletar_ponto(c, campanha_id, codigo="P01"):
    c.post("/campo/coleta/ponto", {"missao": campanha_id, "codigo": codigo, "latitude": "-10,51", "longitude": "-48,51",
                                    "precisao": "4", "capturado_em": "2026-10-03T09:30"})
    c.post("/campo/coleta/visto", {"PLANTAS_INVASORAS": "sim", "CUPINS_MONTICULO": "nao"})
    c.post("/campo/coleta/ambiente", {})
    c.post("/campo/coleta/conferir")
    c.post("/campo/coleta/salvar")
    c.post("/campo/sincronizar")


def treino_em(n, destino):
    """Segunda demanda sintética levada pelo núcleo até a etapa pedida, com um ponto coletado. Devolve (demanda, vistoria)."""
    did = preparar_vistoria_em_campo(n)
    camp = n.repo.listar_por(E.CampanhaVistoria, "demanda_id", [did])[0]
    n.registrar(A["tecnico"], E.PontoAmostral(campanha_id=camp.id, codigo="P01", latitude=-10.465, longitude=-48.465,
                                              precisao_gps_m=4.0, capturado_em=E.agora(), dispositivo_id="d", chave_idempotencia="t:1"))
    n.transitar(A["tecnico"], did, S.AGUARDANDO_SINCRONIZACAO)
    n.transitar(A["coord"], did, S.EM_VALIDACAO)
    if destino is S.EM_VALIDACAO:
        return did, camp
    diag = n.computar_diagnostico(A["coord"], did, camp.id)
    n.transitar(A["coord"], did, S.AGUARDANDO_REVISAO)
    if destino is S.AGUARDANDO_REVISAO:
        return did, diag
    n.registrar(A["revisor"], revisao(diag))
    n.transitar(A["revisor"], did, S.DIAGNOSTICO_EMITIDO)
    return did, diag


def revisao(diag, **mud):
    return E.RevisaoTecnica(**{"diagnostico_id": diag.id, "revisor_id": "", "resultado": ResultadoRevisao.APROVADO,
                               "fundamentacao": FUND, **mud})


def da_demanda(n, cls, did):
    return n.registros_da_demanda(A["coord"], cls, did)


# ================= da criação ao encerramento, só pela tela ==============================================================

def test_demanda_vai_da_criacao_ao_encerramento_so_pela_tela(escritorio):
    n, c = escritorio
    n.publicar_protocolo(A["coord"], ler_arquivo("gaema-descritivo-0.1.0.json"))
    did = criar_pela_tela(c["analista"]).cab["location"][0].rsplit("/", 1)[-1]
    pag, dg, tr = f"/demanda/{did}", f"/demanda/{did}/diagnostico", f"/demanda/{did}/tratativa"
    mover(n, c["analista"], did, S.ALERTA)
    mover(n, c["coord"], did, S.EM_TRIAGEM)
    mover(n, c["membro"], did, S.DEMANDA_ABERTA, MOTIVO)
    equipe = re.search(r'<select id="equipe" name="equipe"><option value="([^"]+)"', c["coord"].get(pag).texto).group(1)
    c["coord"].post(pag + "/equipe", {"equipe": equipe})
    mover(n, c["coord"], did, S.ATRIBUIDA)
    protocolo = re.search(r'<option value="([^"]+)">GAEMA-PROTOTIPO', c["coord"].get(pag).texto).group(1)
    c["coord"].post(pag + "/vistoria", {"data_planejada": HOJE.isoformat(), "objetivo": "vistoria sintética do recorte",
                                         "protocolo": protocolo, "missao_baixada": "sim"})
    mover(n, c["coord"], did, S.PLANEJADA)
    mover(n, c["tecnico"], did, S.EM_CAMPO)
    camp = da_demanda(n, E.CampanhaVistoria, did)[0]
    coletar_ponto(c["tecnico"], camp.id)
    mover(n, c["tecnico"], did, S.AGUARDANDO_SINCRONIZACAO)
    mover(n, c["coord"], did, S.EM_VALIDACAO)
    assert f'href="{dg}">Abrir diagnóstico</a>' in c["coord"].get(pag).texto

    # etapa 1: diagnóstico e revisão
    c["coord"].post(dg, {"vistoria": camp.id})
    t = c["coord"].get(dg).texto
    assert "Diagnóstico calculado" in t and "Presença de plantas invasoras" in t and "Conta automática" in t
    assert "PLANTAS_INVASORAS" not in t and "CAT-B" not in t and "R-B1" not in t      # nomes comuns, sem código
    mover(n, c["coord"], did, S.AGUARDANDO_REVISAO)
    assert "diagnóstico esperando revisão técnica" in c["revisor"].get("/painel").texto
    diag = da_demanda(n, E.Diagnostico, did)[0]
    c["revisor"].get(dg)
    r = c["revisor"].post(pag + "/revisao", {"diagnostico": diag.id, "resultado": "APROVADO_COM_RESSALVAS",
                                              "fundamentacao": FUND, "ressalvas": "Só um ponto coletado."})
    assert r.status == 303 and "Revisão registrada: aprovado com ressalvas" in c["revisor"].get(pag).texto
    mover(n, c["revisor"], did, S.DIAGNOSTICO_EMITIDO)

    # etapa 2: relatório, providência, plano e marcos
    c["coord"].post(pag + "/relatorio", {"formato": "HTML", "motivo": ""})
    c["membro"].get(tr)
    c["membro"].post(pag + "/providencia", {"tipo": "REUNIAO_TRATATIVA", "descricao": "Reunião de tratativa designada (sintético)."})
    assert "Reunião de tratativa" in c["membro"].get(tr).texto
    prov = da_demanda(n, E.Providencia, did)[0]
    assert prov.decidido_por == A["membro"].id and prov.base_tecnica_ids == [diag.id]
    mover(n, c["membro"], did, S.EM_TRATATIVA, MOTIVO)
    c["coord"].post(pag + "/plano", {"tipo": "RECUPERACAO", "objetivos": "Recuperar a pastagem (sintético).",
                                      "acoes": "Controlar invasoras\r\n\r\nCercar a área", "origem_documento": "", "prazo_meses": "12"})
    plano = da_demanda(n, E.PlanoRecuperacao, did)[0]
    assert plano.acoes == ["Controlar invasoras", "Cercar a área"] and plano.prazo_meses == 12
    c["coord"].post(pag + "/marco", {"plano": plano.id, "descricao": "Conferir o controle de invasoras", "indicador": "",
                                      "data_prevista": (HOJE - timedelta(days=1)).isoformat()})
    marco = da_demanda(n, E.MarcoMonitoramento, did)[0]
    mover(n, c["coord"], did, S.EM_MONITORAMENTO)
    assert "prazo vencido" in c["coord"].get(tr).texto and "marco(s) com prazo vencido" in c["coord"].get("/painel").texto
    assert "há marcos pendentes" in c["membro"].get(pag).texto.lower()                 # ainda não encerra
    c["coord"].post(f"{pag}/marco/{marco.id}", {"versao": "1", "situacao": "CUMPRIDO", "data_verificada": HOJE.isoformat(),
                                                "vistoria": camp.id, "motivo": "Invasoras controladas (sintético)"})
    t = c["coord"].get(tr).texto
    assert "Verificação registrada: cumprido" in t and "Todos os marcos têm resultado" in t
    mover(n, c["membro"], did, S.ENCERRADA, MOTIVO)
    c["coord"].post(pag + "/relatorio", {"formato": "HTML", "motivo": MOTIVO})
    rel = max(da_demanda(n, E.Relatorio, did), key=lambda x: x.numero_versao)
    html = c["coord"].get(f"/relatorio/{rel.id}").texto
    for trecho in ("Só um ponto coletado.", "Reunião de tratativa designada", "Cercar a área", "Cumprido"):
        assert trecho in html
    n.trilha.verificar()


# ================= diagnóstico e revisão =================================================================================

def test_tela_separa_resultado_de_revisao_e_mostra_limites(escritorio):
    n, c = escritorio
    did = n.repo.listar(E.Demanda)[0].id
    t = c["coord"].get(f"/demanda/{did}/diagnostico").texto
    assert t.index("1. Resultado calculado") < t.index("Limitações") < t.index("2. Revisão técnica (humana)")
    assert "Não é laudo nem revisão técnica" in t and E.ROTULO_PROTOTIPO in t and "pisoteio concentrado" in t
    assert "Aprovado com ressalvas" in t and "Ponto P03 com precisão" in t
    for papel in ("coord", "revisor", "membro", "tecnico"):
        t = c[papel].get(f"/demanda/{did}/diagnostico").texto
        assert 'id="razao-calcular"' in t and 'id="razao-revisar"' in t                 # desabilitado, com motivo


def test_revisao_com_erro_nao_perde_o_texto_e_nada_vem_escolhido(escritorio):
    n, c = escritorio
    did, diag = treino_em(n, S.AGUARDANDO_REVISAO)
    r = c["revisor"]
    t = r.get(f"/demanda/{did}/diagnostico").texto
    assert t.count('name="resultado"') == 4 and "checked" not in t.split('id="revisao"')[1]
    for dados, trecho in (({"fundamentacao": FUND + " <b>x</b>"}, "escolha o resultado da revisão"),
                          ({"resultado": "APROVADO", "fundamentacao": "curta <b>x</b>"}, "pelo menos 20 letras"),
                          ({"resultado": "APROVADO_COM_RESSALVAS", "fundamentacao": FUND + " <b>x</b>"}, "exige descrever as ressalvas"),
                          ({"resultado": "APROVADO", "fundamentacao": FUND + " <b>x</b>", "ressalvas": "ressalva escrita"}, "há ressalvas escritas"),
                          ({"resultado": "APROVADO", "fundamentacao": "<b>x</b>" + "a" * 4001}, "encurte")):
        resp = r.post(f"/demanda/{did}/revisao", {"diagnostico": diag.id, **dados})
        assert resp.status == 422 and trecho in resp.texto and "&lt;b&gt;x&lt;/b&gt;" in resp.texto and "<b>x</b>" not in resp.texto
    assert da_demanda(n, E.RevisaoTecnica, did) == []


def test_devolver_impede_emitir_e_nova_revisao_vale(escritorio):
    n, c = escritorio
    did, diag = treino_em(n, S.AGUARDANDO_REVISAO)
    r = c["revisor"]
    r.get(f"/demanda/{did}/diagnostico")
    r.post(f"/demanda/{did}/revisao", {"diagnostico": diag.id, "resultado": "DEVOLVIDO", "fundamentacao": FUND})
    assert "devolva para complementação" in r.get(f"/demanda/{did}").texto
    r.post(f"/demanda/{did}/transitar", {"destino": "DIAGNOSTICO_EMITIDO"})
    assert estado(n, did) is S.AGUARDANDO_REVISAO
    mover(n, r, did, S.DEVOLVIDA_COMPLEMENTACAO, MOTIVO)


def test_quem_coletou_nao_revisa_nem_revisor_revisa_diagnostico_substituido(escritorio):
    n, c = escritorio
    did, camp = treino_em(n, S.EM_VALIDACAO)
    velho = n.computar_diagnostico(A["coord"], did, camp.id)
    novo = n.computar_diagnostico(A["coord"], did, camp.id)
    with pytest.raises(ErroGaema, match="aguardando revisão"):
        n.registrar(A["revisor"], revisao(novo))
    n.transitar(A["coord"], did, S.AGUARDANDO_REVISAO)
    acumulado = Ator.de(A["tecnico"].id, Papel.TECNICO_CAMPO, Papel.REVISOR_TECNICO)
    with pytest.raises(ErroGaema, match="participou da coleta"):
        n.registrar(acumulado, revisao(novo))
    assert n.trilha.ultimo_evento().acao == "CRIACAO_RECUSADA"
    with pytest.raises(ErroGaema, match="substituído"):
        n.registrar(A["revisor"], revisao(velho))
    c["revisor"].get(f"/demanda/{did}/diagnostico")
    assert c["revisor"].post(f"/demanda/{did}/revisao", {"diagnostico": velho.id, "resultado": "APROVADO", "fundamentacao": FUND}).status == 422
    assert c["coord"].post(f"/demanda/{did}/revisao", {"diagnostico": novo.id, "resultado": "APROVADO", "fundamentacao": FUND}).status == 403
    assert n.repo.listar_por(E.RevisaoTecnica, "diagnostico_id", [velho.id, novo.id]) == []
    assert "Ver 1 diagnóstico(s) substituído(s)" in c["revisor"].get(f"/demanda/{did}/diagnostico").texto


def test_refazer_a_conta_e_recusa_de_calculo_fora_de_hora(escritorio):
    n, c = escritorio
    did = n.repo.listar(E.Demanda)[0].id
    diag = da_demanda(n, E.Diagnostico, did)[0]
    pag = f"/demanda/{did}/diagnostico"
    c["revisor"].get(pag)
    c["revisor"].post(pag + "/conferir", {"diagnostico": diag.id})
    assert "deu o mesmo resultado" in c["revisor"].get(pag).texto
    c["coord"].get(pag)
    c["coord"].post(pag, {"vistoria": diag.campanha_id})
    assert "só é calculado na conferência dos dados" in c["coord"].get(pag).texto
    assert len(da_demanda(n, E.Diagnostico, did)) == 1


# ================= providência, plano e marcos ==========================================================================

def test_so_o_membro_registra_providencia_e_o_texto_errado_volta(escritorio):
    n, c = escritorio
    did, _ = treino_em(n, S.DIAGNOSTICO_EMITIDO)
    url = f"/demanda/{did}/providencia"
    dados = {"tipo": "RECOMENDACAO", "descricao": "Decisão sintética registrada."}
    for papel in ("coord", "revisor", "tecnico"):
        assert 'id="razao-prov"' in c[papel].get(f"/demanda/{did}/tratativa").texto
        assert c[papel].post(url, dados).status == 403
    t = c["membro"].get(f"/demanda/{did}/tratativa").texto
    assert '<option value="">Escolha o tipo</option>' in t and " selected" not in t.split('id="tipo-prov"')[1].split("</select>")[0]
    r = c["membro"].post(url, {**dados, "tipo": ""})
    assert r.status == 422 and "Decisão sintética registrada." in r.texto and "escolha o tipo" in r.texto
    assert da_demanda(n, E.Providencia, did) == []


def test_providencia_plano_e_marco_so_na_etapa_certa_e_da_mesma_demanda(escritorio):
    n, _ = escritorio
    outra = n.repo.listar(E.Demanda)[0].id
    diag_outra = da_demanda(n, E.Diagnostico, outra)[0]
    did, _diag = treino_em(n, S.AGUARDANDO_REVISAO)
    prov = dict(demanda_id=did, tipo=TipoProvidencia.OUTRA, descricao="Decisão sintética.", decidido_por="")
    with pytest.raises(ErroGaema, match="depois do diagnóstico revisado"):
        n.registrar(A["membro"], E.Providencia(**prov))
    with pytest.raises(ErroGaema, match="depois do diagnóstico revisado"):
        n.registrar(A["coord"], E.PlanoRecuperacao(demanda_id=did, tipo=TipoPlano.RENOVACAO, objetivos="objetivo sintético"))
    n.registrar(A["revisor"], revisao(_diag))
    n.transitar(A["revisor"], did, S.DIAGNOSTICO_EMITIDO)
    with pytest.raises(ErroGaema, match="base técnica"):
        n.registrar(A["membro"], E.Providencia(**prov, base_tecnica_ids=[diag_outra.id]))
    plano = n.registrar(A["coord"], E.PlanoRecuperacao(demanda_id=did, tipo=TipoPlano.RENOVACAO, objetivos="objetivo sintético"))[0]
    with pytest.raises(ValidacaoFalhou, match="nasce previsto"):
        n.registrar(A["coord"], E.MarcoMonitoramento(plano_id=plano.id, descricao="marco", data_prevista=HOJE,
                                                      situacao=SituacaoMarco.CUMPRIDO, data_verificada=HOJE))
    camp_outra = n.repo.listar_por(E.CampanhaVistoria, "demanda_id", [outra])[0]
    marco = n.registrar(A["coord"], E.MarcoMonitoramento(plano_id=plano.id, descricao="marco", data_prevista=HOJE))[0]
    cumprido = dataclasses.replace(marco, situacao=SituacaoMarco.CUMPRIDO, data_verificada=HOJE)
    with pytest.raises(ErroGaema, match="vistoria de verificação"):
        n.atualizar(A["coord"], dataclasses.replace(cumprido, campanha_verificacao_id=camp_outra.id), 1, motivo=MOTIVO)
    with pytest.raises(ErroGaema, match="motivo obrigatório"):
        n.atualizar(A["coord"], cumprido, 1)
    plano_outro = da_demanda(n, E.PlanoRecuperacao, outra)[0]
    with pytest.raises(ErroGaema, match="vínculo"):
        n.atualizar(A["coord"], dataclasses.replace(cumprido, plano_id=plano_outro.id), 1, motivo=MOTIVO)
    n.atualizar(A["coord"], cumprido, 1, motivo=MOTIVO)
    ev = n.trilha.ultimo_evento()
    assert ev.motivo == MOTIVO and ev.detalhes["situacao"] == "CUMPRIDO"
    with pytest.raises(ConflitoAtualizacao):
        n.atualizar(A["coord"], cumprido, 1, motivo=MOTIVO)


def test_demanda_encerrada_nao_recebe_decisao_nem_mudanca_de_marco(escritorio):
    n, c = escritorio
    did, _ = treino_em(n, S.DIAGNOSTICO_EMITIDO)
    plano = n.registrar(A["coord"], E.PlanoRecuperacao(demanda_id=did, tipo=TipoPlano.A_DEFINIR, objetivos="objetivo sintético"))[0]
    marco = n.registrar(A["coord"], E.MarcoMonitoramento(plano_id=plano.id, descricao="marco", data_prevista=HOJE))[0]
    n.emitir_relatorio(A["coord"], did, FormatoRelatorio.HTML)
    n.transitar(A["membro"], did, S.ENCERRADA, motivo=MOTIVO)
    with pytest.raises(ErroGaema, match="encerrada"):
        n.atualizar(A["coord"], dataclasses.replace(marco, situacao=SituacaoMarco.CANCELADO), 1, motivo=MOTIVO)
    t = c["membro"].get(f"/demanda/{did}/tratativa").texto
    assert "reabra antes de registrar" in t and "Registrar verificação" not in t


def test_verificacao_de_marco_com_erro_volta_aberta_com_o_texto(escritorio):
    n, c = escritorio
    did = n.repo.listar(E.Demanda)[0].id
    m = da_demanda(n, E.MarcoMonitoramento, did)[0]
    url, base = f"/demanda/{did}/marco/{m.id}", {"versao": "1", "motivo": "texto do teste sintético", "vistoria": "", "data_verificada": ""}
    k = c["coord"]
    assert "checked" not in k.get(f"/demanda/{did}/tratativa").texto.split("<main")[1]
    for mud, trecho in (({}, "escolha o resultado"), ({"situacao": "PREVISTO"}, "escolha o resultado"),
                        ({"situacao": "CUMPRIDO"}, "informar data da verificação"),
                        ({"situacao": "CANCELADO", "data_verificada": HOJE.isoformat()}, "só vale para marco cumprido"),
                        ({"situacao": "NAO_CUMPRIDO", "data_verificada": (HOJE + timedelta(days=2)).isoformat()}, "no futuro"),
                        ({"situacao": "CANCELADO", "versao": "9"}, "alterado por outra pessoa"),
                        ({"situacao": "CANCELADO", "versao": "²"}, "recarregue")):
        r = k.post(url, {**base, **mud})
        assert r.status == 422 and trecho in r.texto and "texto do teste sintético" in r.texto and '<details class="recolhido" open>' in r.texto
    assert n.repo.obter(E.MarcoMonitoramento, m.id) == m


@pytest.mark.parametrize("dados,trecho", [
    ({"tipo": ""}, "escolha o tipo de plano"), ({"objetivos": "x"}, "pelo menos 10 letras"),
    ({"prazo_meses": "doze"}, "número de meses"), ({"prazo_meses": "0"}, "maior que zero"), ({"prazo_meses": "²"}, "número de meses")])
def test_plano_com_erro_volta_com_o_texto(escritorio, dados, trecho):
    n, c = escritorio
    did = n.repo.listar(E.Demanda)[0].id
    c["coord"].get(f"/demanda/{did}/tratativa")
    r = c["coord"].post(f"/demanda/{did}/plano", {"tipo": "RENOVACAO", "objetivos": "objetivo sintético", "acoes": "ação guardada",
                                                  "origem_documento": "", "prazo_meses": "", **dados})
    assert r.status == 422 and trecho in r.texto and "ação guardada" in r.texto
    assert len(da_demanda(n, E.PlanoRecuperacao, did)) == 1


def test_registro_de_outra_demanda_ou_inexistente_nao_e_aceito(escritorio):
    n, c = escritorio
    outra = n.repo.listar(E.Demanda)[0].id
    did, diag = treino_em(n, S.DIAGNOSTICO_EMITIDO)
    k = c["coord"]
    k.get("/painel")
    marco = da_demanda(n, E.MarcoMonitoramento, outra)[0]
    plano = da_demanda(n, E.PlanoRecuperacao, outra)[0]
    assert k.post(f"/demanda/{did}/marco/{marco.id}", {"versao": "1", "situacao": "CANCELADO", "motivo": MOTIVO}).status == 422
    assert k.post(f"/demanda/{did}/marco", {"plano": plano.id, "descricao": "marco sintético", "data_prevista": HOJE.isoformat()}).status == 422
    assert k.post(f"/demanda/{did}/marco", {"plano": "x", "descricao": "marco sintético", "data_prevista": HOJE.isoformat()}).status == 422
    assert k.get("/demanda/00000000-0000-4000-8000-000000000000/tratativa").status == 404
    assert k.get("/demanda/00000000-0000-4000-8000-000000000000/diagnostico").status == 404


def test_tecnico_de_outra_equipe_nao_abre_as_telas(sistema):
    _, n, _ = sistema
    did = n.repo.listar(E.Demanda)[0].id
    intruso = Ator.de("tecnico-intruso-sintetico", Papel.TECNICO_CAMPO)
    c = Cliente(Aplicacao(n, hosts_permitidos={HOST}, usuarios={"intruso": intruso})).entrar("intruso")
    for tela in ("diagnostico", "tratativa"):
        assert c.get(f"/demanda/{did}/{tela}").status == 403
    for cls in (E.Diagnostico, E.RevisaoTecnica, E.Providencia, E.PlanoRecuperacao, E.MarcoMonitoramento):
        with pytest.raises(AcessoNegado):
            n.registros_da_demanda(intruso, cls, did)
        assert n.registros_da_demanda(A["tecnico"], cls, did) == [x for x in n.listar(A["tecnico"], cls)]


def test_telas_nao_trazem_conclusao_juridica_nem_script(escritorio):
    n, c = escritorio
    did = n.repo.listar(E.Demanda)[0].id
    for tela in ("diagnostico", "tratativa"):
        t = c["membro"].get(f"/demanda/{did}/{tela}").texto
        principal = t.split("<main")[1].split("</main>")[0]
        assert "<script" not in t and "style=" not in principal and "O que fazer agora" in principal and E.ROTULO_PROTOTIPO in t
        assert not re.search(r"infrator|culpad|ilícit[oa]s? comprov|respons[áa]vel pel", principal, re.IGNORECASE)
        ids = re.findall(r'\sid="([^"]+)"', t)
        assert len(ids) == len(set(ids))
