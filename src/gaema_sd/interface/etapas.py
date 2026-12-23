"""Telas da análise (diagnóstico e revisão) e do acompanhamento (providências, plano e marcos). DEC-044.

Só apresentam e encaminham: quem pode, em que etapa e com que dados é decidido no `Nucleo`. Nada é sugerido:
resultado da revisão, tipo de providência, tipo de plano e situação do marco começam sem escolha marcada.
"""

from __future__ import annotations

import dataclasses
import json
import re
import uuid as _uuid
from datetime import date

from ..acesso.politica import Acao, pode
from ..dominio import entidades as E
from ..dominio import rotulos
from ..dominio.enums import CategoriaEvidencia, Estado, ResultadoRevisao, SituacaoMarco, TipoPlano, TipoProvidencia
from ..erros import AcessoNegado, ErroGaema, RegistroNaoEncontrado
from ..nucleo import AUTORIA, ESTADOS_COM_PLANO, ESTADOS_DE_VERIFICACAO, ESTADOS_SEM_PROVIDENCIA
from ..relatorio.montagem import evidencias_trocadas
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
    # o navegador envia cada quebra de linha como dois caracteres, mas o limite do campo conta um só
    texto = form.get(campo, "").replace("\r\n", "\n").strip()
    if len(texto) > limite:
        raise ErroGaema(f"texto longo demais (máximo {limite} letras)")
    return texto


