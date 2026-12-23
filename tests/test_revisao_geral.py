"""Regressões da revisão geral de `src/gaema_sd`: cada teste reproduz um defeito encontrado. Dados sintéticos."""

import dataclasses
import math

import pytest

from gaema_sd.acesso import Ator
from gaema_sd.backup.backup import criar_backup, rollback, verificar_backup
from gaema_sd.dominio import entidades as E
from gaema_sd.dominio.enums import Estado, Papel, ResultadoRevisao, TipoProvidencia
from gaema_sd.erros import AcessoNegado, ErroGaema, TransicaoInvalida
from gaema_sd.importacao.candidatas import ler_candidatas
from gaema_sd.nucleo import Nucleo
from gaema_sd.persistencia import Repositorio
from gaema_sd.sinteticos import POLIGONO

from .apoio_sincronizacao import Ambiente, com
from .test_adaptadores import _submissao, _traduzir
from .test_regressao_fase6 import mundo, novo_id  # noqa: F401  (fixture)

S = Estado


# ---- importação -------------------------------------------------------------------------------------------------------

def test_csv_aceita_poligono_com_muitos_vertices():
    pts = [(-48.5 + 0.01 * math.cos(i * math.pi / 10), -10.5 + 0.01 * math.sin(i * math.pi / 10)) for i in range(20)]
    wkt = "POLYGON ((" + ", ".join(f"{x} {y}" for x, y in [*pts, pts[0]]) + "))"
    assert len(wkt) > 300
    item, = ler_candidatas(f'geometria_wkt,data_deteccao,origem_declarada\n"{wkt}",2026-01-01,camada sintética\n', "csv")
    assert item.aceito and item.geometria_wkt == wkt


def test_importacao_reconhece_area_ja_registrada_a_mao(tmp_path, atores, cenario):
    n = Ambiente(tmp_path, atores, cenario).central      # a área do cenário não tem a chave geométrica da importação
    texto = f'geometria_wkt,data_deteccao,origem_declarada\n"{POLIGONO}",2026-01-01,camada sintética\n'
    r = n.importar_candidatas(atores["analista"], texto, "csv")
    assert not r["gravados"] and [p.codigo for p in r["itens"][0].problemas] == ["DUPLICADA_NO_BANCO"]


# ---- diagnóstico desatualizado ----------------------------------------------------------------------------------------

def _ate_validacao(m):
    m.ce.transitar(m.tec_b, m.dem_b.id, S.AGUARDANDO_SINCRONIZACAO)
    m.ce.transitar(m.a["sistema"], m.dem_b.id, S.EM_VALIDACAO)


def _diagnosticada_e_devolvida(m):
    _ate_validacao(m)
    d = m.ce.computar_diagnostico(m.a["coord"], m.dem_b.id, m.camp_b.id)
    m.ce.transitar(m.a["coord"], m.dem_b.id, S.AGUARDANDO_REVISAO)
    m.ce.registrar(m.a["revisor"], E.RevisaoTecnica(diagnostico_id=d.id, revisor_id="", resultado=ResultadoRevisao.APROVADO,
                                                    fundamentacao="Conferência sintética dos registros de campo."))
    m.ce.transitar(m.a["revisor"], m.dem_b.id, S.DEVOLVIDA_COMPLEMENTACAO, motivo="Falta conferir uma observação.")
    return d


def test_dado_corrigido_depois_do_diagnostico_exige_novo_diagnostico(mundo):  # noqa: F811
    m = mundo
    _diagnosticada_e_devolvida(m)
    m.ce.transitar(m.tec_b, m.dem_b.id, S.EM_CAMPO, motivo="Complementação em campo (sintético).")
    o = m.ce.repo.obter(E.Observacao, m.oB.id)
    m.ce.atualizar(m.tec_b, com(o, valor_bruto="90", valor_normalizado=90.0), o.versao)
    _ate_validacao(m)
    with pytest.raises(TransicaoInvalida, match="diagnóstico"):
        m.ce.transitar(m.a["coord"], m.dem_b.id, S.AGUARDANDO_REVISAO)
    m.ce.computar_diagnostico(m.a["coord"], m.dem_b.id, m.camp_b.id)
    m.ce.transitar(m.a["coord"], m.dem_b.id, S.AGUARDANDO_REVISAO)
    with pytest.raises(TransicaoInvalida, match="revisão"):      # a revisão antiga não vale para o diagnóstico novo
        m.ce.transitar(m.a["revisor"], m.dem_b.id, S.DIAGNOSTICO_EMITIDO)


