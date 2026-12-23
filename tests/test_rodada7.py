"""Rodada 7: regressão dos problemas achados na revisão geral do código (DEC-038).

Cada teste falhou no código anterior à correção. Dados sintéticos; aparelho e rede simulados.
"""

import dataclasses
import json
import os
import re
import uuid
from datetime import datetime, timedelta
from pathlib import Path

import pytest

from gaema_sd.acesso import Ator
from gaema_sd.backup import criar_backup, rollback, verificar_backup
from gaema_sd.dominio import entidades as E
from gaema_sd.dominio.enums import (CategoriaEvidencia, CondicaoAcesso, Estado, FormatoRelatorio, Papel, ResultadoRevisao,
                                    TipoPlano, TipoProvidencia)
from gaema_sd.erros import AcessoNegado, ErroGaema, TransicaoInvalida
from gaema_sd.exportacao import painel
from gaema_sd.importacao import chave_geometria
from gaema_sd.nucleo import Nucleo
from gaema_sd.persistencia import Repositorio
from gaema_sd.protocolo.motor import NAO_CLASSIFICADO
from gaema_sd.sinteticos import FOTO_SINTETICA

from .apoio_sincronizacao import Ambiente, acoes, com
from .test_adaptadores import _submissao, _traduzir
from .test_interface import Cliente, cliente, modelo, sistema  # noqa: F401  (fixtures)
from .test_interface_uso import _etapa1, com_campo  # noqa: F401  (fixtures)
from .test_regressao_revisao import levar_ate_revisao
from .test_relatorio import _texto_pdf, emitido, n  # noqa: F401  (fixtures)
from .test_rodada2 import PNG, ate_etapa3, multipart
from .test_rodada3 import A, aberta_com_equipe

RAIZ = Path(__file__).resolve().parents[1]
S = Estado


@pytest.fixture
def amb(tmp_path, atores, cenario):
    return Ambiente(tmp_path, atores, cenario)


def _outra_equipe(central, coord):
    return central.registrar(coord, E.Equipe(nome="Equipe Sintética B", membros=[
        E.MembroEquipe(usuario_id="tecnico-sintetico-b", papel=Papel.TECNICO_CAMPO)], sintetico=True))[0]


TECNICO_B = Ator.de("tecnico-sintetico-b", Papel.TECNICO_CAMPO)


# ================= A. acesso e trilha =================================================================================

def test_1_tecnico_nao_toma_a_vistoria_de_outra_equipe(amb):
    equipe_b = _outra_equipe(amb.central, amb.a["coord"])
    camp = amb.central.repo.obter(E.CampanhaVistoria, amb.c["CampanhaVistoria"][0].id)
    with pytest.raises(AcessoNegado, match="própria equipe"):
        amb.central.atualizar(TECNICO_B, com(camp, equipe_id=equipe_b.id), camp.versao)
    with pytest.raises(AcessoNegado, match="própria equipe"):
        amb.central.atualizar(TECNICO_B, com(camp, objetivo="alterado por quem é de fora"), camp.versao)
    assert amb.central.repo.obter(E.CampanhaVistoria, camp.id) == camp
    assert amb.central.listar(TECNICO_B, E.Demanda) == []


def test_1_vinculo_da_vistoria_nao_muda_mas_o_resto_pode(amb):
    equipe_b = _outra_equipe(amb.central, amb.a["coord"])
    camp = amb.c["CampanhaVistoria"][0]
    for campo, valor in (("equipe_id", equipe_b.id), ("demanda_id", str(uuid.uuid4()))):
        with pytest.raises(ErroGaema, match=campo):
            amb.central.atualizar(amb.a["coord"], com(camp, **{campo: valor}), camp.versao)
    novo, _ = amb.central.atualizar(amb.a["tecnico"], com(camp, nota_acesso="porteira aberta"), camp.versao)
    assert novo.nota_acesso == "porteira aberta"


def test_1_equipe_da_demanda_so_muda_por_definir_equipe(amb):
    equipe_b = _outra_equipe(amb.central, amb.a["coord"])
    d = amb.central.repo.obter(E.Demanda, amb.demanda_id)
    for quem in ("analista", "coord"):
        with pytest.raises(ErroGaema, match="definir_equipe"):
            amb.central.atualizar(amb.a[quem], com(d, equipe_id=equipe_b.id), d.versao)
    assert amb.central.repo.obter(E.Demanda, d.id).equipe_id == d.equipe_id


def test_2_tecnico_nao_le_dado_restrito_de_outra_equipe(n, atores, emitido):
    n.registrar(atores["membro"], E.Providencia(demanda_id=emitido, tipo=TipoProvidencia.RECOMENDACAO,
                                                descricao="providência sintética", decidido_por="",
                                                decidido_em=datetime.now().astimezone()))
    plano, _ = n.registrar(atores["coord"], E.PlanoRecuperacao(demanda_id=emitido, tipo=TipoPlano.RECUPERACAO,
                                                              objetivos="objetivo sintético", acoes=["ação"]))
    n.registrar(atores["coord"], E.MarcoMonitoramento(plano_id=plano.id, descricao="marco", indicador="i",
                                                      data_prevista=datetime(2027, 1, 1).date()))
    tipos = (E.AreaInteresse, E.Providencia, E.Diagnostico, E.RevisaoTecnica, E.PlanoRecuperacao, E.MarcoMonitoramento)
    for cls in tipos:
        gravados = n.repo.listar(cls)
        assert gravados, cls
        assert n.listar(TECNICO_B, cls) == [], cls
        assert len(n.listar(atores["tecnico"], cls)) == len(gravados), cls       # o da equipe continua vendo
        with pytest.raises(AcessoNegado):
            n.ler(TECNICO_B, cls, gravados[0].id)
        assert n.ler(atores["tecnico"], cls, gravados[0].id) and n.ler(atores["coord"], cls, gravados[0].id)


