"""Rodada 8: fluxo completo pela tela, "sua vez" sem contar o cancelamento e topo curto no celular (DEC-039).

Dados sintéticos; aparelho e rede simulados. Nenhuma tela sugere resultado de revisão, providência ou plano.
"""

import re
from datetime import date, timedelta

import pytest

from gaema_sd.dominio import entidades as E
from gaema_sd.dominio.enums import Estado, FormatoRelatorio, Papel, ResultadoRevisao, TipoProvidencia, VariavelCampo
from gaema_sd.erros import AcessoNegado, ErroGaema
from gaema_sd.interface import Aplicacao
from gaema_sd.interface import linguagem as L
from gaema_sd.interface.campo import Campo
from gaema_sd.sinteticos import FOTO_SINTETICA

from .apoio_sincronizacao import Ambiente
from .test_interface import HOST, Cliente, cliente, modelo, sistema  # noqa: F401  (fixtures)
from .test_interface_uso import _etapa1, visivel
from .test_rodada2 import enviar_foto
from .test_rodada3 import A

S = Estado
HOJE = date.today()


@pytest.fixture
def tudo(tmp_path, atores, cenario):
    """Central com a demanda em campo, aparelho simulado e todos os papéis."""
    amb = Ambiente(tmp_path, atores, cenario)
    campo = Campo.criar(tmp_path / "aparelho-ui", amb.central, atores["tecnico"])
    app = Aplicacao(amb.central, hosts_permitidos={HOST}, campo=campo, usuarios=atores)
    yield amb, app, campo
    campo.fechar()


def _mover(c, did, destino, motivo="motivo sintético do teste"):
    c.get(f"/demanda/{did}")
    c.post(f"/demanda/{did}/transitar", {"destino": destino.value, "motivo": motivo})
    return c.get(f"/demanda/{did}").texto


def _coletar_e_sincronizar(tec, amb, codigo="P09"):
    _etapa1(tec, amb, codigo=codigo)
    tec.post("/campo/coleta/visto", {"PLANTAS_INVASORAS": "sim", "SULCOS": "nao"})
    enviar_foto(tec)
    tec.post("/campo/coleta/ambiente", {"altura": "35", "altura_unidade": "cm"})
    tec.post("/campo/coleta/conferir")
    tec.post("/campo/coleta/salvar")
    tec.post("/campo/sincronizar")


def _ate_conferencia(tudo):
    amb, app, _ = tudo
    did, tec = amb.demanda_id, Cliente(app).entrar("tecnico")
    _coletar_e_sincronizar(tec, amb)
    _mover(tec, did, S.AGUARDANDO_SINCRONIZACAO)
    coord = Cliente(app).entrar("coord")
    _mover(coord, did, S.EM_VALIDACAO)
    return amb, app, did, coord


def _calcular(coord, amb, did):
    coord.get(f"/demanda/{did}")
    coord.post(f"/demanda/{did}/diagnostico", {"vistoria": amb.c["CampanhaVistoria"][0].id})
    return coord.get(f"/demanda/{did}").texto


# ================= 1. fluxo inteiro pela tela =========================================================================

