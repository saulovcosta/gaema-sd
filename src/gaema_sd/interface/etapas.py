"""Telas da análise (diagnóstico e revisão) e do acompanhamento (providências, plano e marcos). DEC-040.

Só apresentam e encaminham: quem pode, em que etapa e com que dados é decidido no `Nucleo`. Nada é sugerido:
resultado da revisão, tipo de providência, tipo de plano e situação do marco começam sem escolha marcada.
"""

from __future__ import annotations

import dataclasses
import json
from datetime import date

from ..acesso.politica import Acao, pode
from ..dominio import entidades as E
from ..dominio.enums import Estado, ResultadoRevisao, SituacaoMarco, TipoPlano, TipoProvidencia
from ..erros import AcessoNegado, ErroGaema, RegistroNaoEncontrado
from ..nucleo import ESTADOS_COM_PLANO, ESTADOS_DE_VERIFICACAO, ESTADOS_SEM_PROVIDENCIA
from ..validacao.entidades import MARCO_DECIDIDO
from . import linguagem as L


def _escolha(tipo, valor: str, mensagem: str):
    try:
        return tipo(valor)
    except ValueError:
        raise ErroGaema(mensagem) from None


def _data(texto: str, mensagem: str) -> date:
    try:
        return date.fromisoformat(texto)
    except ValueError:
        raise ErroGaema(mensagem) from None


def _texto(form: dict, campo: str, limite: int = 2000) -> str:
    texto = form.get(campo, "").strip()
    if len(texto) > limite:
        raise ErroGaema(f"texto longo demais (máximo {limite} letras)")
    return texto