def test_3_texto_livre_nao_vai_para_a_trilha_como_identificador(sistema):
    app, nuc, _ = sistema
    cpf = "-".join([".".join(["111", "222", "333"]), "44"])                      # fictício, montado em execução
    c = cliente(sistema, "coord")
    c.post("/backup/verificar", {"nome": f"meu cpf {cpf} " + "x" * 5000})
    with pytest.raises(ErroGaema, match="nome de backup"):
        nuc.verificar_backup(A["admin"], f"cpf {cpf}")
    nuc.trilha.registrar(A["coord"], "TESTE", "Tipo " + cpf, "id " + cpf + " " + "y" * 5000)
    for ev in nuc.trilha.eventos:
        assert cpf not in ev.entidade_id and cpf not in ev.entidade
        assert len(ev.entidade_id) <= 201 and len(ev.entidade) <= 201
    did = nuc.repo.listar(E.Demanda)[0].id
    assert any(ev.entidade_id == did for ev in nuc.trilha.eventos)               # identificador técnico não muda
    assert nuc.trilha.verificar() > 0


# ================= B. fluxo da demanda ================================================================================

def _aprovar(nuc, atores, diag):
    nuc.registrar(atores["revisor"], E.RevisaoTecnica(
        diagnostico_id=diag.id, revisor_id="", resultado=ResultadoRevisao.APROVADO,
        fundamentacao="Conferidas observações, medições e fotos (sintético)."))


def _novo_ponto(c, codigo, **mud):
    return com(c["PontoAmostral"][0], id=str(uuid.uuid4()), codigo=codigo, chave_idempotencia=f"k-{codigo}", **mud)


@pytest.mark.parametrize("nova_campanha", [False, True])
def test_4_dado_novo_exige_novo_diagnostico_e_nova_revisao(nucleo, atores, cenario, nova_campanha):
    d, diag = levar_ate_revisao(nucleo, atores, cenario)
    _aprovar(nucleo, atores, diag)
    t = nucleo.transitar
    t(atores["revisor"], d, S.DEVOLVIDA_COMPLEMENTACAO, motivo="faltou um ponto (sintético)")
    camp = cenario["CampanhaVistoria"][0]
    if nova_campanha:
        camp, _ = nucleo.registrar(atores["coord"], com(camp, id=str(uuid.uuid4()), objetivo="segunda ida a campo"))
    t(atores["coord"], d, S.PLANEJADA, motivo="nova ida a campo (sintético)")
    t(atores["tecnico"], d, S.EM_CAMPO)
    nucleo.registrar(atores["tecnico"], _novo_ponto(cenario, "P77", campanha_id=camp.id))
    t(atores["tecnico"], d, S.AGUARDANDO_SINCRONIZACAO)
    t(atores["sistema"], d, S.EM_VALIDACAO)
    with pytest.raises(TransicaoInvalida, match="diagnóstico não computado"):
        t(atores["coord"], d, S.AGUARDANDO_REVISAO)
    novo = nucleo.computar_diagnostico(atores["sistema"], d, camp.id)
    t(atores["coord"], d, S.AGUARDANDO_REVISAO)
    with pytest.raises(TransicaoInvalida, match="revisão técnica não aprovada"):
        t(atores["revisor"], d, S.DIAGNOSTICO_EMITIDO)
    _aprovar(nucleo, atores, novo)
    assert t(atores["revisor"], d, S.DIAGNOSTICO_EMITIDO).estado is S.DIAGNOSTICO_EMITIDO


def test_5_missao_baixada_pode_ser_registrada_depois_de_planejada(sistema):
    app, nuc, _ = sistema
    did = aberta_com_equipe(sistema)
    nuc.transitar(A["coord"], did, S.ATRIBUIDA)
    c = cliente(sistema, "coord")
    c.get(f"/demanda/{did}")
    c.post(f"/demanda/{did}/vistoria", {
        "data_planejada": (datetime.now().date() + timedelta(days=1)).isoformat(), "objetivo": "vistoria sintética",
        "protocolo": nuc.repo.listar(E.VersaoProtocolo)[0].id, "missao_baixada": "nao"})
    nuc.transitar(A["coord"], did, S.PLANEJADA)
    camp = next(x for x in nuc.repo.listar(E.CampanhaVistoria) if x.demanda_id == did)
    membro = cliente(sistema, "membro").get(f"/demanda/{did}").texto
    assert 'disabled aria-describedby="razao-missao-1"' in membro                 # sem permissão: botão com o motivo
    tec = cliente(sistema, "tecnico")
    assert "Registrar missão baixada" in tec.get(f"/demanda/{did}").texto
    tec.post(f"/demanda/{did}/missao", {"vistoria": camp.id})
    assert "Missão baixada registrada" in tec.get(f"/demanda/{did}").texto
    assert nuc.repo.obter(E.CampanhaVistoria, camp.id).pacote_offline
    assert nuc.transitar(A["tecnico"], did, S.EM_CAMPO).estado is S.EM_CAMPO
    tec.post(f"/demanda/{did}/missao", {"vistoria": camp.id})
    assert "já está registrada" in tec.get(f"/demanda/{did}").texto


