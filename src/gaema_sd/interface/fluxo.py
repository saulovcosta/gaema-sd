"""Telas do fluxo depois da coleta: calcular o diagnóstico, revisar, registrar providência, plano e marcos.

Só apresentação: quem calcula é o motor (`Nucleo.computar_diagnostico`) e quem decide é a pessoa. Cada ação passa pelo
núcleo, que confere papel, valida e audita. Nada aqui sugere resultado de revisão, providência ou plano.
"""

from __future__ import annotations

import dataclasses
import json
import re
import uuid
from datetime import date

from ..acesso.politica import Acao, pode
from ..dominio import entidades as E
from ..dominio.enums import (CategoriaEvidencia, Estado, ResultadoRevisao, SituacaoMarco, TipoPlano, TipoProvidencia,
                             VariavelCampo)
from ..relatorio.montagem import evidencias_trocadas
from ..erros import AcessoNegado, ErroGaema, RegistroNaoEncontrado
from ..nucleo import AUTORIA
from . import linguagem as L

ESTADOS_DE_TRATATIVA = (Estado.DIAGNOSTICO_EMITIDO, Estado.EM_TRATATIVA, Estado.EM_MONITORAMENTO)
MARCOS_ABERTOS = (SituacaoMarco.PREVISTO, SituacaoMarco.VERIFICACAO_PENDENTE)
VERIFICACOES = (SituacaoMarco.CUMPRIDO, SituacaoMarco.NAO_CUMPRIDO)


def _escolha(enum_, valor: str, mensagem: str):
    """Valor de lista. Vazio é erro: nenhuma opção vem marcada, para a decisão ser da pessoa."""
    try:
        return enum_(valor)
    except ValueError:
        raise ErroGaema(mensagem) from None


def _texto(form: dict, campo: str, minimo: int, mensagem: str, maximo: int = 2000) -> str:
    valor = _limpo(form, campo)
    if len(valor) < minimo:
        raise ErroGaema(mensagem)
    if len(valor) > maximo:
        raise ErroGaema(f"o texto tem {len(valor)} letras e o limite é {maximo}; encurte e envie de novo (nada foi cortado)")
    return valor


def _limpo(form: dict, campo: str) -> str:
    """O navegador envia cada quebra de linha como dois caracteres, mas conta um só: aqui conta igual a ele."""
    return form.get(campo, "").replace("\r\n", "\n").replace("\r", "\n").strip()


def _data(form: dict, campo: str, mensagem: str) -> date:
    try:
        return date.fromisoformat(form.get(campo, ""))
    except ValueError:
        raise ErroGaema(mensagem) from None


