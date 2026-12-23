/**
 * 1.5.16, em NAVEGADOR AUTOMATIZADO (Chromium): o arquivo de caso abre direto no caso, com e sem aviso, inclusive o de
 * versão antiga; o arquivo inválido fica na página inicial, com o motivo; o caso D34 da bateria, com cálculo incompleto,
 * não mostra valor calculado na tela nem na ficha; os 14 casos incompletos sem número do motor na Proposta, o incêndio sem
 * nexo com resumo e proposta bloqueados e os exemplos liberados (1.5.17); a pergunta única da unidade de conservação, o
 * proveito da mineração pela receita, o fator levado do isolamento ao acordo e a memória sem nexo (1.5.18); larguras de 360 a 1.700 px e axe-core em 390 e 1.300 px.
 */
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raizWeb = join(dirname(fileURLToPath(import.meta.url)), "..");
const nucleo = join(raizWeb, "../../packages/core/test");
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const axeFonte = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const PORTA = 4186;
const BASE = `http://127.0.0.1:${PORTA}/`;
const LARGURAS = [360, 390, 768, 1024, 1300, 1440, 1700];
const capturas = process.env.E2E_CAPTURAS ?? "";
if (capturas) mkdirSync(capturas, { recursive: true });
const CASOS = JSON.parse(readFileSync(join(nucleo, "bateria/casos.json"), "utf8").replace(/^\uFEFF/, ""));
const pasta = mkdtempSync(join(tmpdir(), "arquivo-"));
let falhas = 0;
let total = 0;
const conferir = (nome, ok, detalhe = "") => {
  total += 1;
  if (!ok) falhas += 1;
  console.log(`${ok ? "  ok   " : "  FALHA"} ${nome}${detalhe ? ` (${detalhe})` : ""}`);
};
const srv = spawn(process.execPath, [require.resolve("vite/package.json").replace("package.json", "bin/vite.js"), "preview", "--host", "127.0.0.1", "--port", String(PORTA), "--strictPort"], { cwd: raizWeb, stdio: "ignore" });
for (let i = 0; i < 80; i += 1) {
  try {
    if ((await fetch(BASE)).ok) break;
  } catch {
    /* subindo */
  }
  await new Promise((r) => setTimeout(r, 250));
}
const nav = await chromium.launch();
const nova = async () => {
  const ctx = await nav.newContext({ viewport: { width: 1300, height: 900 }, serviceWorkers: "block" });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => conferir("erro na página", false, String(e.message).slice(0, 200)));
  await page.goto(BASE);
  return { ctx, page };
};
const carregar = async (page, nome, texto) => {
  const arq = join(pasta, `${nome}.json`);
  writeFileSync(arq, texto);
  await page.getByLabel("Arquivo de caso em JSON").setInputFiles(arq);
};
const AVISO = '[data-aviso="recalculo"]';
async function larguras(page, nome) {
  for (const w of LARGURAS) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(120);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    conferir(`${nome}, ${w} px: sem rolagem lateral`, sobra <= 1, `sobra ${sobra} px`);
    if (w === 390 || w === 1300) {
      if (capturas) await page.screenshot({ path: join(capturas, `${nome.replace(/[^\wà-ú]+/g, "-")}-${w}.png`) });
      await page.evaluate(axeFonte);
      const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] } })).violations.map((x) => `${x.id}: ${x.nodes[0]?.target.join(" ")}`));
      conferir(`${nome}, ${w} px: axe-core sem violações`, v.length === 0, v.join(" | "));
    }
  }
}
const primeiroPasso = (page) => page.evaluate(() => document.querySelector(".trilho-largo .passo-link")?.getAttribute("aria-current") === "step");

