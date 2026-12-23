#!/usr/bin/env python3
"""Resultados esperados da bateria de casos simulados, calculados fora do motor da calculadora.

Lê `casos.json` (entradas hipotéticas, gravadas na 1.5.13 e nas versões anteriores) e escreve `esperados.json`:
- incêndio e mineração: conta própria, escrita aqui, pela régua única das notas de 22/12/2026
  (NT 027/2026, seções 3.3 a 3.5; NT 028/2026, seções 3.3 a 3.7);
  (I01 e I02 usam o fogo em 01/09/2023, três anos antes do acordo, como na seção 6 da NT 027/2026);
- desmatamento: valores de tela da bateria executada na 1.5.13 (`tela-1513.csv`), com as mudanças pedidas na 1.5.14
  e, na 1.5.18, o fator do Quadro A5 levado do isolamento ao acordo (NT 026/2026, seção 4), por conta escrita aqui.
Uso: python3 esperados.py
"""
import csv, json, math, pathlib
from datetime import date

AQUI = pathlib.Path(__file__).parent
TX = 1.03


def anos(a, b):
    """Anos cheios de aniversário a aniversário, com a última fração em dias."""
    a, b = date.fromisoformat(a), date.fromisoformat(b)
    ani = lambda k: date(a.year + k, a.month, a.day) if (a.month, a.day) != (2, 29) else date(a.year + k, 2, 28)
    n = b.year - a.year
    if ani(n) > b:
        n -= 1
    return n + (b - ani(n)).days / (ani(n + 1) - ani(n)).days


def fatias(a, b, origem):
    """[a, b] cortado em anos cheios contados da origem."""
    cortes = {a, b} | {origem + k for k in range(0, 400) if a + 1e-9 < origem + k < b - 1e-9}
    c = sorted(cortes)
    return list(zip(c, c[1:]))


def perpetua(n):
    """Valor, no acordo, de 1 hectare perdido por ano a partir do ano n, para sempre."""
    c = math.ceil(n - 1e-9)
    s = (c - n) * TX ** -((c + n) / 2) if c - n > 1e-9 else 0
    return s + TX ** -(c + 0.5) / (1 - 1 / TX)


GANHO = sum(0.9 * (j - 0.5) / 15 * TX ** -(j - 0.5) for j in range(1, 16)) + 0.9 * TX ** -15.5 / (1 - 1 / TX)


def perda(A, d, r, espera, T, ta):
    """Perda simples e perda ponderada (passada, futura e residual) de uma parte da área, com o acordo em ta."""
    def L(x):
        x = max(0.0, min(x, espera + T))
        if x <= espera:
            return A * d * x
        u = x - espera
        return A * (d * espera + d * u - (d - r) * u * u / (2 * T))
    fim = espera + T
    pas = sum((L(b) - L(a)) * TX ** (ta - (a + b) / 2) for a, b in fatias(0, min(ta, fim), 0)) if ta > 0 else 0
    fut = sum((L(b) - L(a)) * TX ** (ta - (a + b) / 2) for a, b in fatias(ta, fim, ta)) if fim > ta else 0
    res = 0
    if r > 0:
        res = perpetua(fim - ta) if fim >= ta else perpetua(0) + sum((b - a) * TX ** (ta - (a + b) / 2) for a, b in fatias(fim, ta, 0))
    return L(fim), pas + fut + A * r * res


def abatido(c, parcela):
    return sum(d["valor"] for d in c.get("deducoes", []) if d["parcela"] == parcela and not d["tipo"].startswith("multa"))


def incendio(c):
    if not c["estratos"] or c["datas"]["fogo"] in (None, "") or any(e["r"] is not None and e["r"] > e["d"] for e in c["estratos"]):
        return None
    ta = anos(c["datas"]["fogo"], c["datas"]["acordo"])
    restrita = c["queimaRestrita"]["resposta"] == "sim"
    ha = clima = 0.0
    if not restrita:
        for e in c["estratos"]:
            A = e["areaHa"] - e["sobrepostaHa"]
            ha += perda(A, e["d"], e["r"], e["esperaAnos"], e["T"], ta)[1] / GANHO
            clima += A * e["material"]["valor"] * e["fatorCombustao"]["valor"] * e["fatorEmissao"]["valor"] / 1000
    clima *= 1.06 * c["clima"]["preco"]["valor"] * (c["clima"]["cambio"]["valor"] or 0)
    comp = ha * c["compensacao"]["custoPorHa"]["valor"]
    rec = sum(e["areaHa"] for e in c["estratos"]) * c["recuperacao"]["custoPorHa"]["valor"] if c["recuperacao"]["custoPorHa"]["valor"] else 0
    combate = sum(i["valor"] - (i["jaRessarcido"] or 0) for i in c["combate"]["itens"] if i["natureza"] == "combate")
    prov = c["proveito"]["valor"]["valor"] if c["proveito"]["estado"] == "comprovado" else 0
    return ha, comp, clima - abatido(c, "clima"), rec, combate + prov


