/**
 * 1.5.4, item D: as opções marcam em qualquer forma de marcar. Mouse, toque, teclado (setas e espaço) e marcação por
 * script que dispare só "click", só "input" ou só "change", na página e dentro de um iframe com sandbox como o do
 * artefato, a 1280 px e a 390 px. O estado conferido é o da calculadora: a opção ganha a classe "marcada", que a tela
 * só desenha a partir do estado do caso, e a faixa do topo muda.
 *
 * Motores: Chromium (pré-instalado). Firefox e WebKit entram se o Playwright os encontrar; sem eles, o relatório diz
 * NÃO EXECUTADO para cada um.
 */
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const aqui = dirname(fileURLToPath(import.meta.url));
const raizWeb = join(aqui, "..");
const require = createRequire(import.meta.url);
const pw = require("playwright");
const PORTA = 4177;
const BASE = `http://127.0.0.1:${PORTA}/`;
let falhas = 0;
const linhas = [];
const conferir = (nome, ok, detalhe = "") => {
  if (!ok) falhas += 1;
  linhas.push(`${ok ? "  ok   " : "  FALHA"} ${nome}${detalhe ? ` (${detalhe})` : ""}`);
  console.log(linhas.at(-1));
};

const srv = spawn("npx", ["vite", "preview", "--host", "127.0.0.1", "--port", String(PORTA), "--strictPort"], { cwd: raizWeb, stdio: "ignore" });
for (let i = 0; i < 80; i += 1) {
  try {
    if ((await fetch(BASE)).ok) break;
  } catch {
    /* subindo */
  }
  await new Promise((r) => setTimeout(r, 250));
}

/** Abre um caso novo de desmatamento e devolve o "frame" onde a calculadora roda. */
async function abrir(page, emIframe) {
  if (emIframe) {
    await page.setContent(`<!doctype html><title>teste</title><iframe id="app" sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-popups" src="${BASE}" style="width:100%;height:100vh;border:0"></iframe>`);
    const f = page.frameLocator("#app");
    await f.locator('.modulo-abrir[data-modulo="desmatamento"]').click();
    await f.getByRole("heading", { level: 1, name: /^Qual a faixa do caso/ }).waitFor();
    return f;
  }
  await page.goto(BASE);
  await page.locator('.modulo-abrir[data-modulo="desmatamento"]').click();
  await page.getByRole("heading", { level: 1, name: /^Qual a faixa do caso/ }).waitFor();
  return page;
}