async function abertura() {
  // Um arquivo por módulo, tirado da própria ferramenta: sem aviso.
  for (const modulo of ["desmatamento", "incendio", "mineracao"]) {
    const { ctx, page } = await nova();
    const atual = { desmatamento: "D01", incendio: "I01", mineracao: "M01" }[modulo];
    // Convertido pelo núcleo ao esquema atual: o arquivo que a versão atual salva.
    await carregar(page, `${modulo}-sem-aviso`, NUCLEO.exportarQualquer(NUCLEO.importarQualquer(JSON.stringify(CASOS[atual])).caso));
    await page.waitForFunction(() => location.hash.includes("/"));
    await page.locator(".caso h1").waitFor();
    conferir(`${modulo}, sem aviso: abre no primeiro passo`, (await primeiroPasso(page)) && (await page.locator(AVISO).count()) === 0);
    await ctx.close();
    const b = await nova();
    await carregar(b.page, `${modulo}-com-aviso`, JSON.stringify(CASOS[atual]));
    await b.page.locator(AVISO).waitFor();
    conferir(`${modulo}, com aviso: abre no primeiro passo, com o aviso no topo do caso`, (await primeiroPasso(b.page)) && (await b.page.evaluate((s) => !!(document.querySelector(s).compareDocumentPosition(document.querySelector(".caso")) & 4), AVISO)));
    await b.page.locator(".trilho-largo .passo-link").nth(1).click();
    conferir(`${modulo}: o aviso fica até a pessoa fechar`, (await b.page.locator(AVISO).count()) === 1);
    if (modulo === "desmatamento") await larguras(b.page, "caso com aviso");
    await b.page.locator(AVISO).getByRole("button", { name: "Entendi" }).click();
    conferir(`${modulo}: o botão fecha o aviso`, (await b.page.locator(AVISO).count()) === 0);
    await b.page.waitForTimeout(600);
    await b.page.reload();
    await b.page.locator(".caso h1").waitFor();
    conferir(`${modulo}: recarregada a página, o caso segue aberto e o aviso não volta`, (await b.page.locator(AVISO).count()) === 0);
    await b.ctx.close();
  }
  const { ctx, page } = await nova();
  await carregar(page, "antigo", readFileSync(join(nucleo, "fixtures/caso-9-1.schema-v1.json"), "utf8"));
  await page.locator(AVISO).waitFor();
  conferir("versão antiga (esquema 1): abre dentro do caso, com o aviso", (await primeiroPasso(page)) && /convertido para o esquema 16/.test(await page.locator(AVISO).innerText()));
  await ctx.close();
  const c = await nova();
  for (const [n, t] of [["texto solto", "{ isto não é um caso"], ["vazio", ""], ["outro JSON", '{"a":1}'], ["esquema futuro", JSON.stringify({ ...CASOS.D01, schemaVersion: 99, caso: { ...CASOS.D01.caso, schemaVersion: 99 } })]]) {
    await carregar(c.page, "ruim", t);
    await c.page.waitForTimeout(300);
    const m = await c.page.locator(".mensagens").innerText().catch(() => "");
    conferir(`corrompido, ${n}: fica na página inicial, com o motivo`, m.length > 10 && (await c.page.locator(".modulo-abrir").count()) === 3 && (await c.page.locator(".lista-casos li").count()) === 0, m);
  }
  await c.ctx.close();
}

async function incompleto(id) {
  const { ctx, page } = await nova();
  await carregar(page, id, JSON.stringify(CASOS[id]));
  await page.waitForFunction(() => location.hash.includes("/"));
  const base = await page.evaluate(() => location.hash.replace(/\/[^/]*$/, ""));
  await page.evaluate((h) => (location.hash = h), `${base}/${id[0] === "D" ? "resultado" : "proposta"}`);
  await page.locator("#ficha-interna").waitFor();
  await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
  for (const b of ["Resumo para a reunião", id[0] === "D" ? "Cláusulas" : "Proposta de compromisso"]) {
    const bts = page.getByRole("group", { name: `Baixar ${b.toLowerCase()}` }).last().getByRole("button");
    conferir(`${id}: ${b} bloqueado`, (await bts.count()) > 0 && (await bts.evaluateAll((l) => l.every((x) => x.disabled))));
  }
  for (const s of ["#ficha-interna", "#memoria-na-tela"]) {
    const t = await page.locator(s).innerText();
    conferir(`${id}: ${s} na tela sem valor calculado`, !/R\$ ?−?\d/.test(t) && (s === "#ficha-interna" && id[0] !== "D" ? true : /ficam a apurar/.test(t)), t.match(/.{0,40}R\$ ?−?\d.{0,20}/)?.[0] ?? "");
  }
  conferir(`${id}: aviso do alto com a regra do "a apurar"`, /os valores calculados saem como “a apurar”/.test(await page.locator("main").innerText()) && !/ausentes ou parciais|memória sai parcial/.test(await page.locator("main").innerText()));
  conferir(`${id}: o campo da alternativa escolhida continua na ficha`, await page.getByLabel("Alternativa escolhida e motivação").isVisible());
  await page.getByRole("tab", { name: "Ficha interna" }).last().click();
  const papel = await page.locator(".papel").last().innerText();
  conferir(`${id}: ficha com "Cálculo incompleto", "a apurar" e sem 8.756`, /Cálculo incompleto/.test(papel) && /a apurar/.test(papel) && !/8\.756/.test(papel), papel.match(/.{0,40}R\$ ?−?\d.{0,20}/g)?.join(" | ") ?? "");
  if (id === "D34") await larguras(page, "D34 incompleto");
  await ctx.close();
}

