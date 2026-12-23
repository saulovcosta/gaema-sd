"""Dispositivo de campo: núcleo local (SQLite próprio) + fila de envio.

Grava localmente (offline-first) e enfileira na mesma transação. `recuperar_nao_enfileirados` cobre criações
PENDENTE que ainda assim estejam fora da fila (por exemplo, gravadas direto pelo núcleo).
"""

from __future__ import annotations

from typing import TYPE_CHECKING

import dataclasses
from pathlib import Path

from ..acesso.politica import Ator
from ..dominio import entidades as E
from ..dominio.serializacao import de_dict
from ..erros import ErroGaema
from ..dominio.enums import StatusSincronizacao
if TYPE_CHECKING:
    from ..nucleo import Nucleo

from .fila import FilaLocal
from .item import DecisaoConflito, ItemSincronizacao

TIPOS_COLETA = (E.PontoAmostral, E.Observacao, E.MedicaoPenetracao, E.Evidencia)


class Dispositivo:
    def __init__(self, nucleo: Nucleo, ator: Ator):
        if nucleo.modo != "dispositivo":
            raise ErroGaema("o aparelho de campo usa Nucleo(modo='dispositivo'); a central confere origem, equipe e estado")
        self.nucleo = nucleo
        self.ator = ator
        self.fila = FilaLocal(nucleo.repo)

    def _gravar_e_enfileirar(self, gravar, operacao: str, versao_base: int = 0):
        """Registro e item da fila na mesma transação: queda no meio não deixa gravado o que nunca seria enviado.
        A recusa do núcleo é levantada depois de fechar a transação, para a auditoria dela não ser desfeita."""
        recusa = None
        with self.nucleo.repo.transacao():
            try:
                gravado = gravar()
            except ErroGaema as e:
                recusa = e
            else:
                self.fila.enfileirar(ItemSincronizacao.de_registro(gravado, operacao, versao_base=versao_base))
        if recusa is not None:
            raise recusa
        return gravado

    def coletar(self, obj, conteudo: bytes | None = None):
        """Grava no dispositivo (status PENDENTE) e enfileira a criação."""
        obj = dataclasses.replace(obj, status_sincronizacao=StatusSincronizacao.PENDENTE)
        if isinstance(obj, E.Evidencia):
            if conteudo is None:
                raise ValueError("evidência exige o conteúdo do arquivo")
            return self._gravar_e_enfileirar(lambda: self.nucleo.registrar_evidencia(self.ator, obj, conteudo), "CRIAR")
        return self._gravar_e_enfileirar(lambda: self.nucleo.registrar(self.ator, obj)[0], "CRIAR")

    def coletar_lote(self, itens: list[tuple]) -> list:
        """Grava e enfileira o ponto com tudo que é dele, ou nada: `itens` = [(registro, conteúdo ou None)]. Coleta salva
        pela metade não poderia ser refeita, porque a chave de envio do ponto já estaria usada."""
        try:
            with self.nucleo.repo.transacao():
                return [self.coletar(obj, conteudo) for obj, conteudo in itens]
        except ErroGaema as e:   # a recusa de dentro voltou com a transação; registra a do lote
            self.nucleo.auditar_recusa_de_coleta(self.ator, [obj for obj, _ in itens], e)
            raise

    def corrigir(self, obj, versao_lida: int):
        """Altera registro já gravado (não vale para Evidencia, que é imutável) e enfileira a atualização."""
        tipo = type(obj).__name__
        if (tipo, obj.id) in self.fila.entidades_retidas():
            raise ErroGaema("registro em conflito de sincronização aguardando decisão do coordenador; "
                            "consulte as decisões antes de corrigir")
        obj = dataclasses.replace(obj, status_sincronizacao=StatusSincronizacao.PENDENTE)
        # a versão local pode diferir da central depois de uma decisão: base = versão local + deslocamento
        base = versao_lida + self.fila.deslocamento(tipo, obj.id)
        return self._gravar_e_enfileirar(lambda: self.nucleo.atualizar(self.ator, obj, versao_lida)[0], "ATUALIZAR", base)

    def aplicar_decisao(self, d: DecisaoConflito) -> str:
        """Traz para o dispositivo o desfecho de um conflito. Devolve um texto curto do que foi feito."""
        if self.fila.decisao_registrada(d.hash_dados):
            return "já aplicada"   # aplicar de novo desfaria trabalho feito depois
        item = self.fila.item_por_hash(d.hash_dados)
        if item is None:
            self.fila.registrar_decisao(d, aplicada=False, observacao="item não está mais na fila local")
            return "item desconhecido"
        cls = next(c for c in TIPOS_COLETA if c.__name__ == d.tipo)
        mesmo_registro = d.entidade_id == item["entidade_id"]
        antigo = self.fila.deslocamento(d.tipo, item["entidade_id"])
        with self.nucleo.repo.transacao():
            if d.decisao == "MANTER_CENTRAL":
                descartados = self.fila.rejeitar_pendentes(
                    d.tipo, item["entidade_id"], "descartado: decisão do coordenador manteve a versão da central")
                if descartados:
                    self.nucleo.trilha.registrar(self.ator, "ENVIO_DESCARTADO_POR_DECISAO", d.tipo,
                                                 item["entidade_id"], detalhes={"quantidade": descartados})
                if cls is E.Evidencia or not mesmo_registro or d.dados_central is None:
                    self.fila.registrar_decisao(d, aplicada=False, observacao=(
                        "decisão registrada; registro local não substituído (evidência imutável ou outro identificador)"))
                    return "registrada"
                local = self.nucleo.repo.obter(cls, item["entidade_id"])
                novo = dataclasses.replace(de_dict(cls, d.dados_central), id=local.id,
                                           status_sincronizacao=StatusSincronizacao.SINCRONIZADO)
                try:
                    gravado, _ = self.nucleo.atualizar(self.ator, novo, local.versao)
                except ErroGaema as e:
                    self.fila.registrar_decisao(d, aplicada=False, observacao=f"{type(e).__name__}: {e}")
                    return "não aplicada"
                self.fila.definir_deslocamento(d.tipo, local.id, d.versao_central - gravado.versao)
                self.fila.registrar_decisao(d, aplicada=True, observacao=f"{descartados} envio(s) pendente(s) descartado(s)")
                return "versão da central adotada"
            # ACEITAR_DISPOSITIVO: a central passou a ter o conteúdo do dispositivo; o dispositivo só realinha versões
            if not mesmo_registro:
                self.fila.registrar_decisao(d, aplicada=False, observacao="outro identificador; nada a realinhar")
                return "registrada"
            novo_deslocamento = d.versao_resultante - item["dados"]["versao"]
            self.fila.reajustar_base_pendentes(d.tipo, local_id := item["entidade_id"], novo_deslocamento - antigo)
            self.fila.definir_deslocamento(d.tipo, local_id, novo_deslocamento)
            self.fila.registrar_decisao(d, aplicada=True)
            return "versões realinhadas"

    def recuperar_nao_enfileirados(self) -> int:
        """Reenfileira criações PENDENTE sem item na fila (ex.: gravadas direto pelo núcleo)."""
        n = 0
        for cls in TIPOS_COLETA:
            for obj in self.nucleo.repo.listar(cls):
                if obj.status_sincronizacao is StatusSincronizacao.PENDENTE and obj.versao == 1:
                    n += self.fila.enfileirar(ItemSincronizacao.de_registro(obj, "CRIAR"))
        return n

    def conteudo_evidencia(self, sha256: str) -> bytes:
        return Path(self.nucleo._caminho_evidencia(sha256)).read_bytes()
