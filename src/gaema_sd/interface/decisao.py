"""Telas de decisão da demanda (DEC-043): diagnóstico e revisão técnica; providências, plano e marcos.

Só apresentam e enviam ao `Nucleo`, que decide quem pode, quando e com quais registros. Nada aqui sugere resultado de
revisão, providência ou situação de marco: tudo começa sem escolha. Em erro, a tela volta com o que foi digitado.
"""

from __future__ import annotations

import dataclasses
import json
import re
from datetime import date

from ..acesso.politica import Acao, pode
from ..auditoria.trilha import sanear_texto
from ..dominio import entidades as E
from ..dominio import rotulos as R
from ..dominio.enums import Estado, ResultadoRevisao, SituacaoMarco, TipoPlano, TipoProvidencia, VariavelCampo
from ..erros import AcessoNegado, ErroGaema, RegistroNaoEncontrado, ValidacaoFalhou
from . import linguagem as L

LIMITE_TEXTO = 4000
LIMITE_LINHA = 300
MINIMO_TEXTO = 10
MARCOS_ABERTOS = (SituacaoMarco.PREVISTO, SituacaoMarco.VERIFICACAO_PENDENTE)
TOM_MARCO = {SituacaoMarco.PREVISTO: "neutro", SituacaoMarco.VERIFICACAO_PENDENTE: "andamento", SituacaoMarco.CUMPRIDO: "ok",
             SituacaoMarco.NAO_CUMPRIDO: "atencao", SituacaoMarco.CANCELADO: "neutro"}
CONTAGEM = {"registrado em outra unidade": "anotado em texto (não é presença nem ausência)"}
AJUDA_REVISAO = {
    ResultadoRevisao.APROVADO: "o diagnóstico pode ser emitido",
    ResultadoRevisao.APROVADO_COM_RESSALVAS: "pode ser emitido, com as ressalvas escritas no relatório",
    ResultadoRevisao.DEVOLVIDO: "faltam dados ou conferência; não pode ser emitido",
    ResultadoRevisao.REJEITADO: "o resultado não se sustenta; não pode ser emitido",
}


def _texto(form: dict, campo: str) -> str:
    return form.get(campo, "").replace("\r\n", "\n").strip()


def _limites(erros: list[str], valores: dict, campos: dict[str, tuple[str, int, int]]) -> None:
    """Confere tamanho sem cortar: texto longo é recusado, nunca truncado em silêncio."""
    for campo, (nome, minimo, maximo) in campos.items():
        n = len(valores[campo])
        if n < minimo:
            erros.append(f"{nome}: escreva pelo menos {minimo} letras")
        elif n > maximo:
            erros.append(f"{nome}: o texto passou de {maximo} letras; encurte")


def erros_legiveis(e: Exception) -> list[str]:
    if isinstance(e, ValidacaoFalhou):
        return [L._trocar_codigos(p.mensagem) for p in e.problemas]
    return [L._trocar_codigos(sanear_texto(str(e))[:400])]


def _escolha(tipo, valor: str):
    try:
        return tipo(valor)
    except ValueError:
        return None


def _data(erros: list[str], texto: str, nome: str) -> date | None:
    try:
        return date.fromisoformat(texto)
    except ValueError:
        erros.append(f"{nome}: escolha a data no calendário")
        return None


def resultado_legivel(d: E.Diagnostico, vp: E.VersaoProtocolo) -> dict:
    """Resultado gravado, com os nomes comuns no lugar dos códigos. Não recalcula nem interpreta nada."""
    r, definicao = json.loads(d.resultado_json), json.loads(vp.definicao_json)
    categorias = definicao.get("categorias", {})
    nome = lambda texto: re.sub(r"[A-Z]+-[A-Z0-9]+", lambda m: categorias.get(m.group(0), m.group(0)), texto)  # noqa: E731
    regras = {x["id"]: x.get("descricao") or x["id"] for x in definicao.get("regras", [])}
    return {
        "com_categoria": bool(definicao.get("regras")),
        "pontos": [{"codigo": p["codigo"], "categoria": nome(p["categoria"]) or "não classificado",
                    "regras": [regras.get(x, x) for x in p["disparadas"]],
                    "nao_avaliaveis": [f"{regras.get(x, x)} ({R.variaveis_no_texto(motivo)})" for x, motivo in p["nao_avaliaveis"]]}
                   for p in r["por_ponto"]],
        "variaveis": [(R.ROTULO_VARIAVEL[VariavelCampo(v)], ", ".join(f"{CONTAGEM.get(k, k)}: {n}" for k, n in sorted(cont.items())))
                      for v, cont in sorted(r["resumo_variaveis"].items())],
        "penetrometria": r["penetrometria"],
        "limitacoes": [x for x in d.limitacoes.splitlines() if x.strip()],
        "hipoteses": [x for x in d.hipoteses_alternativas.splitlines() if x.strip()],
        "protocolo": f"{vp.codigo} {vp.versao_semantica}", "modo": R.MODO[vp.modo],
    }