def test_ponto_de_nova_campanha_exige_novo_diagnostico(mundo):  # noqa: F811
    m = mundo
    _diagnosticada_e_devolvida(m)
    m.ce.transitar(m.a["coord"], m.dem_b.id, S.PLANEJADA, motivo="Nova vistoria (sintético).")
    nova = com(m.camp_b, id=novo_id())
    m.ce.registrar(m.a["coord"], nova)
    m.ce.transitar(m.tec_b, m.dem_b.id, S.EM_CAMPO)
    m.ce.registrar(m.tec_b, com(m.pB, id=novo_id(), campanha_id=nova.id, codigo="PB2", chave_idempotencia="kB2"))
    _ate_validacao(m)
    with pytest.raises(TransicaoInvalida, match="diagnóstico"):
        m.ce.transitar(m.a["coord"], m.dem_b.id, S.AGUARDANDO_REVISAO)


def test_complementacao_de_escritorio_sem_dado_novo_mantem_o_diagnostico(mundo):  # noqa: F811
    m = mundo
    _diagnosticada_e_devolvida(m)
    m.ce.transitar(m.a["coord"], m.dem_b.id, S.EM_VALIDACAO, motivo="Complementação de escritório.")
    m.ce.transitar(m.a["coord"], m.dem_b.id, S.AGUARDANDO_REVISAO)


# ---- acesso -----------------------------------------------------------------------------------------------------------

def test_tecnico_nao_altera_vistoria_de_outra_equipe(mundo):  # noqa: F811
    m = mundo
    camp = m.ce.repo.obter(E.CampanhaVistoria, m.camp_b.id)
    eq_a = m.c["Equipe"][0].id
    for mudanca in (dict(equipe_id=eq_a), dict(objetivo="trocado"), dict(demanda_id=m.amb.demanda_id, equipe_id=eq_a)):
        with pytest.raises(AcessoNegado):
            m.ce.atualizar(m.a["tecnico"], com(camp, **mudanca), camp.versao)
    assert m.ce.repo.obter(E.CampanhaVistoria, m.camp_b.id) == camp
    assert {d.id for d in m.ce.listar(m.a["tecnico"], E.Demanda)} == {m.amb.demanda_id}
    m.ce.atualizar(m.tec_b, com(camp, nota_acesso="porteira fechada (sintético)"), camp.versao)   # a própria equipe pode


def test_vistoria_nao_muda_de_demanda(mundo):  # noqa: F811
    m = mundo
    camp = m.ce.repo.obter(E.CampanhaVistoria, m.camp_b.id)
    with pytest.raises(ErroGaema, match="vínculo"):
        m.ce.atualizar(m.a["coord"], com(camp, demanda_id=m.amb.demanda_id), camp.versao)


def test_tecnico_nao_le_area_nem_providencia_de_outra_equipe(mundo):  # noqa: F811
    m = mundo
    area_b = com(m.c["AreaInteresse"][0], id=novo_id(), descricao="Área Sintética B")
    m.ce.registrar(m.a["analista"], area_b)
    d = m.ce.repo.obter(E.Demanda, m.dem_b.id)
    m.ce.atualizar(m.a["coord"], com(d, area_interesse_id=area_b.id), d.versao)
    prov, _ = m.ce.registrar(m.a["membro"], E.Providencia(demanda_id=m.dem_b.id, tipo=TipoProvidencia.REUNIAO_TRATATIVA,
                                                          descricao="Reunião sintética", decidido_por=""))
    for cls, id_ in ((E.AreaInteresse, area_b.id), (E.Providencia, prov.id)):
        with pytest.raises(AcessoNegado):
            m.ce.ler(m.a["tecnico"], cls, id_)
        assert id_ not in {x.id for x in m.ce.listar(m.a["tecnico"], cls)}
        assert m.ce.ler(m.tec_b, cls, id_).id == id_ and id_ in {x.id for x in m.ce.listar(m.tec_b, cls)}
        assert m.ce.ler(m.a["coord"], cls, id_).id == id_