def test_fluxo_completo_so_pela_tela_da_coleta_ao_encerramento(tudo):
    amb, app, did, coord = _ate_conferencia(tudo)
    t = coord.get(f"/demanda/{did}").texto
    assert "Calcular o diagnóstico" in t and "Você pode agir agora." in t
    t = _calcular(coord, amb, did)
    assert "Diagnóstico calculado" in t and "Plantas invasoras" in visivel(t) and "35 cm" in visivel(t)
    _mover(coord, did, S.AGUARDANDO_REVISAO)

    rev = Cliente(app).entrar("revisor")
    t = rev.get(f"/demanda/{did}").texto
    foto = re.search(r'href="(/evidencia/[^"]+)"', t).group(1)
    r = rev.get(foto)
    assert r.status == 200 and r.cab["content-type"] == ["image/png"] and r.bytes.startswith(b"\x89PNG")
    diag = re.search(r'name="diagnostico" value="([^"]+)"', t).group(1)
    rev.post(f"/demanda/{did}/revisao", {"diagnostico": diag, "resultado": "APROVADO",
                                         "fundamentacao": "Conferi observações, altura e foto do ponto."})
    assert "Revisão registrada. Agora, mova a demanda" in rev.get(f"/demanda/{did}").texto
    _mover(rev, did, S.DIAGNOSTICO_EMITIDO)
    rev.post(f"/demanda/{did}/relatorio", {"formato": "HTML"})
    assert "Relatório emitido (versão 1)" in rev.get(f"/demanda/{did}").texto

    mp = Cliente(app).entrar("membro")
    mp.get(f"/demanda/{did}")
    mp.post(f"/demanda/{did}/providencia", {"tipo": "REUNIAO_TRATATIVA", "descricao": "Reunião marcada (sintético)"})
    _mover(mp, did, S.EM_TRATATIVA)
    coord.get(f"/demanda/{did}")
    coord.post(f"/demanda/{did}/plano", {"tipo": "RECUPERACAO", "objetivos": "Recuperar o pasto (sintético)",
                                         "acoes": "Conter erosão\n\n Controlar invasoras ", "prazo_meses": "12"})
    plano = amb.na_central(E.PlanoRecuperacao)[0]
    assert plano.acoes == ["Conter erosão", "Controlar invasoras"] and plano.prazo_meses == 12
    coord.post(f"/demanda/{did}/marco", {"plano": plano.id, "descricao": "Curvas de nível prontas", "indicador": "vistoria",
                                         "data_prevista": (HOJE + timedelta(days=90)).isoformat()})
    _mover(coord, did, S.EM_MONITORAMENTO)
    marco = amb.na_central(E.MarcoMonitoramento)[0]
    assert "há marcos pendentes" in mp.get(f"/demanda/{did}").texto
    coord.post(f"/demanda/{did}/marco/{marco.id}/verificar", {"resultado": "CUMPRIDO", "data_verificada": HOJE.isoformat()})
    assert "Cumprido em" in visivel(coord.get(f"/demanda/{did}").texto)
    _mover(mp, did, S.ENCERRADA)
    assert amb.central.repo.obter(E.Demanda, did).estado is S.ENCERRADA
    assert "Você não precisa fazer nada" in mp.get(f"/demanda/{did}").texto
    autores = {type(x).__name__: x.criado_por for cls in (E.Diagnostico, E.RevisaoTecnica, E.Providencia, E.PlanoRecuperacao)
               for x in amb.na_central(cls)}
    assert autores == {"Diagnostico": amb.a["coord"].id, "RevisaoTecnica": amb.a["revisor"].id,
                       "Providencia": amb.a["membro"].id, "PlanoRecuperacao": amb.a["coord"].id}
    assert amb.central.trilha.verificar() > 0


def test_nenhuma_lista_de_decisao_vem_com_opcao_marcada(tudo):
    amb, app, did, coord = _ate_conferencia(tudo)
    _calcular(coord, amb, did)
    _mover(coord, did, S.AGUARDANDO_REVISAO)
    rev = Cliente(app).entrar("revisor")
    t = rev.get(f"/demanda/{did}").texto
    lista = re.search(r'<select id="resultado-revisao".*?</select>', t, re.S).group(0)
    assert '<option value="">Escolha…</option>' in lista and "selected" not in lista and " required>" in lista
    diag = re.search(r'name="diagnostico" value="([^"]+)"', t).group(1)
    ok = {"diagnostico": diag, "resultado": "APROVADO", "fundamentacao": "Fundamentação sintética completa."}
    for mud, trecho in (({"resultado": ""}, "escolha o resultado"), ({"fundamentacao": "curta"}, "20 letras"),
                        ({"resultado": "APROVADO_COM_RESSALVAS"}, "quais são as ressalvas"),
                        ({"diagnostico": "outro"}, "mudou enquanto você revisava")):
        rev.post(f"/demanda/{did}/revisao", {**ok, **mud})
        assert trecho in rev.get(f"/demanda/{did}").texto, trecho
    assert amb.na_central(E.RevisaoTecnica) == []


