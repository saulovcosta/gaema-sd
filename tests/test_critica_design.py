"""Consertos da crítica de design (DEC-040): a coleta não perde o que foi digitado, o aviso de vez diz a verdade, cancelar
não é a ação em destaque e o cabeçalho recolhe em tela estreita. Dados sintéticos; aparelho e rede simulados."""

import re

import pytest

from gaema_sd.demo import ATORES
from gaema_sd.dominio.enums import CategoriaEvidencia
from gaema_sd.interface import linguagem as L

from .test_interface import Cliente, cliente, modelo, sistema  # noqa: F401  (fixtures)
from .test_interface_uso import _etapa1, com_campo  # noqa: F401  (fixtures)
from .test_rodada2 import PDF, PNG, ate_etapa3, multipart

AMBIENTE = {"altura": "37", "altura_unidade": "cm", "solo": "Solo sintético", "solo_fonte": "", "geologia": "",
            "geologia_fonte": "", "chuva": "sim", "chuva_nota": ""}
MEDICAO = {"profundidade": "20", "unidade_p": "cm", "resistencia": "1500", "unidade_r": "kpa", "umidade": "seco"}


@pytest.fixture
def tecnico(com_campo):
    amb, app, campo = com_campo
    c = Cliente(app).entrar("tecnico")
    ate_etapa3(c, amb)
    return c, campo


def etapa3(c, rota, foto=None, **extra):
    """Envia a etapa 3 como o navegador: um formulário só, com o texto e o campo de arquivo (vazio ou não)."""
    corpo, ct = multipart({"csrf": c.csrf, **AMBIENTE, "categoria": CategoriaEvidencia.FOTO_SOLO.value, **extra},
                          {"foto": foto or ("", "application/octet-stream", b"")})
    return c.pedir("POST", rota, corpo=corpo, tipo=ct)


# ---------------------------------------------------------------- a coleta não perde o que foi digitado

def test_anexar_foto_guarda_o_texto_da_etapa(tecnico):
    c, campo = tecnico
    etapa3(c, "/campo/coleta/foto", ("p.png", "image/png", PNG))
    r = campo.rascunho()
    assert r["ambiente"]["altura"] == "37" and r["ambiente"]["chuva"] == "sim" and len(r["fotos"]) == 1 and r["etapa"] == 3
    assert 'value="Solo sintético"' in c.get("/campo/coleta").texto
    c.post("/campo/coleta/foto/remover", {**AMBIENTE, "altura": "38", "sha256": r["fotos"][0]["sha256"], "foto": ""})
    r = campo.rascunho()
    assert r["fotos"] == [] and r["ambiente"]["altura"] == "38"


def test_foto_recusada_tambem_guarda_o_texto(tecnico):
    c, campo = tecnico
    for foto in (None, ("doc.pdf", "application/pdf", PDF)):
        etapa3(c, "/campo/coleta/foto", foto, solo="Texto digitado")
        assert campo.rascunho()["ambiente"]["solo"] == "Texto digitado" and campo.rascunho()["fotos"] == []


def test_seguir_leva_a_foto_escolhida_e_nao_anexada(tecnico):
    c, campo = tecnico
    etapa3(c, "/campo/coleta/ambiente", ("doc.pdf", "application/pdf", PDF))
    assert campo.rascunho()["etapa"] == 3 and campo.rascunho()["fotos"] == []      # recusada: não segue calada
    etapa3(c, "/campo/coleta/ambiente", ("p.png", "image/png", PNG))
    assert campo.rascunho()["etapa"] == 4 and len(campo.rascunho()["fotos"]) == 1


def test_seguir_anota_a_medicao_digitada(tecnico):
    c, campo = tecnico
    etapa3(c, "/campo/coleta/ambiente")
    c.post("/campo/coleta/conferir", MEDICAO)
    r = campo.rascunho()
    assert r["etapa"] == 5 and [m["resistencia"] for m in r["medicoes"]] == ["1500"]
    assert "20 cm: 1500 kPa" in c.get("/campo/coleta").texto


def test_medicao_incompleta_nao_segue_e_continua_na_tela(tecnico):
    c, campo = tecnico
    etapa3(c, "/campo/coleta/ambiente")
    for rota in ("/campo/coleta/conferir", "/campo/coleta/medicao"):
        c.post(rota, {**MEDICAO, "profundidade": ""})
        r = campo.rascunho()
        assert r["etapa"] == 4 and r["medicoes"] == []
        assert 'name="resistencia" value="1500"' in c.get("/campo/coleta").texto
    c.post("/campo/coleta/conferir", {**MEDICAO, "profundidade": "", "resistencia": ""})     # nada digitado: segue sem medição
    assert campo.rascunho()["etapa"] == 5 and campo.rascunho()["medicoes"] == []


