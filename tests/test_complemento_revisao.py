"""O que faltava nas telas de etapa: dados e fotos para quem revisa, envio repetido, PDF e vez do técnico (DEC-045)."""

import dataclasses
import re
from types import SimpleNamespace as N

import pytest

from gaema_sd.acesso import Ator
from gaema_sd.dominio import entidades as E
from gaema_sd.dominio.enums import CategoriaEvidencia, FormatoRelatorio, Papel
from gaema_sd.erros import AcessoNegado, ErroGaema
from gaema_sd.interface import linguagem as L
from gaema_sd.relatorio.montagem import evidencias_trocadas
from gaema_sd.sinteticos import FOTO_SINTETICA

from .test_interface import Cliente
from .test_interface_uso import _etapa1, com_campo  # noqa: F401  (fixture)
from .test_telas_de_etapa import AMANHA, FUND, S, fluxo  # noqa: F401  (fixture)

VISTO = {"PLANTAS_INVASORAS": "sim", "restantes": "nao_observado"}


def _foto(f, i, substitui=None):
    """Foto gravada na central com a demanda em coleta."""
    ponto = f.lista(E.PontoAmostral)[0]
    return f.n.registrar_evidencia(f.a["tecnico"], E.Evidencia(
        id=f"7d6a4a53-0000-4000-8000-00000000000{i}", campanha_id=f.vistoria, ponto_id=ponto.id, categoria=CategoriaEvidencia.FOTO_SOLO,
        nome_arquivo_original=f"foto-{i}.jpg", tipo_mime="image/jpeg", tamanho_bytes=1, sha256="", registrado_por="",
        substitui_evidencia_id=substitui, chave_idempotencia=f"foto:{i}", sintetico=True), FOTO_SINTETICA)


def _voltar_ao_campo(f):
    f.mover("coord", S.DEVOLVIDA_COMPLEMENTACAO, "Completar a coleta sintética")
    f.mover("tecnico", S.EM_CAMPO, "Retomada da coleta sintética")


def _ate_conferencia(f):
    f.mover("tecnico", S.AGUARDANDO_SINCRONIZACAO, "Coleta sintética completa")
    f.mover("coord", S.EM_VALIDACAO, "Dados sintéticos recebidos")


def test_quem_revisa_ve_anotacoes_e_abre_as_fotos_que_valem(fluxo):  # noqa: F811
    _voltar_ao_campo(fluxo)
    a = _foto(fluxo, 1)
    _foto(fluxo, 2, a.id)
    _foto(fluxo, 3, a.id)
    _ate_conferencia(fluxo)
    fluxo.ate_revisao()
    t = fluxo.ver("revisor", "/analise")
    marcas = {i: m for i, m in re.findall(r'href="/evidencia/[^"]*(\d)">[^<]*</a>([^/]*)<', t)}
    assert "não usar" in marcas["1"] and "não usar" in marcas["2"] and "corrige uma anterior" in marcas["3"]
    assert "Anotações por ponto" in t and "Vistoria usada" in t
    r = fluxo.c["revisor"].get(f"/evidencia/{a.id}")
    assert r.status == 200 and r.cab["content-type"] == ["image/jpeg"] and r.bytes == FOTO_SINTETICA


def test_relatorio_avisa_qual_foto_foi_substituida(fluxo):  # noqa: F811
    _voltar_ao_campo(fluxo)
    _foto(fluxo, 2, _foto(fluxo, 1).id)
    _ate_conferencia(fluxo)
    fluxo.ate_tratativa()
    html = fluxo.c["coord"].get(f"/relatorio/{fluxo.lista(E.Relatorio)[-1].id}").texto
    assert html.count("SUBSTITUÍDA por correção posterior") == 1 and html.count("corrige evidência anterior") == 1


def test_duas_correcoes_vale_a_gravada_por_ultimo():
    a, b, c = (N(id=i, substitui_evidencia_id=s) for i, s in (("a", None), ("b", "a"), ("c", "a")))
    assert evidencias_trocadas([a, b, c]) == {"a": "c", "b": "c"}


def test_foto_so_abre_integra_e_para_quem_pode(fluxo):  # noqa: F811
    _voltar_ao_campo(fluxo)
    ev = _foto(fluxo, 1)
    assert Cliente(fluxo.c["coord"].app).get(f"/evidencia/{ev.id}").status == 303              # sem entrar
    with pytest.raises(AcessoNegado):
        fluxo.n.abrir_evidencia(Ator.de("usuario-sintetico-77", Papel.TECNICO_CAMPO), ev.id)     # outra equipe
    arquivo = fluxo.n.saida / "evidencias" / ev.sha256
    arquivo.write_bytes(FOTO_SINTETICA + b"x")
    assert fluxo.c["coord"].get(f"/evidencia/{ev.id}").status == 409
    assert fluxo.n.trilha.eventos[-1].acao == "EVIDENCIA_NAO_CONFERE"
    arquivo.unlink()
    with pytest.raises(ErroGaema, match="não encontrado"):
        fluxo.n.abrir_evidencia(fluxo.a["coord"], ev.id)


