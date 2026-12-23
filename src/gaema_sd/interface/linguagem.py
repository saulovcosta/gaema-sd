"""Textos em linguagem comum para a interface. SÓ apresentação: nada aqui muda regra, acesso ou auditoria.

Os nomes técnicos (estados, papéis, ações) continuam no código e na trilha; a tela mostra o nome comum.
Quem age em cada situação é calculado da tabela real de transições (`estados/maquina.py`), não escrito à mão.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone

from ..acesso.politica import MATRIZ, Acao, Ator
from ..dominio.enums import ESTADOS_NORMAIS, Estado, Papel
from ..dominio import rotulos
from ..dominio.rotulos import CATEGORIA_FOTO, CRITERIO, NOME_ESTADO, ORIGEM_ALERTA, PAPEL, ROTULO_VARIAVEL  # noqa: F401  (usados pelas telas)
from ..estados.maquina import TABELA, destinos_possiveis

S = Estado


# tom: "neutro" (início/fim), "andamento", "ok", "atencao", "critico". A cor nunca é a única pista: há ícone e texto.
@dataclass(frozen=True)
class Situacao:
    nome: str
    tom: str
    acao: str        # próxima ação, no imperativo


SITUACAO: dict[Estado, Situacao] = {
    S.CANDIDATA: Situacao(NOME_ESTADO[S.CANDIDATA], "neutro", "Confira a área indicada e, se fizer sentido, registre um alerta."),
    S.ALERTA: Situacao(NOME_ESTADO[S.ALERTA], "neutro", "Faça a triagem do alerta."),
    S.EM_TRIAGEM: Situacao(NOME_ESTADO[S.EM_TRIAGEM], "andamento", "Decida se abre a averiguação e registre o motivo."),
    S.DEMANDA_ABERTA: Situacao(NOME_ESTADO[S.DEMANDA_ABERTA], "andamento", "Designe a equipe técnica."),
    S.ATRIBUIDA: Situacao(NOME_ESTADO[S.ATRIBUIDA], "andamento", "Planeje a vistoria: campanha, data e protocolo."),
    S.PLANEJADA: Situacao(NOME_ESTADO[S.PLANEJADA], "andamento", "Baixe a missão no aparelho e inicie a vistoria."),
    S.EM_CAMPO: Situacao(NOME_ESTADO[S.EM_CAMPO], "andamento", "Colete os pontos no aparelho e sincronize ao terminar."),
    S.COLETA_PARCIAL: Situacao(NOME_ESTADO[S.COLETA_PARCIAL], "atencao", "Retome a vistoria quando for possível."),
    S.AGUARDANDO_SINCRONIZACAO: Situacao(NOME_ESTADO[S.AGUARDANDO_SINCRONIZACAO], "andamento",
                                         "Sincronize o aparelho e confira se não ficou conflito."),
    S.EM_VALIDACAO: Situacao(NOME_ESTADO[S.EM_VALIDACAO], "andamento", "Confira os dados recebidos e calcule o diagnóstico."),
    S.AGUARDANDO_REVISAO: Situacao(NOME_ESTADO[S.AGUARDANDO_REVISAO], "andamento",
                                   "Revise o diagnóstico (quem coletou não pode revisar)."),
    S.DIAGNOSTICO_EMITIDO: Situacao(NOME_ESTADO[S.DIAGNOSTICO_EMITIDO], "ok", "Emita o relatório e registre a providência decidida."),
    S.EM_TRATATIVA: Situacao(NOME_ESTADO[S.EM_TRATATIVA], "andamento", "Registre as providências e o plano de recuperação."),
    S.EM_MONITORAMENTO: Situacao(NOME_ESTADO[S.EM_MONITORAMENTO], "andamento", "Acompanhe os marcos do plano e registre cada verificação."),
    S.ENCERRADA: Situacao(NOME_ESTADO[S.ENCERRADA], "ok", "Nada a fazer. Reabra só com motivo, se surgir fato novo."),
    S.REABERTA: Situacao(NOME_ESTADO[S.REABERTA], "atencao", "Indique por onde a demanda deve recomeçar."),
    S.DUPLICADA: Situacao(NOME_ESTADO[S.DUPLICADA], "neutro", "Nada a fazer aqui: acompanhe a demanda original."),
    S.DADOS_INSUFICIENTES: Situacao(NOME_ESTADO[S.DADOS_INSUFICIENTES], "atencao", "Complete os dados que faltam ou cancele com justificativa."),
    S.SEM_ACESSO: Situacao(NOME_ESTADO[S.SEM_ACESSO], "atencao", "Replaneje a vistoria."),
    S.GEOMETRIA_INCONSISTENTE: Situacao(NOME_ESTADO[S.GEOMETRIA_INCONSISTENTE], "critico", "Corrija o desenho da área."),
    S.CONFLITO_SINCRONIZACAO: Situacao(NOME_ESTADO[S.CONFLITO_SINCRONIZACAO], "critico",
                                       "Abra o conflito e decida qual versão vale."),
    S.CANCELADA_JUSTIFICADA: Situacao(NOME_ESTADO[S.CANCELADA_JUSTIFICADA], "neutro", "Nada a fazer. Reabra só com motivo, se surgir fato novo."),
    S.DEVOLVIDA_COMPLEMENTACAO: Situacao(NOME_ESTADO[S.DEVOLVIDA_COMPLEMENTACAO], "atencao", "Complete a coleta ou a análise indicada."),
}

# O que a próxima ação pede e esta interface ainda não tem tela para fazer (o núcleo tem; a tela, não).
FORA_DA_TELA: dict[Estado, str] = {S.GEOMETRIA_INCONSISTENTE: "corrigir o desenho da área"}

ACOMPANHAMENTO = ("acompanhamento", "Abrir providências, plano e marcos")
# situação -> (página da etapa, texto do botão, permissões de quem registra ali)
ETAPA_NA_TELA: dict[Estado, tuple[str, str, tuple[Acao, ...]]] = {
    S.EM_VALIDACAO: ("analise", "Abrir o diagnóstico", (Acao.COMPUTAR_DIAGNOSTICO,)),
    S.AGUARDANDO_REVISAO: ("analise", "Abrir o diagnóstico e a revisão", (Acao.REVISAR_DIAGNOSTICO,)),
    S.DIAGNOSTICO_EMITIDO: (*ACOMPANHAMENTO, (Acao.REGISTRAR_PROVIDENCIA, Acao.GERIR_PLANO_MONITORAMENTO)),
    S.EM_TRATATIVA: (*ACOMPANHAMENTO, (Acao.REGISTRAR_PROVIDENCIA, Acao.GERIR_PLANO_MONITORAMENTO)),
    S.EM_MONITORAMENTO: (*ACOMPANHAMENTO, (Acao.GERIR_PLANO_MONITORAMENTO,)),
}

# Nomes: fonte única em dominio/rotulos.py. Aqui, só o que a pergunta da coleta diz de outro jeito.
VARIAVEL = {v.value: nome for v, nome in ROTULO_VARIAVEL.items()} | {
    "CUPINS_MONTICULO": "Cupinzeiros (montículos)", "SULCOS": "Sulcos de erosão", "PRECIPITACAO_RECENTE": "Chuva nas últimas 48 h"}
RESULTADO_REVISAO = {r.value: nome for r, nome in rotulos.REVISAO.items()}
DEPOIS_DA_REVISAO = {"APROVADO": "Diagnóstico revisado", "APROVADO_COM_RESSALVAS": "Diagnóstico revisado",
                     "DEVOLVIDO": "Devolvida para completar", "REJEITADO": "Devolvida para completar” ou “Faltam dados"}
PROVIDENCIA = {t.value: nome for t, nome in rotulos.PROVIDENCIA.items()}
PLANO = {t.value: nome for t, nome in rotulos.PLANO.items()}
_TOM_MARCO = {"PREVISTO": "andamento", "CUMPRIDO": "ok", "CANCELADO": "neutro"}
MARCO = {s.value: (nome, _TOM_MARCO.get(s.value, "atencao")) for s, nome in rotulos.MARCO.items()}


def fora_da_tela(estado) -> str:
    return FORA_DA_TELA.get(Estado(estado), "")


FUSO_TOCANTINS = timezone(timedelta(hours=-3))   # sem horário de verão; no Codespaces o relógio da máquina é UTC


def hoje_local() -> date:
    return datetime.now(FUSO_TOCANTINS).date()


def nome_variavel(codigo: str) -> str:
    return VARIAVEL.get(codigo, codigo.replace("_", " ").capitalize())


def hora_local(quando) -> str:
    """Data e hora no fuso do Tocantins (aceita datetime ou texto ISO). A trilha e o relatório continuam em UTC."""
    if isinstance(quando, str):
        quando = datetime.fromisoformat(quando)
    return quando.astimezone(FUSO_TOCANTINS).strftime("%d/%m/%Y %H:%M")


TOM = {"neutro": "Situação inicial ou final", "andamento": "Em andamento", "ok": "Concluída",
       "atencao": "Precisa de atenção", "critico": "Bloqueada: decisão necessária"}


ACAO_AUDITORIA = {
    "CRIAR": "Registro criado", "ATUALIZAR": "Registro alterado", "TRANSICAO": "Mudança de situação",
    "TRANSICAO_RECUSADA": "Mudança de situação recusada", "REENVIO_IDEMPOTENTE": "Reenvio sem duplicar",
    "ACESSO_NEGADO": "Acesso negado", "LEITURA_RESTRITA": "Consulta a dado restrito",
    "LISTAGEM_RESTRITA": "Listagem de dados restritos", "EXPORTACAO": "Pacote exportado",
    "CONFLITO_SINCRONIZACAO": "Conflito de sincronização aberto",
    "CONFLITO_SINCRONIZACAO_RESOLVIDO": "Conflito decidido pelo coordenador",
    "BACKUP_CRIADO": "Backup criado", "BACKUP_VERIFICADO": "Backup conferido",
    "VERIFICACAO_EVIDENCIA": "Evidência conferida", "REPRODUCAO_DIAGNOSTICO": "Diagnóstico refeito para conferência",
    "RELATORIO_NAO_CONFERE": "Relatório adulterado (não aberto)",
    "EVIDENCIA_NAO_CONFERE": "Foto ou documento adulterado (não aberto)", "CONSULTA_DECISAO_CONFLITO": "Aparelho consultou decisões",
    "ACESSO_TESTE_APROVADO": "Usuário de teste aprovado", "ACESSO_TESTE_REJEITADO": "Usuário de teste rejeitado",
    "DECISAO_ACESSO_RECUSADA": "Decisão de acesso recusada", "CRIACAO_RECUSADA": "Criação recusada",
    "ATUALIZACAO_RECUSADA": "Alteração recusada",
}

ACAO_PERMISSAO = {
    Acao.REGISTRAR_FONTE: "registrar fontes de dados", Acao.REGISTRAR_AREA_CANDIDATA: "registrar áreas indicadas",
    Acao.REGISTRAR_ALERTA: "registrar alertas", Acao.REGISTRAR_DEMANDA: "registrar demandas",
    Acao.DEFINIR_AREA_INTERESSE: "definir a área de interesse", Acao.GERIR_EQUIPE: "formar equipes",
    Acao.PLANEJAR_CAMPANHA: "planejar vistorias", Acao.COLETAR_CAMPO: "coletar dados de campo",
    Acao.REGISTRAR_EVIDENCIA: "registrar fotos e documentos", Acao.PUBLICAR_PROTOCOLO: "publicar protocolos",
    Acao.COMPUTAR_DIAGNOSTICO: "calcular o diagnóstico", Acao.REVISAR_DIAGNOSTICO: "revisar o diagnóstico",
    Acao.EMITIR_RELATORIO: "emitir relatórios", Acao.REGISTRAR_PROVIDENCIA: "registrar providências",
    Acao.GERIR_PLANO_MONITORAMENTO: "gerir plano e marcos", Acao.REGISTRAR_INTEGRACAO: "registrar integrações",
    Acao.LER_RESTRITO: "ver dados restritos (demandas, pontos, relatórios)", Acao.EXPORTAR: "exportar o pacote",
    Acao.VERIFICAR_AUDITORIA: "conferir a trilha de auditoria", Acao.SINCRONIZAR: "sincronizar o aparelho",
    Acao.RESOLVER_CONFLITO_SINCRONIZACAO: "decidir conflitos de sincronização", Acao.GERIR_BACKUP: "criar e conferir backups",
    Acao.PEDIR_ACESSO_TESTE: "pedir usuário de teste (processo da página de entrada)",
    Acao.DECIDIR_ACESSO_TESTE: "aprovar ou rejeitar usuários de teste",
}

CAMPO = {"valor_bruto": "Valor anotado", "valor_normalizado": "Valor convertido", "unidade_bruta": "Unidade anotada",
         "nota": "Nota", "variavel": "Variável observada", "latitude": "Latitude", "longitude": "Longitude",
         "precisao_gps_m": "Precisão do GPS (m)", "codigo": "Código do ponto", "categoria": "Categoria",
         "resistencia_bruta": "Resistência anotada", "profundidade_bruta": "Profundidade anotada",
         "observado_em": "Observado em", "capturado_em": "Capturado em", "medido_em": "Medido em"}


def papeis(papeis_) -> str:
    return ", ".join(PAPEL[p] for p in sorted(papeis_, key=lambda x: x.value))


def situacao(estado) -> Situacao:
    return SITUACAO[Estado(estado) if not isinstance(estado, Estado) else estado]


def avanca(destino) -> bool:
    """Mudança que leva a demanda adiante. Cancelar ou marcar problema (situações excepcionais) não é avançar."""
    return Estado(destino) in ESTADOS_NORMAIS


def vez_de(ator, transicoes: list[dict], registra: bool = False) -> str:
    """O que este usuário pode fazer agora na demanda, sem chamar cancelamento de "sua vez"."""
    adiante = [t for t in transicoes if avanca(t["destino"])]
    if any(t["disponivel"] for t in adiante):
        return "Você pode agir."
    if any({p.value for p in ator.papeis} & set(t["papeis"]) for t in adiante):
        return "É a sua vez, mas ainda falta uma condição: veja em “Mudar a situação”."
    if registra:
        return "Você pode registrar os dados desta etapa; mudar a situação cabe a outro papel."
    if any(t["disponivel"] for t in transicoes):
        return "Seu papel não avança esta demanda; só pode registrar um problema ou cancelar."
    return "Seu papel não move esta situação."


def quem_age(estado) -> str:
    """Papéis que registram dados desta etapa ou levam a demanda adiante (matriz de acesso e tabela real de transições)."""
    e = Estado(estado) if not isinstance(estado, Estado) else estado
    todos = set()
    for d in destinos_possiveis(e):
        if not avanca(d):
            continue
        todos |= TABELA[(e, d)].papeis
    if e is S.AGUARDANDO_SINCRONIZACAO:      # antes de a demanda seguir, o técnico envia o que está no aparelho
        todos |= MATRIZ[Acao.SINCRONIZAR]
    for acao in ETAPA_NA_TELA.get(e, ("", "", ()))[2]:
        todos |= MATRIZ[acao]
    return papeis(todos) if todos else "ninguém (situação final)"


def pode_nao_pode(ator: Ator) -> tuple[list[str], list[str]]:
    sim, nao = [], []
    for acao, texto in ACAO_PERMISSAO.items():
        (sim if ator.papeis & MATRIZ[acao] else nao).append(texto)
    return sim, nao


def acao_auditoria(codigo: str) -> str:
    return ACAO_AUDITORIA.get(codigo, codigo.replace("_", " ").capitalize())


def nome_estado(codigo) -> str:
    if not codigo:
        return "—"
    try:
        return situacao(codigo).nome
    except (ValueError, KeyError):
        return str(codigo)


def nome_campo(campo: str) -> str:
    return CAMPO.get(campo, campo.replace("_", " ").capitalize())


def _trocar_codigos(texto: str) -> str:
    """Troca nomes técnicos de estado e de papel, dentro de uma mensagem, pelos nomes comuns."""
    for e in sorted(Estado, key=lambda x: -len(x.value)):
        texto = re.sub(rf"\b{e.value}\b", f"“{SITUACAO[e].nome}”", texto)
    for p in sorted(Papel, key=lambda x: -len(x.value)):
        texto = re.sub(rf"\b{p.value}\b", PAPEL[p], texto)
    return texto


# (padrão, o que houve, como resolver) — o primeiro que casar vale
_REGRAS = [
    (r"motivo obrigatório|exige motivo|mínimo 10 caracteres",
     "O motivo está vazio ou curto demais.", "Escreva pelo menos 10 letras explicando o porquê e tente de novo."),
    (r"só pode ser feita por",
     "Seu papel não pode fazer esta mudança de situação.", "Peça a quem tem o papel indicado no detalhe abaixo."),
    (r"não é possível ir de",
     "Essa mudança não existe a partir da situação atual.", "Use um dos botões disponíveis nesta página."),
    (r"pré-condições não atendidas",
     "Ainda falta algo antes desta mudança.", "Veja no detalhe o que falta, complete e tente de novo."),
    (r"relatório só é emitido",
     "O relatório só pode ser emitido depois do diagnóstico revisado.", "Conclua a revisão técnica antes."),
    (r"mudou na central depois do conflito",
     "O registro mudou na central depois que o conflito foi aberto.",
     "Mantenha a versão da central ou peça ao técnico um novo envio a partir da versão atual."),
    (r"já resolvido", "Este conflito já foi decidido.", "Nada a fazer; volte à lista de conflitos."),
    (r"não confere", "A conferência encontrou diferença: o arquivo ou o backup não bate com o registrado.",
     "Não use este arquivo. Chame a equipe técnica e guarde o que foi encontrado."),
    (r"alterado por outra pessoa", "Outra pessoa alterou este registro enquanto você editava.",
     "Recarregue a página e refaça a alteração."),
    (r"âncora", "Não foi possível usar o arquivo de âncora.", "Confira o caminho do arquivo e se ele não foi alterado."),
    (r"nome de backup inválido", "O nome do backup não é válido.", "Escolha um backup da lista."),
    (r"não permitida para papéis|Sem permissão|AcessoNegado|inativo",
     "Seu papel não pode fazer isso.", "Entre com o papel adequado ou peça a quem tem a permissão."),
    (r"participou da coleta", "Quem participou da coleta não pode revisar este diagnóstico.", "Peça a outro revisor técnico."),
    (r"exige escrever as ressalvas", "Faltou escrever as ressalvas.", "Escreva as ressalvas ou escolha outro resultado."),
    (r"descrever o que foi verificado", "Faltou a nota da verificação.", "Escreva em pelo menos 10 letras o que foi verificado ou por que o marco foi cancelado."),
    (r"marco já decidido", "Este marco já foi decidido e não muda.", "Se houve engano, registre outro marco explicando."),
    (r"revisão só é registrada|só são registrados depois|marco só é verificado|só é computado|não recebe providência",
     "A demanda não está na etapa certa para este registro.", "Confira a situação da demanda e o que ela pede agora."),
    (r"não faz parte da equipe|demanda da própria equipe", "O usuário não faz parte da equipe desta vistoria.", "Peça ao coordenador para incluir você na equipe."),
    (r"estado de coleta|não aceita dado novo de campo",
     "A demanda não está mais em fase de coleta.", "Peça ao coordenador para devolvê-la para complementação, se for o caso."),
]


@dataclass(frozen=True)
class Mensagem:
    o_que_houve: str
    como_resolver: str
    detalhe: str


def explicar(texto_tecnico: str) -> Mensagem:
    for padrao, houve, resolver in _REGRAS:
        if re.search(padrao, texto_tecnico, re.IGNORECASE):
            return Mensagem(houve, resolver, _trocar_codigos(texto_tecnico))
    return Mensagem("Não foi possível concluir a operação.",
                    "Confira os dados e tente de novo. Se continuar, chame a equipe técnica.", _trocar_codigos(texto_tecnico))


# ---- onde a interface roda (este computador ou um Codespace do GitHub) ------------------------------------------------

def onde_atende(no_codespace: bool) -> str:
    if no_codespace:
        return "Esta interface só atende pelo endereço do seu Codespace (aba PORTAS, porta 8765)."
    return "Esta interface só atende neste computador."


def como_usar_botoes(no_codespace: bool) -> str:
    if no_codespace:
        return "Use os botões desta interface, aberta pelo endereço do seu Codespace (aba PORTAS, porta 8765)."
    return "Use os botões desta interface, aberta em 127.0.0.1."


def rodape_local(no_codespace: bool) -> str:
    if no_codespace:
        return ("GAEMA SD — protótipo de teste rodando no seu Codespace do GitHub, com porta privada (só você acessa); "
                "dados sintéticos; nada é enviado a sistemas externos.")
    return "GAEMA SD — protótipo local, só neste computador (127.0.0.1); nada é enviado para fora."


# ---- coleta: tipos de foto (CategoriaEvidencia) em linguagem comum ------------------------------------------------------
CATEGORIA_FOTO_POR_CODIGO = {c.value: t for c, t in CATEGORIA_FOTO.items()}