class TelasDecisao:
    """Mistura da `Aplicacao`: usa `self.nucleo`, `self._pagina`, `self._ir` e os avisos de lá."""

    def _abrir(self, ator, demanda_id, montar):
        """Leituras de uma tela de decisão: sem permissão → 403; demanda inexistente → 404."""
        try:
            return montar(self.nucleo.ler(ator, E.Demanda, demanda_id))
        except AcessoNegado as e:
            return self._sem_permissao(e)
        except RegistroNaoEncontrado:
            return self._erro(404, "Demanda não encontrada.", "Volte ao início e abra a demanda pela lista.")

    # ------------------------------------------------------------ diagnóstico e revisão técnica

    def diagnostico(self, sessao, ator, form, demanda_id):
        return self._tela_diagnostico(sessao, ator, demanda_id)

    def _tela_diagnostico(self, sessao, ator, demanda_id, valores=None, erros=(), status=200):
        n = self.nucleo

        def montar(d):
            diags = n.registros_da_demanda(ator, E.Diagnostico, demanda_id)
            revisoes = n.registros_da_demanda(ator, E.RevisaoTecnica, demanda_id)
            substituidos = {x.substitui_diagnostico_id for x in diags}
            atual = next((x for x in diags if x.id not in substituidos), None)
            pontos = {}
            vistorias = sorted(n.registros_da_demanda(ator, E.CampanhaVistoria, demanda_id), key=lambda c: c.data_planejada)
            for p in n.listar(ator, E.PontoAmostral):
                pontos[p.campanha_id] = pontos.get(p.campanha_id, 0) + 1
            opcoes = [(c.id, f"{c.data_planejada.strftime('%d/%m/%Y')}: {c.objetivo} ({pontos[c.id]} ponto(s))")
                      for c in vistorias if pontos.get(c.id)]
            if not pode(ator, Acao.COMPUTAR_DIAGNOSTICO):
                razao_calcular = f"seu papel ({L.papeis(ator.papeis)}) não calcula o diagnóstico; quem calcula é o coordenador."
            elif d.estado is not Estado.EM_VALIDACAO:
                razao_calcular = f"o cálculo só é feito com a demanda em “{L.nome_estado(Estado.EM_VALIDACAO)}”."
            elif not opcoes:
                razao_calcular = "nenhuma vistoria desta demanda tem ponto coletado."
            else:
                razao_calcular = ""
            impedimento = n.impedimento_de_revisao(ator, demanda_id)
            do_atual = [r for r in revisoes if atual and r.diagnostico_id == atual.id]
            if d.estado is Estado.EM_VALIDACAO:
                proxima = ("Confira o resultado e, na página da demanda, mova-a para a revisão técnica." if atual and not razao_calcular
                           else "Calcule o diagnóstico com os dados recebidos." if not razao_calcular else
                           "Aguarde o coordenador calcular o diagnóstico e enviar para revisão.")
            elif d.estado is Estado.AGUARDANDO_REVISAO:
                proxima = ("Aguarde a revisão técnica." if impedimento else
                           "Sua revisão está registrada. Agora mova a demanda na página dela." if do_atual else
                           "Leia o resultado e as limitações e registre a sua revisão.")
            elif atual:
                proxima = "Nada a fazer aqui agora: esta página mostra o diagnóstico registrado e as revisões."
            else:
                proxima = "Ainda não há diagnóstico: ele vem depois da coleta e do recebimento dos dados."
            vp = n.ler(ator, E.VersaoProtocolo, atual.versao_protocolo_id) if atual else None
            return self._pagina(
                "diagnostico", sessao, ator, status, d=d, atual=atual, resultado=resultado_legivel(atual, vp) if atual else None,
                revisoes=list(reversed(do_atual)), anteriores=[
                    {"d": x, "revisoes": [r for r in revisoes if r.diagnostico_id == x.id]}
                    for x in reversed(diags) if atual and x.id != atual.id],
                opcoes=opcoes, razao_calcular=razao_calcular, proxima=proxima,
                razao_revisar=impedimento and impedimento + ".", opcoes_revisao=[(r.value, R.REVISAO[r], AJUDA_REVISAO[r]) for r in ResultadoRevisao],
                rotulo_revisao=R.REVISAO, limite=LIMITE_TEXTO, erros=list(erros),
                valores={k: (valores or {}).get(k, "") for k in ("resultado", "fundamentacao", "ressalvas")})
        return self._abrir(ator, demanda_id, montar)

    def diagnostico_calcular(self, sessao, ator, form, demanda_id):
        def fazer():
            if not form.get("vistoria"):
                raise ErroGaema("escolha a vistoria que será usada no cálculo")
            self.nucleo.computar_diagnostico(ator, demanda_id, form["vistoria"])
        return self._executar(sessao, f"/demanda/{demanda_id}/diagnostico", fazer,
                              "Diagnóstico calculado. É resultado de conta automática: só vale depois da revisão técnica.")

    def diagnostico_conferir(self, sessao, ator, form, demanda_id):
        def fazer():
            diag = self.nucleo.ler(ator, E.Diagnostico, form.get("diagnostico", ""))
            if diag.demanda_id != demanda_id:
                raise ErroGaema("este diagnóstico é de outra demanda")
            r = self.nucleo.reproduzir_diagnostico(ator, diag.id)
            if not r["reproduzido"]:
                raise ErroGaema("a conta refeita não confere com a gravada: " + ", ".join(r["divergencias"]))
            return "" if r["entradas_atuais_iguais"] else " Atenção: os dados de campo mudaram depois do cálculo."
        return self._executar(sessao, f"/demanda/{demanda_id}/diagnostico", fazer,
                              "Conta refeita com os dados guardados: deu o mesmo resultado.{extra}")

    def revisao_registrar(self, sessao, ator, form, demanda_id):
        v = {"resultado": form.get("resultado", ""), "fundamentacao": _texto(form, "fundamentacao"),
             "ressalvas": _texto(form, "ressalvas")}
        erros: list[str] = []
        resultado = _escolha(ResultadoRevisao, v["resultado"])
        if resultado is None:
            erros.append("escolha o resultado da revisão")
        _limites(erros, v, {"fundamentacao": ("fundamentação", 20, LIMITE_TEXTO), "ressalvas": ("ressalvas", 0, LIMITE_TEXTO)})
        if not erros:
            try:
                diag = self.nucleo.ler(ator, E.Diagnostico, form.get("diagnostico", ""))
                if diag.demanda_id != demanda_id:
                    raise ErroGaema("este diagnóstico é de outra demanda")
                self.nucleo.registrar(ator, E.RevisaoTecnica(
                    diagnostico_id=diag.id, revisor_id="", resultado=resultado, fundamentacao=v["fundamentacao"],
                    ressalvas=v["ressalvas"], sintetico=True))
            except AcessoNegado as e:
                return self._sem_permissao(e)
            except ErroGaema as e:
                erros = erros_legiveis(e)
        if erros:
            return self._tela_diagnostico(sessao, ator, demanda_id, v, erros, 422)
        aprovada = resultado in (ResultadoRevisao.APROVADO, ResultadoRevisao.APROVADO_COM_RESSALVAS)
        sessao.avisos.append(("ok", f"Revisão registrada: {R.REVISAO[resultado].lower()}. A situação da demanda ainda não mudou: "
                              + ("em “Mudar a situação”, conclua a revisão." if aprovada
                                 else "em “Mudar a situação”, abra “Registrar problema ou cancelar a demanda” e devolva para complementação.")))
        return self._ir(f"/demanda/{demanda_id}")

    # ------------------------------------------------------------ providências, plano e marcos

    def tratativa(self, sessao, ator, form, demanda_id):
        return self._tela_tratativa(sessao, ator, demanda_id)

    def _tela_tratativa(self, sessao, ator, demanda_id, qual="", valores=None, erros=(), status=200):
        """`qual`: formulário que voltou com erro ("providencia", "plano", "marco" ou o id do marco verificado)."""
        n = self.nucleo

        def montar(d):
            hoje = date.today()
            planos = n.registros_da_demanda(ator, E.PlanoRecuperacao, demanda_id)
            marcos = sorted(n.registros_da_demanda(ator, E.MarcoMonitoramento, demanda_id), key=lambda m: (m.data_prevista, m.criado_em))
            providencias = sorted(n.registros_da_demanda(ator, E.Providencia, demanda_id), key=lambda p: p.decidido_em, reverse=True)
            vistorias = {c.id: f"{c.data_planejada.strftime('%d/%m/%Y')}: {c.objetivo}"
                         for c in n.registros_da_demanda(ator, E.CampanhaVistoria, demanda_id)}
            razoes = {nome: (r and r + ".") for nome, r in (
                ("providencia", n.impedimento_de_tratamento(ator, demanda_id, E.Providencia)),
                ("plano", n.impedimento_de_tratamento(ator, demanda_id, E.PlanoRecuperacao)),
                ("marco", n.impedimento_de_tratamento(ator, demanda_id, E.MarcoMonitoramento)))}
            abertos = [m for m in marcos if m.situacao in MARCOS_ABERTOS]
            vencidos = [m for m in abertos if m.data_prevista < hoje]
            if d.estado in (Estado.ENCERRADA, Estado.CANCELADA_JUSTIFICADA):
                proxima = "Nada a fazer: a demanda está encerrada ou cancelada."
            elif all(razoes.values()):
                proxima = f"Por enquanto, só consulta: {razoes['plano']}"
            elif vencidos:
                proxima = f"Registre a verificação de {len(vencidos)} marco(s) com prazo vencido."
            elif not planos:
                proxima = ("Registre a providência decidida e, se houver, o plano com os marcos." if not razoes["providencia"]
                           else "Registre o plano e os marcos, se já houver acordo.")
            elif not marcos:
                proxima = "Registre ao menos um marco: sem marco a demanda não entra em monitoramento."
            elif abertos:
                proxima = f"Acompanhe: o próximo marco é em {abertos[0].data_prevista.strftime('%d/%m/%Y')}."
            else:
                proxima = "Todos os marcos têm resultado. O encerramento, com motivo, é decisão do Membro do MP, na página da demanda."
            v = valores or {}
            return self._pagina(
                "tratativa", sessao, ator, status, d=d, proxima=proxima, providencias=providencias, planos=planos, vistorias=vistorias,
                marcos_de={p.id: [m for m in marcos if m.plano_id == p.id] for p in planos}, vencidos={m.id for m in vencidos},
                razoes=razoes, qual=qual, erros=list(erros), hoje=hoje.isoformat(), limite=LIMITE_TEXTO, linha=LIMITE_LINHA,
                v=lambda formulario, campo: v.get(campo, "") if qual == formulario else "",
                tipos_providencia=[(t.value, R.PROVIDENCIA[t]) for t in TipoProvidencia],
                tipos_plano=[(t.value, R.PLANO[t]) for t in TipoPlano], rotulo=R, tom_marco=TOM_MARCO,
                situacoes=[(s.value, R.MARCO[s]) for s in SituacaoMarco if s is not SituacaoMarco.PREVISTO])
        return self._abrir(ator, demanda_id, montar)

    def _gravar_decisao(self, sessao, ator, demanda_id, qual, valores, erros, gravar, sucesso):
        if not erros:
            try:
                gravar()
            except AcessoNegado as e:
                return self._sem_permissao(e)
            except ErroGaema as e:
                erros = erros_legiveis(e)
        if erros:
            return self._tela_tratativa(sessao, ator, demanda_id, qual, valores, erros, 422)
        sessao.avisos.append(("ok", sucesso))
        return self._ir(f"/demanda/{demanda_id}/tratativa")

    def providencia_registrar(self, sessao, ator, form, demanda_id):
        v = {"tipo": form.get("tipo", ""), "descricao": _texto(form, "descricao")}
        erros: list[str] = []
        tipo = _escolha(TipoProvidencia, v["tipo"])
        if tipo is None:
            erros.append("escolha o tipo de providência")
        _limites(erros, v, {"descricao": ("descrição", MINIMO_TEXTO, LIMITE_TEXTO)})

        def gravar():
            diags = self.nucleo.registros_da_demanda(ator, E.Diagnostico, demanda_id)
            substituidos = {x.substitui_diagnostico_id for x in diags}
            self.nucleo.registrar(ator, E.Providencia(
                demanda_id=demanda_id, tipo=tipo, descricao=v["descricao"], decidido_por="",
                base_tecnica_ids=[x.id for x in diags if x.id not in substituidos], sintetico=True))
        return self._gravar_decisao(sessao, ator, demanda_id, "providencia", v, erros, gravar,
                                    "Providência registrada. A situação da demanda não muda sozinha: mova-a na página dela.")

    def plano_registrar(self, sessao, ator, form, demanda_id):
        v = {k: _texto(form, k) for k in ("tipo", "objetivos", "acoes", "origem_documento", "prazo_meses")}
        erros: list[str] = []
        tipo = _escolha(TipoPlano, v["tipo"])
        if tipo is None:
            erros.append("escolha o tipo de plano")
        _limites(erros, v, {"objetivos": ("objetivos", MINIMO_TEXTO, LIMITE_TEXTO), "acoes": ("ações", 0, LIMITE_TEXTO),
                            "origem_documento": ("documento de origem", 0, LIMITE_LINHA)})
        prazo = None
        if v["prazo_meses"]:
            if v["prazo_meses"].isascii() and v["prazo_meses"].isdigit() and 0 < int(v["prazo_meses"][:6]) <= 1200:
                prazo = int(v["prazo_meses"])
            else:
                erros.append("prazo: escreva só o número de meses (maior que zero) ou deixe vazio")
        return self._gravar_decisao(
            sessao, ator, demanda_id, "plano", v, erros,
            lambda: self.nucleo.registrar(ator, E.PlanoRecuperacao(
                demanda_id=demanda_id, tipo=tipo, objetivos=v["objetivos"], origem_documento=v["origem_documento"], prazo_meses=prazo,
                acoes=[x.strip() for x in v["acoes"].splitlines() if x.strip()], sintetico=True)),
            "Plano registrado. Agora registre os marcos de monitoramento.")

    def marco_registrar(self, sessao, ator, form, demanda_id):
        v = {k: _texto(form, k) for k in ("plano", "descricao", "indicador", "data_prevista")}
        erros: list[str] = []
        if not v["plano"]:
            erros.append("escolha o plano")
        _limites(erros, v, {"descricao": ("o que será verificado", MINIMO_TEXTO, LIMITE_LINHA), "indicador": ("como será medido", 0, LIMITE_LINHA)})
        prevista = _data(erros, v["data_prevista"], "data prevista")

        def gravar():
            if self.nucleo.ler(ator, E.PlanoRecuperacao, v["plano"]).demanda_id != demanda_id:
                raise ErroGaema("este plano é de outra demanda")
            self.nucleo.registrar(ator, E.MarcoMonitoramento(plano_id=v["plano"], descricao=v["descricao"], indicador=v["indicador"],
                                                              data_prevista=prevista, sintetico=True))
        return self._gravar_decisao(sessao, ator, demanda_id, "marco", v, erros, gravar, "Marco registrado.")

    def marco_verificar(self, sessao, ator, form, demanda_id, marco_id):
        v = {k: _texto(form, k) for k in ("situacao", "data_verificada", "vistoria", "motivo")}
        erros: list[str] = []
        situacao = _escolha(SituacaoMarco, v["situacao"])
        if situacao is None or situacao is SituacaoMarco.PREVISTO:
            erros.append("escolha o resultado da verificação")
        _limites(erros, v, {"motivo": ("o que foi verificado", MINIMO_TEXTO, LIMITE_LINHA)})
        quando = _data(erros, v["data_verificada"], "data da verificação") if v["data_verificada"] else None
        if quando and quando > date.today():
            erros.append("data da verificação: não pode estar no futuro")
        versao = form.get("versao", "")
        if not (versao.isascii() and versao.isdigit() and len(versao) < 10):
            erros.append("recarregue a página e tente de novo")

        def gravar():
            m = self.nucleo.ler(ator, E.MarcoMonitoramento, marco_id)
            if self.nucleo.ler(ator, E.PlanoRecuperacao, m.plano_id).demanda_id != demanda_id:
                raise ErroGaema("este marco é de outra demanda")
            self.nucleo.atualizar(ator, dataclasses.replace(m, situacao=situacao, data_verificada=quando,
                                                            campanha_verificacao_id=v["vistoria"] or None), int(versao), motivo=v["motivo"])
        return self._gravar_decisao(sessao, ator, demanda_id, marco_id, v, erros, gravar,
                                    f"Verificação registrada: {R.MARCO[situacao].lower() if situacao else ''}.")
