"""Caminhos rápidos de leitura dão exatamente o mesmo resultado que a leitura completa (DEC-039).

Não há teste de tempo: tempo depende da máquina. Aqui se confere só a equivalência.
"""

import dataclasses
import uuid
from datetime import datetime, timezone

import pytest

from gaema_sd import demo
from gaema_sd.acesso import Ator
from gaema_sd.auditoria import TrilhaAuditoria
from gaema_sd.dominio import entidades as E
from gaema_sd.dominio.enums import Papel
from gaema_sd.dominio.serializacao import de_dict, para_dict
from gaema_sd.exportacao.painel import montar_pacote
from gaema_sd.nucleo import Nucleo
from gaema_sd.persistencia import Repositorio


@pytest.fixture(scope="module")
def nucleo_demo(tmp_path_factory):
    """Demanda completa do demo e uma cópia dela, de outra equipe."""
    pasta = tmp_path_factory.mktemp("desempenho")
    demo.executar(pasta, verbose=False)
    repo = Repositorio(str(pasta / "gaema-demo.db"))
    n = Nucleo(repo, pasta)
    textos = {}
    for cls in E.ENTIDADES:
        if cls is not E.EventoAuditoria and cls is not E.VersaoProtocolo:
            for o in repo.listar(cls):
                textos[o.id] = str(uuid.uuid4())

    def trocar(x):
        if isinstance(x, dict):
            return {k: trocar(v) for k, v in x.items()}
        if isinstance(x, list):
            return [trocar(v) for v in x]
        return textos.get(x, x) if isinstance(x, str) else x

    for cls in E.ENTIDADES:
        if cls in (E.EventoAuditoria, E.VersaoProtocolo):
            continue
        for o in repo.listar(cls):
            novo = de_dict(cls, trocar(para_dict(o)))
            if getattr(novo, "chave_idempotencia", ""):
                novo = dataclasses.replace(novo, chave_idempotencia="copia:" + novo.chave_idempotencia)
            if cls is E.Equipe:
                novo = dataclasses.replace(novo, membros=[dataclasses.replace(m, usuario_id="outra-" + m.usuario_id)
                                                          for m in novo.membros])
            repo.inserir(novo)
    yield n
    repo.fechar()


@pytest.mark.parametrize("cls", Nucleo._TIPOS_POR_DEMANDA, ids=lambda c: c.__name__)
def test_lista_do_tecnico_igual_a_regra_por_registro(nucleo_demo, cls):
    n = nucleo_demo
    for usuario in ("tecnico-sintetico", "outra-tecnico-sintetico", "sem-equipe"):
        tecnico = Ator.de(usuario, Papel.TECNICO_CAMPO)
        visiveis = {d.id for d in n.repo.listar(E.Demanda) if usuario in n._membros_da_demanda(d)}
        esperado = [x for x in n.repo.listar(cls) if n._demandas_de(x) & visiveis]
        assert n._listar_da_equipe(tecnico, cls) == esperado
        if usuario != "sem-equipe":
            assert 0 < len(esperado) < len(n.repo.listar(cls))
        else:
            assert esperado == []


def test_listar_por_igual_a_filtrar_tudo(nucleo_demo):
    repo = nucleo_demo.repo
    pontos = repo.listar(E.PontoAmostral)
    alvo = {pontos[0].id, pontos[-1].id}
    assert repo.listar_por(E.Observacao, "ponto_id", alvo) == [o for o in repo.listar(E.Observacao) if o.ponto_id in alvo]
    assert repo.listar_por(E.Observacao, "ponto_id", []) == repo.listar_por(E.Observacao, "ponto_id", [None, ""]) == []
    with pytest.raises(ValueError, match="não tem o campo"):
        repo.listar_por(E.Observacao, "ponto_id') OR 1=1 --", ["x"])
    muitos = [str(i) for i in range(5000)] + [pontos[0].id]   # além do limite de parâmetros do SQLite
    assert repo.listar_por(E.PontoAmostral, "id", muitos) == [pontos[0]]


def test_trilha_filtrada_igual_a_completa(nucleo_demo, atores):
    n = nucleo_demo
    demanda_id = n.repo.listar(E.Demanda)[0].id
    diagnosticos = {d.id for d in n.repo.listar(E.Diagnostico) if d.demanda_id == demanda_id}
    todos = n.trilha.eventos
    filtrados = tuple(e for e in todos if e.entidade_id in {demanda_id} | diagnosticos)
    assert n._eventos_da_demanda(demanda_id) == filtrados and len(filtrados) > 5
    assert n.trilha.ultimos_eventos(7) == todos[-7:] and n.trilha.ultimos_eventos(0) == ()
    assert n.trilha.quantidade() == len(todos)
    memoria = TrilhaAuditoria()
    for i in range(4):
        memoria.registrar(atores["coord"], "ACAO", "Demanda", f"d{i % 2}")
    assert [e.sequencia for e in memoria.eventos_de("d1")] == [2, 4]
    assert [e.sequencia for e in memoria.ultimos_eventos(2)] == [3, 4] and memoria.quantidade() == 4


def test_exportacao_de_uma_demanda_igual_a_da_exportacao_geral(nucleo_demo):
    quando = datetime(2026, 1, 1, tzinfo=timezone.utc)
    geral = montar_pacote(nucleo_demo.repo, gerado_por_papeis=[], gerado_em=quando)
    assert len(geral["demandas"]) == 2
    for d in geral["demandas"]:
        so_ela = montar_pacote(nucleo_demo.repo, gerado_por_papeis=[], gerado_em=quando, demanda_ids=[d["demanda_id"]])
        assert so_ela["demandas"] == [d]
        assert d["pontos"] == 3 and d["observacoes"] > 20 and d["evidencias"] == 1 and len(d["marcos"]) == 2