def test_revisao_negativa_orienta_a_devolver(tudo):
    amb, app, did, coord = _ate_conferencia(tudo)
    _calcular(coord, amb, did)
    _mover(coord, did, S.AGUARDANDO_REVISAO)
    rev = Cliente(app).entrar("revisor")
    diag = re.search(r'name="diagnostico" value="([^"]+)"', rev.get(f"/demanda/{did}").texto).group(1)
    rev.post(f"/demanda/{did}/revisao", {"diagnostico": diag, "resultado": "DEVOLVIDO",
                                         "fundamentacao": "Faltou o segundo ponto combinado."})
    assert "devolva a demanda para completar" in rev.get(f"/demanda/{did}").texto
    _mover(rev, did, S.DIAGNOSTICO_EMITIDO)
    assert amb.central.repo.obter(E.Demanda, did).estado is S.AGUARDANDO_REVISAO


def test_dado_novo_avisa_que_e_preciso_calcular_de_novo(tudo):
    amb, app, did, coord = _ate_conferencia(tudo)
    _calcular(coord, amb, did)
    _mover(coord, did, S.DEVOLVIDA_COMPLEMENTACAO)
    tec = Cliente(app).entrar("tecnico")
    _mover(tec, did, S.EM_CAMPO)
    _coletar_e_sincronizar(tec, amb, codigo="P10")
    _mover(tec, did, S.AGUARDANDO_SINCRONIZACAO)
    t = _mover(coord, did, S.EM_VALIDACAO)
    assert "Entrou dado de campo depois do último cálculo" in t and "Calcular de novo o diagnóstico" in t
    assert "Entrou dado de campo depois" not in _calcular(coord, amb, did)


@pytest.mark.parametrize("quem,caminho,dados", [
    ("tecnico", "diagnostico", {"vistoria": "V"}),
    ("coord", "revisao", {"diagnostico": "D", "resultado": "APROVADO", "fundamentacao": "x" * 30}),
    ("coord", "providencia", {"tipo": "OUTRA", "descricao": "descrição sintética"}),
    ("tecnico", "plano", {"tipo": "RECUPERACAO", "objetivos": "objetivo sintético"}),
])
def test_quem_nao_tem_o_papel_nao_ve_o_formulario_nem_grava(tudo, quem, caminho, dados):
    amb, app, did, coord = _ate_conferencia(tudo)
    diag = amb.central.computar_diagnostico(amb.a["coord"], did, amb.c["CampanhaVistoria"][0].id)
    estado = {"diagnostico": S.EM_VALIDACAO, "revisao": S.AGUARDANDO_REVISAO}.get(caminho, S.DIAGNOSTICO_EMITIDO)
    if estado is not S.EM_VALIDACAO:
        amb.central.transitar(amb.a["coord"], did, S.AGUARDANDO_REVISAO)
    if estado is S.DIAGNOSTICO_EMITIDO:
        amb.central.registrar(amb.a["revisor"], E.RevisaoTecnica(
            diagnostico_id=diag.id, revisor_id="", resultado=ResultadoRevisao.APROVADO, fundamentacao="x" * 30))
        amb.central.transitar(amb.a["revisor"], did, S.DIAGNOSTICO_EMITIDO)
    c = Cliente(app).entrar(quem)
    assert f'action="/demanda/{did}/{caminho}"' not in c.get(f"/demanda/{did}").texto
    tipos = (E.Diagnostico, E.RevisaoTecnica, E.Providencia, E.PlanoRecuperacao)
    antes = [len(amb.na_central(t)) for t in tipos]
    troca = {"V": amb.c["CampanhaVistoria"][0].id, "D": diag.id}
    c.post(f"/demanda/{did}/{caminho}", {k: troca.get(v, v) for k, v in dados.items()})
    assert [len(amb.na_central(t)) for t in tipos] == antes
    assert "O que houve:" in c.get(f"/demanda/{did}").texto