def test_desfazer_mantem_o_que_esta_sendo_digitado(tecnico):
    c, campo = tecnico
    etapa3(c, "/campo/coleta/ambiente")
    c.post("/campo/coleta/medicao", MEDICAO)
    c.post("/campo/coleta/desfazer", {**MEDICAO, "resistencia": "1600"})
    assert campo.rascunho()["medicoes"] == [] and campo.rascunho()["digitando"]["resistencia"] == "1600"


def test_voltar_guarda_o_que_foi_digitado_em_cada_etapa(tecnico, com_campo):
    c, campo = tecnico
    etapa3(c, "/campo/coleta/ambiente")
    c.post("/campo/coleta/conferir", {**MEDICAO, "voltar": "1"})
    assert campo.rascunho()["etapa"] == 3 and campo.rascunho()["digitando"]["profundidade"] == "20"
    etapa3(c, "/campo/coleta/ambiente", altura="valor em revisão", voltar="1")       # voltar não exige campo válido
    assert campo.rascunho()["etapa"] == 2 and campo.rascunho()["ambiente"]["altura"] == "valor em revisão"
    c.post("/campo/coleta/visto", {"SULCOS": "sim", "hipotese": "pisoteio", "voltar": "1"})
    r = campo.rascunho()
    assert r["etapa"] == 1 and r["presenca"]["SULCOS"] == "sim" and r["hipotese"] == "pisoteio"
    assert c.post("/campo/coleta/ponto", {"codigo": "P99", "voltar": "1"}).cab["location"] == ["/campo"]
    assert campo.rascunho()["codigo"] == "P99"


def test_enter_no_campo_aciona_o_botao_certo(tecnico):
    """Enter aciona o primeiro botão de envio do formulário: não pode ser retirar, desfazer nem voltar."""
    c, campo = tecnico
    etapa3(c, "/campo/coleta/foto", ("p.png", "image/png", PNG))
    primeiro = lambda: re.search(r"<button[^>]*>([^<]*)", c.get("/campo/coleta").texto.split('<nav aria-label="Etapas')[1]).group(1)
    assert primeiro() == "Salvar e seguir"
    etapa3(c, "/campo/coleta/ambiente")
    c.post("/campo/coleta/medicao", MEDICAO)
    assert primeiro() == "Anotar repetição" and "Desfazer a última repetição" in c.get("/campo/coleta").texto


# ---------------------------------------------------------------- aviso de vez e cancelamento

def _demanda(sistema, usuario):
    c = cliente(sistema, usuario)
    return c.get(re.search(r'href="(/demanda/[0-9a-f-]{36})"', c.get("/painel").texto).group(1)).texto


def test_quem_so_pode_cancelar_nao_le_voce_pode_agir(sistema):
    coord, membro = _demanda(sistema, "coord"), _demanda(sistema, "membro")
    assert "Você pode agir." not in coord and "Você pode registrar os dados desta etapa" in coord
    cancelar = {"destino": "CANCELADA_JUSTIFICADA", "papeis": ["COORDENADOR"], "disponivel": True}
    assert "só pode registrar um problema ou cancelar" in L.vez_de(ATORES["coord"], [cancelar])
    assert "Você pode agir." in membro


def test_vez_com_condicao_pendente():
    t = {"destino": "AGUARDANDO_REVISAO", "papeis": ["COORDENADOR"], "disponivel": False}
    assert "É a sua vez" in L.vez_de(ATORES["coord"], [t])
    assert L.vez_de(ATORES["tecnico"], [t]) == "Seu papel não move esta situação."


def test_cancelar_fica_recolhido_e_sem_destaque(sistema):
    t = _demanda(sistema, "coord")
    recolhido = t[t.index('<details class="recolhido">'):t.index("</details>")]
    botao = re.search(r"<button[^>]*>Mover para: Cancelada", t).group(0)
    assert 'class="perigo"' in botao and botao in recolhido
    assert "Mover para: Encerrada" not in recolhido


# ---------------------------------------------------------------- cabeçalho em tela estreita

def test_menu_unico_recolhivel_sem_javascript(sistema):
    t = cliente(sistema, "coord").get("/painel").texto
    assert t.count('<nav class="abas"') == 1 and "<script" not in t
    assert '<input type="checkbox" id="abrir-menu"' in t and '<label for="abrir-menu" class="menu-botao">Menu</label>' in t
    assert re.search(r"menu-estado:focus-visible ~ \.barra \.menu-botao \{ outline", t)          # foco visível no teclado
