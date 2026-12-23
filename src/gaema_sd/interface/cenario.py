"""Cenário SINTÉTICO extra para a interface: uma segunda demanda já em campo, para o aparelho simulado ter missão, e
áreas candidatas importadas (origem e incerteza declaradas) para a tela "Áreas candidatas" não ficar vazia.

Usa só o caminho normal do núcleo (registrar, transitar). Nada aqui corresponde a área, pessoa ou procedimento real.
"""

from __future__ import annotations

import json
from datetime import date, datetime, timezone

from ..demo import ATORES
from ..dominio import entidades as E
from ..dominio.enums import Estado, OrigemAlerta, OrigemAreaInteresse, Papel, Proveniencia, TipoFonte
from ..dominio.enums import VariavelCampo as V
from ..nucleo import Nucleo

# polígono inventado, deslocado da área da demonstração
POLIGONO_CAMPO = "POLYGON ((-48.470 -10.470, -48.458 -10.470, -48.458 -10.459, -48.470 -10.459, -48.470 -10.470))"


def preparar_vistoria_em_campo(n: Nucleo, *, titulo: str = "Demanda sintética de treino em campo",
                               poligono: str = POLIGONO_CAMPO) -> str:
    a = ATORES
    sint = {"sintetico": True}
    fonte, _ = n.registrar(a["analista"], E.FonteDado(nome="Mosaico sintético 2", tipo=TipoFonte.CAMADA_RASTER,
                                                      provedor="GERADOR SINTÉTICO", data_referencia=date(2026, 1, 1),
                                                      resolucao_m=10.0, proveniencia=Proveniencia.AUTORAL, **sint))
    cand, _ = n.registrar(a["analista"], E.AreaCandidata(geometria_wkt=poligono, fonte_ids=[fonte.id],
                                                         data_deteccao=date(2026, 9, 1), metodo_selecao="seleção manual sintética",
                                                         **sint))
    alerta, _ = n.registrar(a["analista"], E.Alerta(origem=OrigemAlerta.PECA_INFORMACAO_TECNICA,
                                                    descricao="Indício remoto sintético (treino de campo)",
                                                    data_alerta=date(2026, 9, 2), area_candidata_id=cand.id,
                                                    referencia_documento="Peça de Informação Técnica SINTÉTICA nº 0002/2026", **sint))
    area, _ = n.registrar(a["analista"], E.AreaInteresse(geometria_wkt=poligono, descricao="Área Sintética de Treino",
                                                         origem=OrigemAreaInteresse.DE_CANDIDATA, area_candidata_id=cand.id, **sint))
    equipe, _ = n.registrar(a["coord"], E.Equipe(nome="Equipe Sintética de Treino", membros=[
        E.MembroEquipe(usuario_id=a["tecnico"].id, papel=Papel.TECNICO_CAMPO, funcao="vistoria"),
        E.MembroEquipe(usuario_id=a["coord"].id, papel=Papel.COORDENADOR, funcao="coordenação")], **sint))
    protocolo = n.repo.listar(E.VersaoProtocolo)[0]
    demanda, _ = n.registrar(a["coord"], E.Demanda(titulo=titulo,
                                                   objetivo="Treinar a coleta no aparelho simulado.", alerta_ids=[alerta.id],
                                                   area_candidata_id=cand.id, area_interesse_id=area.id, equipe_id=equipe.id, **sint))
    d = demanda.id
    n.transitar(a["sistema"], d, Estado.ALERTA)
    n.transitar(a["analista"], d, Estado.EM_TRIAGEM)
    n.transitar(a["membro"], d, Estado.DEMANDA_ABERTA, motivo="Abertura para treino de campo (sintético).")
    n.transitar(a["coord"], d, Estado.ATRIBUIDA)
    n.registrar(a["coord"], E.CampanhaVistoria(demanda_id=d, equipe_id=equipe.id, versao_protocolo_id=protocolo.id,
                                               objetivo="Vistoria de treino", data_planejada=date(2026, 10, 5),
                                               pacote_offline="missão sintética de treino", **sint))
    n.transitar(a["coord"], d, Estado.PLANEJADA)
    n.transitar(a["tecnico"], d, Estado.EM_CAMPO)
    return d


