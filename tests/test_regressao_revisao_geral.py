"""Regressão da revisão geral do código (23/12/2026, DEC-038). Cada defeito tem teste. Dados sintéticos."""

import dataclasses
from datetime import date

import pytest

from gaema_sd import demo
from gaema_sd.acesso import Ator
from gaema_sd.adaptadores.traducao import traduzir_submissao
from gaema_sd.backup.backup import criar_backup, rollback
from gaema_sd.dominio import entidades as E
from gaema_sd.dominio.enums import Estado, FormatoRelatorio, Papel, ResultadoRevisao, SituacaoMarco, TipoProvidencia
from gaema_sd.erros import AcessoNegado, ConflitoIdempotencia, ErroGaema, TransicaoInvalida
from gaema_sd.importacao import ler_candidatas
from gaema_sd.interface import USUARIOS_DE_TESTE, Aplicacao
from gaema_sd.interface.campo import Campo
from gaema_sd.interface.cenario import preparar_vistoria_em_campo
from gaema_sd.nucleo import ATOR_PEDIDO_ACESSO, Nucleo
from gaema_sd.persistencia import Repositorio
from gaema_sd.protocolo.definicao import ler_arquivo
from gaema_sd.relatorio.mapa import svg
from gaema_sd.sinteticos import FOTO_SINTETICA
from gaema_sd.interface.mapa import mapa_svg

from .apoio_sincronizacao import Ambiente, acoes, com
from .test_interface import HOST, Cliente

A = demo.ATORES
S = Estado
MOTIVO = "motivo sintético do teste de regressão"
INTRUSO = Ator.de("tecnico-sintetico-z", Papel.TECNICO_CAMPO)


@pytest.fixture
def pronto(tmp_path):
    """Demonstração completa (demanda em monitoramento), reaberta num Nucleo novo."""
    pasta = tmp_path / "instalacao"
    pasta.mkdir()
    r = demo.executar(pasta, verbose=False)
    repo = Repositorio(str(pasta / "gaema-demo.db"))
    yield Nucleo(repo, pasta), r["demanda_id"], pasta
    repo.fechar()


def _nova_vistoria_ate_validacao(n, d):
    for m in n.repo.listar(E.MarcoMonitoramento):
        n.atualizar(A["coord"], dataclasses.replace(m, situacao=SituacaoMarco.CUMPRIDO, data_verificada=date(2026, 9, 1),
                                                    nota_verificacao="Marco sintético conferido no teste."), 1)
    n.transitar(A["membro"], d, S.ENCERRADA, motivo=MOTIVO)
    n.transitar(A["membro"], d, S.REABERTA, motivo=MOTIVO)
    n.transitar(A["coord"], d, S.ATRIBUIDA)
    velha = n.repo.listar(E.CampanhaVistoria)[0]
    nova, _ = n.registrar(A["coord"], E.CampanhaVistoria(
        demanda_id=d, equipe_id=velha.equipe_id, versao_protocolo_id=velha.versao_protocolo_id,
        objetivo="Segunda vistoria sintética", data_planejada=date(2026, 12, 1), pacote_offline="missão sintética"))
    n.transitar(A["coord"], d, S.PLANEJADA)
    n.transitar(A["tecnico"], d, S.EM_CAMPO)
    n.registrar(A["tecnico"], E.PontoAmostral(campanha_id=nova.id, codigo="Q01", latitude=-10.49, longitude=-48.49,
                                              precisao_gps_m=3.0, capturado_em=E.agora()))
    n.transitar(A["tecnico"], d, S.AGUARDANDO_SINCRONIZACAO)
    n.transitar(A["sistema"], d, S.EM_VALIDACAO)
    return nova


