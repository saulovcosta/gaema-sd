"""Relatório em PDF (reportlab). `invariant=1`: mesmos dados → mesmo arquivo, byte a byte."""

from __future__ import annotations

import io
from xml.sax.saxutils import escape

from reportlab.graphics.shapes import FILL_EVEN_ODD, Circle, Drawing, Path, Rect, String
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Image, KeepTogether, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from .html import data_br
from .institucional import LOGO_PIXELS, logo_bytes
from .mapa import ALTURA, LARGURA, projecao

_EST = getSampleStyleSheet()
_P = ParagraphStyle("p", parent=_EST["BodyText"], fontSize=9, leading=11.5)
_PEQ = ParagraphStyle("peq", parent=_P, fontSize=7.5, leading=9)
_H1 = ParagraphStyle("h1", parent=_EST["Heading1"], fontSize=15)
_H2 = ParagraphStyle("h2", parent=_EST["Heading2"], fontSize=11.5, spaceBefore=10, keepWithNext=1)
_INST = ParagraphStyle("inst", parent=_P, fontSize=11, leading=14, fontName="Helvetica-Bold")
_LINHA = ParagraphStyle("linha", parent=_P, fontSize=9.5, alignment=1, fontName="Helvetica-Bold", spaceAfter=8)
LARGURA_UTIL = 21.0 * cm - 2 * 1.6 * cm
_FAIXA = ParagraphStyle("faixa", parent=_P, fontSize=11, textColor=colors.HexColor("#8a1c1c"),
                        borderColor=colors.HexColor("#8a1c1c"), borderWidth=1.5, borderPadding=6,
                        alignment=1, spaceBefore=6, spaceAfter=10)


def _t(valor) -> str:
    return escape("—" if valor is None or valor == "" else str(valor))


def _par(texto, estilo=_P) -> Paragraph:
    return Paragraph(_t(texto), estilo)


def _larguras_se_nao_couber(dados: list[list]) -> list[float] | None:
    """Palavra muito longa (texto livre sem espaço) não cabe na largura automática e derrubava a emissão. Nesse caso a
    largura vira fixa e a palavra é quebrada: coluna estreita fica como está e as largas dividem o que sobra."""
    minimas = [max(c.minWidth() if isinstance(c, Paragraph) else 0 for c in coluna) + 13 for coluna in zip(*dados)]
    if sum(minimas) <= LARGURA_UTIL:
        return None
    livres, sobra, larguras = set(range(len(minimas))), LARGURA_UTIL, [0.0] * len(minimas)
    while estreitas := {i for i in livres if minimas[i] <= sobra / len(livres)}:
        for i in estreitas:
            larguras[i] = minimas[i]
        livres -= estreitas
        sobra -= sum(minimas[i] for i in estreitas)
    for i in livres:
        larguras[i] = sobra / len(livres)
    return larguras


def _tabela(cabecalho: list[str], linhas: list[list], larguras=None) -> Table:
    dados = [[Paragraph(f"<b>{_t(c)}</b>", _PEQ) for c in cabecalho]]
    dados += [[Paragraph(_t(v), _PEQ) for v in linha] for linha in linhas] or \
        [[Paragraph("Nenhum registro.", _PEQ)] + [""] * (len(cabecalho) - 1)]
    # splitInRow: linha mais alta que a página (texto longo) continua na página seguinte em vez de impedir a emissão
    t = Table(dados, colWidths=larguras or _larguras_se_nao_couber(dados), repeatRows=1, spaceBefore=4, spaceAfter=8, splitInRow=1)
    t.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
                           ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#eeeeee")),
                           ("VALIGN", (0, 0), (-1, -1), "TOP")]))
    return t


def _cabecalho(dados: dict) -> Table | Paragraph:
    """Logo (de assets/) + nome da instituição. Sem o arquivo do logo, só o texto."""
    nome = Paragraph(_t(dados["instituicao"]), _INST)
    b = logo_bytes()
    if not b:
        return nome
    largura = 6.5 * cm
    logo = Image(io.BytesIO(b), width=largura, height=largura * LOGO_PIXELS[1] / LOGO_PIXELS[0])
    t = Table([[logo, nome]], colWidths=[largura + 0.4 * cm, LARGURA_UTIL - largura - 0.4 * cm])
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "MIDDLE"), ("LEFTPADDING", (0, 0), (0, 0), 0),
                           ("LINEBELOW", (0, 0), (-1, 0), 1, colors.grey), ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]))
    return t