def test_acoes_fora_de_hora_e_dados_ruins_sao_recusados(sistema):
    app, n, _ = sistema
    d = next(x for x in n.repo.listar(E.Demanda) if x.estado is S.EM_MONITORAMENTO)
    c, url = cliente(sistema, "coord"), f"/demanda/{d.id}"
    marcos = n.repo.listar(E.MarcoMonitoramento)
    aberto = next(m for m in marcos if m.situacao.value == "PREVISTO")
    for caminho, dados, trecho in (
            ("diagnostico", {"vistoria": "x"}, "escolha a vistoria"),
            ("plano", {"tipo": "", "objetivos": "objetivo sintético"}, "tipo do plano"),
            ("plano", {"tipo": "RECUPERACAO", "objetivos": "objetivo sintético", "prazo_meses": "0"}, "maior que zero"),
            ("plano", {"tipo": "RECUPERACAO", "objetivos": "objetivo sintético", "prazo_meses": "²"}, "número inteiro"),
            ("marco", {"plano": "x", "descricao": "marco sintético", "data_prevista": "2027-01-01"}, "plano desta demanda"),
            (f"marco/{aberto.id}/verificar", {"resultado": "CUMPRIDO", "data_verificada": (HOJE + timedelta(days=2)).isoformat()}, "futuro"),
            (f"marco/{aberto.id}/verificar", {"resultado": "CANCELADO", "data_verificada": HOJE.isoformat()}, "cumprido ou não"),
            (f"marco/{aberto.id}/verificar", {"resultado": "CUMPRIDO", "data_verificada": "ontem"}, "data da verificação")):
        c.post(f"{url}/{caminho}", dados)
        assert trecho in c.get(url).texto, (caminho, trecho)
    assert n.repo.listar(E.MarcoMonitoramento) == marcos and len(n.repo.listar(E.PlanoRecuperacao)) == 1
    outra = next(x for x in n.repo.listar(E.Demanda) if x.id != d.id) if len(n.repo.listar(E.Demanda)) > 1 else None
    if outra:
        c.post(f"/demanda/{outra.id}/marco/{aberto.id}/verificar", {"resultado": "CUMPRIDO", "data_verificada": HOJE.isoformat()})
        assert n.repo.obter(E.MarcoMonitoramento, aberto.id) == aberto


def test_foto_so_abre_integra_e_para_quem_pode(tudo):
    amb, app, did, coord = _ate_conferencia(tudo)
    ev = amb.na_central(E.Evidencia)[0]
    assert Cliente(app).get(f"/evidencia/{ev.id}").status == 303                      # sem sessão
    assert Cliente(app).entrar("admin").get(f"/evidencia/{ev.id}").status == 403
    from gaema_sd.acesso import Ator
    with pytest.raises(AcessoNegado):
        amb.central.abrir_evidencia(Ator.de("usuario-sintetico-77", Papel.TECNICO_CAMPO), ev.id)
    arquivo = amb.central.saida / "evidencias" / ev.sha256
    arquivo.write_bytes(FOTO_SINTETICA)
    assert coord.get(f"/evidencia/{ev.id}").status == 409
    assert amb.central.trilha.eventos[-1].acao == "EVIDENCIA_NAO_CONFERE"
    arquivo.unlink()
    with pytest.raises(ErroGaema, match="não encontrado"):
        amb.central.abrir_evidencia(amb.a["coord"], ev.id)


def test_nomes_comuns_cobrem_todas_as_listas():
    assert set(L.VARIAVEL) == set(VariavelCampo) and set(L.TIPO_PROVIDENCIA) == set(TipoProvidencia)
    assert set(L.RESULTADO_REVISAO) == set(ResultadoRevisao)