def test_vistoria_nova_exige_diagnostico_revisao_e_relatorio_novos(pronto):
    n, d, _ = pronto
    campanha = _nova_vistoria_ate_validacao(n, d)
    with pytest.raises(TransicaoInvalida, match="diagnóstico não computado"):
        n.transitar(A["coord"], d, S.AGUARDANDO_REVISAO)
    diag = n.computar_diagnostico(A["sistema"], d, campanha.id)
    n.transitar(A["coord"], d, S.AGUARDANDO_REVISAO)
    with pytest.raises(TransicaoInvalida, match="revisão técnica não aprovada"):     # a aprovação antiga não serve
        n.transitar(A["revisor"], d, S.DIAGNOSTICO_EMITIDO)
    n.registrar(A["revisor"], E.RevisaoTecnica(diagnostico_id=diag.id, revisor_id="", resultado=ResultadoRevisao.APROVADO,
                                               fundamentacao="Conferidos os dados sintéticos da segunda vistoria."))
    n.transitar(A["revisor"], d, S.DIAGNOSTICO_EMITIDO)
    with pytest.raises(TransicaoInvalida, match="relatório não emitido"):            # nem o relatório antigo
        n.transitar(A["membro"], d, S.ENCERRADA, motivo=MOTIVO)
    n.emitir_relatorio(A["coord"], d, FormatoRelatorio.HTML, motivo_reemissao=MOTIVO)
    assert n.transitar(A["membro"], d, S.ENCERRADA, motivo=MOTIVO).estado is S.ENCERRADA


def test_tecnico_nao_toma_a_vistoria_de_outra_equipe(pronto):
    n, d, _ = pronto
    outra, _ = n.registrar(A["coord"], E.Equipe(nome="Outra equipe sintética", membros=[
        E.MembroEquipe(usuario_id=INTRUSO.id, papel=Papel.TECNICO_CAMPO)]))
    c = n.repo.listar(E.CampanhaVistoria)[0]
    for tentativa in (com(c, equipe_id=outra.id), com(c, nota_acesso="alterada")):
        with pytest.raises(AcessoNegado):
            n.atualizar(INTRUSO, tentativa, c.versao)
        assert n.trilha.ultimo_evento().acao == "ACESSO_NEGADO"
    with pytest.raises(AcessoNegado):
        n.atualizar(A["tecnico"], com(c, equipe_id=outra.id), c.versao)
    with pytest.raises(AcessoNegado):
        n.ler(INTRUSO, E.Demanda, d)
    assert n.atualizar(A["tecnico"], com(c, nota_acesso="estrada sintética ruim"), c.versao)[0].versao == c.versao + 1


def test_tecnico_nao_le_diagnostico_nem_providencia_de_outra_equipe(pronto):
    n, _, _ = pronto
    for cls in (E.Diagnostico, E.RevisaoTecnica, E.Providencia, E.PlanoRecuperacao, E.MarcoMonitoramento, E.AreaInteresse):
        gravado = n.repo.listar(cls)[0]
        assert n.listar(INTRUSO, cls) == [] and n.listar(A["tecnico"], cls), cls
        with pytest.raises(AcessoNegado):
            n.ler(INTRUSO, cls, gravado.id)
        assert n.ler(A["tecnico"], cls, gravado.id) == gravado
    with pytest.raises(AcessoNegado):
        n.reproduzir_diagnostico(INTRUSO, n.repo.listar(E.Diagnostico)[0].id)
    with pytest.raises(AcessoNegado):
        n.verificar_evidencia(INTRUSO, n.repo.listar(E.Evidencia)[0].id)


def test_csv_aceita_poligono_com_mais_de_300_caracteres():
    base = ", ".join(f"-48.{300 + i} -10.2" for i in range(30))
    wkt = f"POLYGON (({base}, -48.310 -10.1, -48.300 -10.2))"
    assert len(wkt) > 300
    item = ler_candidatas(f'geometria_wkt,data_deteccao,origem_declarada\n"{wkt}",2026-01-01,sintética\n', "csv")[0]
    assert item.aceito and item.geometria_wkt == wkt, item.problemas