/** Correções da revisão de tela da 1.5.16: destaque da proposta, marcador, apagar caso, guarda só na memória e erro lido. */
async function correcoes() {
  const { ctx, page } = await nova();
  await page.locator(".lista-exemplos .caso-abrir").first().click();
  await page.waitForSelector(".caso");
  const ir = async (p) => {
    await page.evaluate((x) => void (location.hash = location.hash.replace(/\/[^/]*$/, `/${x}`)), p);
    await page.waitForTimeout(500);
  };
  await ir("proposta");
  const antes = await page.locator('[data-campo="desembolso-destaque"]').innerText();
  const com = await page.locator('.reuniao [data-campo="desembolso-com"]').innerText();
  const papel = await page.locator(".papel").last().innerText();
  conferir("proposta 9.1: destaque igual ao da memória, R$ 9.000", /9\.000/.test(antes) && !/17\.756/.test(antes) && /R\$ 9\.000/.test(papel), antes);
  conferir("proposta 9.1: a referência a arbitrar fica em linha própria", /17\.756/.test(com) && /referência a arbitrar/.test(com), com);
  const tam = await page.evaluate(() => ["destaque", "com"].map((x) => parseFloat(getComputedStyle(document.querySelector(`.reuniao [data-campo="desembolso-${x}"] strong`)).fontSize)));
  conferir("proposta 9.1: o destaque é maior que a referência", tam[0] > tam[1] * 1.3, tam.join(" e "));
  const marca = (pg) => pg.locator('.trilho-largo a[href$="/proposta"]').first().getAttribute("class");
  conferir("proposta 9.1: marcador com aviso enquanto falta arbitrar", /atencao/.test(await marca(page)));
  conferir('botão "Ir para os documentos"', (await page.getByRole("link", { name: "Ir para os documentos" }).count()) === 1 && (await page.getByText("Baixar documentos", { exact: true }).count()) === 0);
  await larguras(page, "proposta 9.1");
  if (capturas)
    for (const w of [390, 1300]) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.screenshot({ path: join(capturas, `proposta-9.1-${w}.png`), fullPage: true });
    }
  await page.setViewportSize({ width: 1300, height: 900 });
  await ir("enquadrar");
  const numero = page.locator('main input[inputmode="decimal"]').first();
  await numero.fill("12x");
  conferir("número inválido: o erro é anunciado", /Digite só o número/.test(await page.getByRole("alert").first().innerText()));
  await numero.fill("");

  await page.getByRole("link", { name: "Meus casos" }).click();
  const apagar = page.locator("[data-apagar]");
  await apagar.first().waitFor();
  const n = await apagar.count();
  await apagar.first().focus();
  await page.keyboard.press("Enter");
  const foco = () => page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.textContent?.trim() ?? ""}`);
  conferir("apagar: o foco vai à confirmação", /^BUTTON Manter/.test(await foco()), await foco());
  await page.keyboard.press("Enter");
  conferir("manter: o foco volta ao botão Apagar", /^BUTTON Apagar/.test(await foco()) && (await apagar.count()) === n, await foco());
  await page.keyboard.press("Enter");
  await page.locator(".confirmar .perigo").click();
  await page.waitForFunction((x) => document.querySelectorAll("[data-apagar]").length === x - 1, n);
  conferir("apagado: o foco vai ao título da lista", /^H2 Casos neste aparelho/.test(await foco()), await foco());
  conferir("apagado: o aviso é anunciado", /^Caso apagado: /.test(await page.locator('[data-estado="apagado"]').innerText()));
  await larguras(page, "inicial depois de apagar");
  await ctx.close();

  for (const semGuarda of [true, false]) {
    const c2 = await nav.newContext({ viewport: { width: 1300, height: 900 }, serviceWorkers: "block" });
    const p2 = await c2.newPage();
    if (semGuarda) await p2.addInitScript(() => Object.defineProperty(window, "indexedDB", { value: { open: () => { throw new Error("sem guarda"); } } }));
    await p2.goto(BASE);
    await p2.locator(".modulo-abrir").first().click();
    await p2.waitForSelector(".caso");
    await p2.waitForTimeout(900);
    let pediu = false;
    p2.on("dialog", (d) => {
      pediu = d.type() === "beforeunload";
      void d.dismiss();
    });
    await p2.close({ runBeforeUnload: true });
    await new Promise((r) => setTimeout(r, 900));
    conferir(semGuarda ? "sem guarda no navegador: fechar pede confirmação" : "com guarda no navegador: fechar não pede confirmação", pediu === semGuarda);
    await c2.close();
  }

  const casoArbitrado = Object.keys(CASOS).find((id) => {
    if (id[0] !== "D") return false;
    const x = NUCLEO.importarQualquer(JSON.stringify(CASOS[id])).caso;
    const k = NUCLEO.calcularCaso(x);
    return !k.problemas.some((p) => p.nivel === "erro") && NUCLEO.calcularExtrasDesmatamento(x, k).pacote.dmc.contas.origem === "arbitrado";
  });
  if (casoArbitrado) {
    const { ctx: c3, page: p3 } = await nova();
    await carregar(p3, casoArbitrado, JSON.stringify(CASOS[casoArbitrado]));
    await p3.waitForSelector(".caso");
    conferir(`${casoArbitrado}, dano moral arbitrado: marcador sem aviso`, /\bok\b/.test(await marca(p3)), await marca(p3));
    await p3.evaluate(() => void (location.hash = location.hash.replace(/\/[^/]*$/, "/proposta")));
    await p3.waitForTimeout(500);
    conferir(`${casoArbitrado}, dano moral arbitrado: um só total`, (await p3.locator('[data-campo="desembolso-destaque"]').count()) === 0 && (await p3.locator('.reuniao [data-campo="desembolso-com"]').count()) === 1);
    await c3.close();
  } else conferir("caso da bateria com dano moral arbitrado", false, "nenhum");
}

/** Números calculados pelo motor no caso, já formatados, sem os que a pessoa informou ou que vêm de tabela com fonte. */
function doMotor(id) {
  const k = NUCLEO;
  const c0 = k.importarQualquer(JSON.stringify(CASOS[id])).caso;
  const T = TABELAS;
  let c;
  let raizes;
  if (id[0] === "D") {
    c = c0.modo === "triagem" ? k.aplicarPadroesDasNotas(c0, T) : c0;
    const calc = k.calcularCaso(c, { precoMinimoUSD: k.precoMinimoDaTabela(T) });
    raizes = [calc, k.calcularExtrasDesmatamento(c, calc)];
  } else {
    c = id[0] === "I" ? k.aplicarReferenciasIncendio(c0, T) : k.aplicarReferenciasMineracao(c0, T);
    raizes = [id[0] === "I" ? k.calcularIncendio(c) : k.calcularMineracao(c)];
  }
  // 24,59 e 20,25 são as constantes da nota (hectares-ano por hectare), citadas na ajuda: não saem da conta do caso.
  const informados = new Set(["0", "0,00", "24,59", "20,25"]);
  const entradas = (x) => {
    if (typeof x === "number") for (const d of [0, 1, 2]) informados.add(k.num(Math.abs(x), d));
    else if (typeof x === "string") for (const m of x.matchAll(/\d[\d.]*(?:,\d+)?/g)) informados.add(m[0]);
    else if (x && typeof x === "object") Object.values(x).forEach(entradas);
  };
  entradas(c);
  const achados = new Set();
  const vistos = new Set();
  const anda = (x) => {
    if (!x || typeof x !== "object" || vistos.has(x)) return;
    vistos.add(x);
    if (typeof x.valor === "number" && Number.isFinite(x.valor) && typeof x.unidade === "string") {
      const v = Math.abs(x.valor);
      // Inteiro pequeno se confunde com texto corrido (seção, ano, prazo): entram os de três dígitos ou mais e os com decimais.
      const formas = [k.num(v, 2), k.num(v, 1), ...(v >= 100 ? [k.num(v, 0)] : [])];
      if (!formas.some((f) => informados.has(f))) formas.forEach((f) => achados.add(f));
    }
    Object.values(x).forEach(anda);
  };
  raizes.forEach(anda);
  return { achados, informados };
}
const VTN = () => new Set((TABELAS.vtn.linhas ?? []).flatMap((l) => Object.values(l).filter((x) => typeof x === "number").flatMap((x) => [NUCLEO.num(x, 0), NUCLEO.num(x, 2)])));

/** Abre a Proposta do caso, com todos os blocos e todas as abas de documento, e devolve o texto visível. */
async function textoDaProposta(page, id, texto) {
  await carregar(page, id, texto);
  await page.waitForFunction(() => location.hash.includes("/"));
  await page.locator(".caso h1").waitFor();
  await page.evaluate(() => void (location.hash = location.hash.replace(/\/[^/]*$/, "/proposta")));
  await page.locator("#ficha-interna").waitFor();
  await page.evaluate(() => document.querySelectorAll("#conteudo details").forEach((d) => (d.open = true)));
  const partes = [await page.locator("#conteudo").innerText()];
  const abas = page.locator('#conteudo [role="tab"]');
  for (let i = 0; i < (await abas.count()); i += 1) {
    await abas.nth(i).click();
    partes.push(await page.locator(".papel").last().innerText());
  }
  return partes.join("\n");
}
const INCOMPLETOS = ["D21", "D23", "D28", "D29", "D30", "D31", "D32", "D33", "D34", "I11", "I13", "I17", "M16", "M17"];

async function vazamentos() {
  const vtn = VTN();
  const { ctx, page } = await nova();
  for (const id of INCOMPLETOS) {
    await page.goto(BASE);
    const t = await textoDaProposta(page, id, JSON.stringify(CASOS[id]));
    const { achados, informados } = doMotor(id);
    const numeros = new Set([...t.matchAll(/(?<![\d.,/])\d[\d.]*(?:,\d+)?(?![\d/])/g)].map((m) => m[0].replace(/\.$/, "")));
    const vazou = [...achados].filter((x) => numeros.has(x));
    conferir(`${id}: nenhum número do motor na Proposta, com tudo aberto`, vazou.length === 0, `${achados.size} números procurados${vazou.length ? `; apareceram ${vazou.map((v) => t.match(new RegExp(`.{0,50}${v.replace(/[.]/g, "\\.")}.{0,20}`))?.[0]).join(" | ")}` : ""}`);
    const reais = [...t.matchAll(/(?<!US|U)R\$ ?[−-]?(\d(?:[\d.]*\d)?(?:,\d+)?)/g)].map((m) => m[1]).filter((v) => !informados.has(v) && !vtn.has(v) && v !== "1.580,50");
    conferir(`${id}: nenhuma cifra além das informadas e das de tabela`, reais.length === 0, reais.join(" | "));
    conferir(`${id}: aviso do alto e lista do que falta`, /para fechar a conta/.test(t) && /O que falta preencher/.test(t));
    if (id === "D21") await larguras(page, "D21 incompleto");
  }
  // Contraprova: em caso completo, os mesmos números aparecem. Sem isso, a conferência acima poderia passar sem ver nada.
  for (const id of ["D01", "I03", "M01"]) {
    await page.goto(BASE);
    const t = await textoDaProposta(page, id, JSON.stringify(CASOS[id]));
    const n = [...doMotor(id).achados].filter((x) => t.includes(x)).length;
    conferir(`${id}, completo: a conferência enxerga os números do motor`, n > 10, `${n} números`);
  }
  await ctx.close();
}

const botoesDe = (page, nome) => page.getByRole("group", { name: `Baixar ${nome.toLowerCase()}` }).last().getByRole("button");
async function semNexo() {
  const { ctx, page } = await nova();
  for (const id of ["I01", "I02", "I07", "I17"]) {
    await page.goto(BASE);
    await textoDaProposta(page, id, JSON.stringify(CASOS[id]));
    for (const [b, preso] of [["Resumo para a reunião", true], ["Proposta de compromisso", true], ["Memória de cálculo", false], ["Ficha interna", false], ["Quesitos", false]]) {
      const l = botoesDe(page, b);
      conferir(`${id} sem nexo: ${b} ${preso ? "bloqueado" : "disponível"}`, (await l.count()) > 0 && (await l.evaluateAll((x, p) => x.every((y) => y.disabled === p), preso)));
      if (preso) {
        await page.getByRole("tab", { name: b }).last().click();
        const t = await page.locator(".papel").last().innerText();
        conferir(`${id} sem nexo: ${b} na tela sem obrigação nem valor`, /Documento bloqueado/.test(t) && !/R\$|O que fazer na área|Recuperar \d|ação civil pública/.test(t), t.slice(0, 120));
      }
    }
    const motivo = await page.locator(".peca-bloqueada").last().innerText();
    conferir(`${id} sem nexo: o motivo fica junto dos botões`, /nexo fundamentado/.test(motivo) && /Proposta de compromisso e Resumo para a reunião/.test(motivo), motivo.slice(0, 160));
    if (id === "I01") await larguras(page, "I01 sem nexo");
    await page.setViewportSize({ width: 1300, height: 900 });
    await page.locator(".peca-bloqueada .ir-ao-passo").first().click();
    await page.waitForFunction(() => location.hash.endsWith("/enquadrar"));
    conferir(`${id} sem nexo: o link leva a "Enquadrar"`, true);
  }
  await ctx.close();
}

async function exemplos() {
  const { ctx, page } = await nova();
  const n = await page.locator(".lista-exemplos .caso-abrir").count();
  for (let i = 0; i < n; i += 1) {
    await page.goto(BASE);
    const b = page.locator(".lista-exemplos .caso-abrir").nth(i);
    const nome = (await b.innerText()).split("\n")[0];
    await b.click();
    await page.locator(".caso h1").waitFor();
    await page.evaluate(() => void (location.hash = location.hash.replace(/\/[^/]*$/, "/proposta")));
    await page.locator("#ficha-interna").waitFor();
    const presos = await page.locator(".grupo-baixar button:disabled, .peca-bloqueada, [data-proposta='bloqueada']").count();
    conferir(`exemplo "${nome}": abre com a proposta e os documentos liberados`, presos === 0 && (await page.locator(".reuniao").count()) === 1);
    if (/^Incêndio em 10 ha/.test(nome)) {
      await page.evaluate(() => document.querySelectorAll("#conteudo details").forEach((d) => (d.open = true)));
      const t = await page.locator("#conteudo").innerText();
      conferir("exemplo da NT 027: R$ 736, R$ 6.865 e R$ 7.601", ["736", "6.865", "7.601"].every((v) => t.includes(`R$ ${v}`)));
      await larguras(page, "exemplo da NT 027");
      await page.setViewportSize({ width: 1300, height: 900 });
      await page.evaluate(() => void (location.hash = location.hash.replace(/\/[^/]*$/, "/enquadrar")));
      await page.waitForTimeout(400);
      const campos = await page.locator("main textarea, main input").evaluateAll((l) => l.map((x) => x.value).join(" | "));
      conferir("exemplo da NT 027: nexo identificado como hipotético", /Hipotético: ponto de ignição dentro do imóvel, em período de proibição do uso do fogo/.test(campos));
    }
  }
  await ctx.close();
}

/** 1.5.18: as regras das notas revistas em 22/12/2026, na tela. */
async function v1518() {
  const irPara = async (page, passo) => {
    await page.evaluate((x) => void (location.hash = location.hash.replace(/\/[^/]*$/, `/${x}`)), passo);
    await page.waitForTimeout(400);
  };
  const uc = (page) => page.locator('[data-campo="unidade-conservacao"]');
  const marcar = async (page, rotulo) => {
    await uc(page).getByText(rotulo, { exact: true }).click();
    await page.waitForTimeout(250);
  };
  const faixa = (page) => page.locator(".faixa-topo").first().innerText();

  // Unidade de conservação: uma pergunta, três respostas, no desmatamento e no incêndio.
  for (const [indice, modulo] of [[0, "desmatamento"], [2, "incêndio"]]) {
    const { ctx, page } = await nova();
    await page.locator(".lista-exemplos .caso-abrir").nth(indice).click();
    await page.locator(".caso h1").waitFor();
    await irPara(page, "enquadrar");
    await uc(page).waitFor();
    const opcoes = await uc(page).locator("label.opcao-curta").allInnerTexts();
    conferir(`${modulo}: unidade de conservação em uma pergunta só, com três respostas e "não apurado"`, JSON.stringify(opcoes.map((x) => x.trim())) === JSON.stringify(["Não", "Sim, de uso sustentável (faixa 2)", "Sim, de proteção integral (faixa 3)", "Não apurado"]) && (await page.locator('[data-campo="unidade-conservacao"]').count()) === 1, opcoes.join(" | "));
    conferir(`${modulo}: o exemplo abre com "Não", na faixa 1`, (await uc(page).locator("input:checked").getAttribute("value")) === "nao" && /^Faixa 1(?! \(provisória\))/.test(await faixa(page)), await faixa(page));
    await marcar(page, "Sim, de uso sustentável (faixa 2)");
    conferir(`${modulo}: uso sustentável leva à faixa 2`, /^Faixa 2/.test(await faixa(page)) && /uso sustentável/.test(await faixa(page)), await faixa(page));
    await marcar(page, "Sim, de proteção integral (faixa 3)");
    conferir(`${modulo}: proteção integral leva à faixa 3`, /^Faixa 3/.test(await faixa(page)) && /proteção integral/.test(await faixa(page)), await faixa(page));
    if (modulo === "desmatamento") await larguras(page, "enquadrar com a pergunta da unidade de conservação");
    await page.setViewportSize({ width: 1300, height: 900 });
    await marcar(page, "Não apurado");
    conferir(`${modulo}: não apurado nunca vale não`, /^Faixa 3 \(provisória\)/.test(await faixa(page)), await faixa(page));
    await marcar(page, "Não");
    conferir(`${modulo}: de volta ao "Não", faixa 1`, /^Faixa 1(?! \(provisória\))/.test(await faixa(page)), await faixa(page));
    await ctx.close();
  }

  // Caso salvo antes, com "não" para a proteção integral: pendente só da confirmação, com os mesmos valores.
  {
    const antigo = JSON.parse(NUCLEO.exportarQualquer(NUCLEO.aplicarPadroesDasNotas(NUCLEO.exemploSupressao91(), TABELAS)));
    delete antigo.caso.rito.ucUsoSustentavel;
    antigo.schemaVersion = 15;
    antigo.caso.schemaVersion = 15;
    const { ctx, page } = await nova();
    await carregar(page, "uc-antigo", JSON.stringify(antigo));
    await page.locator(AVISO).waitFor();
    conferir("caso antigo: aviso da pergunta com três respostas", /Unidade de conservação: a pergunta agora tem três respostas\. Confirme em “Enquadrar”/.test(await page.locator(AVISO).innerText()), (await page.locator(AVISO).innerText()).slice(0, 200));
    await irPara(page, "enquadrar");
    conferir("caso antigo: a tela pede só a confirmação do uso sustentável", (await page.locator('[data-aviso="confirmar-uso-sustentavel"]').count()) === 1 && /^Faixa 1 \(provisória\)/.test(await faixa(page)), await faixa(page));
    await irPara(page, "proposta");
    await page.locator("#ficha-interna").waitFor();
    const antes = await page.locator(".reuniao").first().innerText();
    conferir("caso antigo: os valores continuam (5,00 ha de compensação)", /5,00 ha/.test(antes) && (await page.locator(".peca-bloqueada").count()) === 0);
    await irPara(page, "enquadrar");
    await marcar(page, "Não");
    conferir("caso antigo: confirmada a resposta, a faixa 1 fica definitiva", /^Faixa 1(?! \(provisória\))/.test(await faixa(page)) && (await page.locator('[data-aviso="confirmar-uso-sustentavel"]').count()) === 0, await faixa(page));
    await ctx.close();
  }

  // Mineração: caso salvo com custo operacional abre com o aviso, e o proveito é a receita da venda.
  {
    const { ctx, page } = await nova();
    await carregar(page, "M03", JSON.stringify(CASOS.M03));
    await page.locator(AVISO).waitFor();
    conferir("mineração com custo antigo: aviso do recálculo do proveito", (await page.locator(AVISO).innerText()).includes("Este caso descontava custos. A NT 028 não admite mais o desconto; o proveito foi recalculado."));
    await irPara(page, "proveito");
    const t = await page.locator("#conteudo").innerText();
    conferir("mineração: sem campo de custo, com a receita da venda e a ajuda da nota", !/[Cc]usto operacional|Lucro com a venda/.test(t) && t.includes("Receita da venda do minério") && t.includes("Volume vendido × preço, provados, sem desconto dos custos da lavra ilegal (NT 028/2026, seção 3.7; REsp 1.923.855/SC)."), t.match(/.{0,60}(usto operacional|Lucro com a venda).{0,40}/)?.[0] ?? "");
    conferir("mineração: nenhum campo proveito.custoPorM3 na tela", (await page.locator('[data-campo*="custoPorM3"], [name*="custoPorM3"]').count()) === 0);
    await larguras(page, "proveito da mineração");
    await page.setViewportSize({ width: 1300, height: 900 });
    await irPara(page, "proposta");
    await page.locator("#ficha-interna").waitFor();
    await page.evaluate(() => document.querySelectorAll("#conteudo details").forEach((d) => (d.open = true)));
    const p = await page.locator("#conteudo").innerText();
    conferir("mineração M03: 6.000 m³ × R$ 30,00 = R$ 180.000, sem os R$ 72.000 de antes", p.includes("R$ 180.000") && !p.includes("R$ 72.000"));
    await ctx.close();
  }

  // Desmatamento com o isolamento antes do acordo (D03): linha própria e fator levado.
  {
    const { ctx, page } = await nova();
    const t = await textoDaProposta(page, "D03", JSON.stringify(CASOS.D03));
    conferir("D03: linha própria da memória e fator levado ao acordo", t.includes("O projeto começa no acordo, 2,02 anos depois do isolamento; a perda foi levada até essa data.") && t.includes("0,42 × 1,03^2,02 = 0,42 × 1,0616 = 0,446"));
    conferir("D03: 2,68 ha e R$ 5.103 na tela", t.includes("2,68 ha") && t.includes("R$ 5.103"));
    // Os 2,52 ha de antes ficam só na célula do Quadro A12 do caso, que mostra o quadro sem a passagem, com o número do caso ao lado.
    const fora = (await page.evaluate(() => {
      const copia = document.querySelector("#conteudo").cloneNode(true);
      copia.querySelectorAll('[aria-label="Quadro A12 do caso"]').forEach((x) => x.remove());
      return copia.textContent;
    })).replace(/\s+/g, " ");
    conferir("D03: fora do Quadro A12, nenhum 2,52 ha nem R$ 4.807", !fora.includes("2,52 ha") && !fora.includes("R$ 4.807"), fora.match(/.{0,60}(2,52 ha|R\$ 4\.807).{0,30}/)?.[0] ?? "");
    conferir("D03: a célula do caso no Quadro A12 traz o número levado ao acordo", /no caso, levado ao acordo: 2,68 ha/.test(await page.locator(".celula-atual").first().innerText()) && (await page.locator('[data-campo="quadro-a12-levado"]').count()) === 1);
    await ctx.close();
  }

  // Incêndio sem nexo (I01): a memória fala em medidas estimadas para a área.
  {
    const { ctx, page } = await nova();
    await textoDaProposta(page, "I01", JSON.stringify(CASOS.I01));
    await page.getByRole("tab", { name: "Memória de cálculo" }).last().click();
    const m = await page.locator(".papel").last().innerText();
    conferir('I01 sem nexo: "Medidas estimadas para a área" na página de rosto', /Medidas estimadas para a área/i.test(m) && !/O que o responsável faz/i.test(m));
    await ctx.close();
  }
}

let NUCLEO;
let TABELAS;
try {
  const { build } = await import("esbuild");
  const saida = join(pasta, "nucleo.mjs");
  await build({ entryPoints: [join(nucleo, "../src/index.ts")], bundle: true, format: "esm", platform: "node", outfile: saida, logLevel: "error" });
  NUCLEO = await import(saida);
  const saidaT = join(pasta, "tabelas.mjs");
  await build({ entryPoints: [join(nucleo, "../../params/src/index.ts")], bundle: true, format: "esm", platform: "node", outfile: saidaT, logLevel: "error", alias: { "@caoma/core": join(nucleo, "../src/index.ts") } });
  const dia = new Date();
  TABELAS = (await import(saidaT)).TABELAS;
  TABELAS = { ...TABELAS, series: { ...TABELAS.series, hoje: `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, "0")}-${String(dia.getDate()).padStart(2, "0")}` } };
  const r = await Promise.allSettled([abertura(), incompleto("D34"), incompleto("I11"), incompleto("M16"), correcoes(), vazamentos(), semNexo(), exemplos(), v1518()]);
  for (const x of r) if (x.status === "rejected") conferir("execução", false, String(x.reason).slice(0, 500));
} finally {
  await nav.close();
  srv.kill();
}
console.log(`\nNAVEGADOR AUTOMATIZADO (arquivo e cálculo incompleto): ${total - falhas} aprovadas; ${falhas} falha(s).`);
process.exit(falhas ? 1 : 0);