class TelasDeEtapa:
    """Parte da `Aplicacao` (usa `nucleo`, `_pagina`, `_executar`, `_erro` e `_sem_permissao` dela)."""

    def rotas_de_etapa(self, uuid: str) -> list[tuple]:
        d = rf"/demanda/({uuid})"
        return [("GET", d + "/analise", self.analise), ("POST", d + "/diagnostico", self.diagnostico_calcular),
                ("POST", d + "/revisao", self.revisao_registrar), ("GET", d + "/acompanhamento", self.acompanhamento),
                ("POST", d + "/providencia", self.providencia_registrar), ("POST", d + "/plano", self.plano_registrar),
                ("POST", d + "/marco", self.marco_registrar), ("POST", d + "/marco/verificar", self.marco_verificar)]

    # ------------------------------------------------------------ apoio

    def _gravar(self, sessao, form, tela: str, voltar: str, fazer, sucesso: str, depois: str = ""):
        """`_executar` que, na recusa, guarda o que foi digitado para o formulário voltar preenchido."""
        r = self._executar(sessao, voltar, fazer, sucesso)
        recusado = bool(sessao.avisos) and sessao.avisos[-1][0] == "erro"
        sessao.digitado = {"_tela": tela, **{k: v for k, v in form.items() if k != "csrf"}} if recusado else {}
        return self._ir(depois) if depois and not recusado else r

    def _demanda_aberta(self, ator, demanda_id: str):
        """(demanda, None) ou (None, página de erro)."""
        try:
            return self.nucleo.ler(ator, E.Demanda, demanda_id), None
        except AcessoNegado as e:
            return None, self._sem_permissao(e)
        except RegistroNaoEncontrado:
            return None, self._erro(404, "Demanda não encontrada.", "Volte ao início e abra a demanda pela lista.")

    def _da_demanda(self, ator, cls, demanda_id: str) -> list:
        return [x for x in self.nucleo.listar(ator, cls) if x.demanda_id == demanda_id]

    @staticmethod
    def _razao(ator, acao: Acao, faz: str, quem: str, na_etapa: bool, etapa: str) -> str:
        if not pode(ator, acao):
            return f"seu papel ({L.papeis(ator.papeis)}) não {faz}; quem faz isso é {quem}."
        return "" if na_etapa else etapa

    @staticmethod
    def _digitado(sessao):
        """Devolve uma função (tela, campo) -> texto recusado antes, e esquece o que estava guardado."""
        guardado, sessao.digitado = sessao.digitado, {}
        return lambda tela, campo: guardado.get(campo, "") if guardado.get("_tela") == tela else ""

    # ------------------------------------------------------------ diagnóstico e revisão

    def analise(self, sessao, ator, form, demanda_id):
        d, erro = self._demanda_aberta(ator, demanda_id)
        if erro:
            return erro
        try:
            diagnosticos = self._da_demanda(ator, E.Diagnostico, demanda_id)
            vistorias = sorted(self._da_demanda(ator, E.CampanhaVistoria, demanda_id), key=lambda c: c.data_planejada)
            revisoes = self.nucleo.listar(ator, E.RevisaoTecnica)
            protocolos = {p.id: p for p in self.nucleo.listar(ator, E.VersaoProtocolo)}
        except AcessoNegado as e:
            return self._sem_permissao(e)
        substituidos = {x.substitui_diagnostico_id for x in diagnosticos}
        vigente = next((x for x in diagnosticos if x.id not in substituidos), None)
        resultado, categorias, regras = None, {}, {}
        if vigente:
            resultado = json.loads(vigente.resultado_json)
            definicao = json.loads(protocolos[vigente.versao_protocolo_id].definicao_json)
            categorias = definicao.get("categorias") or {}
            regras = {r["id"]: r["descricao"] for r in definicao.get("regras") or []}
        return self._pagina(
            "analise", sessao, ator, d=d, vistorias=vistorias, vigente=vigente, resultado=resultado, categorias=categorias,
            regras=regras, anteriores=len(diagnosticos) - bool(vigente),
            revisoes=[r for r in revisoes if vigente and r.diagnostico_id == vigente.id][::-1],
            resultados=[(r.value, L.RESULTADO_REVISAO[r.value]) for r in ResultadoRevisao],
            razao_calcular=self._razao(ator, Acao.COMPUTAR_DIAGNOSTICO, "calcula o diagnóstico", "o coordenador",
                                       d.estado is Estado.EM_VALIDACAO,
                                       "o diagnóstico só é calculado com a demanda em “Dados em conferência”."),
            razao_revisar=self._razao(ator, Acao.REVISAR_DIAGNOSTICO, "revisa o diagnóstico", "o revisor técnico",
                                      d.estado is Estado.AGUARDANDO_REVISAO,
                                      "a revisão só é registrada com a demanda em “Aguardando revisão técnica”."),
            digitado=self._digitado(sessao))

    def diagnostico_calcular(self, sessao, ator, form, demanda_id):
        def fazer():
            self.nucleo.computar_diagnostico(ator, demanda_id, form.get("vistoria", ""))
        return self._gravar(sessao, form, "diagnostico", f"/demanda/{demanda_id}/analise", fazer,
                            "Diagnóstico calculado. Confira o resultado e, na página da demanda, passe para “Aguardando revisão técnica”.")

    def revisao_registrar(self, sessao, ator, form, demanda_id):
        def fazer():
            resultado = _escolha(ResultadoRevisao, form.get("resultado", ""), "escolha o resultado da revisão")
            diag = self.nucleo.ler(ator, E.Diagnostico, form.get("diagnostico", ""))
            if diag.demanda_id != demanda_id:
                raise ErroGaema("o diagnóstico não é desta demanda")
            self.nucleo.registrar(ator, E.RevisaoTecnica(
                diagnostico_id=diag.id, revisor_id="", resultado=resultado, fundamentacao=_texto(form, "fundamentacao"),
                ressalvas=_texto(form, "ressalvas"), sintetico=True))
            return L.DEPOIS_DA_REVISAO[resultado.value]
        return self._gravar(sessao, form, "revisao", f"/demanda/{demanda_id}/analise", fazer,
                            "Revisão registrada. A situação ainda não mudou: mova a demanda para “{extra}”.",
                            f"/demanda/{demanda_id}#mudar-situacao")

    # ------------------------------------------------------------ providências, plano e marcos

    def acompanhamento(self, sessao, ator, form, demanda_id):
        d, erro = self._demanda_aberta(ator, demanda_id)
        if erro:
            return erro
        try:
            providencias = sorted(self._da_demanda(ator, E.Providencia, demanda_id), key=lambda p: p.decidido_em)
            planos = self._da_demanda(ator, E.PlanoRecuperacao, demanda_id)
            todos = self.nucleo.listar(ator, E.MarcoMonitoramento)
            diagnosticos = self._da_demanda(ator, E.Diagnostico, demanda_id)
        except AcessoNegado as e:
            return self._sem_permissao(e)
        substituidos = {x.substitui_diagnostico_id for x in diagnosticos}
        marcos = {p.id: sorted((m for m in todos if m.plano_id == p.id), key=lambda m: m.data_prevista) for p in planos}
        com_plano = d.estado in ESTADOS_COM_PLANO or (d.estado is Estado.REABERTA and bool(diagnosticos))
        quem = "o coordenador ou o membro do Ministério Público"
        return self._pagina(
            "acompanhamento", sessao, ator, d=d, providencias=providencias, planos=planos, marcos=marcos,
            vigente=next((x for x in diagnosticos if x.id not in substituidos), None), hoje=L.hoje_local(),
            ha_aberto=any(m.situacao not in MARCO_DECIDIDO for lista in marcos.values() for m in lista), decididos=MARCO_DECIDIDO, tipos_providencia=[(t.value, L.PROVIDENCIA[t.value]) for t in TipoProvidencia],
            tipos_plano=[(t.value, L.PLANO[t.value]) for t in TipoPlano],
            razao_providencia=self._razao(ator, Acao.REGISTRAR_PROVIDENCIA, "registra providência",
                                          "o membro do Ministério Público", d.estado not in ESTADOS_SEM_PROVIDENCIA,
                                          "a demanda está encerrada, cancelada ou duplicada; reabra antes."),
            razao_plano=self._razao(ator, Acao.GERIR_PLANO_MONITORAMENTO, "registra plano nem marcos", quem, com_plano,
                                    "plano e marcos só são registrados depois do diagnóstico revisado."),
            razao_verificar=self._razao(ator, Acao.GERIR_PLANO_MONITORAMENTO, "verifica marcos", quem,
                                        d.estado in ESTADOS_DE_VERIFICACAO,
                                        "a verificação é feita com a demanda em tratativa ou em acompanhamento."),
            digitado=self._digitado(sessao))

    def providencia_registrar(self, sessao, ator, form, demanda_id):
        def fazer():
            tipo = _escolha(TipoProvidencia, form.get("tipo", ""), "escolha o tipo da providência")
            descricao = _texto(form, "descricao")
            if len(descricao) < 10:
                raise ErroGaema("descreva a providência (pelo menos 10 letras)")
            base = [form["base"]] if form.get("base") else []
            self.nucleo.registrar(ator, E.Providencia(demanda_id=demanda_id, tipo=tipo, descricao=descricao, decidido_por="",
                                                      base_tecnica_ids=base, sintetico=True))
        return self._gravar(sessao, form, "providencia", f"/demanda/{demanda_id}/acompanhamento", fazer, "Providência registrada.")

    def plano_registrar(self, sessao, ator, form, demanda_id):
        def fazer():
            tipo = _escolha(TipoPlano, form.get("tipo", ""), "escolha o tipo do plano")
            objetivos = _texto(form, "objetivos")
            if len(objetivos) < 10:
                raise ErroGaema("descreva os objetivos do plano (pelo menos 10 letras)")
            prazo = form.get("prazo", "").strip()
            if prazo and not (prazo.isascii() and prazo.isdigit() and len(prazo) <= 4):
                raise ErroGaema("prazo inválido: escreva só o número de meses")
            self.nucleo.registrar(ator, E.PlanoRecuperacao(
                demanda_id=demanda_id, tipo=tipo, objetivos=objetivos, prazo_meses=int(prazo) if prazo else None,
                acoes=[a.strip() for a in _texto(form, "acoes").splitlines() if a.strip()],
                origem_documento=_texto(form, "origem", 300), sintetico=True))
        return self._gravar(sessao, form, "plano", f"/demanda/{demanda_id}/acompanhamento", fazer,
                            "Plano registrado. Agora registre os marcos de acompanhamento.")

    def _exigir_da_demanda(self, ator, plano_id: str, demanda_id: str) -> None:
        if self.nucleo.ler(ator, E.PlanoRecuperacao, plano_id).demanda_id != demanda_id:
            raise ErroGaema("o plano não é desta demanda")

    def marco_registrar(self, sessao, ator, form, demanda_id):
        plano = form.get("plano", "")

        def fazer():
            self._exigir_da_demanda(ator, plano, demanda_id)
            quando = _data(form.get("data_prevista", ""), "data prevista inválida (use o calendário)")
            if quando < L.hoje_local():
                raise ErroGaema("a data prevista do marco não pode estar no passado")
            descricao = _texto(form, "descricao", 300)
            if len(descricao) < 10:
                raise ErroGaema("descreva o que será verificado (pelo menos 10 letras)")
            self.nucleo.registrar(ator, E.MarcoMonitoramento(plano_id=plano, descricao=descricao, data_prevista=quando,
                                                             indicador=_texto(form, "indicador", 300), sintetico=True))
        return self._gravar(sessao, form, f"marco-{plano}", f"/demanda/{demanda_id}/acompanhamento", fazer, "Marco registrado.")

    def marco_verificar(self, sessao, ator, form, demanda_id):
        marco_id = form.get("marco", "")

        def fazer():
            marco = self.nucleo.ler(ator, E.MarcoMonitoramento, marco_id)
            self._exigir_da_demanda(ator, marco.plano_id, demanda_id)
            situacao = _escolha(SituacaoMarco, form.get("situacao", ""), "escolha o resultado da verificação")
            if situacao not in MARCO_DECIDIDO:
                raise ErroGaema("escolha o resultado da verificação")
            quando = None
            if situacao is not SituacaoMarco.CANCELADO:
                quando = _data(form.get("data_verificada", ""), "informe a data da verificação")
                if quando > L.hoje_local():
                    raise ErroGaema("a data da verificação não pode estar no futuro")
            versao = form.get("versao", "")
            self.nucleo.atualizar(ator, dataclasses.replace(marco, situacao=situacao, data_verificada=quando,
                                                            nota_verificacao=_texto(form, "nota", 1000)),
                                  int(versao) if versao.isascii() and versao.isdigit() and len(versao) < 9 else 0)
        return self._gravar(sessao, form, f"verificar-{marco_id}", f"/demanda/{demanda_id}/acompanhamento", fazer,
                            "Verificação do marco registrada.")