# Larguras fixas da tabela de pontos: coordenadas e "Longitude" em uma linha (soma ≤ largura útil).
LARGURAS_PONTOS = [1.4 * cm, 2.5 * cm, 2.7 * cm, 2.2 * cm, 3.6 * cm, 3.6 * cm]


def _mapa(dados: dict) -> Drawing:
    projetar, poligonos = projecao(dados["area"]["geometria_wkt"], dados["pontos"])
    fator = LARGURA_UTIL / LARGURA
    d = Drawing(LARGURA * fator, ALTURA * fator)
    d.add(Rect(0, 0, LARGURA * fator, ALTURA * fator, fillColor=colors.white, strokeColor=colors.grey))
    if projetar:
        for aneis in poligonos:
            forma = Path(fillColor=colors.HexColor("#e8f0e0"), strokeColor=colors.HexColor("#2f5d1e"),
                         fillMode=FILL_EVEN_ODD)   # vazio interno do polígono fica sem preenchimento
            for anel in aneis:
                for i, c in enumerate(anel):
                    x, y = projetar(*c[:2])
                    (forma.lineTo if i else forma.moveTo)(x * fator, (ALTURA - y) * fator)
                forma.closePath()
            d.add(forma)
        for p in dados["pontos"]:
            x, y = projetar(p["longitude"], p["latitude"])
            d.add(Circle(x * fator, (ALTURA - y) * fator, 4.5, fillColor=colors.HexColor("#8a1c1c")))
            d.add(String(x * fator + 6, (ALTURA - y) * fator + 4, p["codigo"], fontSize=9, fontName="Helvetica"))
    d.add(String(6, 4, "Esquema sem escala; norte para cima", fontSize=7, fontName="Helvetica"))
    return d