# ================= C. coleta e aparelho ===============================================================================

def _ate_conferencia(c, amb, **etapa1):
    _etapa1(c, amb, **etapa1)
    c.post("/campo/coleta/visto", {"PLANTAS_INVASORAS": "sim"})
    c.post("/campo/coleta/ambiente", {})
    c.post("/campo/coleta/conferir")


def test_6_falha_no_meio_nao_deixa_ponto_pela_metade(com_campo, monkeypatch):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    _etapa1(c, amb)
    c.post("/campo/coleta/visto", {"PLANTAS_INVASORAS": "sim"})
    corpo, ct = multipart({"csrf": c.csrf, "categoria": "FOTO_SOLO"}, {"foto": ("p.png", "image/png", PNG)})
    c.pedir("POST", "/campo/coleta/foto", corpo=corpo, tipo=ct)
    c.post("/campo/coleta/ambiente", {})
    c.post("/campo/coleta/conferir")
    original = campo.dispositivo.fila.enfileirar
    chamadas = []

    def falha_no_terceiro(item):
        chamadas.append(item.tipo)
        if len(chamadas) == 3:
            raise ErroGaema("falha simulada de gravação")
        return original(item)
    monkeypatch.setattr(campo.dispositivo.fila, "enfileirar", falha_no_terceiro)
    c.post("/campo/coleta/salvar")
    repo = campo.dispositivo.nucleo.repo
    assert repo.listar(E.PontoAmostral) == [] and campo.status()["pendentes"] == 0
    assert not list((campo.pasta / "evidencias").glob("*")), "arquivo de foto sem registro"
    assert campo.rascunho() is not None
    monkeypatch.undo()
    c.post("/campo/coleta/salvar")
    assert "salvo no aparelho" in c.get("/campo").texto and len(repo.listar(E.Observacao)) == 1
    assert len(repo.listar(E.Evidencia)) == 1


def test_6_quem_nao_e_dono_do_aparelho_nao_coleta_nele(com_campo):
    amb, app, campo = com_campo
    app.usuarios["outro"] = Ator.de("usuario-sintetico-88", Papel.TECNICO_CAMPO)
    dono = Cliente(app).entrar("tecnico")
    _ate_conferencia(dono, amb)
    outro = Cliente(app).entrar("outro")
    assert outro.get("/campo/coleta").status == 303
    outro.post("/campo/coleta/salvar")
    outro.post("/campo/sincronizar")
    assert "outro técnico" in outro.get("/campo").texto
    assert campo.dispositivo.nucleo.repo.listar(E.PontoAmostral) == []
    dono.post("/campo/coleta/salvar")
    assert "salvo no aparelho" in dono.get("/campo").texto


@pytest.mark.parametrize("operacao", ["coletar", "corrigir"])
def test_7_queda_entre_gravar_e_enfileirar_nao_perde_o_envio(amb, monkeypatch, operacao):
    obs = amb.c["Observacao"][0]
    amb.disp.coletar(amb.c["PontoAmostral"][0])
    gravada = amb.disp.coletar(obs) if operacao == "corrigir" else None

    def queda(item):
        raise RuntimeError("processo morto (simulado)")
    monkeypatch.setattr(amb.disp.fila, "enfileirar", queda)
    with pytest.raises(RuntimeError):
        if operacao == "corrigir":
            amb.disp.corrigir(com(gravada, valor_bruto="77"), gravada.versao)
        else:
            amb.disp.coletar(obs)
    monkeypatch.undo()
    locais = amb.repo_disp.listar(E.Observacao)
    if operacao == "corrigir":
        assert [(o.versao, o.valor_bruto) for o in locais] == [(gravada.versao, gravada.valor_bruto)]
    else:
        assert locais == []


def test_8_altura_invalida_nao_e_salva_mesmo_voltando_pelo_navegador(com_campo):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    _ate_conferencia(c, amb)
    c.pedir("GET", "/campo/coleta", cabecalhos={"QUERY_STRING": "etapa=3"})
    c.post("/campo/coleta/ambiente", {"altura": "-5", "altura_unidade": "cm"})
    c.pedir("GET", "/campo/coleta", cabecalhos={"QUERY_STRING": "etapa=4"})
    c.post("/campo/coleta/conferir")
    c.post("/campo/coleta/salvar")
    t = c.get("/campo/coleta").texto
    assert "altura do pasto não pode ser negativa" in t and "Etapa 3 de 5" in t
    assert campo.dispositivo.nucleo.repo.listar(E.PontoAmostral) == []


def test_8_vistoria_fora_da_lista_nao_e_salva(com_campo):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    _ate_conferencia(c, amb)
    c.pedir("GET", "/campo/coleta", cabecalhos={"QUERY_STRING": "etapa=1"})
    _etapa1(c, amb, missao=str(uuid.uuid4()))
    c.post("/campo/coleta/conferir")
    c.post("/campo/coleta/salvar")
    t = c.get("/campo/coleta").texto
    assert "escolha uma vistoria da lista" in t and "Etapa 1 de 5" in t
    assert campo.dispositivo.nucleo.repo.listar(E.PontoAmostral) == []


AMBIENTE = {"altura": "35", "altura_unidade": "cm", "solo": "Latossolo (sintético)", "solo_fonte": "mapa X",
            "geologia": "Formação B", "geologia_fonte": "", "chuva": "sim", "chuva_nota": "garoa"}


