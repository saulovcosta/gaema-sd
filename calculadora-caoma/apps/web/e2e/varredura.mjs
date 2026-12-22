/**
 * Varredura em NAVEGADOR AUTOMATIZADO (Chromium): nos três módulos, abre todas as etapas e todos os passos do cálculo,
 * muda cada campo e cada opção, aciona cada botão que não baixa arquivo e baixa todos os documentos em PDF e Word.
 * Acusa erro de página, tela vazia, texto técnico ("NaN", "undefined") e documento vazio.
 */
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const raizWeb = join(dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = createRequire(import.meta.url)("playwright");
const PORTA = Number(process.env.PORTA ?? 4183);
const BASE = `http://127.0.0.1:${PORTA}/`;
const SO = process.env.MODULO ?? "";
const pasta = process.env.SAIDA_DOCS || mkdtempSync(join(tmpdir(), "caoma-varredura-"));
let falhas = 0;
let total = 0;
const vistos = new Set();
const conferir = (nome, ok, detalhe = "") => {
  total += 1;
  if (ok) return;
  falhas += 1;
  const linha = `  FALHA ${nome}${detalhe ? ` (${detalhe})` : ""}`;
  if (!vistos.has(linha)) console.log(linha);
  vistos.add(linha);
};
const srv = spawn(process.execPath, [createRequire(import.meta.url).resolve("vite/package.json").replace("package.json", "bin/vite.js"), "preview", "--host", "127.0.0.1", "--port", String(PORTA), "--strictPort"], { cwd: raizWeb, stdio: "ignore" });
for (let i = 0; i < 80; i += 1) {
  try {
    if ((await fetch(BASE)).ok) break;
  } catch {
    /* subindo */
  }
  await new Promise((r) => setTimeout(r, 250));
}
const { build } = createRequire(createRequire(import.meta.url).resolve("vite/package.json"))("esbuild");
const nucleo = join(mkdtempSync(join(tmpdir(), "caoma-nucleo-")), "nucleo.mjs");
await build({ entryPoints: [join(raizWeb, "../../packages/core/src/index.ts")], bundle: true, format: "esm", platform: "node", outfile: nucleo, logLevel: "error" });
const k = await import(pathToFileURL(nucleo).href);
const CASOS = {
  "desmatamento-9.1": k.exemploSupressao91(),
  "desmatamento-9.2": k.exemploRevisao92(),
  "desmatamento-vazio": k.casoVazio("vazio-d"),
  "incendio-residual": k.exemploIncendioResidual(),
  "incendio-vazio": k.casoIncendioVazio("vazio-i"),
  "mineracao-proveito": k.exemploMineracaoComProveito(),
  "mineracao-vazio": k.casoMineracaoVazio("vazio-m"),
};
const RUIM = /\bNaN\b|\bundefined\b|\[object |Infinity|\bnull\b/;
const nav = await chromium.launch();
const passosVistos = {};
const contagem = { campos: 0, opcoes: 0, botoes: 0, documentos: 0 };

async function varrer(nome, caso) {
  const ctx = await nav.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: "block", acceptDownloads: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(4000);
  let onde = nome;
  page.on("pageerror", (e) => conferir(`${onde}: erro na página`, false, String(e.message).slice(0, 200)));
  page.on("console", (m) => m.type() === "error" && conferir(`${onde}: erro no console`, false, m.text().slice(0, 200)));
  page.on("dialog", (d) => d.dismiss().catch(() => {}));
  const arq = join(tmpdir(), `${nome}-${PORTA}.json`);
  writeFileSync(arq, k.exportarQualquer(caso));
  const abrir = async () => {
    await page.goto(BASE);
    await page.getByLabel("Arquivo de caso em JSON").setInputFiles(arq);
    await page.waitForFunction(() => location.hash.includes("/"));
    await page.waitForTimeout(150);
  };
  const sadia = async (acao) => {
    const t = await page.evaluate(() => document.querySelector("main")?.innerText ?? "");
    conferir(`${onde}: ${acao}: tela com conteúdo`, t.length > 40);
    conferir(`${onde}: ${acao}: sem texto técnico`, !RUIM.test(t), t.match(new RegExp(`.{0,60}(${RUIM.source}).{0,40}`))?.[0]);
  };
  await abrir();
  const casoHash = await page.evaluate(() => location.hash.replace(/\/[^/]*$/, ""));
  const modulo = nome.split("-")[0];
  const lista = PASSOS[modulo];
  for (const passo of lista) {
    onde = `${nome}/${passo}`;
    await abrir();
    const h = await page.evaluate((x) => ((location.hash = x), x), `${casoHash}/${passo}`);
    // As telas carregam sob demanda: espera o título, e não um tempo fixo.
    await page.waitForSelector("main h1").catch(() => {});
    await page.waitForTimeout(200);
    const abertos = () => page.evaluate(() => document.querySelectorAll("main details").forEach((d) => (d.open = true)));
    await abertos();
    await sadia("abrir");
    passosVistos[`${modulo}/${passo}`] = await page.evaluate(() => document.querySelector("main h1")?.textContent ?? "");
    // Campos digitados
    const nCampos = await page.locator("main input:not([type=radio]):not([type=checkbox]):not([type=file]), main textarea").count();
    for (let i = 0; i < nCampos; i += 1) {
      const el = page.locator("main input:not([type=radio]):not([type=checkbox]):not([type=file]), main textarea").nth(i);
      if (!(await el.isVisible().catch(() => false)) || !(await el.isEditable().catch(() => false))) continue;
      const tipo = await el.getAttribute("type");
      const antes = await el.inputValue();
      for (const v of tipo === "date" ? ["2031-01-01", "1900-01-01", ""] : ["0", "-5", "1.234,56", "999999999", "abc", ""]) {
        await el.fill(v).catch(() => {});
        await el.blur().catch(() => {});
        if (!(await el.isVisible().catch(() => false))) break;
      }
      contagem.campos += 1;
      await sadia(`campo ${i} com valores estranhos`);
      await el.fill(antes).catch(() => {});
      await abertos();
    }
    // Opções, caixas e listas
    for (const sel of ["main input[type=radio]", "main [role=radio]", "main input[type=checkbox]"]) {
      const n = await page.locator(sel).count();
      for (let i = 0; i < n; i += 1) {
        const el = page.locator(sel).nth(i);
        if (!(await el.count()) || !(await el.isEnabled().catch(() => false))) continue;
        await el.evaluate((x) => x.click()).catch(() => {});
        contagem.opcoes += 1;
        await abertos();
        if (i % 3 === 0) await sadia(`opção ${i}`);
      }
      await sadia("opções");
    }
    for (let i = 0; i < (await page.locator("main select").count()); i += 1) {
      const el = page.locator("main select").nth(i);
      if (!(await el.isVisible().catch(() => false)) || !(await el.isEnabled().catch(() => false))) continue;
      const vals = (await el.locator("option").evaluateAll((o) => o.map((x) => x.value))).slice(0, 14);
      for (const v of vals) {
        await el.selectOption(v).catch(() => {});
        contagem.opcoes += 1;
      }
      await abertos();
      await sadia(`lista ${i}`);
    }
    // Botões que não baixam arquivo
    await abrir();
    await page.evaluate((x) => (location.hash = x), h);
    await page.waitForTimeout(150);
    await abertos();
    const rotulos = await page.locator("main button").evaluateAll((l) => l.map((b) => `${b.closest("[role=group]")?.getAttribute("aria-label") ?? ""}|${b.innerText}`));
    for (let i = 0; i < rotulos.length; i += 1) {
      if (/PDF|Word|Baixar|DOCX|Salvar|Compartilhar/i.test(rotulos[i])) continue;
      const el = page.locator("main button").nth(i);
      if (!(await el.isVisible().catch(() => false)) || !(await el.isEnabled().catch(() => false))) continue;
      await el.click().catch(() => {});
      contagem.botoes += 1;
      await page.waitForTimeout(40);
      await sadia(`botão "${rotulos[i].split("|")[1].slice(0, 30)}"`);
      if (!(await page.evaluate((x) => location.hash === x, h))) {
        await page.evaluate((x) => (location.hash = x), h);
        await page.waitForTimeout(100);
      }
      await abertos();
    }
  }
  // Documentos
  onde = `${nome}/documentos`;
  await abrir();
  await page.evaluate((x) => (location.hash = x), `${casoHash}/proposta`);
  await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelectorAll("main details").forEach((d) => (d.open = true)));
  const grupos = await page.locator("main [role=group][aria-label^='Baixar']").evaluateAll((l) => [...new Set(l.map((g) => g.getAttribute("aria-label")))]);
  conferir(`${onde}: há documentos`, grupos.length >= 3, grupos.join("; "));
  for (const g of grupos) {
    const bts = page.getByRole("group", { name: g, exact: true }).first().getByRole("button");
    for (let i = 0; i < (await bts.count()); i += 1) {
      const b = bts.nth(i);
      const rot = (await b.innerText()).trim();
      if (!(await b.isEnabled())) continue;
      try {
        const [d] = await Promise.all([page.waitForEvent("download", { timeout: 25000 }), b.click()]);
        const destino = join(pasta, `${nome}__${d.suggestedFilename()}`);
        await d.saveAs(destino);
        const bytes = readFileSync(destino);
        contagem.documentos += 1;
        conferir(`${onde}: ${g} ${rot}: arquivo do formato certo`, (bytes.subarray(0, 4).toString() === "%PDF" || bytes.subarray(0, 2).toString() === "PK") && bytes.length > 5000, `${bytes.length} bytes`);
      } catch (e) {
        conferir(`${onde}: ${g} ${rot}: baixa`, false, String(e.message).slice(0, 120));
      }
    }
  }
  await ctx.close();
}

const meta = readFileSync(join(raizWeb, "src/passos-modulos.ts"), "utf8");
const blocoDe = (n) => [...(meta.split(`META_${n}`)[1] ?? "").split("];")[0].matchAll(/id:\s*"([^"]+)"/g)].map((m) => m[1]);
const PASSOS = {
  desmatamento: ["enquadrar", "seis", "proposta", "rito", "onde", "quando", "perda", "recuperar", "compensacao", "clima", "proveito", "conferencia", "resultado", "marcos"],
  incendio: ["enquadrar", "dados", "proposta", ...blocoDe("INCENDIO")],
  mineracao: ["enquadrar", "dados", "proposta", ...blocoDe("MINERACAO")],
};
await Promise.all(Object.entries(CASOS).filter(([n]) => !SO || n === SO).map(([n, c]) => varrer(n, c).catch((e) => conferir(`${n}: varredura interrompida`, false, String(e.message).slice(0, 300)))));
await nav.close();
srv.kill();
conferir("cada passo tem título próprio", Object.values(passosVistos).every(Boolean), JSON.stringify(passosVistos));
console.log(`Passos abertos: ${Object.keys(passosVistos).length}. ${Object.entries(contagem).map(([a, b]) => `${a}: ${b}`).join(", ")}.`);
console.log(`Documentos em ${pasta}`);
console.log(`NAVEGADOR AUTOMATIZADO (varredura): ${total - falhas} de ${total} conferências aprovadas; ${falhas} falha(s).`);
process.exit(falhas ? 1 : 0);