def mineracao(c):
    if not c["componentes"] or not c["datas"]["inicioLavra"] or any(l["T"] is None for l in c["linhas"]):
        return None
    ta = anos(c["datas"]["inicioLavra"], c["datas"]["acordo"])
    ha = 0.0
    for k in c["componentes"]:
        partes = [(l["peso"], perda(k["areaHa"], l["d"], l["r"], ta + (c["reconformacao"]["DAnos"] or 0), l["T"], ta)) for l in c["linhas"] if l["componenteId"] == k["id"]]
        ha += (sum(p * s for p, (_, s) in partes) if c["agregacao"]["regra"] == "pesos" else max(s for _, (_, s) in partes)) / GANHO
    area = sum(k["areaHa"] for k in c["componentes"])
    clima = sum(k["vegetacaoSuprimidaHa"] for k in c["componentes"]) * c["clima"]["estoqueC"]["valor"] * 3.67 * c["clima"]["preco"]["valor"] * c["clima"]["cambio"]["valor"]
    prov = 0
    p = c["proveito"]
    if p["estado"] == "comprovado":
        # 1.5.18 (NT 028/2026, seção 3.7; REsp 1.923.855/SC): receita da venda, sem desconto dos custos da lavra ilegal.
        # Os arquivos da bateria ainda trazem o custo operacional, que fica fora da conta.
        prov = c["volumes"]["vendidoM3"] * p["precoPorM3"]["valor"]
        prov -= min(prov, sum(f["valor"] for f in p["pagamentosFederais"] if f["identidadeReconhecida"] and f["tipo"] == "restituicao" and f["decisao"] and f["situacao"] == "recolhido"))
    return ha, ha * c["compensacao"]["custoPorHa"]["valor"], clima - abatido(c, "clima"), area * c["recuperacao"]["orcamentoPorHa"]["valor"], prov


def isolamento_antes_do_acordo(casos):
    """1.5.18 (NT 026/2026, seção 4, e nota do Quadro A5): com o isolamento e o início da recuperação comprovados antes do
    acordo, o fator do quadro multiplica-se por 1,03 para cada ano entre as duas datas. Na tela da 1.5.13, a compensação
    desses casos saía sem a passagem. Aqui ela cresce na mesma razão, e o resto da linha fica como estava.
    A compensação da 1.5.13 sai da própria tela: é a diferença do custo de execução entre as duas formas de cumprir.
    Vale para o caso de faixa 1 com projeto permanente, que é o da bateria (D03)."""
    saida = {}
    for idc, arq in casos.items():
        c = arq["caso"]
        if c.get("modulo") in ("incendio", "mineracao"):
            continue
        iso = c["pacote"]["isolamento"]
        ini = iso.get("inicioRecuperacao") or {}
        if not iso["data"] or iso["naoIsolada"] or ini.get("resposta") != "sim" or not (ini.get("evidencia") or "").strip() or iso["data"] >= c["marcos"]["t1"]:
            continue
        if c["compensacao"]["permanencia"] != "permanente":
            continue
        n = anos(iso["data"], c["marcos"]["t1"])

        def aplicar(formas, n=n):
            antes = abs(formas[0][1] - formas[1][1])
            acrescimo = antes * (TX ** n - 1)
            # A forma com o maior custo de execução traz a compensação em espécie (coluna 2); a outra, em dinheiro (coluna 1).
            em_especie = 0 if formas[0][1] > formas[1][1] else 1
            novas = []
            for i, f in enumerate(formas):
                novas.append([f[0], round(f[1] + acrescimo, 2), round(f[2] + acrescimo, 2)] if i == em_especie else [round(f[0] + acrescimo, 2), f[1], round(f[2] + acrescimo, 2)])
            return {"formas": novas, "origem": f"tela da 1.5.13, com a compensação de R$ {antes:.0f} levada do isolamento ao acordo ({n:.4f} anos; 1.5.18)"}

        saida[idc] = aplicar
    return saida


def reais(t):
    return int(t.replace("R$", "").replace(".", "").strip()) if t.strip() else None


def main():
    casos = json.loads((AQUI / "casos.json").read_text())
    saida = {}
    for idc, arq in casos.items():
        c = arq["caso"]
        if c.get("modulo") not in ("incendio", "mineracao"):
            continue
        r = (incendio if c["modulo"] == "incendio" else mineracao)(c)
        if r is None:
            saida[idc] = {"origem": "conta à parte", "calcula": False}
            continue
        ha, comp, clima, rec, outros = r
        a = [clima + outros, rec + comp, clima + outros + rec + comp]
        b = [clima + outros + comp, rec, a[2]]
        saida[idc] = {"origem": "conta à parte", "calcula": True, "compensacaoHa": round(ha, 6), "compensacao": round(comp, 2), "clima": round(clima, 2),
                      "formas": [[round(x, 2) for x in f] for f in ((b, a) if c["compensacao"]["forma"] == "dinheiro" else (a, b))]}
    muda = json.loads((AQUI / "mudancas-1514.json").read_text())
    levados = isolamento_antes_do_acordo(casos)
    with open(AQUI / "tela-1513.csv", encoding="utf-8-sig") as f:
        for l in csv.DictReader(f, delimiter=";"):
            if not l["caso"].startswith("D"):
                continue
            formas = [[reais(l[f"L{i}_{k}"]) for k in ("dinheiro", "campo", "soma")] for i in (1, 2)]
            x = {"origem": "tela da 1.5.13", "calcula": formas[0][0] is not None, "formas": formas}
            if l["caso"] in muda:
                x.update(muda[l["caso"]])
            if l["caso"] in levados and x["calcula"]:
                x.update(levados[l["caso"]](formas))
            saida[l["caso"]] = x
    (AQUI / "esperados.json").write_text(json.dumps(dict(sorted(saida.items())), ensure_ascii=False, indent=1) + "\n")


if __name__ == "__main__":
    main()