def test_rollback_a_partir_do_backup_criado_pelo_proprio_nucleo(pronto):
    n, _, pasta = pronto
    nome = n.criar_backup(Ator.de("administrador-sintetico", Papel.ADMINISTRADOR))["nome"]
    eventos_no_backup = len(n.trilha.eventos) - 1      # BACKUP_CRIADO entra depois da cópia
    n.repo.fechar()
    guarda = rollback(pasta / "backups" / nome, pasta / "gaema-demo.db", pasta)
    assert (guarda / "saida" / "backups" / nome / "manifesto.json").is_file()
    repo = Repositorio(str(pasta / "gaema-demo.db"))
    try:
        assert Nucleo(repo, pasta).trilha.verificar() == eventos_no_backup
        assert len(list((pasta / "relatorios").iterdir())) == 3
    finally:
        repo.fechar()


def test_aparelho_nao_e_usado_por_outro_tecnico(pronto):
    """O aparelho grava e envia em nome do dono; outro técnico salvaria o ponto como se fosse dele."""
    n, _, pasta = pronto
    pedido = n.pedir_acesso_teste(ATOR_PEDIDO_ACESSO, "usuario-sintetico-z", Papel.TECNICO_CAMPO, "testar a coleta no celular")
    n.decidir_acesso_teste(USUARIOS_DE_TESTE["admin"], pedido.id, True, "aprovado para teste sintético")
    campo = Campo.criar(pasta / "aparelho", n, USUARIOS_DE_TESTE["tecnico"])
    try:
        campo.salvar_rascunho({**Campo.rascunho_novo(), "codigo": "P77"})
        app = Aplicacao(n, hosts_permitidos={HOST}, campo=campo)
        outro = Cliente(app).entrar("usuario-sintetico-z")
        for rota in ("/campo/sincronizar", "/campo/rede", "/campo/reenfileirar", "/campo/coleta/descartar", "/campo/coleta/salvar"):
            outro.post(rota)
            assert "é de outro técnico" in outro.get("/campo").texto, rota
        assert campo.rascunho()["codigo"] == "P77" and campo.canal.fora_do_ar is False and campo.ultima is None
        Cliente(app).entrar("tecnico").post("/campo/rede")
        assert campo.canal.fora_do_ar is True
    finally:
        campo.fechar()


def test_mesmo_codigo_de_ponto_em_duas_campanhas_tem_chaves_diferentes():
    def chaves(campanha):
        itens = traduzir_submissao({
            "campanha_id": campanha, "dispositivo_id": "dispositivo-sintetico", "observador_id": "usuario-sintetico-02",
            "capturado_em": "2026-02-03T13:00:00+00:00", "codigo_ponto": "P01", "localizacao": "-10.495 -48.495 250 4",
            "presenca_sulcos": "nao"})
        return {i.chave_idempotencia for i in itens}
    a, b = chaves("campanha-sintetica-a"), chaves("campanha-sintetica-b")
    assert len(a) == len(b) == 2 and not a & b


def test_pdf_com_texto_mais_alto_que_uma_pagina(pronto):
    n, d, _ = pronto
    n.registrar(A["membro"], E.Providencia(demanda_id=d, tipo=TipoProvidencia.REUNIAO_TRATATIVA, decidido_por="",
                                           descricao="Texto sintético de providência bem longo. " * 200))
    _, caminho = n.emitir_relatorio(A["coord"], d, FormatoRelatorio.PDF, motivo_reemissao=MOTIVO)
    assert caminho.read_bytes().startswith(b"%PDF-")


def test_queda_entre_gravar_e_enfileirar_nao_perde_a_correcao(tmp_path, atores, cenario, monkeypatch):
    amb = Ambiente(tmp_path, atores, cenario, banco_dispositivo=str(tmp_path / "disp.db"))
    amb.coletar_tudo()
    amb.sinc.executar()
    obs = amb.repo_disp.listar(E.Observacao)[0]

    class Queda(BaseException):
        pass

    def cair(item):
        raise Queda
    monkeypatch.setattr(amb.disp.fila, "enfileirar", cair)
    with pytest.raises(Queda):
        amb.disp.corrigir(com(obs, valor_bruto="30"), obs.versao)
    amb.reiniciar_dispositivo()
    assert amb.repo_disp.obter(E.Observacao, obs.id).versao == obs.versao      # ou grava e enfileira, ou nenhum dos dois
    amb.disp.corrigir(com(obs, valor_bruto="30"), obs.versao)
    amb.sinc.executar()
    assert amb.central.repo.obter(E.Observacao, obs.id).valor_bruto == "30"