def _etapa3(c, rota, foto=("p.png", "image/png", PNG), **campos):
    corpo, ct = multipart({"csrf": c.csrf, **AMBIENTE, "categoria": "FOTO_SOLO", **campos}, {"foto": foto})
    return c.pedir("POST", rota, corpo=corpo, tipo=ct)


def test_9_anexar_ou_retirar_foto_guarda_o_que_foi_digitado(com_campo):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    ate_etapa3(c, amb)
    assert _etapa3(c, "/campo/coleta/foto").status == 303
    t = c.get("/campo/coleta").texto
    assert "Foto 1 anexada" in t and 'value="35"' in t and 'value="Latossolo (sintético)"' in t
    assert re.search(r'name="chuva" value="sim" checked', t)
    sha = campo.rascunho()["fotos"][0]["sha256"]
    assert _etapa3(c, "/campo/coleta/foto/remover", foto=("", "application/octet-stream", b""), solo="Argissolo",
                   sha256=sha).status == 303
    r = campo.rascunho()
    assert r["fotos"] == [] and r["ambiente"]["solo"] == "Argissolo" and r["ambiente"]["altura"] == "35"


def test_9_seguir_com_foto_escolhida_tambem_anexa(com_campo):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    ate_etapa3(c, amb)
    _etapa3(c, "/campo/coleta/ambiente")
    r = campo.rascunho()
    assert len(r["fotos"]) == 1 and r["etapa"] == 4 and r["ambiente"]["altura"] == "35"
    c.pedir("GET", "/campo/coleta", cabecalhos={"QUERY_STRING": "etapa=3"})
    _etapa3(c, "/campo/coleta/ambiente", foto=("p.png", "image/png", b"nao sou foto"))
    assert campo.rascunho()["etapa"] == 3 and "A foto não foi aceita" in c.get("/campo/coleta").texto


def test_9_etapa_3_e_um_formulario_so(com_campo):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    ate_etapa3(c, amb)
    t = c.get("/campo/coleta").texto
    form = re.search(r'<form method="post" action="/campo/coleta/ambiente".*?</form>', t, re.S).group(0)
    assert 'enctype="multipart/form-data"' in form and 'name="altura"' in form and 'name="foto"' in form
    assert 'formaction="/campo/coleta/foto"' in form
    assert re.search(r'<button type="submit"[^>]*>', form).group(0) == '<button type="submit" hidden>'  # Enter = seguir


def test_10_fuso_do_tocantins_no_codespace_e_no_script_e_dito_na_tela(com_campo):
    amb, app, campo = com_campo
    dev = json.loads((RAIZ / ".devcontainer" / "devcontainer.json").read_text(encoding="utf-8"))
    assert dev["containerEnv"]["TZ"] == "America/Araguaina"
    script = (RAIZ / "scripts" / "interface.sh").read_text(encoding="utf-8")
    assert "America/Araguaina" in script and "export TZ" in script
    t = Cliente(app).entrar("tecnico").get("/campo/coleta").texto
    desvio = datetime.now().astimezone().strftime("%z")
    assert f"UTC{desvio[:3]}:{desvio[3:]}" in t


def test_11_mesmo_codigo_de_ponto_em_outra_vistoria_e_aceito(amb):
    camp2, _ = amb.central.registrar(amb.a["coord"], com(amb.c["CampanhaVistoria"][0], id=str(uuid.uuid4()),
                                                         objetivo="segunda vistoria sintética"))
    for camp in (amb.c["CampanhaVistoria"][0].id, camp2.id):
        for item in _traduzir(_submissao(campanha_id=camp)):
            amb.central.receber_sincronizacao(amb.a["tecnico"], item)
    pontos = amb.na_central(E.PontoAmostral)
    assert len(pontos) == 2 and {p.campanha_id for p in pontos} == {amb.c["CampanhaVistoria"][0].id, camp2.id}
    assert len({p.chave_idempotencia for p in pontos}) == 2


def _com_conflito(amb):
    amb.disp.coletar(amb.c["PontoAmostral"][0])
    obs = amb.disp.coletar(amb.c["Observacao"][0])
    amb.sinc.executar()
    na_central = amb.na_central(E.Observacao)[0]
    amb.central.atualizar(amb.a["tecnico"], com(na_central, nota="mudou na central"), na_central.versao)
    amb.disp.corrigir(com(obs, nota="mudou no aparelho"), obs.versao)
    amb.sinc.executar()
    assert amb.disp.fila.contagem()["CONFLITO"] == 1


def test_12_erro_de_acesso_na_consulta_de_decisoes_pausa_a_rodada(amb):
    _com_conflito(amb)
    amb.canal.ator = dataclasses.replace(amb.a["tecnico"], ativo=False)
    amb.disp.coletar(_novo_ponto(amb.c, "P50"))
    r = amb.sinc.rodada()
    assert r.reconciliacao.interrompido and "AcessoNegado" in r.reconciliacao.motivo_interrupcao
    assert r.envio.interrompido and r.envio.pendentes_restantes == 1 and r.envio.rejeitados == 0