def test_so_quem_gere_equipe_troca_a_equipe_da_demanda(mundo):  # noqa: F811
    m = mundo
    d = m.ce.repo.obter(E.Demanda, m.dem_b.id)
    with pytest.raises(AcessoNegado, match="GERIR_EQUIPE"):
        m.ce.atualizar(m.a["analista"], com(d, equipe_id=m.c["Equipe"][0].id), d.versao)
    m.ce.atualizar(m.a["analista"], com(d, objetivo="objetivo revisto (sintético)"), d.versao)


# ---- sincronização ----------------------------------------------------------------------------------------------------

def test_correcao_gravada_e_nao_enfileirada_e_recuperada(tmp_path, atores, cenario, monkeypatch):
    amb = Ambiente(tmp_path, atores, cenario, banco_dispositivo=str(tmp_path / "ap.db"))
    amb.coletar_tudo()
    amb.sinc.rodada()
    obs = amb.repo_disp.obter(E.Observacao, cenario["Observacao"][0].id)

    class Queda(BaseException):
        pass

    def cair(*a, **k):
        raise Queda
    monkeypatch.setattr(amb.disp.fila, "enfileirar", cair)
    with pytest.raises(Queda):
        amb.disp.corrigir(com(obs, valor_bruto="77", valor_normalizado=77.0), obs.versao)
    amb.reiniciar_dispositivo()
    local = amb.repo_disp.obter(E.Observacao, obs.id)
    if local.valor_bruto == obs.valor_bruto:             # nada ficou gravado: o técnico refaz
        amb.disp.corrigir(com(local, valor_bruto="77", valor_normalizado=77.0), local.versao)
    amb.sinc.rodada()
    assert amb.na_central(E.Observacao)[0].valor_bruto == amb.repo_disp.obter(E.Observacao, obs.id).valor_bruto == "77"


def test_acesso_negado_na_consulta_de_decisoes_para_a_rodada_sem_quebrar(tmp_path, atores, cenario):
    amb = Ambiente(tmp_path, atores, cenario)
    amb.coletar_tudo()
    amb.sinc.rodada()
    na = amb.na_central(E.Observacao)[0]
    amb.central.atualizar(atores["tecnico"], com(na, valor_bruto="50", valor_normalizado=50.0), na.versao)
    obs = amb.repo_disp.obter(E.Observacao, na.id)
    amb.disp.corrigir(com(obs, valor_bruto="30", valor_normalizado=30.0), obs.versao)
    assert amb.sinc.rodada().envio.conflitos == 1
    amb.canal.ator = Ator(atores["tecnico"].id, atores["tecnico"].papeis, ativo=False)
    r = amb.sinc.rodada()
    assert r.reconciliacao.interrompido and "AcessoNegado" in r.reconciliacao.motivo_interrupcao
    assert r.reconciliacao.aguardando == 1 and r.envio.rejeitados == 0


# ---- backup -----------------------------------------------------------------------------------------------------------

def test_rollback_com_backup_criado_dentro_da_propria_saida(tmp_path, atores):
    """É onde `Nucleo.criar_backup` (e a tela) guarda: `saida/backups/<hora>`."""
    from gaema_sd.nucleo import Nucleo
    saida, db = tmp_path / "s", tmp_path / "s" / "g.db"
    saida.mkdir()
    n = Nucleo(Repositorio(str(db)), saida)
    n.registrar(atores["coord"], E.Equipe(nome="Equipe A", membros=[E.MembroEquipe(usuario_id="t", papel=Papel.TECNICO_CAMPO)]))
    nome = n.criar_backup(atores["admin"])["nome"]
    n.registrar(atores["coord"], E.Equipe(nome="Equipe B", membros=[E.MembroEquipe(usuario_id="t", papel=Papel.TECNICO_CAMPO)]))
    n.repo.fechar()
    guarda = rollback(saida / "backups" / nome, db, saida)
    r = Repositorio(str(db))
    assert [e.nome for e in r.listar(E.Equipe)] == ["Equipe A"]
    r.fechar()
    assert (guarda / "g.db").is_file()                                   # estado anterior preservado
    assert (saida / "backups" / nome / "manifesto.json").is_file()       # e o backup continua onde estava


# ---- tradução de campo ------------------------------------------------------------------------------------------------