def test_recusa_no_aparelho_continua_auditada(tmp_path, atores, cenario):
    amb = Ambiente(tmp_path, atores, cenario)
    amb.disp.coletar(cenario["PontoAmostral"][0])
    with pytest.raises(ConflitoIdempotencia):
        amb.disp.coletar(com(cenario["PontoAmostral"][0], codigo="OUTRO"))
    assert "CONFLITO_IDEMPOTENCIA" in acoes(amb.disp.nucleo) and amb.disp.fila.contagem()["PENDENTE"] == 1


# ================= segunda passada da mesma revisão ==================================================================

def test_vistoria_iniciada_nao_troca_protocolo_nem_demanda(pronto):
    n, d, _ = pronto
    outra_demanda = preparar_vistoria_em_campo(n)
    descritivo = n.publicar_protocolo(A["coord"], ler_arquivo("gaema-descritivo-0.1.0.json"))
    c = next(c for c in n.repo.listar(E.CampanhaVistoria) if c.demanda_id == d)
    with pytest.raises(ErroGaema, match="protocolo da vistoria não muda"):
        n.atualizar(A["coord"], com(c, versao_protocolo_id=descritivo.id), c.versao)
    with pytest.raises(ErroGaema, match="demanda da vistoria não pode"):
        n.atualizar(A["coord"], com(c, demanda_id=outra_demanda), c.versao)
    sem_pontos = next(c for c in n.repo.listar(E.CampanhaVistoria) if c.demanda_id == outra_demanda)
    assert n.atualizar(A["coord"], com(sem_pontos, versao_protocolo_id=descritivo.id), sem_pontos.versao)[0].versao == 2


def test_analista_nao_escolhe_nem_troca_a_equipe_da_demanda(pronto):
    n, d, _ = pronto
    preparar_vistoria_em_campo(n)
    dem, equipe = n.repo.obter(E.Demanda, d), n.repo.listar(E.Equipe)[1]
    with pytest.raises(AcessoNegado):
        n.atualizar(A["analista"], com(dem, equipe_id=equipe.id), dem.versao)
    with pytest.raises(ErroGaema, match="antes da atribuição"):
        n.atualizar(A["coord"], com(dem, equipe_id=equipe.id), dem.versao)
    with pytest.raises(AcessoNegado):
        n.registrar(A["analista"], E.Demanda(titulo="Demanda sintética", equipe_id=equipe.id))
    assert n.atualizar(A["analista"], com(dem, municipio="Município sintético"), dem.versao)[0].municipio


def test_papel_acumulado_nao_dispensa_a_regra_da_equipe(pronto):
    n, d, _ = pronto
    acumulado = Ator.de(INTRUSO.id, Papel.TECNICO_CAMPO, Papel.REVISOR_TECNICO)
    c = n.repo.listar(E.CampanhaVistoria)[0]
    with pytest.raises(AcessoNegado):
        n.atualizar(acumulado, com(c, nota_acesso="alterada"), c.versao)
    with pytest.raises(AcessoNegado):
        n.registrar(acumulado, com(c, id=E.novo_id(), versao=1))
    from gaema_sd.estados.contexto import montar_contexto
    dono = Ator.de(A["tecnico"].id, Papel.TECNICO_CAMPO, Papel.REVISOR_TECNICO)
    assert montar_contexto(n.repo, n.repo.obter(E.Demanda, d), dono, n.trilha.eventos).autoatribuicao_permitida is False


def _conflito(amb):
    amb.coletar_tudo()
    amb.sinc.executar()
    t = amb.a["tecnico"]
    central, local = amb.na_central(E.Observacao)[0], amb.repo_disp.listar(E.Observacao)[0]
    amb.central.atualizar(t, com(central, valor_bruto="50"), central.versao)
    amb.disp.corrigir(com(local, valor_bruto="30"), local.versao)