def test_12_consulta_de_decisoes_vai_em_lotes(amb, monkeypatch):
    _com_conflito(amb)
    aberto = amb.disp.fila.conflitos_sem_decisao()[0]
    monkeypatch.setattr(amb.disp.fila, "conflitos_sem_decisao",
                        lambda: [dict(aberto, hash_dados=f"{i:064d}") for i in range(1201)])
    tamanhos = []
    original = amb.canal.consultar_decisoes
    monkeypatch.setattr(amb.canal, "consultar_decisoes", lambda q: (tamanhos.append(len(q)), original(q))[1])
    assert not amb.sinc.reconciliar().interrompido
    assert tamanhos == [500, 500, 201]


# ================= D. relatório e exportação ==========================================================================

def _plano(t):
    return " ".join(t.split())


def test_13_pdf_traz_as_mesmas_informacoes_do_html(n, atores, cenario):
    c = dict(cenario)
    c["CampanhaVistoria"] = [com(cenario["CampanhaVistoria"][0], condicao_acesso=CondicaoAcesso.ACESSO_PARCIAL,
                                 nota_acesso="porteira trancada no setor norte")]
    c["AreaInteresse"] = [com(cenario["AreaInteresse"][0], cruzamentos=[E.CruzamentoTerritorial(
        fonte_id=cenario["FonteDado"][0].id, camada="CAMADA-SINT", identificador_externo="EXT-77",
        sobreposicao_percentual=41.5, observacao="indício sintético")])]
    c["FonteDado"] = [com(cenario["FonteDado"][0], resolucao_m=12.5)]
    did, diag = levar_ate_revisao(n, atores, c)
    _aprovar(n, atores, diag)
    n.transitar(atores["revisor"], did, S.DIAGNOSTICO_EMITIDO)
    n.registrar(atores["coord"], E.PlanoRecuperacao(demanda_id=did, tipo=TipoPlano.RECUPERACAO, objetivos="objetivo",
                                                    acoes=["ação"], prazo_meses=17))
    html = n.emitir_relatorio(atores["coord"], did, FormatoRelatorio.HTML)[1].read_text(encoding="utf-8")
    pdf = _plano(_texto_pdf(n.emitir_relatorio(atores["coord"], did, FormatoRelatorio.PDF)[1]))
    sinal = cenario["AreaCandidata"][0].sinais[0].nome
    for trecho in ("porteira trancada no setor norte", "CAMADA-SINT", "EXT-77", "41.5", "12.5", sinal, "prazo: 17 meses",
                   atores["tecnico"].id):
        assert trecho in html, trecho
        assert trecho in pdf, trecho
    assert pdf.count(atores["tecnico"].id) >= 2                                   # equipe e quem registrou a evidência


def test_14_relatorio_diz_qual_evidencia_foi_substituida(n, atores, cenario):
    antiga = cenario["Evidencia"][0]
    foto2 = FOTO_SINTETICA + b"2"
    original = n.registrar_evidencia

    def com_correcao(ator, ev, conteudo):
        r = original(ator, ev, conteudo)
        original(ator, com(ev, id=str(uuid.uuid4()), sha256="", tamanho_bytes=0, chave_idempotencia="corrige-1",
                           nome_arquivo_original="corrigida.jpg", categoria=CategoriaEvidencia.OUTRA,
                           substitui_evidencia_id=antiga.id), foto2)
        return r
    n.registrar_evidencia = com_correcao
    did, diag = levar_ate_revisao(n, atores, cenario)
    del n.registrar_evidencia
    _aprovar(n, atores, diag)
    n.transitar(atores["revisor"], did, S.DIAGNOSTICO_EMITIDO)
    html = n.emitir_relatorio(atores["coord"], did, FormatoRelatorio.HTML)[1].read_text(encoding="utf-8")
    pdf = _plano(_texto_pdf(n.emitir_relatorio(atores["coord"], did, FormatoRelatorio.PDF)[1]))
    for t in (_plano(re.sub(r"<[^>]+>", " ", html)), pdf):
        assert "SUBSTITUÍDA por" in t and "Corrige" in t, t[-3000:]


def test_15_ponto_nao_classificado_nao_apaga_as_categorias_da_exportacao():
    texto = f"CAT-B: 1 ponto(s); {NAO_CLASSIFICADO}: 1 ponto(s)"
    assert painel._so_se_padrao(texto, painel._CATEGORIAS.fullmatch) == texto
    assert painel._so_se_padrao(f"{NAO_CLASSIFICADO}: 3 ponto(s)", painel._CATEGORIAS.fullmatch) != painel.NAO_EXPORTADO
    for livre in ("João da Silva: 1 ponto(s)", f"{NAO_CLASSIFICADO} (nome): 1 ponto(s)"):
        assert painel._so_se_padrao(livre, painel._CATEGORIAS.fullmatch) == painel.NAO_EXPORTADO


# ================= E. importação e backup =============================================================================

def _anel(n_vertices, lon=-48.2, lat=-10.2, raio=0.01):
    import math
    pts = [(lon + raio * math.cos(2 * math.pi * i / n_vertices), lat + raio * math.sin(2 * math.pi * i / n_vertices))
           for i in range(n_vertices)]
    return pts + pts[:1]


def _csv(wkt, origem="planilha sintética"):
    return f'geometria_wkt,data_deteccao,origem_declarada,incerteza,fonte\n"{wkt}",2026-08-01,{origem},,F\n'


def _wkt(anel):
    return "POLYGON ((" + ", ".join(f"{x!r} {y!r}" for x, y in anel) + "))"


