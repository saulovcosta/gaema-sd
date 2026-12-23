"""Reúne, a partir do banco, todos os dados de um relatório (seções do §12 do prompt).

Função determinística: mesmos registros + mesmos parâmetros → mesmos dados.
Não lê imóvel, proprietário nem conclusão jurídica (não existem no modelo).
"""

from __future__ import annotations

import json
from datetime import datetime
from typing import Optional

from ..config import endosso as endosso_config
from ..dominio import entidades as E
from ..dominio import rotulos as R
from ..dominio.enums import ModoProtocolo, ResultadoRevisao, VariavelCampo
from ..dominio.serializacao import para_dict
from ..erros import ErroGaema, RegistroNaoEncontrado
from .institucional import INSTITUICAO, linha_institucional

AVISOS_FIXOS = [
    "Este relatório organiza dados técnicos. Não conclui autoria, ilicitude, dano jurídico, responsabilidade "
    "nem nexo causal; essas conclusões são sempre humanas.",
    "Sinal remoto, vistoria, resultado computado, revisão técnica e providência institucional são etapas distintas.",
    "Hash (SHA-256) comprova que um arquivo não mudou desde o registro; não é prova material absoluta.",
    "Data, hora e coordenadas de fotos (EXIF/GPS) são declarações do dispositivo, não verdade inquestionável.",
    "Dados SINTÉTICOS de desenvolvimento quando assim marcados.",
]

APROVACOES = (ResultadoRevisao.APROVADO, ResultadoRevisao.APROVADO_COM_RESSALVAS)


def evidencias_trocadas(por_gravacao: list[E.Evidencia]) -> dict[str, str]:
    """Evidência que não vale mais → a que vale. Recebe as evidências na ordem de gravação. Duas correções da mesma
    evidência: vale a gravada por último; a original e a correção anterior apontam para ela. Regra única do relatório e da tela."""
    vale = {e.substitui_evidencia_id: e.id for e in por_gravacao if e.substitui_evidencia_id}
    return {e.id: atual for e in por_gravacao
            if (atual := vale.get(e.id) or vale.get(e.substitui_evidencia_id)) and atual != e.id}


def _obter(repo, cls, id_):
    if not id_:
        return None
    try:
        return repo.obter(cls, id_)
    except RegistroNaoEncontrado:
        return None


def diagnostico_vigente(repo, demanda_id: str) -> Optional[E.Diagnostico]:
    diags = repo.listar_por(E.Diagnostico, "demanda_id", [demanda_id])
    substituidos = {d.substitui_diagnostico_id for d in diags if d.substitui_diagnostico_id}
    vigentes = [d for d in diags if d.id not in substituidos]
    return vigentes[-1] if vigentes else None


def revisao_aprovada(repo, demanda_id: str, diagnostico_id: str, eventos) -> Optional[E.RevisaoTecnica]:
    """Revisão que autorizou DIAGNOSTICO_EMITIDO: do revisor que fez a transição, aprovada.

    Usa a ordem de gravação (não a data declarada). Se a revisão mais recente do diagnóstico
    não for aprovação, não há revisão válida para o relatório.
    """
    transicoes = [e for e in eventos if e.acao == "TRANSICAO" and e.entidade_id == demanda_id
                  and e.estado_destino == "DIAGNOSTICO_EMITIDO"]
    revs = repo.listar_por(E.RevisaoTecnica, "diagnostico_id", [diagnostico_id])
    if not transicoes or not revs or revs[-1].resultado not in APROVACOES:
        return None
    autor = transicoes[-1].ator_id
    candidatas = [r for r in revs if r.revisor_id == autor and r.resultado in APROVACOES]
    return candidatas[-1] if candidatas else None


def _texto_legivel(texto: str, modo: ModoProtocolo) -> str:
    """Resumo do motor com nomes no lugar dos códigos. O texto gravado no diagnóstico não muda."""
    linhas = [_variavel_no_inicio(x) for x in texto.replace(f"(modo {modo.value})", f"(modo {R.MODO[modo]})").splitlines()]
    return "\n".join(linhas)


def _variavel_no_inicio(linha: str) -> str:
    inicio, sep, resto = linha.partition(": ")
    return R.variaveis_no_texto(inicio) + sep + resto