def renderizar(dados: dict) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=1.6 * cm, rightMargin=1.6 * cm, topMargin=1.5 * cm,
                            bottomMargin=1.5 * cm, title=f"{dados['titulo']} (versão {dados['versao']['numero']})",
                            author="GAEMA SD (protótipo local)", subject="Relatório de diagnóstico",
                            lang="pt-BR", invariant=1)
    s = [_cabecalho(dados), Spacer(1, 6)]
    if dados["rotulo_prototipo"]:
        s.append(Paragraph(f"<b>{_t(dados['rotulo_prototipo'])}</b>", _FAIXA))
    if dados["sintetico"]:
        s.append(Paragraph("<b>DADOS SINTÉTICOS — documento de desenvolvimento</b>", _FAIXA))
    s += [Paragraph(_t(dados["linha_institucional"]), _LINHA), Paragraph(_t(dados["titulo"]), _H1)]
    v = dados["versao"]
    s.append(_par(f"Versão do relatório: {v['numero']} · emitido em {data_br(v['gerado_em'])} por {v['gerado_por']}"
                  + (f" · motivo da reemissão: {v['motivo_reemissao']}" if v["motivo_reemissao"] else "")))

    dm = dados["demanda"]
    s += [Paragraph("1. Identificação da demanda", _H2),
          _tabela(["Campo", "Valor"], [["Identificador", dm["id"]], ["Título", dm["titulo"]],
                                       ["Situação no fluxo", dm["estado"]],
                                       ["Referência interna", dm["referencia_interna"]],
                                       ["Critério de priorização (escolhido por pessoa)",
                                        " — ".join(x for x in (dm["criterio_priorizacao"], dm["motivo_priorizacao"]) if x)]],
                  [5 * cm, 12.6 * cm]),
          _tabela(["Origem", "Data", "Descrição", "Documento de referência"],
                  [[a["origem"], data_br(a["data"]), a["descricao"], a["referencia_documento"]] for a in dados["alertas"]]),
          Paragraph("2. Objetivo", _H2), _par(dm["objetivo"]),
          _par(f"Objetivo da vistoria: {dados['campanha']['objetivo']} (planejada para "
               f"{data_br(dados['campanha']['data_planejada'])}; acesso: {dados['campanha']['condicao_acesso']}"
               + (f" — {dados['campanha']['nota_acesso']}" if dados["campanha"]["nota_acesso"] else "") + ")."),
          KeepTogether([Paragraph("3. Área e mapa", _H2),   # título não fica órfão longe do mapa
                        _par(f"Área de interesse: {dados['area']['descricao']}. Recorte geográfico de análise; não "
                             "identifica imóvel, cadastro, ocupante ou responsável."), _mapa(dados)])]
    if dados["area"]["cruzamentos"]:
        s += [_par("Cruzamentos territoriais (indícios espaciais, não titularidade):"),
              _tabela(["Camada", "Identificador externo", "Sobreposição (%)", "Observação"],
                      [[c["camada"], c["identificador_externo"], c["sobreposicao_percentual"], c["observacao"]]
                       for c in dados["area"]["cruzamentos"]])]
    s += [Paragraph("4. Fontes de dados", _H2),
          _tabela(["Nome", "Tipo", "Provedor", "Data", "Resolução (m)", "Autorização", "Proveniência"],
                  [[f["nome"], f["tipo"], f["provedor"], data_br(f["data_referencia"]), f["resolucao_m"],
                    f["autorizacao_uso"], f["proveniencia"]] for f in dados["fontes"]])]
    if dados["sinais"]:
        s += [_par("Sinais remotos (indicativos; não são conclusão):"),
              _tabela(["Sinal", "Valor", "Data", "Método"],
                      [[x["nome"], "—" if x["valor"] is None else f"{x['valor']} {x['unidade']}".strip(),
                        data_br(x["data_referencia"]), x["metodo"]] for x in dados["sinais"]])]
    s += [Paragraph("5. Metodologia e versão do protocolo", _H2)]
    m = dados["metodologia"]
    s += [_par(f"Protocolo {m['protocolo']}, versão {m['versao']}, modo {m['modo']}. {m['descricao']}"),
          _par(f"Hash da definição do protocolo: {m['hash_definicao']}", _PEQ),
          _par(f"Hash das entradas de campo usadas: {m['hash_entradas']}", _PEQ)]
    if m["regras"]:
        s.append(_tabela(["Regra", "Categoria", "Descrição"],
                         [[r["id"], f"{r['categoria']} — {m['categorias'][r['categoria']]}", r["descricao"]]
                          for r in m["regras"]]))
    if m["metodo_penetrometria"]:
        s.append(_par(f"Penetrometria: {m['metodo_penetrometria']}"))
    s += [Paragraph("6. Equipe", _H2), _par(dados["equipe"]["nome"]),
          _tabela(["Usuário", "Papel", "Função"],
                  [[x["usuario"], x["papel"], x["funcao"]] for x in dados["equipe"]["membros"]]),
          Paragraph("7. Pontos amostrados", _H2),
          _tabela(["Ponto", "Latitude", "Longitude", "Precisão (m)", "Alerta de GPS", "Capturado em"],
                  [[p["codigo"], f"{p['latitude']:.6f}", f"{p['longitude']:.6f}",
                    "não informada" if p["precisao_gps_m"] is None else f"{p['precisao_gps_m']}",
                    "acima do limite operacional" if p["gps_ruim"] else "—", data_br(p["capturado_em"])]
                   for p in dados["pontos"]], LARGURAS_PONTOS),
          Paragraph("8. Observações de campo", _H2),
          _tabela(["Ponto", "Variável", "Valor", "Unidade", "Nota"],
                  [[o["ponto"], o["variavel"], o["valor_bruto"], o["unidade_bruta"], o["nota"]]
                   for o in dados["observacoes"]]),
          Paragraph("9. Medições de resistência à penetração", _H2),
          _tabela(["Ponto", "Repetição", "Profundidade", "Resistência", "Umidade"],
                  [[x["ponto"], x["repeticao"], f"{x['profundidade_bruta']} {x['profundidade_unidade']}",
                    f"{x['resistencia_bruta']} {x['resistencia_unidade']}", x["contexto_umidade"]]
                   for x in dados["medicoes"]])]
    if dados["resultado"]["penetrometria"]:
        s.append(_tabela(["Ponto", "Prof. (cm)", "Repetições", "Mín. (kPa)", "Máx. (kPa)", "Média (kPa)"],
                         [[x["ponto"], x["profundidade_cm"], x["n"], x["min_kpa"], x["max_kpa"], x["media_kpa"]]
                          for x in dados["resultado"]["penetrometria"]]))
    s += [Paragraph("10. Evidências", _H2),
          _tabela(["Categoria", "Arquivo", "Ponto", "Registrado por", "Data declarada", "Coord. declarada", "SHA-256"],
                  [[e["categoria"], f"{e['nome']} ({e['tipo']}, {e['tamanho_bytes']} bytes)", e["ponto"],
                    e["registrado_por"], data_br(e["data_declarada"]), e["coordenada_declarada"], e["sha256"]] for e in dados["evidencias"]],
                  [2.2 * cm, 3.0 * cm, 1.2 * cm, 2.3 * cm, 2.3 * cm, 2.3 * cm, 4.3 * cm]),
          Paragraph("11. Resultado computado", _H2), _par(dados["resultado"]["rotulo_validade"])]
    r = dados["resultado"]
    if r["categoria_resumo"]:
        s.append(_par(f"Categorias por ponto: {r['categoria_resumo']}."))
    if dados["rotulo_prototipo"]:
        s.append(_tabela(["Ponto", "Categoria descritiva", "Regras disparadas", "Não avaliáveis (motivo)"],
                         [[p["codigo"], p["categoria"], ", ".join(p["disparadas"]) or "nenhuma",
                           "; ".join(f"{a}: {b}" for a, b in p["nao_avaliaveis"]) or "—"] for p in r["por_ponto"]]))
    s += [_par(linha) for linha in r["texto"].splitlines()]
    rv = dados["revisao"]
    s += [Paragraph("12. Revisão técnica", _H2),
          _par(f"Resultado: {rv['resultado']}, por {rv['revisor']} em {data_br(rv['revisado_em'])}."),
          _par(f"Fundamentação: {rv['fundamentacao']}")]
    if rv["ressalvas"]:
        s.append(_par(f"Ressalvas: {rv['ressalvas']}"))
    s.append(Paragraph("13. Limitações", _H2))
    s += [_par(f"• {x}") for x in dados["limitacoes"]]
    s += [_par(f"Hipótese alternativa: {x}") for x in dados["hipoteses_alternativas"]]
    s.append(Paragraph("14. Recomendações (plano de recuperação ou renovação)", _H2))
    if not dados["recomendacoes"]:
        s.append(_par("Nenhum plano registrado até a emissão desta versão."))
    for rec in dados["recomendacoes"]:
        s.append(_par(f"{rec['tipo']}: {rec['objetivos']}"
                      + (f" (prazo: {rec['prazo_meses']} meses)" if rec["prazo_meses"] else "")))
        s += [_par(f"• {a}") for a in rec["acoes"]]
    if dados["providencias"]:
        s.append(_tabela(["Tipo", "Descrição", "Decidido por", "Em"],
                         [[p["tipo"], p["descricao"], p["decidido_por"], data_br(p["decidido_em"])]
                          for p in dados["providencias"]]))
    s += [Paragraph("15. Monitoramento", _H2),
          _tabela(["Marco", "Indicador", "Previsto", "Verificado", "Situação"],
                  [[x["descricao"], x["indicador"], data_br(x["data_prevista"]), data_br(x["data_verificada"]), x["situacao"], x["nota"] or "—"]
                   for x in dados["monitoramento"]]),
          Paragraph("16. Versão do relatório e histórico", _H2),
          _par(f"Esta é a versão {v['numero']}. Toda correção gera nova versão; as anteriores são preservadas.")]
    if v["historico"]:
        s.append(_tabela(["Versão", "Formato", "Emitida em", "Motivo", "Hash"],
                         [[h["numero"], h["formato"], data_br(h["gerado_em"]), h["motivo"], h["hash"]]
                          for h in v["historico"]]))
    s += [Paragraph("Avisos", _H2)] + [_par(f"• {a}") for a in dados["avisos"]]
    s += [Spacer(1, 8), _par("GAEMA SD — protótipo local. Não integrado a sistemas institucionais.", _PEQ)]
    doc.build(s)
    return buf.getvalue()