def test_16_csv_aceita_contorno_com_muitos_vertices(sistema):
    app, nuc, _ = sistema
    wkt = _wkt(_anel(40))
    assert len(wkt) > 300
    r = nuc.importar_candidatas(A["analista"], _csv(wkt), "csv")
    assert len(r["gravados"]) == 1, [i.problemas for i in r["itens"]]
    assert chave_geometria(r["gravados"][0].geometria_wkt) == chave_geometria(wkt)
    longo = nuc.importar_candidatas(A["analista"], _csv(_wkt(_anel(900))), "csv")
    assert longo["gravados"] == [] and longo["itens"][0].problemas[0].codigo == "GEOM_AUSENTE"


def _geojson(geom=None, **props):
    p = {"data_deteccao": "2026-08-01", "origem_declarada": "x", **props}
    g = geom or {"type": "Polygon", "coordinates": [[list(v) for v in _anel(5)]]}
    return json.dumps({"type": "FeatureCollection", "features": [{"type": "Feature", "properties": p, "geometry": g}]})


@pytest.mark.parametrize("texto,formato", [
    (_csv("x" * 140_000), "csv"),
    ('{"type": "FeatureCollection", "features": ' + "[" * 100_000 + "]" * 100_000 + "}", "geojson"),
], ids=["celula-enorme", "niveis-demais"])
def test_17_arquivo_invalido_e_recusado_com_explicacao_e_auditoria(sistema, texto, formato):
    app, nuc, _ = sistema
    with pytest.raises(ErroGaema, match="importação recusada"):
        nuc.importar_candidatas(A["analista"], texto, formato)
    assert nuc.trilha.eventos[-1].acao == "IMPORTACAO_RECUSADA"


@pytest.mark.parametrize("texto", [
    _geojson(origem_declarada="origem \ud800"), _geojson(fonte="\udfff"),
    _geojson({"type": "Polygon", "coordinates": [[[10 ** 400, 0], [1, 1], [1, 0], [10 ** 400, 0]]]}),
], ids=["origem", "fonte", "numero-enorme"])
def test_17_item_que_nao_pode_ser_gravado_e_recusado_sozinho(sistema, texto):
    app, nuc, _ = sistema
    dados = json.loads(texto)
    dados["features"].append(json.loads(_geojson())["features"][0])
    r = nuc.importar_candidatas(A["analista"], json.dumps(dados), "geojson")
    assert [i.aceito for i in r["itens"]] == [False, True] and len(r["gravados"]) == 1


def test_18_area_registrada_pela_tela_e_reconhecida_na_importacao(sistema):
    app, nuc, _ = sistema
    from .test_rodada3 import criar_pela_tela
    c = cliente(sistema, "analista")
    did = criar_pela_tela(c).cab["location"][0].rsplit("/", 1)[-1]
    cand = nuc.repo.obter(E.AreaCandidata, nuc.repo.obter(E.Demanda, did).area_candidata_id)
    assert cand.chave_deduplicacao == chave_geometria(cand.geometria_wkt)
    r = nuc.importar_candidatas(A["analista"], _csv(cand.geometria_wkt), "csv")
    assert r["gravados"] == [] and r["itens"][0].problemas[-1].codigo == "DUPLICADA_NO_BANCO"


def test_18_registro_antigo_sem_chave_tambem_conta(sistema):
    app, nuc, _ = sistema
    velha = nuc.repo.listar(E.AreaCandidata)[0]
    nuc.repo.atualizar(com(velha, chave_deduplicacao=""), velha.versao)            # como nas versões anteriores
    r = nuc.importar_candidatas(A["analista"], _csv(velha.geometria_wkt), "csv")
    assert r["gravados"] == []


def test_19_rollback_com_backup_criado_pela_interface(sistema):
    app, nuc, pasta = sistema
    nome = nuc.criar_backup(A["admin"])["nome"]
    banco = pasta / "gaema-demo.db"
    antes = len(nuc.repo.listar(E.Demanda))
    from .test_rodada3 import criar_pela_tela
    criar_pela_tela(cliente(sistema, "analista"))
    nuc.repo.fechar()
    guarda = rollback(pasta / "backups" / nome, banco, pasta)
    repo = Repositorio(str(banco))
    try:
        assert len(repo.listar(E.Demanda)) == antes
        assert (guarda / "saida" / "backups" / nome / "manifesto.json").is_file()   # nada se perde: o backup fica guardado
    finally:
        repo.fechar()
        nuc.repo.con = Repositorio(":memory:").con                                 # a fixture fecha de novo


def test_20_backup_danificado_vira_problema_na_lista(sistema, tmp_path):
    app, nuc, pasta = sistema
    destino = tmp_path / "bk"
    criar_backup(nuc.repo, pasta, destino)
    bruto = (destino / "manifesto.json").read_bytes()
    (destino / "manifesto.json").write_bytes(bruto[:50] + b"\xff" + bruto[51:])
    assert verificar_backup(destino) == ["manifesto ilegível"]
    (destino / "manifesto.json").write_bytes(bruto)
    import hashlib
    import sqlite3
    con = sqlite3.connect(destino / "gaema.db" if (destino / "gaema.db").exists() else next(destino.glob("*.db")))
    con.execute("DROP TRIGGER IF EXISTS auditoria_sem_alteracao")
    for (nome,) in con.execute("SELECT name FROM sqlite_master WHERE type='trigger'").fetchall():
        con.execute(f"DROP TRIGGER {nome}")
    dados = json.loads(con.execute("SELECT dados FROM auditoria ORDER BY sequencia LIMIT 1").fetchone()[0])
    dados.pop("ator_id")
    con.execute("UPDATE auditoria SET dados=? WHERE sequencia=1", (json.dumps(dados),))
    con.commit()
    con.close()
    arq_db = next(destino.glob("*.db"))
    m = json.loads(bruto)
    m["arquivos"][arq_db.name]["sha256"] = hashlib.sha256(arq_db.read_bytes()).hexdigest()
    texto = json.dumps(m, ensure_ascii=False, sort_keys=True, indent=2)
    (destino / "manifesto.json").write_text(texto, encoding="utf-8")
    (destino / "manifesto.sha256").write_text(hashlib.sha256(texto.encode()).hexdigest(), encoding="utf-8")
    problemas = verificar_backup(destino)
    assert problemas and any("inválido" in p for p in problemas)