def test_situacao_sem_tela_e_dita_com_franqueza(tudo):
    amb, app, _ = tudo
    did = amb.demanda_id
    d = amb.central.repo.obter(E.Demanda, did)
    import dataclasses
    amb.central.repo.atualizar(dataclasses.replace(d, estado=S.GEOMETRIA_INCONSISTENTE, estado_anterior=S.EM_TRIAGEM), d.versao)
    assert "Ainda não disponível nesta interface" in Cliente(app).entrar("coord").get(f"/demanda/{did}").texto
    d = amb.central.repo.obter(E.Demanda, did)
    amb.central.repo.atualizar(dataclasses.replace(d, estado=S.EM_CAMPO, estado_anterior=S.PLANEJADA), d.versao)
    assert "ainda não tem tela para isso" in Cliente(app).entrar("tecnico").get(f"/demanda/{did}").texto   # sem acesso


# ================= 2. "sua vez" e cancelamento =========================================================================

def test_poder_so_cancelar_nao_e_poder_agir(tudo):
    amb, app, _ = tudo                                                                # EM_CAMPO: quem age é o técnico
    t = visivel(Cliente(app).entrar("coord").get(f"/demanda/{amb.demanda_id}").texto)
    assert "Você não precisa fazer nada nesta situação." in t and "Você pode agir" not in t and "Cancelar a demanda" in t
    assert "Você pode agir agora." in Cliente(app).entrar("tecnico").get(f"/demanda/{amb.demanda_id}").texto


def test_vez_da_pessoa_com_algo_faltando(sistema):
    from .test_rodada3 import criar_pela_tela
    n = sistema[1]
    did = criar_pela_tela(cliente(sistema, "analista")).cab["location"][0].rsplit("/", 1)[-1]
    n.transitar(A["analista"], did, S.ALERTA)
    n.transitar(A["analista"], did, S.EM_TRIAGEM)
    n.transitar(A["coord"], did, S.DEMANDA_ABERTA, motivo="abertura sintética de teste")
    assert "É a sua vez, mas ainda falta algo" in cliente(sistema, "coord").get(f"/demanda/{did}").texto   # sem equipe
    n.definir_equipe(A["coord"], did, n.repo.listar(E.Equipe)[0].id)
    t = cliente(sistema, "tecnico").get(f"/demanda/{did}").texto                      # autoatribuição desligada
    assert "Você não precisa fazer nada" in t and "Quem age agora: Coordenador." in t


def test_cancelar_vem_por_ultimo_e_com_estilo_de_risco(sistema):
    did = next(x for x in sistema[1].repo.listar(E.Demanda) if x.estado is S.EM_MONITORAMENTO).id
    t = cliente(sistema, "coord").get(f"/demanda/{did}").texto
    assert re.search(r'<button type="submit" class="perigo">Cancelar a demanda</button>', t)
    assert "Mover para: Cancelada" not in t
    titulos = re.findall(r'<h3>(Para: [^<]+|Cancelar a demanda)</h3>', t)
    assert titulos[-1] == "Cancelar a demanda" and len(titulos) > 1


# ================= 3. topo no celular ==================================================================================

def test_menu_recolhe_no_celular_sem_javascript_e_sem_sumir_em_navegador_antigo(sistema):
    t = cliente(sistema, "coord").get("/painel").texto
    assert "<script" not in t
    assert re.search(r'<button type="button" class="[^"]*menu-abrir" popovertarget="menu">Menu</button>', t)
    assert re.search(r'<nav class="abas" id="menu" popover ', t)
    esconder = t.index("nav.abas[popover] { display:none; }")
    assert t.rindex("@supports selector(:popover-open)", 0, esconder) < t.rindex("@media (max-width: 44rem)", 0, esconder)