class TelasDeEtapa:
    """Parte da `Aplicacao` (usa `nucleo`, `_pagina`, `_executar`, `_erro` e `_sem_permissao` dela)."""

    def rotas_de_etapa(self, uuid: str) -> list[tuple]:
        d = rf"/demanda/({uuid})"
        return [("GET", d + "/analise", self.analise), ("POST", d + "/diagnostico", self.diagnostico_calcular),
                ("POST", d + "/diagnostico/conferir", self.diagnostico_conferir),
                ("POST", d + "/revisao", self.revisao_registrar), ("GET", d + "/acompanhamento", self.acompanhamento),
                ("POST", d + "/providencia", self.providencia_registrar), ("POST", d + "/plano", self.plano_registrar),
                ("POST", d + "/marco", self.marco_registrar), ("POST", d + "/marco/verificar", self.marco_verificar),
                ("GET", rf"/evidencia/({uuid})", self.evidencia)]

    # ------------------------------------------------------------ apoio

    def _gravar(self, sessao, form, tela: str, voltar: str, fazer, sucesso: str, depois: str = ""):
        """`_executar` que, na recusa, guarda o que foi digitado para o formulário voltar preenchido."""
        r = self._executar(sessao, voltar, fazer, sucesso)
        recusado = bool(sessao.avisos) and sessao.avisos[-1][0] == "erro"
        sessao.digitado = {"_tela": tela, **{k: v for k, v in form.items() if k != "csrf"}} if recusado else {}
        return self._ir(depois) if depois and not recusado else r

    def _gravar_uma_vez(self, ator, form, cls, **campos) -> None:
        """O formulário traz um identificador próprio, que vira o do registro: clique duplo não grava em dobro. Consulta e
        gravação são seguras juntas porque a interface atende um pedido por vez (trava em volta do núcleo)."""
        ident = form.get("envio") or str(_uuid.uuid4())
        if not re.fullmatch(r"[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}", ident):
            raise ErroGaema("formulário inválido; recarregue a página")
        existente = next((x for x in self.nucleo.listar(ator, cls) if x.id == ident), None)
        if existente is None:
            self.nucleo.registrar(ator, cls(id=ident, sintetico=True, **campos))
        elif existente.criado_por != ator.id or any(
                getattr(existente, k) != v for k, v in campos.items() if k != AUTORIA.get(cls)):   # autoria vem do login
            raise ErroGaema("este formulário já foi enviado com outro conteúdo; confira o que ficou registrado antes de enviar de novo")

    @staticmethod
    def _novo_envio() -> str:
        return str(_uuid.uuid4())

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
            ids_vistoria = {v.id for v in vistorias}
            evidencias = [e for e in self.nucleo.listar(ator, E.Evidencia) if e.campanha_id in ids_vistoria]
            com_pontos = {p.campanha_id for p in self.nucleo.listar(ator, E.PontoAmostral)} & ids_vistoria
            vencido = bool(diagnosticos) and not self.nucleo.diagnostico_atual(ator, demanda_id)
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
            regras=regras, vencido=vencido, usados=self._dados_usados(vigente, evidencias), novo_envio=self._novo_envio,
            vistoria_usada=next((v for v in vistorias if vigente and v.id == vigente.campanha_id), None),
            vistorias_fora=[v for v in vistorias if vigente and v.id in com_pontos and v.id != vigente.campanha_id],
            anteriores=len(diagnosticos) - bool(vigente),
            revisoes=[r for r in revisoes if vigente and r.diagnostico_id == vigente.id][::-1],
            resultados=[(r.value, L.RESULTADO_REVISAO[r.value]) for r in ResultadoRevisao],
            razao_calcular=self._razao(ator, Acao.COMPUTAR_DIAGNOSTICO, "calcula o diagnóstico", "o coordenador",
                                       d.estado is Estado.EM_VALIDACAO,
                                       "o diagnóstico só é calculado com a demanda em “Dados em conferência”."),
            razao_revisar=self._razao(ator, Acao.REVISAR_DIAGNOSTICO, "revisa o diagnóstico", "o revisor técnico",
                                      d.estado is Estado.AGUARDANDO_REVISAO,
                                      "a revisão só é registrada com a demanda em “Aguardando revisão técnica”."),
            digitado=self._digitado(sessao))

    @staticmethod
    def _dados_usados(diag: E.Diagnostico | None, gravadas: list[E.Evidencia]) -> dict:
        """Anotações e fotos que entraram no cálculo, lidas da fotografia guardada no diagnóstico (e não dos dados de agora)."""
        if diag is None:
            return {}
        entradas = json.loads(diag.entradas_canonicas)
        codigos = {p["id"]: p["codigo"] for p in entradas["pontos"]}
        trocadas = evidencias_trocadas(gravadas)
        corrigem = {e.id for e in gravadas if e.substitui_evidencia_id}
        return {
            "observacoes": sorted(({"ponto": codigos.get(o["ponto_id"], "—"), "item": L.nome_variavel(o["variavel"]),
                                    "valor": o["valor_bruto"], "nota": o["nota"],
                                    "unidade": "" if o["unidade_bruta"] in ("presenca", "texto") else rotulos.unidade(o["unidade_bruta"])}
                                   for o in entradas["observacoes"]), key=lambda o: (o["ponto"], o["item"])),
            "fotos": sorted(({"id": e["id"], "ponto": codigos.get(e["ponto_id"], "—"), "trocada": e["id"] in trocadas,
                              "corrige": e["id"] in corrigem, "nome": L.CATEGORIA_FOTO[CategoriaEvidencia(e["categoria"])]}
                             for e in entradas["evidencias"]), key=lambda e: (e["ponto"], e["nome"], e["id"]))}

    def evidencia(self, sessao, ator, form, evidencia_id):
        """Abre a foto ou o documento original, se ainda tiver o código registrado."""
        from .app import Resposta
        try:
            conteudo, ev = self.nucleo.abrir_evidencia(ator, evidencia_id)
        except AcessoNegado as e:
            return self._sem_permissao(e)
        except RegistroNaoEncontrado:
            return self._erro(404, "Foto ou documento não encontrado.", "Volte à demanda e abra pela lista.")
        except ErroGaema as e:
            return self._erro(409, str(e)[:300])
        extensao = {"image/jpeg": "jpg", "image/png": "png"}.get(ev.tipo_mime)
        return Resposta(200, conteudo, ev.tipo_mime, [
            ("Content-Disposition", f'{"inline" if extensao else "attachment"}; filename="evidencia-{ev.sha256[:12]}.{extensao or "pdf"}"')])

    def diagnostico_calcular(self, sessao, ator, form, demanda_id):
        def fazer():
            self.nucleo.computar_diagnostico(ator, demanda_id, form.get("vistoria", ""))
        return self._gravar(sessao, form, "diagnostico", f"/demanda/{demanda_id}/analise", fazer,
                            "Diagnóstico calculado. Confira o resultado e, na página da demanda, passe para “Aguardando revisão técnica”.")

    def diagnostico_conferir(self, sessao, ator, form, demanda_id):
        """Refaz a conta com os dados e o protocolo guardados no diagnóstico. Não grava resultado novo; fica na trilha."""
        def fazer():
            diag = self.nucleo.ler(ator, E.Diagnostico, form.get("diagnostico", ""))
            if diag.demanda_id != demanda_id:
                raise ErroGaema("o diagnóstico não é desta demanda")
            r = self.nucleo.reproduzir_diagnostico(ator, diag.id)
            if not r["reproduzido"]:
                raise ErroGaema("a conta refeita não confere com a gravada: " + ", ".join(r["divergencias"]))
            return "" if r["entradas_atuais_iguais"] else " Atenção: os dados de campo mudaram depois do cálculo."
        return self._executar(sessao, f"/demanda/{demanda_id}/analise", fazer,
                              "Conta refeita com os dados guardados: deu o mesmo resultado.{extra}")

    def _marcos_vencidos(self, ator, demandas: dict[str, Estado]) -> dict[str, int]:
        """Demanda -> quantos marcos em aberto passaram da data prevista. É só conta de calendário, sem juízo nem efeito."""
        try:
            planos = {p.id: p.demanda_id for p in self.nucleo.listar(ator, E.PlanoRecuperacao)}
            marcos = self.nucleo.listar(ator, E.MarcoMonitoramento) if planos else []
        except AcessoNegado:
            return {}
        contagem: dict[str, int] = {}
        for m in marcos:
            did = planos.get(m.plano_id)
            if did in demandas and demandas[did] not in ESTADOS_SEM_PROVIDENCIA and m.situacao not in MARCO_DECIDIDO \
                    and m.data_prevista < L.hoje_local():
                contagem[did] = contagem.get(did, 0) + 1
        return contagem

    def revisao_registrar(self, sessao, ator, form, demanda_id):
        def fazer():
            resultado = _escolha(ResultadoRevisao, form.get("resultado", ""), "escolha o resultado da revisão")
            diag = self.nucleo.ler(ator, E.Diagnostico, form.get("diagnostico", ""))
            if diag.demanda_id != demanda_id:
                raise ErroGaema("o diagnóstico não é desta demanda")
            self._gravar_uma_vez(
                ator, form, E.RevisaoTecnica, diagnostico_id=diag.id, revisor_id="", resultado=resultado, fundamentacao=_texto(form, "fundamentacao"),
                ressalvas=_texto(form, "ressalvas"))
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
            "acompanhamento", sessao, ator, d=d, novo_envio=self._novo_envio, providencias=providencias, planos=planos, marcos=marcos,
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
            self._gravar_uma_vez(ator, form, E.Providencia, demanda_id=demanda_id, tipo=tipo, descricao=descricao,
                                 decidido_por="", base_tecnica_ids=base)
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
            self._gravar_uma_vez(
                ator, form, E.PlanoRecuperacao, demanda_id=demanda_id, tipo=tipo, objetivos=objetivos, prazo_meses=int(prazo) if prazo else None,
                acoes=[a.strip() for a in _texto(form, "acoes").splitlines() if a.strip()],
                origem_documento=_texto(form, "origem", 300))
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
            self._gravar_uma_vez(ator, form, E.MarcoMonitoramento, plano_id=plano, descricao=descricao, data_prevista=quando,
                                 indicador=_texto(form, "indicador", 300))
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