# ================= F. desempenho ======================================================================================

def _contar_leituras(nuc, monkeypatch, acao):
    lidos = {"tabelas": 0, "registros": 0}
    original = Repositorio.listar

    def contar(self, cls):
        r = original(self, cls)
        lidos["tabelas"] += 1
        lidos["registros"] += len(r)
        return r
    monkeypatch.setattr(Repositorio, "listar", contar)
    try:
        acao()
    finally:
        monkeypatch.undo()
    return lidos


@pytest.mark.parametrize("quem", ["coord", "tecnico"])
def test_21_inicio_le_cada_tabela_um_numero_fixo_de_vezes(sistema, monkeypatch, quem):
    app, nuc, _ = sistema
    c = cliente(sistema, quem)
    antes = _contar_leituras(nuc, monkeypatch, lambda: c.get("/painel"))
    equipe = nuc.repo.listar(E.Equipe)[0].id
    for i in range(12):
        nuc.registrar(A["coord"], E.Demanda(titulo=f"Demanda sintética {i}", equipe_id=equipe, sintetico=True))
    depois = _contar_leituras(nuc, monkeypatch, lambda: c.get("/painel"))
    assert depois["tabelas"] == antes["tabelas"]                                   # não cresce com as demandas
    assert "Demanda sintética 11" in c.get("/painel").texto


def test_21_resumos_em_lote_iguais_aos_individuais(sistema):
    app, nuc, _ = sistema
    for quem in ("coord", "tecnico", "auditor"):
        pares = nuc.resumos_demandas(A[quem])
        assert [d.id for d, _ in pares] == [d.id for d in nuc.listar(A[quem], E.Demanda)]
        assert all(r == nuc.resumo_demanda(A[quem], d.id) for d, r in pares)
    with pytest.raises(AcessoNegado):
        nuc.resumos_demandas(A["admin"])


# ================= segunda passada da revisão: regressões das próprias correções ======================================

def test_b1_tecnico_da_equipe_da_vistoria_continua_podendo_atualiza_la(amb):
    """A demanda pode ter mudado de equipe (reabertura): quem é da equipe da vistoria registra acesso e missão."""
    equipe_b = _outra_equipe(amb.central, amb.a["coord"])
    camp, _ = amb.central.registrar(amb.a["coord"], com(amb.c["CampanhaVistoria"][0], id=str(uuid.uuid4()),
                                                        equipe_id=equipe_b.id, objetivo="vistoria da equipe B"))
    novo, _ = amb.central.atualizar(TECNICO_B, com(camp, nota_acesso="porteira trancada"), camp.versao)
    assert novo.nota_acesso == "porteira trancada"
    fora = Ator.de("usuario-sintetico-77", Papel.TECNICO_CAMPO)
    with pytest.raises(AcessoNegado):
        amb.central.atualizar(fora, com(novo, nota_acesso="x"), novo.versao)


def _ate_validacao_com_duas_vistorias(nucleo, atores, c):
    d, diag = levar_ate_revisao(nucleo, atores, c)
    t = nucleo.transitar
    t(atores["revisor"], d, S.DEVOLVIDA_COMPLEMENTACAO, motivo="faltou um ponto (sintético)")
    camp1 = c["CampanhaVistoria"][0]
    camp2, _ = nucleo.registrar(atores["coord"], com(camp1, id=str(uuid.uuid4()), objetivo="segunda ida a campo"))
    t(atores["coord"], d, S.PLANEJADA, motivo="nova ida a campo (sintético)")
    t(atores["tecnico"], d, S.EM_CAMPO)
    nucleo.registrar(atores["tecnico"], _novo_ponto(c, "P77", campanha_id=camp2.id))
    nucleo.registrar(atores["tecnico"], _novo_ponto(c, "P04"))                     # atrasado, da primeira vistoria
    t(atores["tecnico"], d, S.AGUARDANDO_SINCRONIZACAO)
    t(atores["sistema"], d, S.EM_VALIDACAO)
    return d, camp2


def test_b2_diagnostico_recem_computado_vale_mesmo_com_ponto_atrasado_de_outra_vistoria(nucleo, atores, cenario):
    d, camp2 = _ate_validacao_com_duas_vistorias(nucleo, atores, cenario)
    nucleo.computar_diagnostico(atores["sistema"], d, camp2.id)
    assert nucleo.transitar(atores["coord"], d, S.AGUARDANDO_REVISAO).estado is S.AGUARDANDO_REVISAO