def montar(repo, demanda_id: str, *, numero_versao: int, gerado_em: datetime, gerado_por: str, eventos,
           motivo_reemissao: str = "", anteriores: list[E.Relatorio] = ()) -> dict:
    demanda = repo.obter(E.Demanda, demanda_id)
    diag = diagnostico_vigente(repo, demanda_id)
    if diag is None:
        raise ErroGaema("demanda sem diagnóstico")
    revisao = revisao_aprovada(repo, demanda_id, diag.id, eventos)
    if revisao is None:
        raise ErroGaema("diagnóstico sem revisão técnica aprovada válida (ou com revisão posterior não aprovada)")
    vp = repo.obter(E.VersaoProtocolo, diag.versao_protocolo_id)
    endosso = endosso_config(ate=gerado_em.date())   # na dúvida, None (sem endosso)
    definicao = json.loads(vp.definicao_json)
    resultado = json.loads(diag.resultado_json)
    campanha = repo.obter(E.CampanhaVistoria, diag.campanha_id)
    equipe = _obter(repo, E.Equipe, campanha.equipe_id)
    area = _obter(repo, E.AreaInteresse, demanda.area_interesse_id)
    candidata = _obter(repo, E.AreaCandidata, demanda.area_candidata_id)
    alertas = [a for a in (_obter(repo, E.Alerta, i) for i in demanda.alerta_ids) if a]
    fontes = [f for f in (_obter(repo, E.FonteDado, i) for i in (candidata.fonte_ids if candidata else [])) if f]

    entradas = json.loads(diag.entradas_canonicas)
    codigos = {p["id"]: p["codigo"] for p in entradas["pontos"]}
    limite_gps = entradas["parametros"]["gps_precisao_maxima_m"]  # valor gravado com o diagnóstico
    pontos = [dict(p, gps_ruim=limite_gps is not None and (p["precisao_gps_m"] is None
                                                              or p["precisao_gps_m"] > float(limite_gps)))
              for p in sorted(entradas["pontos"], key=lambda x: x["codigo"])]
    observacoes = sorted((dict(o, ponto=codigos.get(o["ponto_id"], "?"), variavel=R.ROTULO_VARIAVEL[VariavelCampo(o["variavel"])],
                               unidade_bruta=R.unidade(o["unidade_bruta"])) for o in entradas["observacoes"]),
                         key=lambda o: (o["ponto"], o["variavel"], o["id"]))
    medicoes = sorted((dict(m, ponto=codigos.get(m["ponto_id"], "?"), resistencia_unidade=R.unidade(m["resistencia_unidade"])) for m in entradas["medicoes"]),
                      key=lambda m: (m["ponto"], m["repeticao"], m["id"]))
    ev_ids = {e["id"] for e in entradas["evidencias"]}
    por_gravacao = repo.listar_por(E.Evidencia, "id", ev_ids)
    trocadas = evidencias_trocadas(por_gravacao)
    evidencias = []
    for e in sorted(por_gravacao, key=lambda x: x.id):
        # correção de evidência é registro novo: o leitor precisa saber qual das duas vale
        nota = " (SUBSTITUÍDA por correção posterior: não usar)" if e.id in trocadas else \
            " (corrige evidência anterior)" if e.substitui_evidencia_id else ""
        evidencias.append({
            "categoria": R.CATEGORIA_FOTO[e.categoria] + nota, "nome": e.nome_arquivo_original, "tipo": e.tipo_mime,
            "tamanho_bytes": e.tamanho_bytes, "sha256": e.sha256, "ponto": codigos.get(e.ponto_id, "—"),
            "observacao_id": e.observacao_id or "—", "registrado_por": e.registrado_por,
            "data_declarada": e.capturado_em_declarado.isoformat() if e.capturado_em_declarado else "—",
            "coordenada_declarada": (f"{e.latitude_declarada:.6f}, {e.longitude_declarada:.6f}"
                                     if e.latitude_declarada is not None else "—"),
            "substitui": e.substitui_evidencia_id or "—"})

    planos = repo.listar_por(E.PlanoRecuperacao, "demanda_id", [demanda.id])
    ids_plano = {p.id for p in planos}
    marcos = sorted(repo.listar_por(E.MarcoMonitoramento, "plano_id", ids_plano),
                    key=lambda m: (m.data_prevista, m.id))
    providencias = sorted(repo.listar_por(E.Providencia, "demanda_id", [demanda.id]),
                          key=lambda p: (p.decidido_em, p.id))

    prototipo = vp.modo is ModoProtocolo.PROTOTIPO_TESTE
    return {
        "titulo": f"Relatório de diagnóstico — {demanda.titulo}",
        "rotulo_prototipo": vp.rotulo if prototipo else "",
        "instituicao": INSTITUICAO,
        "endosso": endosso,
        "linha_institucional": linha_institucional(endosso),
        "sintetico": bool(demanda.sintetico),
        "versao": {"numero": numero_versao, "gerado_em": gerado_em.isoformat(), "gerado_por": gerado_por,
                   "motivo_reemissao": motivo_reemissao,
                   "historico": [{"numero": r.numero_versao, "gerado_em": r.gerado_em.isoformat(),
                                  "hash": r.hash_conteudo, "formato": r.formato.value,
                                  "motivo": r.motivo_reemissao or "emissão inicial"} for r in anteriores]},
        "demanda": {"id": demanda.id, "titulo": demanda.titulo, "objetivo": demanda.objetivo,
                    "estado": R.NOME_ESTADO[demanda.estado], "referencia_interna": demanda.referencia_interna,
                    "criterio_priorizacao": R.CRITERIO[demanda.criterio_priorizacao.value] if demanda.criterio_priorizacao
                    else "não informado", "motivo_priorizacao": demanda.motivo_priorizacao},
        "alertas": [{"origem": R.ORIGEM_ALERTA[a.origem.value], "descricao": a.descricao, "data": a.data_alerta.isoformat(),
                     "referencia_documento": a.referencia_documento} for a in alertas],
        "area": {"descricao": area.descricao if area else "—",
                 "geometria_wkt": (area or candidata).geometria_wkt if (area or candidata) else "",
                 "cruzamentos": [para_dict(c) for c in (area.cruzamentos if area else [])]},
        "fontes": [{"nome": f.nome, "tipo": R.FONTE[f.tipo], "provedor": f.provedor,
                    "data_referencia": f.data_referencia.isoformat() if f.data_referencia else "—",
                    "resolucao_m": f.resolucao_m, "autorizacao_uso": f.autorizacao_uso,
                    "proveniencia": R.PROVENIENCIA[f.proveniencia]} for f in fontes],
        "sinais": [para_dict(s) for s in (candidata.sinais if candidata else [])],
        "metodologia": {"protocolo": vp.codigo, "versao": vp.versao_semantica, "modo": R.MODO[vp.modo],
                        "descricao": definicao.get("descricao", ""), "hash_definicao": vp.hash_definicao,
                        "categorias": definicao.get("categorias", {}),
                        "regras": [{"id": r["id"], "categoria": r["categoria"], "descricao": r.get("descricao", "")}
                                   for r in definicao.get("regras", [])],
                        "hash_entradas": diag.hash_entradas,
                        "metodo_penetrometria": (resultado["penetrometria"][0]["metodo"]
                                                 if resultado["penetrometria"] else "")},
        "equipe": {"nome": equipe.nome if equipe else "—",
                   "membros": [{"usuario": m.usuario_id, "papel": R.PAPEL[m.papel], "funcao": m.funcao}
                               for m in (equipe.membros if equipe else [])]},
        "campanha": {"objetivo": campanha.objetivo, "data_planejada": campanha.data_planejada.isoformat(),
                     "condicao_acesso": R.ROTULO_ACESSO[campanha.condicao_acesso].lower(), "nota_acesso": campanha.nota_acesso},
        "pontos": pontos, "observacoes": observacoes, "medicoes": medicoes, "evidencias": evidencias,
        "resultado": {"texto": _texto_legivel(diag.resultado_descritivo, vp.modo), "categoria_resumo": diag.categoria_descritiva,
                      "por_ponto": [dict(p, nao_avaliaveis=[(r, R.variaveis_no_texto(motivo)) for r, motivo in p["nao_avaliaveis"]])
                                    for p in resultado["por_ponto"]], "contagem": resultado["contagem_categorias"],
                      "penetrometria": resultado["penetrometria"], "rotulo_validade": diag.rotulo_validade,
                      "computado_em": diag.criado_em.isoformat()},
        "revisao": {"resultado": R.REVISAO[revisao.resultado], "fundamentacao": revisao.fundamentacao,
                    "ressalvas": revisao.ressalvas, "revisor": revisao.revisor_id,
                    "revisado_em": revisao.revisado_em.isoformat()},
        "limitacoes": [x for x in diag.limitacoes.splitlines() if x.strip()],
        "hipoteses_alternativas": [x for x in diag.hipoteses_alternativas.splitlines() if x.strip()],
        "recomendacoes": [{"tipo": R.PLANO[p.tipo], "objetivos": p.objetivos, "acoes": list(p.acoes),
                           "prazo_meses": p.prazo_meses} for p in planos],
        "monitoramento": [{"descricao": m.descricao, "indicador": m.indicador,
                           "data_prevista": m.data_prevista.isoformat(),
                           "data_verificada": m.data_verificada.isoformat() if m.data_verificada else "—",
                           "situacao": R.MARCO[m.situacao], "nota": m.nota_verificacao} for m in marcos],
        "providencias": [{"tipo": R.PROVIDENCIA[p.tipo], "descricao": p.descricao, "decidido_por": p.decidido_por,
                          "decidido_em": p.decidido_em.isoformat()} for p in providencias],
        "avisos": AVISOS_FIXOS,
    }