def test_mesmo_aparelho_e_codigo_de_ponto_em_duas_vistorias(mundo):  # noqa: F811
    m = mundo
    a = _traduzir(_submissao(campanha_id=m.c["CampanhaVistoria"][0].id, observador_id=m.a["tecnico"].id))
    b = _traduzir(_submissao(campanha_id=m.camp_b.id, observador_id=m.tec_b.id))
    for i in a:
        m.ce.receber_sincronizacao(m.a["tecnico"], i)
    for i in b:
        m.ce.receber_sincronizacao(m.tec_b, i)
    assert {i.entidade_id for i in a + b if i.tipo == "PontoAmostral"} <= {p.id for p in m.ce.repo.listar(E.PontoAmostral)}


# ---- interface: aparelho de outro técnico -----------------------------------------------------------------------------

def test_outro_tecnico_nao_usa_o_aparelho_nem_o_rascunho_alheio(tmp_path, atores, cenario):
    from gaema_sd.interface.app import Aplicacao
    from gaema_sd.interface.campo import Campo

    from .test_interface import HOST, Cliente
    from .test_interface_uso import _etapa1
    amb = Ambiente(tmp_path, atores, cenario)
    outro = Ator.de("usuario-sintetico-22", Papel.TECNICO_CAMPO)
    eq = amb.central.repo.obter(E.Equipe, cenario["Equipe"][0].id)
    amb.central.atualizar(atores["coord"], com(eq, membros=[*eq.membros, E.MembroEquipe(
        usuario_id=outro.id, papel=Papel.TECNICO_CAMPO, funcao="vistoria")]), eq.versao)
    campo = Campo.criar(tmp_path / "ap", amb.central, atores["tecnico"])
    app = Aplicacao(amb.central, hosts_permitidos={HOST}, campo=campo, usuarios={"tecnico": atores["tecnico"], "outro": outro})
    try:
        dono, intruso = Cliente(app).entrar("tecnico"), Cliente(app).entrar("outro")
        _etapa1(dono, amb)
        for caminho, dados in (("/campo/coleta/visto", {}), ("/campo/coleta/descartar", {}), ("/campo/sincronizar", {})):
            intruso.post(caminho, dados)
        t = intruso.get("/campo").texto
        assert "em uso por outro técnico" in t and 'disabled aria-describedby="razao-sinc"' in t
        assert campo.rascunho()["codigo"] == "P09" and campo.rascunho()["etapa"] == 2
        for caminho in ("visto", "ambiente", "conferir", "salvar"):
            dono.post(f"/campo/coleta/{caminho}", {"restantes": "nao_observado"} if caminho == "visto" else {})
        assert campo.rascunho() is None and campo.status()["pendentes"] == 1
    finally:
        campo.fechar()


def test_tecnico_nao_reproduz_diagnostico_nem_le_revisao_de_outra_equipe(mundo):  # noqa: F811
    m = mundo
    d = _diagnosticada_e_devolvida(m)
    rev = m.ce.repo.listar(E.RevisaoTecnica)[0]
    for ler in (lambda a: m.ce.ler(a, E.Diagnostico, d.id), lambda a: m.ce.ler(a, E.RevisaoTecnica, rev.id),
                lambda a: m.ce.reproduzir_diagnostico(a, d.id)):
        with pytest.raises(AcessoNegado):
            ler(m.a["tecnico"])
        assert ler(m.tec_b)


# ---- segunda leitura --------------------------------------------------------------------------------------------------

def test_mensagem_que_so_cita_equipe_nao_vira_falta_de_equipe():
    from gaema_sd.interface import linguagem as L
    for texto in ("Erro interno. Nada foi gravado pela metade; tente de novo ou chame a equipe técnica.",
                  "a equipe só é escolhida antes da atribuição (até a demanda aberta ou reaberta)"):
        assert "não faz parte" not in L.explicar(texto).o_que_houve
    assert "não faz parte" in L.explicar("o usuário não faz parte da equipe desta campanha").o_que_houve