def test_tema_saiu_do_topo_e_ficou_na_ajuda_e_na_entrada(sistema):
    c = cliente(sistema, "coord")
    assert 'action="/tema"' not in c.get("/painel").texto
    assert 'action="/tema"' in c.get("/ajuda").texto and 'action="/tema"' in Cliente(sistema[0]).get("/entrar").texto
    assert c.post("/tema", {"tema": "escuro"}).cab["location"] == ["/ajuda"]


# ================= achados da revisão da rodada ========================================================================

def _aguardando_revisao(tudo):
    amb, app, did, coord = _ate_conferencia(tudo)
    _calcular(coord, amb, did)
    _mover(coord, did, S.AGUARDANDO_REVISAO)
    rev = Cliente(app).entrar("revisor")
    t = rev.get(f"/demanda/{did}").texto
    return amb, app, did, rev, {"diagnostico": re.search(r'name="diagnostico" value="([^"]+)"', t).group(1),
                                "envio": re.search(r'name="envio" value="([^"]+)"', t).group(1)}


def test_tecnico_com_dados_no_aparelho_e_chamado_a_sincronizar(tudo):
    amb, app, campo = tudo
    did, tec = amb.demanda_id, Cliente(app).entrar("tecnico")
    _coletar_e_sincronizar(tec, amb)
    _etapa1(tec, amb, codigo="P11")
    for caminho, dados in (("visto", {"SULCOS": "sim"}), ("ambiente", {}), ("conferir", None), ("salvar", None)):
        tec.post(f"/campo/coleta/{caminho}", dados)
    t = _mover(tec, did, S.AGUARDANDO_SINCRONIZACAO)
    assert "Você pode agir agora." in t and "Técnico de campo" in L.quem_age(S.AGUARDANDO_SINCRONIZACAO)
    assert "Há dados no aparelho que ainda não chegaram" in t
    tec.post("/campo/sincronizar")
    t = tec.get(f"/demanda/{did}").texto
    assert "Você não precisa fazer nada" in t and "Há dados no aparelho" not in t


def test_envio_recusado_devolve_o_que_foi_digitado_uma_vez_e_so_a_quem_digitou(tudo):
    amb, app, did, rev, base = _aguardando_revisao(tudo)
    texto = "Fundamentação longa que não pode se perder."
    rev.post(f"/demanda/{did}/revisao", {**base, "resultado": "APROVADO_COM_RESSALVAS", "fundamentacao": texto})
    t = rev.get(f"/demanda/{did}").texto
    assert f">{texto}</textarea>" in t and '<option value="APROVADO_COM_RESSALVAS" selected>' in t
    assert texto not in rev.get(f"/demanda/{did}").texto
    assert amb.na_central(E.RevisaoTecnica) == []


def test_texto_no_limite_nao_e_cortado_e_acima_dele_e_recusado(tudo):
    amb, app, did, rev, base = _aguardando_revisao(tudo)
    linhas = "\r\n".join(["x" * 99] * 20)                                             # 1.999 para o navegador, 2.018 no envio
    rev.post(f"/demanda/{did}/revisao", {**base, "resultado": "APROVADO", "fundamentacao": linhas + "y"})
    assert amb.na_central(E.RevisaoTecnica)[0].fundamentacao == linhas.replace("\r\n", "\n") + "y"
    rev.post(f"/demanda/{did}/revisao", {"diagnostico": base["diagnostico"], "resultado": "APROVADO", "fundamentacao": "z" * 2001})
    assert "nada foi cortado" in rev.get(f"/demanda/{did}").texto and len(amb.na_central(E.RevisaoTecnica)) == 1