class FluxoTecnico:
    """Parte de `Aplicacao`: usa `self.nucleo`, `self._executar` e os demais auxiliares dela."""

    # ------------------------------------------------------------ dados para a página da demanda

    def _dados_do_fluxo(self, sessao, ator, d: E.Demanda, vistorias: list, pontos: list, transicoes: list[dict]) -> dict:
        diagnosticos = [x for x in self.nucleo.listar(ator, E.Diagnostico) if x.demanda_id == d.id]
        trocados = {x.substitui_diagnostico_id for x in diagnosticos}
        vigente = next((x for x in reversed(diagnosticos) if x.id not in trocados), None)
        revisoes = [r for r in self.nucleo.listar(ator, E.RevisaoTecnica) if vigente and r.diagnostico_id == vigente.id]
        planos = [p for p in self.nucleo.listar(ator, E.PlanoRecuperacao) if p.demanda_id == d.id]
        ids_plano = {p.id for p in planos}
        marcos = sorted((m for m in self.nucleo.listar(ator, E.MarcoMonitoramento) if m.plano_id in ids_plano),
                        key=lambda m: m.data_prevista)
        providencias = [p for p in self.nucleo.listar(ator, E.Providencia) if p.demanda_id == d.id] \
            if pode(ator, Acao.LER_RESTRITO) else []
        com_pontos = {p.campanha_id for p in pontos}
        ids_vistoria = {v.id for v in vistorias}
        evidencias = [e for e in self.nucleo.listar(ator, E.Evidencia) if e.campanha_id in ids_vistoria]
        rascunho, sessao.rascunho = sessao.rascunho, None              # o que foi digitado e recusado volta uma vez
        if rascunho and rascunho[:2] != (ator.id, d.id):
            rascunho = None
        bloqueios = {t["destino"]: t["bloqueio"] for t in transicoes}
        coletou = "revisor participou da coleta" in bloqueios.get(Estado.DIAGNOSTICO_EMITIDO.value, "")
        tarefas = {
            "calcular": d.estado is Estado.EM_VALIDACAO and pode(ator, Acao.COMPUTAR_DIAGNOSTICO),
            "revisar": d.estado is Estado.AGUARDANDO_REVISAO and pode(ator, Acao.REVISAR_DIAGNOSTICO)
            and vigente is not None and not coletou,
            "providencia": d.estado in ESTADOS_DE_TRATATIVA and pode(ator, Acao.REGISTRAR_PROVIDENCIA),
            "plano": d.estado in ESTADOS_DE_TRATATIVA and pode(ator, Acao.GERIR_PLANO_MONITORAMENTO),
        }
        return {
            "tarefas": tarefas, "coletou": coletou, "diagnostico": self._diagnostico_legivel(vigente, evidencias),
            "vistoria_usada": next((v for v in vistorias if vigente and v.id == vigente.campanha_id), None),
            "vistorias_fora": [v for v in vistorias if vigente and v.id in com_pontos and v.id != vigente.campanha_id],
            "rascunho": {rascunho[2]: rascunho[3]} if rascunho else {}, "novo_envio": lambda: str(uuid.uuid4()),
            "desatualizado": vigente is not None and not self.nucleo.diagnostico_atual(ator, d.id),
            "revisoes": revisoes, "planos": planos, "marcos": marcos, "providencias": providencias,
            "marcos_abertos": MARCOS_ABERTOS, "vistorias_com_pontos": [v for v in vistorias if v.id in com_pontos],
            "resultados_revisao": [(r.value, L.RESULTADO_REVISAO[r]) for r in ResultadoRevisao],
            "tipos_providencia": [(t.value, L.TIPO_PROVIDENCIA[t]) for t in TipoProvidencia],
            "tipos_plano": [(t.value, L.TIPO_PLANO[t]) for t in TipoPlano],
            "verificacoes": [(s.value, L.SITUACAO_MARCO[s]) for s in VERIFICACOES],
        }

    @staticmethod
    def _diagnostico_legivel(diag: E.Diagnostico | None, gravadas: list[E.Evidencia]) -> dict | None:
        """O que o motor usou e devolveu, com nomes comuns. Vem da fotografia guardada no próprio diagnóstico, para quem
        revisa ver exatamente os dados que foram usados, e não os de agora."""
        if diag is None:
            return None
        entradas, resultado = json.loads(diag.entradas_canonicas), json.loads(diag.resultado_json)
        codigos = {p["id"]: p["codigo"] for p in entradas["pontos"]}

        def ordenado(itens, *campos):
            return sorted((dict(x, ponto=codigos.get(x["ponto_id"], "—")) for x in itens),
                          key=lambda x: tuple(str(x[c]) for c in ("ponto", *campos)))
        observacoes = ordenado(entradas["observacoes"], "variavel")
        for o in observacoes:
            o["variavel_leiga"] = L.VARIAVEL[VariavelCampo(o["variavel"])]
            o["unidade_leiga"] = "" if o["unidade_bruta"] in ("presenca", "texto") else o["unidade_bruta"]
        evidencias = ordenado(entradas["evidencias"], "categoria")
        trocadas = evidencias_trocadas(gravadas)
        corrigem = {e.id for e in gravadas if e.substitui_evidencia_id}
        for e in evidencias:
            e["substituida"], e["corrige"] = e["id"] in trocadas, e["id"] in corrigem
            e["categoria_leiga"] = L.CATEGORIA_FOTO[CategoriaEvidencia(e["categoria"])]
        return {"id": diag.id, "criado_em": diag.criado_em,
                "rotulo": diag.rotulo_validade, "categorias": diag.categoria_descritiva,
                "por_ponto": resultado["por_ponto"], "penetrometria": resultado["penetrometria"],
                "limitacoes": resultado["limitacoes"], "hipoteses": resultado["hipoteses_alternativas"],
                "observacoes": observacoes, "medicoes": ordenado(entradas["medicoes"], "repeticao"),
                "evidencias": evidencias}

    # ------------------------------------------------------------ ações

    def _na_situacao(self, ator, demanda_id: str, estados: tuple, mensagem: str) -> E.Demanda:
        d = self.nucleo.ler(ator, E.Demanda, demanda_id)
        if d.estado not in estados:
            raise ErroGaema(mensagem)
        return d

    def _enviar(self, sessao, ator, form, demanda_id: str, chave: str, fazer, sucesso: str):
        """Como `_executar`, mas o que foi digitado volta ao formulário quando o envio é recusado."""
        feito = []

        def rodar():
            extra = fazer()
            feito.append(True)
            return extra
        resposta = self._executar(sessao, f"/demanda/{demanda_id}", rodar, sucesso)
        if not feito:
            sessao.rascunho = (ator.id, demanda_id, chave, {k: v for k, v in form.items() if k not in ("csrf", "envio")})
        return resposta

    def _gravar_uma_vez(self, ator, form, cls, **campos) -> None:
        """O formulário traz um identificador próprio, que vira o do registro: clique duplo não grava em dobro. Consulta e
        gravação são seguras juntas porque a interface atende um pedido por vez (trava em volta do núcleo)."""
        ident = form.get("envio") or str(uuid.uuid4())
        if not re.fullmatch(r"[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}", ident):
            raise ErroGaema("formulário inválido; recarregue a página")
        existente = next((x for x in self.nucleo.listar(ator, cls) if x.id == ident), None)
        if existente is None:
            self.nucleo.registrar(ator, cls(id=ident, sintetico=True, **campos))
        elif existente.criado_por != ator.id or any(
                getattr(existente, k) != v for k, v in campos.items() if k != AUTORIA.get(cls)):   # autoria vem do login
            raise ErroGaema("este formulário já foi enviado com outro conteúdo; confira o que ficou registrado antes de enviar de novo")

    def demanda_diagnostico(self, sessao, ator, form, demanda_id):
        def fazer():
            vistorias = {c.id for c in self.nucleo.listar(ator, E.CampanhaVistoria) if c.demanda_id == demanda_id}
            if form.get("vistoria") not in vistorias:
                raise ErroGaema("escolha a vistoria usada no cálculo")
            self.nucleo.computar_diagnostico(ator, demanda_id, form["vistoria"])
        return self._executar(
            sessao, f"/demanda/{demanda_id}", fazer,
            "Diagnóstico calculado. Confira o resultado e mova a demanda para a revisão técnica.")

    def demanda_revisao(self, sessao, ator, form, demanda_id):
        def fazer():
            self._na_situacao(ator, demanda_id, (Estado.AGUARDANDO_REVISAO,),
                              "a revisão é registrada com a demanda aguardando revisão técnica")
            todos = [x for x in self.nucleo.listar(ator, E.Diagnostico) if x.demanda_id == demanda_id]
            vigentes = {x.id for x in todos} - {x.substitui_diagnostico_id for x in todos}
            if form.get("diagnostico") not in vigentes:
                raise ErroGaema("o diagnóstico mudou enquanto você revisava; confira o atual e registre de novo")
            resultado = _escolha(ResultadoRevisao, form.get("resultado", ""), "escolha o resultado da revisão")
            fundamentacao = _texto(form, "fundamentacao", 20, "escreva a fundamentação da revisão (pelo menos 20 letras)")
            ressalvas = _texto(form, "ressalvas", 0, "")
            if resultado is ResultadoRevisao.APROVADO_COM_RESSALVAS and not ressalvas:
                raise ErroGaema("escreva quais são as ressalvas")
            self._gravar_uma_vez(ator, form, E.RevisaoTecnica, diagnostico_id=form["diagnostico"], revisor_id="",
                                 resultado=resultado, fundamentacao=fundamentacao, ressalvas=ressalvas)
            return ("mova a demanda para “Diagnóstico revisado”"
                    if resultado in (ResultadoRevisao.APROVADO, ResultadoRevisao.APROVADO_COM_RESSALVAS)
                    else "devolva a demanda para completar")
        return self._enviar(sessao, ator, form, demanda_id, "revisao", fazer, "Revisão registrada. Agora, {extra}.")

    def demanda_providencia(self, sessao, ator, form, demanda_id):
        def fazer():
            self._na_situacao(ator, demanda_id, ESTADOS_DE_TRATATIVA,
                              "a providência é registrada depois do diagnóstico revisado")
            tipo = _escolha(TipoProvidencia, form.get("tipo", ""), "escolha o tipo da providência")
            self._gravar_uma_vez(ator, form, E.Providencia, demanda_id=demanda_id, tipo=tipo, decidido_por="",
                                 descricao=_texto(form, "descricao", 10, "descreva a providência (pelo menos 10 letras)"))
        return self._enviar(sessao, ator, form, demanda_id, "providencia", fazer, "Providência registrada como decisão sua.")

    def demanda_plano(self, sessao, ator, form, demanda_id):
        def fazer():
            self._na_situacao(ator, demanda_id, ESTADOS_DE_TRATATIVA, "o plano é registrado depois do diagnóstico revisado")
            prazo = form.get("prazo_meses", "").strip()
            if prazo and not (prazo.isascii() and prazo.isdigit() and 0 < int(prazo[:6]) and len(prazo) <= 4):
                raise ErroGaema("o prazo deve ser um número inteiro de meses, maior que zero")
            acoes = [a.strip() for a in _texto(form, "acoes", 0, "", 4000).split("\n") if a.strip()]
            if any(len(a) > 300 for a in acoes):
                raise ErroGaema("cada ação do plano vai até 300 letras; divida a ação longa em mais de uma linha")
            self._gravar_uma_vez(
                ator, form, E.PlanoRecuperacao, demanda_id=demanda_id, tipo=_escolha(TipoPlano, form.get("tipo", ""), "escolha o tipo do plano"),
                objetivos=_texto(form, "objetivos", 10, "descreva o objetivo do plano (pelo menos 10 letras)"),
                acoes=acoes, prazo_meses=int(prazo) if prazo else None)
        return self._enviar(sessao, ator, form, demanda_id, "plano", fazer, "Plano registrado. Agora acrescente os marcos.")

    def demanda_marco(self, sessao, ator, form, demanda_id):
        def fazer():
            self._na_situacao(ator, demanda_id, ESTADOS_DE_TRATATIVA, "o marco é registrado depois do diagnóstico revisado")
            planos = {p.id for p in self.nucleo.listar(ator, E.PlanoRecuperacao) if p.demanda_id == demanda_id}
            if form.get("plano") not in planos:
                raise ErroGaema("escolha um plano desta demanda")
            prevista = _data(form, "data_prevista", "informe a data prevista do marco (use o calendário)")
            self._gravar_uma_vez(
                ator, form, E.MarcoMonitoramento, plano_id=form["plano"], descricao=_texto(form, "descricao", 5, "descreva o marco (pelo menos 5 letras)", 300),
                indicador=_texto(form, "indicador", 0, "", 300), data_prevista=prevista)
            return prevista.strftime("%d/%m/%Y")
        return self._enviar(sessao, ator, form, demanda_id, f"marco:{form.get('plano', '')}", fazer, "Marco registrado para {extra}.")

    def demanda_verificar_marco(self, sessao, ator, form, demanda_id, marco_id):
        def fazer():
            self._na_situacao(ator, demanda_id, ESTADOS_DE_TRATATIVA, "o marco é verificado durante a tratativa ou o acompanhamento")
            planos = {p.id for p in self.nucleo.listar(ator, E.PlanoRecuperacao) if p.demanda_id == demanda_id}
            marco = self.nucleo.ler(ator, E.MarcoMonitoramento, marco_id)
            if marco.plano_id not in planos:
                raise ErroGaema("este marco não é desta demanda")
            if marco.situacao not in MARCOS_ABERTOS:
                raise ErroGaema("este marco já foi verificado")
            situacao = _escolha(SituacaoMarco, form.get("resultado", ""), "diga se o marco foi cumprido ou não")
            if situacao not in VERIFICACOES:
                raise ErroGaema("diga se o marco foi cumprido ou não")
            quando = _data(form, "data_verificada", "informe a data da verificação (use o calendário)")
            if quando > date.today():
                raise ErroGaema("a data da verificação não pode estar no futuro")
            self.nucleo.atualizar(ator, dataclasses.replace(marco, situacao=situacao, data_verificada=quando), marco.versao)
        return self._enviar(sessao, ator, form, demanda_id, f"verificar:{marco_id}", fazer, "Verificação do marco registrada.")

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
        disposicao = "inline" if extensao else "attachment"
        return Resposta(200, conteudo, ev.tipo_mime, [
            ("Content-Disposition", f'{disposicao}; filename="evidencia-{ev.sha256[:12]}.{extensao or "pdf"}"')])