@pytest.mark.parametrize("queda", [OSError("disco"), ErroGaema("recusa sintética")])
def test_ponto_salvo_pela_metade_e_desfeito_e_pode_ser_salvo_de_novo(tmp_path, atores, cenario, monkeypatch, queda):
    from gaema_sd.interface.app import Aplicacao
    from gaema_sd.interface.campo import Campo

    from .test_interface import HOST, Cliente
    from .test_interface_uso import _etapa1
    amb = Ambiente(tmp_path, atores, cenario)
    campo = Campo.criar(tmp_path / "ap", amb.central, atores["tecnico"])
    app = Aplicacao(amb.central, hosts_permitidos={HOST}, campo=campo, usuarios={"tecnico": atores["tecnico"]})
    try:
        c = Cliente(app).entrar("tecnico")
        _etapa1(c, amb)
        c.post("/campo/coleta/visto", {"PLANTAS_INVASORAS": "sim", "SULCOS": "nao", "restantes": "nao_observado"})
        for caminho in ("ambiente", "conferir"):
            c.post(f"/campo/coleta/{caminho}", {})
        original, chamadas = campo.dispositivo.coletar, []

        def cair_no_segundo(obj, conteudo=None):
            chamadas.append(obj)
            if len(chamadas) == 2:
                raise queda
            return original(obj, conteudo)
        monkeypatch.setattr(campo.dispositivo, "coletar", cair_no_segundo)
        c.post("/campo/coleta/salvar", {})
        assert campo.rascunho() is not None and campo.status()["pendentes"] == 0
        assert campo.dispositivo.nucleo.repo.listar(E.PontoAmostral) == []
        recusas = [e for e in campo.dispositivo.nucleo.trilha.eventos if e.acao == "COLETA_DESFEITA"]
        assert len(recusas) == isinstance(queda, ErroGaema)
        monkeypatch.setattr(campo.dispositivo, "coletar", original)
        c.post("/campo/coleta/salvar", {})
        assert campo.rascunho() is None and campo.status()["pendentes"] == 3
    finally:
        campo.fechar()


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


@pytest.mark.parametrize("formato,texto", [
    ("geojson", "[" * 200000),
    ("csv", 'geometria_wkt,data_deteccao,origem_declarada\n"' + "x" * 140000 + '",2026-01-01,a\n'),
])
def test_arquivo_malformado_e_recusado_com_auditoria(tmp_path, atores, formato, texto):
    from gaema_sd.nucleo import Nucleo
    n = Nucleo(Repositorio(":memory:"), tmp_path)
    with pytest.raises(ErroGaema, match="importação recusada"):
        n.importar_candidatas(atores["analista"], texto, formato)
    assert n.trilha.eventos[-1].acao == "IMPORTACAO_RECUSADA"
    n.repo.fechar()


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


def _dados_relatorio(n, atores, cenario):
    from datetime import datetime, timezone

    from gaema_sd.relatorio import montagem

    from .test_regressao_revisao import _revisao, levar_ate_revisao
    d, diag = levar_ate_revisao(n, atores, cenario)
    n.registrar(atores["revisor"], _revisao(diag.id))
    n.transitar(atores["revisor"], d, S.DIAGNOSTICO_EMITIDO)
    return montagem.montar(n.repo, d, numero_versao=1, gerado_em=datetime(2026, 3, 1, tzinfo=timezone.utc),
                           gerado_por="x", eventos=n.trilha.eventos)


@pytest.fixture
def dados_relatorio(tmp_path, atores, cenario):
    from gaema_sd.nucleo import Nucleo
    n = Nucleo(Repositorio(":memory:"), tmp_path, modo="livre")
    yield _dados_relatorio(n, atores, cenario)
    n.repo.fechar()


def test_pdf_traz_o_que_o_html_traz(dados_relatorio, tmp_path):
    from gaema_sd.relatorio import html, pdf

    from .test_relatorio import _texto_pdf
    d = dados_relatorio
    d["campanha"]["nota_acesso"] = "NOTAACESSO"
    d["equipe"]["nome"] = "NOMEEQUIPE"
    d["area"]["cruzamentos"] = [{"camada": "CAMADAX", "identificador_externo": "", "sobreposicao_percentual": 41.5,
                                 "observacao": "OBSCRUZ"}]
    d["sinais"] = [{"nome": "SINALX", "valor": None, "unidade": "", "data_referencia": "2026-01-01", "metodo": "METODOX"}]
    d["fontes"] = [dict(nome="f", tipo="t", provedor="p", data_referencia="2026-01-01", resolucao_m=12.5,
                        autorizacao_uso="a", proveniencia="b")]
    d["recomendacoes"] = [{"tipo": "T", "objetivos": "O", "acoes": [], "prazo_meses": 37}]
    d["evidencias"][0]["registrado_por"] = "QUEMFEZ"
    (tmp_path / "r.pdf").write_bytes(pdf.renderizar(d))
    no_html, no_pdf = html.renderizar(d), _texto_pdf(tmp_path / "r.pdf")
    if isinstance(no_html, bytes):
        no_html = no_html.decode("utf-8")
    for trecho in ("NOTAACESSO", "NOMEEQUIPE", "CAMADAX", "41.5", "OBSCRUZ", "SINALX", "METODOX", "12.5", "37 meses", "QUEMFEZ"):
        assert trecho in no_html and trecho in no_pdf, trecho


