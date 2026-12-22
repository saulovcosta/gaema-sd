/**
 * Verificação em NAVEGADOR AUTOMATIZADO do build de artefato (`npm run build:artefato`) aberto FORA do
 * Claude, como num site comum: os botões de Word, PDF e "Salvar o caso em arquivo" precisam gerar arquivo
 * pelo download do navegador. Também simula o canal "downloads" do Claude (aceito e recusado) e confere
 * os botões Voltar e Avançar da calculadora.
 *
 * Uso: `npm run build:artefato` e depois `npm run e2e:artefato` (na raiz).
 */
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const aqui = dirname(fileURLToPath(import.meta.url));
const pasta = join(aqui, "..", "dist-artefato");
const saida = process.env.E2E_SAIDA ?? join(aqui, "..", "e2e-saida");
mkdirSync(saida, { recursive: true });
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("Playwright não encontrado nesta máquina. Verificação NÃO EXECUTADA.");
  process.exit(2);
}
if (!existsSync(join(pasta, "index.html"))) {
  console.error("Falta o build: rode `npm run build:artefato`.");
  process.exit(2);
}

const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
const servidor = createServer((req, res) => {
  const caminho = normalize(join(pasta, decodeURIComponent((req.url ?? "/").split("?")[0]).replace(/^\/+/, "") || "index.html"));
  if (!caminho.startsWith(pasta) || !existsSync(caminho) || statSync(caminho).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "content-type": TIPOS[extname(caminho)] ?? "application/octet-stream" }).end(readFileSync(caminho));
});
await new Promise((r) => servidor.listen(4192, "127.0.0.1", r));
const BASE = "http://127.0.0.1:4192/index.html";

let falhas = 0;
function conferir(nome, condicao, detalhe = "") {
  if (!condicao) falhas += 1;
  console.log(`${condicao ? "  ok   " : "  FALHA"} ${nome}${detalhe ? ` (${detalhe})` : ""}`);
}

async function abrirIncendio(page) {
  await page.goto(BASE);
  await page.getByRole("button", { name: /Incêndio em 10 ha de cerrado/ }).click();
  // 1.5.7: o incêndio abre em "Enquadrar"; o Resultado detalhado fica em "Ver o cálculo e ajustar".
  await page.getByRole("heading", { level: 1, name: "Qual a faixa do caso?" }).waitFor();
  await page.evaluate(() => document.querySelectorAll("details.ajustar").forEach((d) => (d.open = true)));
  // 1.5.1: fora da tela larga, os passos ficam no menu "Ver todos os passos".
  const menu = page.locator(".trilho-menu");
  if ((await menu.isVisible()) && !(await menu.evaluate((d) => d.open))) await menu.locator(":scope > summary").click();
  await page.getByRole("navigation", { name: "Passos do cálculo" }).getByRole("link", { name: /Resultado/ }).click();
  await page.locator("[data-cenario]").first().waitFor();
}

async function baixou(page, botao) {
  const espera = page.waitForEvent("download", { timeout: 30000 }).catch(() => null);
  await page.getByRole("button", { name: botao }).click();
  return espera;
}