def test_clique_duplo_nao_grava_em_dobro(sistema):
    n = sistema[1]
    did = next(x for x in n.repo.listar(E.Demanda) if x.estado is S.EM_MONITORAMENTO).id
    antes = {t: len(n.repo.listar(t)) for t in (E.Providencia, E.PlanoRecuperacao, E.MarcoMonitoramento)}
    mp, plano = cliente(sistema, "membro"), n.repo.listar(E.PlanoRecuperacao)[0].id
    for caminho, dados in (("providencia", {"tipo": "OUTRA", "descricao": "providência sintética"}),
                           ("plano", {"tipo": "RENOVACAO", "objetivos": "objetivo sintético", "acoes": "a\r\nb"}),
                           ("marco", {"plano": plano, "descricao": "marco sintético", "data_prevista": "2027-05-01"})):
        t = mp.get(f"/demanda/{did}").texto
        envio = re.search(rf'action="/demanda/{did}/{caminho}".*?name="envio" value="([^"]+)"', t, re.S).group(1)
        for _ in range(2):
            mp.post(f"/demanda/{did}/{caminho}", {**dados, "envio": envio})
            assert "O que houve:" not in mp.get(f"/demanda/{did}").texto
        mudado = "descricao" if "descricao" in dados else "objetivos"
        mp.post(f"/demanda/{did}/{caminho}", {**dados, "envio": envio, mudado: "outro conteúdo sintético"})
        assert "já foi enviado com outro conteúdo" in mp.get(f"/demanda/{did}").texto
    assert {t: len(n.repo.listar(t)) for t in antes} == {t: q + 1 for t, q in antes.items()}


def test_acao_longa_do_plano_e_recusada_em_vez_de_cortada(sistema):
    n = sistema[1]
    did = next(x for x in n.repo.listar(E.Demanda) if x.estado is S.EM_MONITORAMENTO).id
    c = cliente(sistema, "coord")
    c.post(f"/demanda/{did}/plano", {"tipo": "RECUPERACAO", "objetivos": "objetivo sintético", "acoes": "k" * 301})
    assert "até 300 letras" in c.get(f"/demanda/{did}").texto and len(n.repo.listar(E.PlanoRecuperacao)) == 1


def test_revisor_ve_o_resultado_calculado_da_penetrometria(sistema):
    n = sistema[1]
    did = next(x for x in n.repo.listar(E.Demanda) if x.estado is S.EM_MONITORAMENTO).id
    t = visivel(cliente(sistema, "revisor").get(f"/demanda/{did}").texto)
    assert "resultado calculado (kPa)" in t and "1400,0" in t and "1500,0" in t and "1600,0" in t
    assert "Nenhum limiar aplicado" in t


def test_foto_substituida_e_vistoria_de_fora_sao_avisadas_a_quem_revisa(tudo):
    import dataclasses
    amb, app, campo = tudo
    did, tec = amb.demanda_id, Cliente(app).entrar("tecnico")
    _coletar_e_sincronizar(tec, amb)
    ev, ponto = amb.na_central(E.Evidencia)[0], amb.na_central(E.PontoAmostral)[0]
    amb.central.registrar_evidencia(amb.a["tecnico"], dataclasses.replace(
        ev, id="7d6a4a53-0000-4000-8000-000000000001", chave_idempotencia="correcao:1", substitui_evidencia_id=ev.id, sha256="",
        tipo_mime="image/jpeg", nome_arquivo_original="foto-corrigida.jpg"), FOTO_SINTETICA)
    outra = dataclasses.replace(amb.central.repo.obter(E.CampanhaVistoria, ponto.campanha_id),
                                id="7d6a4a53-0000-4000-8000-000000000002", objetivo="Segunda vistoria sintética", versao=1)
    amb.central.registrar(amb.a["coord"], outra)
    amb.central.registrar(amb.a["tecnico"], dataclasses.replace(
        ponto, id="7d6a4a53-0000-4000-8000-000000000003", campanha_id=outra.id, codigo="P77", chave_idempotencia="outra:P77"))
    _mover(tec, did, S.AGUARDANDO_SINCRONIZACAO)
    coord = Cliente(app).entrar("coord")
    _mover(coord, did, S.EM_VALIDACAO)
    t = visivel(_calcular(coord, amb, did))
    assert "substituída por outra: não usar" in t and "corrige uma anterior" in t
    assert "Este cálculo não cobre toda a demanda" in t and "Segunda vistoria sintética" in t