def test_calculo_vencido_e_vistoria_de_fora_sao_avisados(fluxo):  # noqa: F811
    fluxo.enviar("coord", "diagnostico", vistoria=fluxo.vistoria)
    assert "não vale mais" not in fluxo.ver("revisor", "/analise") and "não cobre toda" not in fluxo.ver("revisor", "/analise")
    _voltar_ao_campo(fluxo)
    ponto = fluxo.lista(E.PontoAmostral)[0]
    outra = dataclasses.replace(fluxo.n.repo.obter(E.CampanhaVistoria, fluxo.vistoria), versao=1,
                                id="7d6a4a53-0000-4000-8000-00000000000a", objetivo="Segunda vistoria sintética")
    fluxo.n.registrar(fluxo.a["coord"], outra)
    fluxo.n.registrar(fluxo.a["tecnico"], dataclasses.replace(
        ponto, id="7d6a4a53-0000-4000-8000-00000000000b", campanha_id=outra.id, codigo="P77", chave_idempotencia="outra:P77"))
    _ate_conferencia(fluxo)
    for quem in ("revisor", "membro", "coord"):
        t = fluxo.ver(quem, "/analise")
        assert "Este cálculo não vale mais" in t and "não cobre toda a demanda" in t and "Segunda vistoria sintética" in t, quem


def test_clique_duplo_nao_grava_em_dobro_e_conteudo_mudado_e_recusado(fluxo):  # noqa: F811
    fluxo.ate_tratativa()

    def envio(rota):
        t = fluxo.ver("membro", "/acompanhamento")
        return re.search(rf'/{rota}"><input type="hidden" name="envio" value="([^"]+)"', t).group(1)
    for rota, cls, dados in (
            ("providencia", E.Providencia, {"tipo": "OUTRA", "descricao": "providência sintética"}),
            ("plano", E.PlanoRecuperacao, {"tipo": "RENOVACAO", "objetivos": "objetivo sintético", "acoes": "a\r\nb"}),
            ("marco", E.MarcoMonitoramento, {"descricao": "marco sintético", "data_prevista": AMANHA, "indicador": "vistoria"})):
        if rota == "marco":
            dados["plano"] = fluxo.lista(E.PlanoRecuperacao)[0].id
        e = envio(rota)
        fluxo.enviar("membro", rota, envio=e, **dados)
        fluxo.enviar("membro", rota, envio=e, **dados)
        assert "O que houve" not in fluxo.ver("membro", "/acompanhamento") and len(fluxo.lista(cls)) == 1
        campo = "indicador" if rota == "marco" else "descricao" if rota == "providencia" else "acoes"
        fluxo.enviar("membro", rota, envio=e, **{**dados, campo: "" if rota != "providencia" else "outro conteúdo sintético"})
        assert "já foi enviado com outro conteúdo" in fluxo.ver("membro", "/acompanhamento") and len(fluxo.lista(cls)) == 1


def test_texto_no_limite_com_quebras_de_linha_e_aceito_inteiro(fluxo):  # noqa: F811
    diag = fluxo.ate_revisao()
    texto = "\r\n".join(["x" * 99] * 20) + "y"                                 # 2.000 no navegador, 2.019 no envio
    fluxo.enviar("revisor", "revisao", diagnostico=diag.id, resultado="APROVADO", fundamentacao=texto)
    assert fluxo.lista(E.RevisaoTecnica)[0].fundamentacao == texto.replace("\r\n", "\n")


def test_texto_longo_sem_espaco_nao_impede_o_relatorio_em_pdf(fluxo):  # noqa: F811
    fluxo.ate_tratativa()
    fluxo.enviar("membro", "providencia", tipo="OUTRA", descricao="W" * 2000)
    fluxo.enviar("membro", "plano", tipo="RECUPERACAO", objetivos="objetivo sintético")
    fluxo.enviar("membro", "marco", plano=fluxo.lista(E.PlanoRecuperacao)[0].id, descricao="W" * 300, indicador="W" * 300,
                 data_prevista=AMANHA)
    assert len(fluxo.lista(E.MarcoMonitoramento)) == 1
    _, pdf = fluxo.n.emitir_relatorio(fluxo.a["coord"], fluxo.did, FormatoRelatorio.PDF, motivo_reemissao="reemissão sintética")
    assert pdf.read_bytes().startswith(b"%PDF")


def test_dono_do_aparelho_e_chamado_a_sincronizar_so_pela_demanda_certa(com_campo):  # noqa: F811
    amb, app, campo = com_campo
    tec = Cliente(app).entrar("tecnico")
    _etapa1(tec, amb)
    for caminho, dados in (("visto", VISTO), ("ambiente", {}), ("conferir", {}), ("salvar", {})):
        tec.post(f"/campo/coleta/{caminho}", dados)
    vistoria = amb.c["CampanhaVistoria"][0].id
    assert campo.por_enviar({vistoria}) > 0 and campo.por_enviar({"vistoria de outra demanda"}) == 0
    amb.central.repo.atualizar(dataclasses.replace(d := amb.central.repo.obter(E.Demanda, amb.demanda_id),
                                                   estado=S.AGUARDANDO_SINCRONIZACAO, estado_anterior=S.EM_CAMPO), d.versao)
    aviso, url = "ainda não chegaram à central", f"/demanda/{amb.demanda_id}"
    t = tec.get(url).texto
    assert aviso in t and "Você pode agir." in t and "Técnico de campo" in L.quem_age(S.AGUARDANDO_SINCRONIZACAO)
    dono, campo.dispositivo.ator = campo.dispositivo.ator, Ator.de("usuario-sintetico-78", Papel.TECNICO_CAMPO)
    assert aviso not in tec.get(url).texto                                     # aparelho de outro técnico
    campo.dispositivo.ator = dono
    tec.post("/campo/sincronizar")
    assert campo.por_enviar({vistoria}) == 0 and aviso not in tec.get(url).texto