POLIGONO_REVISAO = "POLYGON ((-48.440 -10.470, -48.428 -10.470, -48.428 -10.459, -48.440 -10.459, -48.440 -10.470))"


def preparar_revisao_pendente(n: Nucleo) -> str:
    """Terceira demanda sintética, com dois pontos coletados e diagnóstico calculado, esperando a revisão técnica: deixa
    experimentar a tela de revisão sem refazer a coleta. A revisão fica para a pessoa que testa."""
    a = ATORES
    d = preparar_vistoria_em_campo(n, titulo="Demanda sintética esperando revisão", poligono=POLIGONO_REVISAO)
    campanha = n.repo.listar_por(E.CampanhaVistoria, "demanda_id", [d])[0]
    quando = datetime(2026, 10, 5, 12, 0, tzinfo=timezone.utc)
    for codigo, lat, lon, vistos in (("R01", -10.466, -48.436, {V.PLANTAS_INVASORAS: "sim", V.CUPINS_MONTICULO: "não"}),
                                     ("R02", -10.463, -48.432, {V.PLANTAS_INVASORAS: "sim"})):
        ponto, _ = n.registrar(a["tecnico"], E.PontoAmostral(
            campanha_id=campanha.id, codigo=codigo, latitude=lat, longitude=lon, precisao_gps_m=5.0, capturado_em=quando,
            dispositivo_id="dispositivo-sintetico", chave_idempotencia=f"revisao:{codigo}", sintetico=True))
        for variavel, valor in vistos.items():
            n.registrar(a["tecnico"], E.Observacao(
                ponto_id=ponto.id, variavel=variavel, valor_bruto=valor, unidade_bruta="presenca", observado_em=quando,
                observador_id=a["tecnico"].id, chave_idempotencia=f"revisao:{codigo}:{variavel.value}", sintetico=True))
    n.transitar(a["tecnico"], d, Estado.AGUARDANDO_SINCRONIZACAO)
    n.transitar(a["coord"], d, Estado.EM_VALIDACAO)
    n.computar_diagnostico(a["coord"], d, campanha.id)
    n.transitar(a["coord"], d, Estado.AGUARDANDO_REVISAO)
    return d


# Três áreas inventadas, longe das demandas da demonstração. Origem e incerteza são texto declarado, não cálculo.
AREAS_CANDIDATAS_DEMO = [
    ((-48.300, -10.600), "2026-09-10"),
    ((-48.280, -10.620), "2026-09-12"),
    ((-48.260, -10.640), "2026-09-15"),
]


def preparar_areas_candidatas(n: Nucleo) -> int:
    """Importa 3 áreas candidatas SINTÉTICAS pelo caminho auditado (Nucleo.importar_candidatas). Nada vira alerta nem
    demanda: isso continua sendo decisão de uma pessoa, na tela. Devolve quantas foram registradas."""
    feicoes = []
    for (lon, lat), data in AREAS_CANDIDATAS_DEMO:
        anel = [[lon, lat], [lon + 0.008, lat], [lon + 0.008, lat + 0.008], [lon, lat + 0.008], [lon, lat]]
        feicoes.append({"type": "Feature", "geometry": {"type": "Polygon", "coordinates": [anel]},
                        "properties": {"data_deteccao": data, "fonte": "Camada sintética de demonstração",
                                       "origem_declarada": "camada sintética de demonstração (dado inventado)",
                                       "incerteza": "limite aproximado, traçado sobre esquema sintético"}})
    texto = json.dumps({"type": "FeatureCollection", "features": feicoes}, ensure_ascii=False)
    return len(n.importar_candidatas(ATORES["analista"], texto, "geojson")["gravados"])
