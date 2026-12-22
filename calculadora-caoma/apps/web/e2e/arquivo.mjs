/**
 * 1.5.16, em NAVEGADOR AUTOMATIZADO (Chromium): o arquivo de caso abre direto no caso, com e sem aviso, inclusive o de
 * versão antiga; o arquivo inválido fica na página inicial, com o motivo; o caso D34 da bateria, com cálculo incompleto,
 * não mostra valor calculado na tela nem na ficha; larguras de 360 a 1.700 px e axe-core em 390 e 1.300 px.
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
  conferir("versão antiga (esquema 1): abre dentro do caso, com o aviso", (await primeiroPasso(page)) && /convertido para o esquema 15/.test(await page.locator(AVISO).innerText()));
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
  conferir(`${id}: o campo da alternativa escolhida continua na ficha`, await page.getByLabel("Alternativa escolhida e motivação").isVisible());
  await page.getByRole("tab", { name: "Ficha interna" }).last().click();
  const papel = await page.locator(".papel").last().innerText();
  conferir(`${id}: ficha com "Cálculo incompleto", "a apurar" e sem 8.756`, /Cálculo incompleto/.test(papel) && /a apurar/.test(papel) && !/8\.756/.test(papel), papel.match(/.{0,40}R\$ ?−?\d.{0,20}/g)?.join(" | ") ?? "");
  if (id === "D34") await larguras(page, "D34 incompleto");
  await ctx.close();
}

let NUCLEO;
try {
  const { build } = await import("esbuild");
  const saida = join(pasta, "nucleo.mjs");
  await build({ entryPoints: [join(nucleo, "../src/index.ts")], bundle: true, format: "esm", platform: "node", outfile: saida, logLevel: "error" });
  NUCLEO = await import(saida);
  const r = await Promise.allSettled([abertura(), incompleto("D34"), incompleto("I11"), incompleto("M16")]);
  for (const x of r) if (x.status === "rejected") conferir("execução", false, String(x.reason).slice(0, 500));
} finally {
  await nav.close();
  srv.kill();
}
console.log(`\nNAVEGADOR AUTOMATIZADO (arquivo e cálculo incompleto): ${total - falhas} aprovadas; ${falhas} falha(s).`);
process.exit(falhas ? 1 : 0);