def test_reenvio_de_conflito_ja_decidido_nao_bloqueia_a_demanda_de_novo(tmp_path, atores, cenario):
    amb = Ambiente(tmp_path, atores, cenario)
    _conflito(amb)
    amb.central.transitar(atores["tecnico"], amb.demanda_id, S.AGUARDANDO_SINCRONIZACAO)
    amb.canal.programar("PERDA_DEPOIS", "PERDA_ANTES", "PERDA_ANTES")
    amb.sinc.executar()
    conflito = amb.central.repo.listar_conflitos()[0]
    amb.central.resolver_conflito_sincronizacao(atores["coord"], conflito["id"], "MANTER_CENTRAL", MOTIVO)
    amb.central.transitar(atores["coord"], amb.demanda_id, S.AGUARDANDO_SINCRONIZACAO, motivo=MOTIVO)
    amb.sinc.executar()
    assert amb.central.repo.obter(E.Demanda, amb.demanda_id).estado is S.AGUARDANDO_SINCRONIZACAO
    assert amb.sinc.rodada().reconciliacao.aplicadas == 1
    assert amb.repo_disp.listar(E.Observacao)[0].valor_bruto == "50"


def test_recusa_na_consulta_de_decisoes_nao_derruba_a_rodada(tmp_path, atores, cenario, monkeypatch):
    amb = Ambiente(tmp_path, atores, cenario)
    _conflito(amb)
    amb.sinc.executar()
    amb.canal.ator = dataclasses.replace(atores["tecnico"], ativo=False)
    r = amb.sinc.rodada()
    assert r.reconciliacao.interrompido and "AcessoNegado" in r.reconciliacao.motivo_interrupcao
    amb.canal.ator = atores["tecnico"]
    tamanhos = []
    monkeypatch.setattr(amb.disp.fila, "conflitos_sem_decisao", lambda: [
        {"tipo": "Observacao", "entidade_id": str(i), "hash_dados": str(i)} for i in range(501)])
    monkeypatch.setattr(amb.canal, "consultar_decisoes", lambda c: tamanhos.append(len(c)) or [])
    amb.sinc.reconciliar()
    assert tamanhos == [500, 1]


def test_coleta_da_tela_e_gravada_inteira_ou_nada(pronto, monkeypatch):
    n, _, pasta = pronto
    demanda = preparar_vistoria_em_campo(n)
    missao = next(c for c in n.repo.listar(E.CampanhaVistoria) if c.demanda_id == demanda).id
    campo = Campo.criar(pasta / "aparelho", n, USUARIOS_DE_TESTE["tecnico"])
    try:
        campo.salvar_rascunho({**Campo.rascunho_novo(), "etapa": 5, "max_etapa": 5, "missao": missao, "codigo": "P09",
                               "latitude": "-10.465", "longitude": "-48.465", "precisao": "4", "presenca": {"SULCOS": "sim"}})
        c = Cliente(Aplicacao(n, hosts_permitidos={HOST}, campo=campo)).entrar("tecnico")
        repo, real = campo.dispositivo.nucleo.repo, campo.dispositivo.fila.enfileirar

        def disco_cheio(item):
            if item.tipo == "Observacao":
                raise OSError("disco cheio")
            return real(item)
        with monkeypatch.context() as m:
            m.setattr(campo.dispositivo.fila, "enfileirar", disco_cheio)
            assert c.post("/campo/coleta/salvar").status == 303
        assert repo.listar(E.PontoAmostral) == [] and campo.rascunho()["codigo"] == "P09"
        c.post("/campo/coleta/salvar")
        assert len(repo.listar(E.PontoAmostral)) == len(repo.listar(E.Observacao)) == 1 and campo.rascunho() is None
    finally:
        campo.fechar()