def test_b3_reenvio_de_submissao_recebida_com_a_chave_antiga_nao_vira_conflito(amb):
    from gaema_sd.sincronizacao import ResultadoSincronizacao
    from gaema_sd.sincronizacao.item import ItemSincronizacao
    itens = _traduzir(_submissao())
    camp = _submissao()["campanha_id"]
    for i in itens:
        dados = dict(i.dados, chave_idempotencia=i.dados["chave_idempotencia"].replace(f"{camp}:", ""))
        from gaema_sd.dominio.serializacao import de_dict
        antigo = de_dict(E.POR_NOME[i.tipo], dados)
        amb.central.receber_sincronizacao(amb.a["tecnico"], ItemSincronizacao.de_registro(antigo, "CRIAR"))
    r = {amb.central.receber_sincronizacao(amb.a["tecnico"], i) for i in itens}
    assert r == {ResultadoSincronizacao.REENVIO_IDEMPOTENTE} and len(amb.na_central(E.PontoAmostral)) == 1


def test_b4_foto_grande_demais_e_recusada_sem_perder_o_ambiente(com_campo, monkeypatch):
    from gaema_sd.config import parametro
    from gaema_sd.interface import app as mod
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    ate_etapa3(c, amb)
    monkeypatch.setattr(mod, "parametro", lambda k: 100 if k == "interface_foto_maximo_bytes" else parametro(k))
    assert _etapa3(c, "/campo/coleta/ambiente", foto=("g.png", "image/png", PNG + b"x" * 500)).status == 303
    r = campo.rascunho()
    assert r["ambiente"]["solo"] == AMBIENTE["solo"] and r["fotos"] == [] and r["etapa"] == 3
    assert "grande demais" in c.get("/campo/coleta").texto


def test_b5_atributo_hidden_esconde_de_verdade(sistema):
    css = cliente(sistema, "coord").get("/painel").texto
    assert "[hidden] { display:none !important; }" in css


def test_b6_foto_recusada_leva_a_etapa_3_e_nao_a_seguinte(com_campo):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    _ate_conferencia(c, amb)                                                     # rascunho está na etapa 5
    _etapa3(c, "/campo/coleta/ambiente", foto=("p.png", "image/png", b"nao sou foto"))
    assert campo.rascunho()["etapa"] == 3
    assert "Etapa 3 de 5" in c.get("/campo/coleta").texto


def test_b7_ponto_pronto_e_salvo_no_aparelho_mesmo_se_a_demanda_saiu_da_coleta(com_campo):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    _ate_conferencia(c, amb)
    amb.central.transitar(amb.a["coord"], amb.demanda_id, S.CANCELADA_JUSTIFICADA, motivo="cancelada em teste sintético")
    c.post("/campo/coleta/salvar")
    assert "salvo no aparelho" in c.get("/campo").texto and campo.status()["pendentes"] == 2


def test_b8_mudar_parametro_do_gps_nao_invalida_revisao_em_andamento(nucleo, atores, cenario, monkeypatch):
    from gaema_sd import config
    d, diag = levar_ate_revisao(nucleo, atores, cenario)
    _aprovar(nucleo, atores, diag)
    antigo = config.parametro
    monkeypatch.setattr(config, "parametro", lambda k, *a: 15.0 if k == "gps_precisao_maxima_m" else antigo(k, *a))
    assert nucleo.transitar(atores["revisor"], d, S.DIAGNOSTICO_EMITIDO).estado is S.DIAGNOSTICO_EMITIDO


@pytest.mark.parametrize("ids", [("f", "1"), ("1", "f")])
def test_b9_com_duas_correcoes_vale_a_mais_recente(n, atores, cenario, ids):
    antiga, original = cenario["Evidencia"][0], n.registrar_evidencia

    def com_correcoes(ator, ev, conteudo):
        r = original(ator, ev, conteudo)
        for i, (nome, letra) in enumerate(zip(("primeira.jpg", "segunda.jpg"), ids)):
            original(ator, com(ev, id=f"{letra * 8}-0000-4000-8000-00000000000{i}", sha256="", tamanho_bytes=0,
                               chave_idempotencia=f"corrige-{i}", nome_arquivo_original=nome,
                               substitui_evidencia_id=antiga.id), FOTO_SINTETICA + bytes([i]))
        return r
    n.registrar_evidencia = com_correcoes
    did, diag = levar_ate_revisao(n, atores, cenario)
    del n.registrar_evidencia
    _aprovar(n, atores, diag)
    n.transitar(atores["revisor"], did, S.DIAGNOSTICO_EMITIDO)
    html = n.emitir_relatorio(atores["coord"], did, FormatoRelatorio.HTML)[1].read_text(encoding="utf-8")
    assert re.findall(r"SUBSTITUÍDA por (\w+\.jpg)", html).count("segunda.jpg") == 2     # a original e a primeira correção
    assert "SUBSTITUÍDA por primeira.jpg" not in html


def test_excecao_do_pip_audit_e_unica_e_o_projeto_nao_usa_o_recurso_afetado():
    """R-46: a exceção do CI só vale enquanto ninguém usa ImageMath nem abre imagem direto com o pillow."""
    ci = (RAIZ / ".github" / "workflows" / "testes.yml").read_text(encoding="utf-8")
    assert re.findall(r"--ignore-vuln (\S+)", ci) == ["CVE-2026-137940"]
    for arq in (RAIZ / "src").rglob("*.py"):
        assert not re.search(r"^\s*(?:from|import)\s+PIL\b|ImageMath", arq.read_text(encoding="utf-8"), re.M), arq