def test_correcao_de_correcao_segue_a_mesma_regra_do_relatorio():
    from types import SimpleNamespace as N
    from gaema_sd.relatorio.montagem import evidencias_trocadas
    a, b, c = (N(id=i, substitui_evidencia_id=s) for i, s in (("a", None), ("b", "a"), ("c", "a")))
    assert evidencias_trocadas([a, b, c]) == {"a": "c", "b": "c"}


def test_reenvio_com_ressalva_apagada_nao_e_tido_como_igual(tudo):
    amb, app, did, rev, base = _aguardando_revisao(tudo)
    ok = {**base, "resultado": "APROVADO", "fundamentacao": "Fundamentação sintética completa."}
    rev.post(f"/demanda/{did}/revisao", {**ok, "ressalvas": "ressalva sintética"})
    rev.get(f"/demanda/{did}")
    rev.post(f"/demanda/{did}/revisao", {**ok, "ressalvas": ""})
    assert "já foi enviado com outro conteúdo" in rev.get(f"/demanda/{did}").texto


def test_diagnostico_vencido_e_avisado_a_todos_em_qualquer_situacao(tudo):
    amb, app, did, coord = _ate_conferencia(tudo)
    _calcular(coord, amb, did)
    _mover(coord, did, S.DEVOLVIDA_COMPLEMENTACAO)
    tec = Cliente(app).entrar("tecnico")
    _mover(tec, did, S.EM_CAMPO)
    assert "ele não vale mais" not in Cliente(app).entrar("membro").get(f"/demanda/{did}").texto
    _coletar_e_sincronizar(tec, amb, codigo="P10")
    for quem in ("membro", "revisor", "tecnico"):
        assert "ele não vale mais" in Cliente(app).entrar(quem).get(f"/demanda/{did}").texto, quem


def test_so_o_dono_do_aparelho_e_chamado_e_so_pela_demanda_certa(tudo):
    from gaema_sd.acesso import Ator
    amb, app, campo = tudo
    did, tec = amb.demanda_id, Cliente(app).entrar("tecnico")
    _coletar_e_sincronizar(tec, amb)
    _etapa1(tec, amb, codigo="P12")
    for caminho, dados in (("visto", {"SULCOS": "sim"}), ("ambiente", {}), ("conferir", None), ("salvar", None)):
        tec.post(f"/campo/coleta/{caminho}", dados)
    vistoria = amb.c["CampanhaVistoria"][0].id
    assert campo.por_enviar({vistoria}) == 2 and campo.por_enviar({"vistoria de outra demanda"}) == 0
    assert "Há dados no aparelho" in _mover(tec, did, S.AGUARDANDO_SINCRONIZACAO)
    campo.dispositivo.ator = Ator.de("usuario-sintetico-78", Papel.TECNICO_CAMPO)       # aparelho de outro técnico
    assert "Há dados no aparelho" not in tec.get(f"/demanda/{did}").texto


def test_texto_longo_sem_espaco_nao_impede_o_relatorio_em_pdf(sistema):
    n = sistema[1]
    did = next(x for x in n.repo.listar(E.Demanda) if x.estado is S.EM_MONITORAMENTO).id
    mp, plano = cliente(sistema, "membro"), n.repo.listar(E.PlanoRecuperacao)[0].id
    mp.post(f"/demanda/{did}/providencia", {"tipo": "OUTRA", "descricao": "W" * 2000})
    mp.post(f"/demanda/{did}/marco", {"plano": plano, "descricao": "W" * 300, "indicador": "W" * 300, "data_prevista": "2027-05-01"})
    assert len(n.repo.listar(E.Providencia)) == 2
    _, pdf = n.emitir_relatorio(A["coord"], did, FormatoRelatorio.PDF, motivo_reemissao="reemissão sintética de teste")
    assert pdf.read_bytes().startswith(b"%PDF")