def test_missao_baixada_pode_ser_registrada_depois_do_agendamento(pronto):
    n, _, _ = pronto
    from .test_rodada3 import aberta_com_equipe
    app = Aplicacao(n, hosts_permitidos={HOST})
    did = aberta_com_equipe((app, n, None))
    n.transitar(A["coord"], did, S.ATRIBUIDA)
    dem = n.repo.obter(E.Demanda, did)
    v, _ = n.registrar(A["coord"], E.CampanhaVistoria(
        demanda_id=did, equipe_id=dem.equipe_id, versao_protocolo_id=n.repo.listar(E.VersaoProtocolo)[0].id,
        objetivo="Vistoria sintética sem missão", data_planejada=date(2026, 12, 1)))
    n.transitar(A["coord"], did, S.PLANEJADA)
    c = Cliente(app).entrar("tecnico")
    assert "Registrar missão baixada" in c.get(f"/demanda/{did}").texto
    c.post(f"/demanda/{did}/missao", {"vistoria": v.id})
    assert "Registrar missão baixada" not in c.get(f"/demanda/{did}").texto
    assert n.transitar(A["tecnico"], did, S.EM_CAMPO).estado is S.EM_CAMPO


def test_pdf_traz_o_que_o_html_traz(pronto, monkeypatch):
    n, d, _ = pronto
    from gaema_sd.relatorio import pdf
    textos = []
    real = pdf._t
    monkeypatch.setattr(pdf, "_t", lambda v: textos.append(str(v)) or real(v))
    area = n.repo.listar(E.AreaInteresse)[0]
    n.atualizar(A["coord"], com(area, cruzamentos=[E.CruzamentoTerritorial(
        fonte_id="fonte-sintetica", camada="CAMADA-SINTETICA-X", sobreposicao_percentual=12.5)]), area.versao)
    c = n.repo.listar(E.CampanhaVistoria)[0]
    n.atualizar(A["coord"], com(c, nota_acesso="NOTA-DE-ACESSO-SINTETICA"), c.versao)
    n.emitir_relatorio(A["coord"], d, FormatoRelatorio.PDF, motivo_reemissao=MOTIVO)
    _, html = n.emitir_relatorio(A["coord"], d, FormatoRelatorio.HTML, motivo_reemissao=MOTIVO)
    for trecho in ("CAMADA-SINTETICA-X", "NOTA-DE-ACESSO-SINTETICA", "indice_sintetico", "(prazo: 12 meses)"):
        assert trecho in html.read_text(encoding="utf-8") and any(trecho in t for t in textos), trecho


def test_arquivo_orfao_nao_impede_a_emissao_e_e_preservado(pronto):
    n, d, pasta = pronto
    orfao = pasta / "relatorios" / f"relatorio-{d[:8]}-v3.html"
    orfao.write_text("sobra de emissão interrompida", encoding="utf-8")
    rel, caminho = n.emitir_relatorio(A["coord"], d, FormatoRelatorio.HTML, motivo_reemissao=MOTIVO)
    assert rel.numero_versao == 3 and caminho == orfao.resolve() and "sobra" not in caminho.read_text(encoding="utf-8")
    assert [p.read_text(encoding="utf-8") for p in orfao.parent.glob("*.orfao-*")] == ["sobra de emissão interrompida"]


def test_importacao_reconhece_area_registrada_pela_tela(pronto):
    n, _, _ = pronto
    wkt = n.repo.listar(E.AreaCandidata)[0].geometria_wkt       # registrada sem chave de duplicidade
    r = n.importar_candidatas(A["analista"], f'geometria_wkt,data_deteccao,origem_declarada\n"{wkt}",2026-01-01,x\n', "csv")
    assert r["gravados"] == [] and r["itens"][0].problemas[-1].codigo == "DUPLICADA_NO_BANCO"


def test_backup_em_pasta_com_caractere_especial(pronto, tmp_path):
    n, _, pasta = pronto
    for nome in ("backup #1", "backup 100%25?"):
        assert criar_backup(n.repo, pasta, tmp_path / nome)["arquivos"]