const navegador = await chromium.launch();
try {
  // 1. Fora do Claude: sem window.claude, os três botões geram arquivo.
  {
    const ctx = await navegador.newContext({ acceptDownloads: true, locale: "pt-BR" });
    const page = await ctx.newPage();
    const erros = [];
    page.on("pageerror", (e) => erros.push(String(e)));
    await abrirIncendio(page);
    const word = await baixou(page, "Memória de cálculo em Word");
    conferir("fora do Claude: Word gera arquivo", !!word && word.suggestedFilename().endsWith(".docx"), word?.suggestedFilename());
    if (word) await word.saveAs(join(saida, "fora-" + word.suggestedFilename()));
    const pdf = await baixou(page, "Memória de cálculo em PDF");
    conferir("fora do Claude: PDF gera arquivo", !!pdf && pdf.suggestedFilename().endsWith(".pdf"), pdf?.suggestedFilename());
    if (pdf) {
      const caminho = join(saida, "fora-" + pdf.suggestedFilename());
      await pdf.saveAs(caminho);
      conferir("fora do Claude: o PDF é PDF", readFileSync(caminho).subarray(0, 5).toString() === "%PDF-");
    }
    const caso = await baixou(page, "Salvar o caso em arquivo");
    conferir("fora do Claude: caso gera arquivo .json", !!caso && caso.suggestedFilename().endsWith(".json"), caso?.suggestedFilename());
    if (caso) {
      const caminho = join(saida, "fora-" + caso.suggestedFilename());
      await caso.saveAs(caminho);
      conferir("fora do Claude: o arquivo do caso é o caso de incêndio", readFileSync(caminho, "utf8").includes('"modulo": "incendio"'));
    }
    // Voltar e Avançar
    await page.getByRole("button", { name: "Tela anterior" }).click();
    await page.getByRole("heading", { level: 1, name: "Qual a faixa do caso?" }).waitFor({ timeout: 5000 });
    conferir("Voltar leva à tela anterior", true);
    await page.getByRole("button", { name: "Tela seguinte" }).click();
    await page.locator("[data-cenario]").first().waitFor({ timeout: 5000 });
    conferir("Avançar volta ao Resultado", true);
    conferir("Avançar fica desabilitado no fim do histórico", await page.getByRole("button", { name: "Tela seguinte" }).isDisabled());
    await page.getByRole("button", { name: "Tela anterior" }).click();
    await page.getByRole("button", { name: "Tela anterior" }).click();
    await page.getByRole("button", { name: /Incêndio em 10 ha de cerrado/ }).waitFor({ timeout: 5000 });
    conferir("Voltar chega à tela inicial e lá fica desabilitado", await page.getByRole("button", { name: "Tela anterior" }).isDisabled());
    conferir("fora do Claude: sem erro na página", erros.length === 0, erros.slice(0, 2).join(" | "));
    await ctx.close();
  }
  // 1-b. Celular e notebook, na vertical e na horizontal: nada rola para o lado; texto corrido justificado só a partir de 600 px, sem hifenização.
  for (const [nome, w, h] of [["celular na vertical", 390, 844], ["celular na horizontal", 844, 390], ["tablet na vertical", 768, 1024], ["tablet na horizontal", 1024, 768], ["notebook", 1366, 768], ["monitor", 1920, 1080]]) {
    const ctx = await navegador.newContext({ viewport: { width: w, height: h }, locale: "pt-BR" });
    const page = await ctx.newPage();
    await abrirIncendio(page);
    const r = await page.evaluate(() => ({
      sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      alinhamento: getComputedStyle(document.querySelector(".explicacao")).textAlign,
      hifen: getComputedStyle(document.querySelector(".explicacao")).hyphens,
      topo: document.querySelector(".topo").getBoundingClientRect().height,
    }));
    conferir(`${nome}: sem rolagem lateral no Resultado`, r.sobra <= 1, String(r.sobra));
    conferir(`${nome}: texto corrido ${w >= 600 ? "justificado" : "à esquerda"}`, r.alinhamento === (w >= 600 ? "justify" : "left"), r.alinhamento);
    conferir(`${nome}: sem hifenização`, r.hifen === "none" || r.hifen === "manual", r.hifen);
    conferir(`${nome}: topo ocupa no máximo um terço da altura`, r.topo <= h / 3, `${Math.round(r.topo)} px`);
    await ctx.close();
  }
  // 2. Dentro do Claude (simulado): o canal salva e o navegador não baixa nada.
  for (const [nome, recusa] of [["aceito", false], ["recusado", true]]) {
    const ctx = await navegador.newContext({ acceptDownloads: true, locale: "pt-BR" });
    await ctx.addInitScript((recusar) => {
      window.__salvos = [];
      window.claude = {
        use: async (n) =>
          n === "downloads"
            ? {
                save: async (pedido) => {
                  if (recusar) throw Object.assign(new Error("declined"), { code: "declined" });
                  window.__salvos.push(pedido.filename);
                  return { status: "saved" };
                },
              }
            : null,
      };
    }, recusa);
    const page = await ctx.newPage();
    let downloads = 0;
    page.on("download", () => (downloads += 1));
    await abrirIncendio(page);
    await page.getByRole("button", { name: "Memória de cálculo em Word" }).click();
    const estado = page.locator(".documentos .estado");
    await estado.filter({ hasText: recusa ? /não foi salvo/ : /baixado/ }).waitFor({ timeout: 30000 });
    await page.waitForTimeout(1000);
    if (recusa) conferir("Claude simulado, salvamento recusado: não cai no download comum", downloads === 0, `${downloads} download(s)`);
    else conferir("Claude simulado, salvamento aceito pelo canal, sem download comum", downloads === 0 && (await page.evaluate(() => window.__salvos.length)) === 1);
    await ctx.close();
  }
} catch (e) {
  falhas += 1;
  console.log("  FALHA " + String(e));
} finally {
  await navegador.close();
  servidor.close();
}
console.log(falhas === 0 ? "\nArtefato fora do Claude: todas as conferências passaram." : `\n${falhas} conferência(s) falharam.`);
process.exit(falhas === 0 ? 0 : 1);