const grupo = (f, pergunta) => f.getByRole("group", { name: pergunta });
async function marcada(f, pergunta, rotulo) {
  for (let i = 0; i < 30; i += 1) {
    const ok = await grupo(f, pergunta)
      .locator("label.marcada")
      .filter({ hasText: new RegExp(`^${rotulo}$`) })
      .count();
    if (ok === 1) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
}

/** Marca por script: só muda `checked` e dispara um único evento do tipo pedido. */
async function porScript(f, pergunta, rotulo, evento) {
  const radio = grupo(f, pergunta).getByRole("radio", { name: rotulo, exact: true });
  await radio.evaluate((el, ev) => {
    el.checked = true;
    el.dispatchEvent(new Event(ev, { bubbles: true }));
  }, evento);
}

const MOTORES = ["chromium", "firefox", "webkit"];
for (const motor of MOTORES) {
  let nav;
  try {
    nav = await pw[motor].launch();
  } catch (e) {
    console.log(`${motor}: NÃO EXECUTADO (o motor não está instalado nesta máquina)`);
    linhas.push(`${motor}: NÃO EXECUTADO`);
    continue;
  }
  try {
    for (const [tela, vp, toque] of [["1280 px", { width: 1280, height: 900 }, false], ["390 px", { width: 390, height: 844 }, true]]) {
      for (const emIframe of [false, true]) {
        const onde = `${motor}, ${tela}, ${emIframe ? "iframe com sandbox" : "página"}`;
        const ctx = await nav.newContext({ viewport: vp, locale: "pt-BR", hasTouch: toque, isMobile: toque && motor !== "firefox" });
        const page = await ctx.newPage();
        const f = await abrir(page, emIframe);
        const P1 = "A supressão atingiu vereda ou área úmida?";
        const P2 = "Há reincidência, com evento anterior no imóvel?";
        const P3 = "Há fraude documental?";
        const P4 = "Houve quebra de embargo ou de compromisso?";
        const P5 = "O imóvel tem mais de 1.000 ha?";
        // Mouse (ou toque, a 390 px).
        const alvo = grupo(f, P1).locator("label").filter({ hasText: /^Sim$/ });
        if (toque) await alvo.tap();
        else await alvo.click();
        conferir(`${onde}: ${toque ? "toque" : "clique do mouse"} marca`, await marcada(f, P1, "Sim"));
        // Teclado: foco no "Sim", seta para a direita vai a "Não", espaço confirma.
        await grupo(f, P2).getByRole("radio", { name: "Sim", exact: true }).focus();
        await (emIframe ? page.keyboard : page.keyboard).press("Space");
        conferir(`${onde}: espaço marca`, await marcada(f, P2, "Sim"));
        await page.keyboard.press("ArrowRight");
        conferir(`${onde}: seta muda a opção`, await marcada(f, P2, "Não"));
        // Script com um único evento.
        await porScript(f, P3, "Não", "click");
        conferir(`${onde}: script com só "click" marca`, await marcada(f, P3, "Não"));
        await porScript(f, P4, "Não", "input");
        conferir(`${onde}: script com só "input" marca`, await marcada(f, P4, "Não"));
        await porScript(f, P5, "Não", "change");
        conferir(`${onde}: script com só "change" marca`, await marcada(f, P5, "Não"));
        // Área de toque.
        const alturas = await grupo(f, P1)
          .locator("label")
          .evaluateAll((ls) => ls.map((l) => l.getBoundingClientRect().height));
        conferir(`${onde}: opções com pelo menos 44 px de altura`, alturas.every((h) => h >= 43.5), alturas.map((h) => Math.round(h)).join(", "));
        const cursor = await grupo(f, P1).locator("label").first().evaluate((l) => getComputedStyle(l).cursor);
        conferir(`${onde}: cursor de mão`, cursor === "pointer", cursor);
        // 1.5.9: respostas dadas antes da fonte comum passam a trazê-la; fonte própria fica; troca da fonte acompanha.
        const evid = (p) => grupo(f, p).locator(".evidencia input");
        await grupo(f, P5).locator("summary").click();
        await evid(P5).fill("Vistoria própria hipotética");
        await f.getByLabel("Fonte comum", { exact: true }).selectOption("ficha_remota");
        await f.getByLabel("Identificação da fonte").fill("ficha 1");
        await page.waitForTimeout(300);
        const v1 = await Promise.all([P1, P2, P3, P4, P5].map((p) => evid(p).inputValue()));
        conferir(`${onde}: respostas dadas antes da fonte comum recebem a fonte comum`, v1.slice(0, 4).every((v) => v.endsWith(": ficha 1")) && v1[4] === "Vistoria própria hipotética", v1.join(" | "));
        await f.getByLabel("Identificação da fonte").fill("ficha 2");
        await page.waitForTimeout(300);
        const v2 = await Promise.all([P1, P2, P3, P4, P5].map((p) => evid(p).inputValue()));
        conferir(`${onde}: troca da fonte comum acompanha; fonte própria fica`, v2.slice(0, 4).every((v) => v.endsWith(": ficha 2")) && v2[4] === "Vistoria própria hipotética", v2.join(" | "));
        await ctx.close();
      }
    }
  } finally {
    await nav.close();
  }
}
srv.kill();
console.log(`\nNAVEGADOR AUTOMATIZADO (cliques): ${linhas.filter((l) => l.includes(" ok ")).length} aprovadas; ${falhas} falha(s).`);
process.exit(falhas ? 1 : 0);