def test_vazio_interno_do_poligono_nao_e_desenhado_como_area(pronto):
    n, d, _ = pronto
    wkt = "POLYGON ((0 0, 10 0, 10 10, 0 10, 0 0), (2 2, 4 2, 4 4, 2 4, 2 2))"
    for desenho in (svg(wkt, [], "t"), str(mapa_svg(wkt, [], None, "t")[0])):
        assert 'fill-rule="evenodd"' in desenho and desenho.count(" Z") == 2
    from gaema_sd.relatorio.pdf import _mapa
    from reportlab.graphics.shapes import FILL_EVEN_ODD, Path
    forma = next(x for x in _mapa({"area": {"geometria_wkt": wkt}, "pontos": []}).contents if isinstance(x, Path))
    assert forma.fillMode == FILL_EVEN_ODD and forma.operators.count(3) == 2


def test_coleta_mostra_o_fuso_em_que_a_hora_sera_gravada(pronto, monkeypatch):
    import time
    n, _, pasta = pronto
    campo = Campo.criar(pasta / "aparelho", n, USUARIOS_DE_TESTE["tecnico"])
    try:
        c = Cliente(Aplicacao(n, hosts_permitidos={HOST}, campo=campo)).entrar("tecnico")
        for tz in ("UTC", "America/Araguaina"):   # a hora é a do Tocantins, seja qual for o relógio da máquina (DEC-043)
            monkeypatch.setenv("TZ", tz)
            time.tzset()
            assert "Horário do Tocantins" in c.get("/campo/coleta").texto
    finally:
        campo.fechar()
        monkeypatch.undo()
        time.tzset()


def test_regra_de_protocolo_sem_descricao_nao_impede_o_relatorio(pronto):
    n, d, _ = pronto
    dados = ler_arquivo("gaema-prototipo-teste-0.1.0.json")
    dados["versao"] = "0.2.0"
    del dados["regras"][0]["descricao"]
    vp = n.publicar_protocolo(A["coord"], dados)
    diag = n.repo.listar(E.Diagnostico)[0]
    n.repo.atualizar(com(diag, versao_protocolo_id=vp.id), diag.versao)     # atalho de teste: gravação direta
    for formato in FormatoRelatorio:
        assert n.emitir_relatorio(A["coord"], d, formato, motivo_reemissao=MOTIVO)[1].exists()


@pytest.mark.parametrize("texto,formato", [
    ('geometria_wkt,data_deteccao,origem_declarada\n"' + "x" * 200_000 + '",2026-01-01,x\n', "csv"),
    ("[" * 200_000, "geojson")])
def test_arquivo_ilegivel_e_recusado_e_auditado_sem_erro_interno(pronto, texto, formato):
    n, _, _ = pronto
    with pytest.raises(ErroGaema, match="importação recusada"):
        n.importar_candidatas(A["analista"], texto, formato)
    assert n.trilha.ultimo_evento().acao == "IMPORTACAO_RECUSADA"


def test_lote_desfeito_nao_deixa_foto_sem_registro(tmp_path, atores, cenario):
    amb = Ambiente(tmp_path, atores, cenario)
    ponto, foto = cenario["PontoAmostral"][0], cenario["Evidencia"][0]
    pasta = tmp_path / "dispositivo" / "evidencias"
    with pytest.raises(ErroGaema):
        amb.disp.coletar_lote([(ponto, None), (foto, FOTO_SINTETICA), (com(cenario["Observacao"][0], valor_bruto=""), None)])
    assert list(pasta.iterdir()) == [] and amb.repo_disp.listar(E.PontoAmostral) == []
    amb.disp.coletar_lote([(ponto, None), (foto, FOTO_SINTETICA)])
    assert len(list(pasta.iterdir())) == 1
    with pytest.raises(ErroGaema):   # lote seguinte falha: a foto já registrada continua
        amb.disp.coletar_lote([(foto, FOTO_SINTETICA), (com(cenario["Observacao"][0], valor_bruto=""), None)])
    assert len(list(pasta.iterdir())) == 1