@pytest.mark.parametrize("palavras", [100, 300, 420, 460, 500, 560, 700, 3000])
def test_pdf_sai_mesmo_com_texto_maior_que_a_pagina(dados_relatorio, tmp_path, palavras):
    from gaema_sd.relatorio import pdf

    from .test_relatorio import _texto_pdf
    longo = "INICIO " + "palavra " * palavras + "FINALDOTEXTO"
    dados_relatorio["observacoes"][0]["nota"] = longo
    dados_relatorio["providencias"] = [dict(tipo="T", descricao=longo, decidido_por="x", decidido_em="2026-01-01")]
    (tmp_path / "r.pdf").write_bytes(pdf.renderizar(dados_relatorio))
    texto = _texto_pdf(tmp_path / "r.pdf")
    assert texto.count("INICIO") == 2 and texto.replace("\n", " ").count("FINALDO") == 2
    assert texto.count("palavra ") + texto.count("palavra\n") >= 2 * palavras


# ------------------------------------------------------------ desempenho: mesma resposta, menos leitura

def test_painel_le_cada_tabela_uma_vez_qualquer_que_seja_o_numero_de_demandas(tmp_path, monkeypatch):
    """O painel relia o banco inteiro para cada demanda. O resumo em conjunto é igual ao individual."""
    import uuid
    from gaema_sd import demo
    from gaema_sd.interface import USUARIOS_DE_TESTE
    demo.executar(tmp_path, verbose=False)
    repo = Repositorio(str(tmp_path / "gaema-demo.db"))
    n = Nucleo(repo, tmp_path)
    modelo, camp = repo.listar(E.Demanda)[0], repo.listar(E.CampanhaVistoria)[0]
    for i in range(6):
        d = dataclasses.replace(modelo, id=str(uuid.uuid4()), equipe_id=modelo.equipe_id if i % 2 else "")
        repo.inserir(d)
        if i % 3 == 0:
            repo.inserir(dataclasses.replace(camp, id=str(uuid.uuid4()), demanda_id=d.id))
    repo.inserir(dataclasses.replace(modelo, id=str(uuid.uuid4()), equipe_id=""))   # sem equipe: técnico não vê
    for quem in ("coord", "tecnico"):
        ator = USUARIOS_DE_TESTE[quem]
        leituras, original = [], Repositorio.listar
        with monkeypatch.context() as m:
            m.setattr(Repositorio, "listar", lambda self, cls: leituras.append(cls.__name__) or original(self, cls))
            juntos = n.listar_com_resumo(ator)
        assert max(leituras.count(x) for x in set(leituras)) <= 3
        assert [r for _, r in juntos] == [n.resumo_demanda(ator, d.id) for d, _ in juntos]
        esperado = {d.id for d in repo.listar(E.Demanda) if quem == "coord" or ator.id in n._membros_da_demanda(d)}
        assert {d.id for d, _ in juntos} == esperado
        for cls in (E.PontoAmostral, E.Observacao, E.MedicaoPenetracao, E.Evidencia):   # em lote = um a um
            itens = repo.listar(cls)
            assert n._so_da_equipe(ator, itens) == [x for x in itens if n._so_da_equipe(ator, [x])]
    todos = n.trilha.eventos
    assert n.trilha.ultimos(5) == list(todos[-5:]) and n.trilha.total() == len(todos)
    assert n.trilha.filtrar(lambda e: e["acao"] == "TRANSICAO") == [e for e in todos if e.acao == "TRANSICAO"]
    repo.fechar()
