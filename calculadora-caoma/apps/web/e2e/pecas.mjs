/**
 * 1.5.11, em NAVEGADOR AUTOMATIZADO (Chromium), nos três módulos: sem rolagem lateral e sem quadro fora do cartão em
 * 360, 390, 768, 1.024, 1.300, 1.440 e 1.700 px; com entrada incoerente, Resumo e Proposta desabilitados, nenhuma cifra em
 * "Para a reunião" e Ficha disponível; corrigida a entrada, as peças voltam sem recarregar a página.
 */
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const raizWeb = join(dirname(fileURLToPath(import.meta.url)), "..");
const { chromium } = createRequire(import.meta.url)("playwright");
const PORTA = 4179;
const BASE = `http://127.0.0.1:${PORTA}/`;
const LARGURAS = [360, 390, 768, 1024, 1300, 1440, 1700];
const capturas = process.env.E2E_CAPTURAS ?? "";
if (capturas) mkdirSync(capturas, { recursive: true });
let falhas = 0;
let total = 0;
const conferir = (nome, ok, detalhe = "") => {
  total += 1;
  if (!ok) falhas += 1;
  console.log(`${ok ? "  ok   " : "  FALHA"} ${nome}${detalhe ? ` (${detalhe})` : ""}`);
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

/** Sobra lateral da página e elementos com conteúdo fora do cartão. */
const medir = (page) =>
  page.evaluate(() => {
    const fora = [];
    for (const cartao of document.querySelectorAll(".reuniao-bloco, .cenario, .razao, .moeda, .reuniao, .documentos")) {
      const c = cartao.getBoundingClientRect();
      if (!c.width) continue;
      for (const el of cartao.querySelectorAll("table, td, th, dl, p, button")) {
        if (el.closest(".rolagem, .quadro-rolavel, [style*='overflow']")) continue;
        // Cabeçalho recolhido no quadro empilhado: fica só para o leitor de tela, recortado, sem aparecer.
        const cab = el.closest("thead");
        if (cab && getComputedStyle(cab).clipPath !== "none") continue;
        const r = el.getBoundingClientRect();
        if (r.width > 1.5 && r.right > c.right + 1) fora.push(`${cartao.className.split(" ")[0]} > ${el.tagName.toLowerCase()} ${Math.round(r.right - c.right)}px: ${el.textContent.slice(0, 30)}`);
      }
    }
    // No quadro empilhado, o texto do valor não pode passar por cima do nome da coluna (metade esquerda da linha).
    for (const td of document.querySelectorAll(".empilha td[data-rotulo]")) {
      if (getComputedStyle(td).display !== "grid") continue;
      const faixa = document.createRange();
      faixa.selectNodeContents(td);
      const t = faixa.getBoundingClientRect();
      const q = td.getBoundingClientRect();
      if (t.width && t.left < q.left + q.width * 0.35) fora.push(`valor sobre o rótulo: ${td.textContent.slice(0, 40)}`);
    }
    return { sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth, fora: [...new Set(fora)].slice(0, 4) };
  });

const naProposta = async (page) => {
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.evaluate(() => (location.hash = location.hash.replace(/\/[^/]*$/, "/proposta")));
  await page.locator(".reuniao, [data-proposta='bloqueada']").first().waitFor();
};

const pasta = mkdtempSync(join(tmpdir(), "caoma-pecas-"));
/** Os exemplos das notas, pelo próprio núcleo, no formato do arquivo do caso. */
const { build } = createRequire(createRequire(import.meta.url).resolve("vite/package.json"))("esbuild");
await build({ entryPoints: [join(raizWeb, "../../packages/core/src/index.ts")], bundle: true, format: "esm", platform: "node", outfile: join(pasta, "nucleo.mjs"), logLevel: "error" });
const k = await import(pathToFileURL(join(pasta, "nucleo.mjs")).href);
const arquivo = (caso) => JSON.parse(k.exportarQualquer(caso));
const comNexo = (c) => ((c.nexo = { ...c.nexo, origem: "confirmada", fundamentacao: "Ponto de ignição na borda do imóvel, sem aceiro (hipotético)." }), c);
const CASOS = {
  desmatamento: { "exemplo 9.1": arquivo(k.exemploSupressao91()) },
  incendio: { "exemplo da NT 027": arquivo(comNexo(k.exemploIncendioNT027())), "exemplo com residual": arquivo(comNexo(k.exemploIncendioResidual())) },
  mineracao: { "exemplo da NT 028": arquivo(k.exemploMineracaoNT028()), "exemplo com proveito": arquivo(k.exemploMineracaoComProveito()) },
};

const MODULOS = [
  { id: "desmatamento", acordo: (c) => c.marcos, chave: "t1", evento: (c) => c.marcos.t0, bloqueadas: ["Resumo para a reunião", "Cláusulas"], d: (c) => (c.perda.deficitInicial = 1.5) },
  { id: "incendio", acordo: (c) => c.datas, chave: "acordo", evento: (c) => c.datas.fogo, bloqueadas: ["Resumo para a reunião", "Proposta de compromisso"], d: (c) => (c.estratos[0].d = 1.5) },
  { id: "mineracao", acordo: (c) => c.datas, chave: "acordo", evento: (c) => c.datas.inicioLavra, bloqueadas: ["Resumo para a reunião", "Proposta de compromisso"], d: (c) => (c.linhas[0].d = 1.5), suprimida: (c) => (c.componentes[0].vegetacaoSuprimidaHa = 9) },
];

const nav = await chromium.launch();
async function comCaso(nome, conteudo, largura) {
  const arq = join(pasta, `${nome}.json`);
  writeFileSync(arq, JSON.stringify(conteudo));
  const ctx = await nav.newContext({ viewport: { width: largura, height: 900 }, serviceWorkers: "block" });
  const page = await ctx.newPage();
  await page.goto(BASE);
  await page.getByLabel("Arquivo de caso em JSON").setInputFiles(arq);
  await page.waitForFunction(() => location.hash.includes("/"));
  await naProposta(page);
  return { ctx, page };
}

async function rodar(m) {
  const base = CASOS[m.id];
  for (const [rot, caso] of Object.entries(base)) {
    const { ctx, page } = await comCaso(`${m.id}-${rot}`, caso, 1440);
    for (const w of LARGURAS) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
      await page.waitForTimeout(150);
      const r = await medir(page);
      conferir(`${m.id}, ${rot}, ${w} px: sem rolagem lateral e sem quadro fora do cartão`, r.sobra <= 1 && !r.fora.length, `sobra ${r.sobra}px${r.fora.length ? `; ${r.fora.join(" | ")}` : ""}`);
      if (capturas && [360, 1024].includes(w)) await page.locator(".reuniao").first().screenshot({ path: join(capturas, `${m.id}-${rot}-${w}.png`) });
    }
    await ctx.close();
  }
  const valido = Object.values(base)[0];
  const ler = (x) => JSON.parse(JSON.stringify(x));
  const ruins = { "acordo anterior ao evento": (c) => (m.acordo(c)[m.chave] = `${Number(m.evento(c).slice(0, 4)) - 1}${m.evento(c).slice(4)}`), "d de 150%": m.d, ...(m.suprimida ? { "vegetação suprimida maior que a área": m.suprimida } : {}) };
  for (const [rot, mexer] of Object.entries(ruins)) {
    const c = ler(valido);
    mexer(c.caso);
    const { ctx, page } = await comCaso(`${m.id}-ruim`, c, 1024);
    const texto = await page.locator(".reuniao, [data-proposta='bloqueada']").first().innerText();
    conferir(`${m.id}, ${rot}: "Para a reunião" sem cifra`, !/R\$|\d ha\b/.test(texto) && /Disponível depois de corrigir|Proposta bloqueada/.test(texto), texto.replace(/\s+/g, " ").slice(0, 160));
    for (const b of m.bloqueadas) {
      const bts = page.getByRole("group", { name: `Baixar ${b.toLowerCase()}` }).last().getByRole("button");
      const n = await bts.count();
      const des = await bts.evaluateAll((l) => l.every((x) => x.disabled));
      conferir(`${m.id}, ${rot}: ${b} desabilitado`, n > 0 && des, `${n} botão(ões)`);
    }
    for (const b of ["Ficha interna", "Memória de cálculo", ...(m.id === "mineracao" ? ["Comunicação à ANM e ao MPF"] : [])]) conferir(`${m.id}, ${rot}: ${b} disponível`, await page.getByRole("group", { name: `Baixar ${b.toLowerCase()}` }).last().getByRole("button").first().isEnabled());
    const papel = page.locator(".papel").last();
    await page.getByRole("tab", { name: m.bloqueadas[1] }).last().click();
    conferir(`${m.id}, ${rot}: painel de ${m.bloqueadas[1]} sem cifra`, !/R\$/.test(await papel.innerText()));
    await page.getByRole("tab", { name: "Ficha interna" }).last().click();
    conferir(`${m.id}, ${rot}: Ficha com "Cálculo incompleto" no alto`, /Cálculo incompleto/.test((await papel.innerText()).slice(0, 900)));
    if (rot === "acordo anterior ao evento") {
      await page.evaluate(() => (window.__marca = 1));
      await page.locator(".peca-bloqueada .ir-ao-passo").first().click();
      const campo = page.locator('input[type="date"]:visible');
      await campo.first().waitFor({ timeout: 5000 }).catch(() => undefined);
      const alvo = await campo.evaluateAll((l, v) => l.findIndex((x) => x.value === v), m.acordo(c.caso)[m.chave]);
      conferir(`${m.id}: o link leva ao campo da data`, alvo >= 0, await page.getByRole("heading", { level: 1 }).innerText());
      if (alvo >= 0) {
        const certo = m.acordo(valido.caso)[m.chave];
        await campo.nth(alvo).fill(certo);
        await campo.nth(alvo).blur();
        await page.waitForTimeout(400);
        await naProposta(page);
        const b = page.getByRole("group", { name: `Baixar ${m.bloqueadas[0].toLowerCase()}` }).last().getByRole("button").first();
        conferir(`${m.id}: corrigida a data, o Resumo volta sem recarregar`, (await b.isEnabled()) && (await page.evaluate(() => window.__marca === 1)));
      }
    }
    await ctx.close();
  }
}
try {
  const r = await Promise.allSettled(MODULOS.map(rodar));
  for (const x of r) if (x.status === "rejected") conferir("execução do módulo", false, String(x.reason).slice(0, 600));
} finally {
  await nav.close();
  srv.kill();
}
console.log(`\nNAVEGADOR AUTOMATIZADO (peças e larguras): ${total - falhas} aprovadas; ${falhas} falha(s).`);
process.exit(falhas ? 1 : 0);
