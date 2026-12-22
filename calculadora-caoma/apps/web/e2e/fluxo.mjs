/**
 * Verificação em NAVEGADOR AUTOMATIZADO (Chromium + Playwright) do aplicativo gerado.
 *
 * Uso: `npm run build` e depois `npm run e2e` (na raiz). O script sobe o servidor de
 * pré-visualização, percorre o fluxo e confere números, exportações, funcionamento sem
 * internet, teclado, celular e regras automáticas de acessibilidade (axe-core).
 *
 * O Playwright e o Chromium não são dependência do projeto: precisam estar instalados
 * na máquina (`npm i -g playwright` e `npx playwright install chromium`).
 */
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

const require = createRequire(import.meta.url);
const aqui = dirname(fileURLToPath(import.meta.url));
const raizWeb = join(aqui, "..");
const raiz = join(raizWeb, "..", "..");
const saida = process.env.E2E_SAIDA ?? join(raizWeb, "e2e-saida");
mkdirSync(saida, { recursive: true });

let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("Playwright não encontrado nesta máquina. Verificação NÃO EXECUTADA.");
  process.exit(2);
}
const axeFonte = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const PORTA = 4173;
const BASE = `http://127.0.0.1:${PORTA}/`;
const resultados = [];
let falhas = 0;

function conferir(nome, condicao, detalhe = "") {
  resultados.push({ nome, ok: Boolean(condicao), detalhe });
  if (!condicao) falhas += 1;
  console.log(`${condicao ? "  ok   " : "  FALHA"} ${nome}${detalhe ? ` (${detalhe})` : ""}`);
}

async function esperarServidor() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(BASE);
      if (r.ok) return;
    } catch {
      /* ainda subindo */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("o servidor de pré-visualização não subiu");
}

async function axe(page, nome) {
  await page.evaluate(axeFonte);
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] } });
    return res.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nó(s); ex.: ${v.nodes[0]?.target?.join(" ")}`);
  });
  conferir(`axe-core sem violações: ${nome}`, r.length === 0, r.join(" | "));
}

async function semRolagemLateral(page, nome) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  conferir(`sem rolagem lateral: ${nome}`, sobra <= 1, `sobra de ${sobra}px`);
}

async function irAoPasso(page, nome) {
  // 1.5.1: fora da tela larga, os passos ficam no menu "Ver todos os passos".
  const menu = page.locator(".trilho-menu");
  if (await menu.isVisible()) {
    if (!(await menu.evaluate((d) => d.open))) await menu.locator(":scope > summary").click();
  }
  // 1.5.4: no rito expresso, os passos do cálculo ficam em "Ver o cálculo e ajustar".
  await page.locator(".trilho .passo-link").first().waitFor({ state: "attached" });
  await page.evaluate(() => document.querySelectorAll("details.ajustar").forEach((d) => (d.open = true)));
  const link = page.getByRole("navigation", { name: "Passos do cálculo" }).getByRole("link", { name: new RegExp(nome) }).first();
  await link.click();
  await page.waitForFunction((n) => [...document.querySelectorAll('.passo-link[aria-current="step"]')].some((e) => e.textContent.includes(n)), nome);
  await page.locator("#conteudo h1").waitFor();
  // 1.5.4: memória na tela e ficha interna recolhidas; o roteiro confere o conteúdo das duas.
  await page.evaluate(() => document.querySelectorAll("details.recolhivel").forEach((d) => (d.open = true)));
}

async function aguardarValor(campo, esperado) {
  for (let i = 0; i < 40; i += 1) {
    if ((await campo.inputValue()) === esperado) return true;
    await new Promise((r) => setTimeout(r, 50));
  }
  return false;
}

const grupo = (page, nome) => page.getByRole("group", { name: nome, exact: true });

/** 1.5.0: "Fonte e prova" do passo (lista e detalhe). */
async function fonteProva(page, nome, tipo, detalhe) {
  const g = grupo(page, nome);
  await g.getByLabel("Tipo de prova").selectOption(tipo);
  await g.getByLabel("Detalhe (opcional)").fill(detalhe);
}

async function parametro(page, nome, valor, fonte, data) {
  const g = grupo(page, nome);
  await g.getByLabel("Valor", { exact: true }).fill(valor);
  // 1.4.0: valor igual ao padrão das notas mantém o padrão, com a fonte da tabela; só o valor trocado pede fonte.
  if (fonte && (await g.getByLabel("Fonte do valor").count())) await g.getByLabel("Fonte do valor").fill(fonte);
  if (data && (await g.getByLabel("Data-base").count())) await g.getByLabel("Data-base").fill(data);
}

async function lerCenarios(page) {
  return page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll("[data-cenario]")].map((c) => [
        c.getAttribute("data-cenario"),
        { pecunia: c.querySelector('[data-campo="pecunia"]')?.textContent, esforco: c.querySelector('[data-campo="esforco"]')?.textContent },
      ]),
    ),
  );
}

function lerDoZip(zip, nome) {
  const fim = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let p = zip.readUInt32LE(fim + 16);
  const total = zip.readUInt16LE(fim + 10);
  for (let i = 0; i < total; i += 1) {
    const metodo = zip.readUInt16LE(p + 10);
    const comprimido = zip.readUInt32LE(p + 20);
    const tNome = zip.readUInt16LE(p + 28);
    const tExtra = zip.readUInt16LE(p + 30);
    const tComentario = zip.readUInt16LE(p + 32);
    const desloc = zip.readUInt32LE(p + 42);
    const arquivo = zip.subarray(p + 46, p + 46 + tNome).toString("utf8");
    if (arquivo === nome) {
      const inicio = desloc + 30 + zip.readUInt16LE(desloc + 26) + zip.readUInt16LE(desloc + 28);
      const dados = zip.subarray(inicio, inicio + comprimido);
      return (metodo === 0 ? dados : inflateRawSync(dados)).toString("utf8");
    }
    p += 46 + tNome + tExtra + tComentario;
  }
  return "";
}

async function baixar(page, botao) {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: botao }).click()]);
  const caminho = join(saida, download.suggestedFilename());
  await download.saveAs(caminho);
  return caminho;
}

const HIP = "Valor hipotético de teste";
const D = "2026-12-10";

async function preencherCaso91(page) {
  // Passo 2 (o passo 1 é a faixa)
  await irAoPasso(page, "Onde e quanto");
  await page.getByLabel("Número do procedimento").fill("TESTE 0001/2026");
  await page.getByLabel("Polígono", { exact: true }).fill("P-01");
  await page.getByRole("radio", { name: /^Completo/ }).check();
  await page.getByLabel("Área atingida").fill("10");
  await fonteProva(page, "Fonte e prova da área", "Laudo", HIP);
  await page.getByLabel("Vegetação que havia (fitofisionomia)").selectOption({ label: "Outra (descrever)" });
  await page.getByLabel("Descrição da vegetação").fill("Cerrado convertido em pastagem");
  await page.getByRole("radio", { name: /^Savânica/ }).check();
  // Passo 2
  await irAoPasso(page, "Desde quando");
  await page.getByLabel("Data do evento (tE)").fill("2023-12-10");
  await page.getByLabel("Data do acordo ou do ajuizamento (tA)").fill(D);
  await fonteProva(page, "Fonte e prova das datas", "Outro", HIP);
  // Passo 3
  await irAoPasso(page, "Quanto se perdeu");
  await page.getByLabel("Quanto dos serviços da vegetação foi perdido").fill("100");
  await page.getByLabel("Duração da recuperação", { exact: true }).fill("15");
  await page.getByLabel("Quanto não volta mesmo depois da recuperação").fill("10");
  await page.getByLabel("Fonte do déficit, do prazo e do resíduo").fill(HIP);
  // Passo 4
  await irAoPasso(page, "Como recuperar");
  await grupo(page, "Técnica indicada pelo diagnóstico").getByRole("checkbox", { name: /^Condução da regeneração natural/ }).check();
  await parametro(page, "Custo da recuperação por hectare", "1.900", HIP, D);
  // Passo 5
  await irAoPasso(page, "Restauração adicional");
  await page.getByRole("radio", { name: /^Projeto em área equivalente/ }).check();
  // 1.4.0: a convenção temporal decorre da proteção permanente, sem pergunta na tela.
  await page.getByLabel("Até quanto o projeto recupera dos serviços da vegetação").fill("90");
  await page.getByLabel("Em quantos anos o projeto chega lá").fill("15");
  await page.getByRole("radio", { name: /^Sim, por servidão ambiental averbada/ }).check();
  await page.getByLabel("Área do projeto").fill("5,0");
  await grupo(page, "Técnica do projeto").getByRole("checkbox", { name: /^Condução da regeneração natural/ }).check();
  await parametro(page, "Custo do projeto por hectare", "1900", HIP, D);
  await page.getByLabel("Fonte do ganho e do prazo do projeto").fill(HIP);
  // Passo 6
  await irAoPasso(page, "Clima e carbono");
  await parametro(page, "Preço por tonelada", "5", "Protocolo do CNJ: preço mínimo de referência");
  await page.getByText("Substituir câmbio, fator do IPCA ou juros").click();
  await parametro(page, "Câmbio", "5,50", HIP, D);
  await parametro(page, "Estoque de carbono", "40", HIP);
  for (const [nome, uso] of [
    ["Projeto de compensação", "Área degradada"],
    ["Área recuperada", "Pastagem"],
  ]) {
    const g = grupo(page, nome);
    await g.getByRole("radio", { name: "Servidão ambiental averbada na matrícula" }).check();
    await g.getByLabel("Uso da área na data do acordo (linha de base)").fill(uso);
    await g.getByLabel("Carbono que já existia na área na data do acordo").fill("0");
    await g.getByRole("checkbox", { name: /^Declaração/ }).check();
  }
  await parametro(page, "Fixação prevista no projeto", "132", HIP);
  await parametro(page, "Parte do estoque original que a área deve recompor", "90", HIP);
  // Passo 7
  await irAoPasso(page, "Proveito e dano moral");
  await page.getByRole("radio", { name: /^Comprovado/ }).check();
  await parametro(page, "Ganho provado por hectare e por ano", "300", HIP, D);
  await page.getByLabel("Por quantos anos").fill("3");
  await page.getByLabel("O que foi medido").fill("Vantagem provada");
  await page.getByLabel("Prova do ganho").fill("Prova hipotética");
  // Passo 8
  await irAoPasso(page, "Conferência");
  await parametro(page, "Valor anual dos serviços (v)", "2000", HIP, D);
  await page.getByRole("checkbox", { name: "O valor dos serviços informado exclui a emissão do evento" }).check();
  await parametro(page, "Valor da Terra Nua (VTN) por hectare", "8000", HIP, D);
  await parametro(page, "Custo do plantio total por hectare (para a configuração mais onerosa)", "19000", HIP, D);
}

const servidor = spawn("npx", ["vite", "preview", "--host", "127.0.0.1", "--port", String(PORTA), "--strictPort"], { cwd: raizWeb, stdio: "ignore" });
let navegador;

try {
  await esperarServidor();
  navegador = await chromium.launch();
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: "pt-BR", acceptDownloads: true });
  const page = await contexto.newPage();
  const externos = [];
  const errosConsole = [];
  page.on("request", (r) => {
    if (!r.url().startsWith(BASE) && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) externos.push(r.url());
  });
  page.on("console", (m) => {
    if (m.type() === "error") errosConsole.push(m.text());
  });
  page.on("pageerror", (e) => errosConsole.push(String(e)));

  console.log("1. Tela inicial");
  await page.goto(BASE);
  await page.getByRole("heading", { level: 1 }).waitFor();
  conferir("título em português", (await page.title()) === "Calculadora CAOMA de Dano Ambiental");
  conferir("página declara pt-BR", (await page.getAttribute("html", "lang")) === "pt-BR");
  await axe(page, "tela inicial");
  await page.screenshot({ path: join(saida, "01-inicio.png"), fullPage: true });

  console.log("2. Exemplo da nota (seções 9.1 e 9.2) pelo botão");
  await page.getByRole("button", { name: /O mesmo caso, com revisão no marco/ }).click();
  await page.getByRole("heading", { level: 1, name: /^Qual a faixa do caso/ }).waitFor();
  await irAoPasso(page, "Resultado");
  await page.locator("[data-cenario]").first().waitFor();
  let cen = await lerCenarios(page);
  conferir("cenário conta com as duas áreas: R$ 37.500", cen.conta_duas_areas?.esforco === "R$ 37.500", JSON.stringify(cen.conta_duas_areas));
  conferir("cenário só o projeto: R$ 59.720", cen.so_projeto?.esforco === "R$ 59.720", JSON.stringify(cen.so_projeto));
  conferir("cenário clima em dinheiro: R$ 77.870", cen.clima_dinheiro?.esforco === "R$ 77.870", JSON.stringify(cen.clima_dinheiro));
  conferir("aviso do subtotal na tela", (await page.locator('[data-aviso="subtotal"]').textContent())?.trim() === "Subtotal antes de monitoramento e garantia.");
  const textoResultado = await page.locator("#conteudo").innerText();
  conferir("obrigações de fazer: R$ 28.500", textoResultado.includes("R$ 28.500"));
  conferir("configuração mais onerosa: R$ 464.370", textoResultado.includes("R$ 464.370"));
  conferir("valor em destaque é o que se paga em dinheiro: R$ 9.000 no 1º cenário", cen.conta_duas_areas?.pecunia === "R$ 9.000", JSON.stringify(cen.conta_duas_areas));
  const resumo = await page.locator("[data-resumo]").allInnerTexts();
  conferir("resumo em poucas palavras com cinco itens (5,00 ha do Quadro A5, versão 1.5.5)", resumo.length === 5 && resumo.join(" ").includes("5,00 ha") && resumo.join(" ").includes("R$ 9.000"), resumo.join(" | ").slice(0, 200));
  conferir("figura da perda ao longo do tempo desenhada", (await page.locator(".figura svg .fig-linha").count()) === 1);
  await page.locator(".figura-quadro").focus();
  await page.keyboard.press("End");
  conferir("figura responde ao teclado", /%/.test((await page.locator(".figura [role=status]").innerText()) ?? ""));
  conferir("faixa do topo diz que os números dependem dos dados do caso", (await page.locator(".faixa-teste").innerText()).includes("Os números dependem dos dados do caso e não substituem o parecer técnico."));
  await page.getByRole("button", { name: "Palavras usadas" }).click();
  conferir("vocabulário abre com as frases do Anexo V", (await page.locator("dialog[open]").innerText()).includes("Dez anos não são regra: o prazo vem do diagnóstico."));
  await axe(page, "vocabulário aberto");
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: "Memória de cálculo" }).focus();
  await page.keyboard.press("ArrowRight");
  conferir("abas dos documentos mudam pelas setas", (await page.getByRole("tab", { name: "Resumo para a reunião" }).getAttribute("aria-selected")) === "true");
  await page.getByRole("tab", { name: "Memória de cálculo" }).click();
  conferir("duas moedas: 15 ha de obrigação de fazer (10 de recomposição + 5 de restauração adicional)", (await page.locator('[data-campo="hectares"]').innerText()).includes("15,00 ha"));
  conferir("parcelas com estado: cinco linhas, nenhuma excluída", (await page.locator("[data-parcela]").count()) === 5);
  conferir("restauração adicional com o rótulo pedido", textoResultado.includes("Restauração adicional (compensação do tempo de perda)"));
  conferir("rito e atribuição em blocos separados", (await page.locator(".rito").count()) === 1 && (await page.locator(".atribuicao").count()) === 1);
  const papel = await page.locator(".papel").innerText();
  conferir("memória sai com fórmulas, critérios e quadros numerados", papel.includes("Quadro 1.") && papel.includes("Critérios do rito") && papel.includes("Fórmula"));
  conferir("documento na tela justificado, em serifa", (await page.locator(".papel > p:not(.doc-subtitulo):not(.doc-aviso):not(.doc-fonte):not(.doc-rodape)").first().evaluate((e) => getComputedStyle(e).textAlign)) === "justify");
  await axe(page, "resultado");
  await page.screenshot({ path: join(saida, "02-resultado.png"), fullPage: true });

  console.log("2b. Rótulos do desmatamento: tE, tA e dA, nunca t0, t1 ou d1");
  let proibidos = [];
  for (const passo of ["Faixa e atribuição", "Onde e quanto", "Desde quando", "Quanto se perdeu", "Como recuperar", "Restauração adicional", "Clima e carbono", "Proveito e dano moral", "Conferência", "Resultado", "Acompanhar os marcos"]) {
    await irAoPasso(page, passo);
    await page.waitForTimeout(80);
    const texto = await page.locator("body").innerText();
    const achado = texto.match(/\b(t0|t1|d1|T0|T1)\b/);
    if (achado) proibidos.push(`${passo}: ${achado[0]}`);
  }
  conferir("nenhum t0, t1 ou d1 na interface do módulo", proibidos.length === 0, proibidos.join("; "));
  conferir("nenhuma versão de nota na interface", !/Nota T[ée]cnica[^.]{0,40}v\d|NT \d{3}\/\d{4},? vers[ãa]o \d/i.test(await page.locator("body").innerText()));

  console.log("3. Cada número mostra fórmula, entradas, fonte, data-base e tabela");
  await irAoPasso(page, "Clima e carbono");
  const linha = page.locator('[data-numero]').filter({ hasText: "R$ 40.370" }).first();
  await linha.locator("summary").click();
  const prov = await linha.innerText();
  conferir("proveniência do dano climático aberta", /Fórmula/.test(prov) && /Conta/.test(prov) && /Fonte/.test(prov) && /Data-base/.test(prov) && /Tabela e versão/.test(prov), prov.slice(0, 120));
  const textoClima = await page.locator("#conteudo").innerText();
  conferir("emissão de 1.468 tCO₂ na tela", textoClima.includes("1.468 tCO₂"));
  await axe(page, "clima e conta de carbono");
  await page.screenshot({ path: join(saida, "03-clima.png"), fullPage: true });

  await irAoPasso(page, "Quanto se perdeu");
  const textoRef = await page.locator("#conteudo").innerText();
  conferir("cenário de referência: 120,0 ha-ano e diferença de 31,5", textoRef.includes("120,0 ha-ano") && textoRef.includes("31,5 ha-ano"));

  console.log("4. Marcos (revisão da seção 9.2)");
  await irAoPasso(page, "Acompanhar os marcos");
  const textoMarcos = await page.locator("#conteudo").innerText();
  conferir("perda revista 101,7 ha-ano", textoMarcos.includes("101,7 ha-ano"));
  conferir("acréscimo de 19,2 ha-ano", textoMarcos.includes("19,2 ha-ano"));
  await axe(page, "marcos");

  console.log("5. Exportações");
  await irAoPasso(page, "Resultado");
  const pdf = await baixar(page, "Memória de cálculo em PDF");
  const bytesPdf = readFileSync(pdf);
  conferir("PDF baixado", bytesPdf.subarray(0, 5).toString() === "%PDF-", pdf);
  try {
    const textoPdf = execFileSync("pdftotext", ["-layout", pdf, "-"], { encoding: "utf8" });
    conferir("PDF traz os totais dos três cenários", ["37.500", "59.720", "77.870", "112,5 ha-ano"].every((t) => textoPdf.includes(t)));
    conferir("PDF traz o aviso do subtotal", textoPdf.includes("Subtotal antes de monitoramento e garantia."));
    conferir("PDF escreve tCO₂ com o 2 subscrito legível", textoPdf.includes("tCO₂") || textoPdf.includes("tCO2"), "glifo conferido pelo texto extraído");
  } catch {
    console.log("  (pdftotext indisponível: conteúdo do PDF NÃO EXECUTADO)");
  }
  const docx = await baixar(page, "Memória de cálculo em Word");
  const xml = lerDoZip(readFileSync(docx), "word/document.xml");
  conferir("DOCX baixado com os totais", ["R$ 37.500", "R$ 59.720", "R$ 77.870"].every((t) => xml.includes(t)), docx);
  const docxClausulas = await baixar(page, "Cláusulas em Word");
  conferir("DOCX das cláusulas preenchido", lerDoZip(readFileSync(docxClausulas), "word/document.xml").includes("A parcela climática corresponde à emissão de 1.468 tCO₂"));
  const pdfFicha = await baixar(page, "Ficha interna em PDF");
  const pdfResumo = await baixar(page, "Resumo para a reunião em PDF");
  conferir("PDF do resumo para a reunião baixado", readFileSync(pdfResumo).subarray(0, 5).toString() === "%PDF-");
  conferir("PDF da ficha baixado", readFileSync(pdfFicha).subarray(0, 5).toString() === "%PDF-");
  const json = await baixar(page, "Salvar o caso em arquivo");
  const arquivo = JSON.parse(readFileSync(json, "utf8"));
  conferir("JSON com versão do esquema", arquivo.schemaVersion === 15 && arquivo.aplicativo === "calculadora-caoma-dano-ambiental");
  conferir("JSON sem dado pessoal exigido", !/cpf|nome|email/i.test(Object.keys(arquivo.caso.identificacao).join(",")));

  console.log("6. Caso novo digitado campo a campo (modo completo)");
  await page.getByRole("link", { name: "Meus casos" }).click();
  await page.locator('.modulo-abrir[data-modulo="desmatamento"]').click();
  await page.getByRole("heading", { level: 1, name: /^Qual a faixa do caso/ }).waitFor();
  await axe(page, "passo 1 em branco");
  await preencherCaso91(page);
  await axe(page, "conferência preenchida");
  await irAoPasso(page, "Quanto se perdeu");
  const textoPerda = await page.locator("#conteudo").innerText();
  conferir("perda passada 30,0 e futura 82,5 ha-ano", textoPerda.includes("30,0 ha-ano") && textoPerda.includes("82,5 ha-ano") && textoPerda.includes("112,5 ha-ano"));
  await axe(page, "quanto se perdeu");
  await irAoPasso(page, "Restauração adicional");
  const textoComp = await page.locator("#conteudo").innerText();
  conferir("fator com desconto 0,503 (5,03 ha) e simples 0,667 (6,67 ha)", ["0,415", "0,088", "0,503", "5,03 ha", "0,667", "6,67 ha", "3,14", "7,06", "2,17", "24,59"].every((t) => textoComp.includes(t)));
  await axe(page, "compensação");
  await page.screenshot({ path: join(saida, "04-compensacao.png"), fullPage: true });
  await irAoPasso(page, "Resultado");
  await page.locator("[data-cenario]").first().waitFor();
  cen = await lerCenarios(page);
  conferir("digitado: R$ 37.500", cen.conta_duas_areas?.esforco === "R$ 37.500", JSON.stringify(cen));
  conferir("digitado: R$ 59.720", cen.so_projeto?.esforco === "R$ 59.720");
  conferir("digitado: R$ 77.870", cen.clima_dinheiro?.esforco === "R$ 77.870");
  conferir("digitado: sem itens em falta", (await page.locator(".bloqueio").count()) === 0, (await page.locator(".problema.erro").allInnerTexts()).join(" | "));

  console.log("6b. Área do projeto acompanha a conta; número com ponto é repetido");
  await irAoPasso(page, "Restauração adicional");
  await page.getByRole("button", { name: /^Usar a área que a conta pede/ }).click();
  await irAoPasso(page, "Quanto se perdeu");
  await page.getByLabel("Duração da recuperação", { exact: true }).fill("20");
  await irAoPasso(page, "Resultado");
  const cenLongo = await lerCenarios(page);
  conferir("sem área informada, mudar o prazo de recuperação muda os cenários", cenLongo.clima_dinheiro?.esforco !== "R$ 77.870" && (await page.locator(".bloqueio").count()) === 0, JSON.stringify(cenLongo.clima_dinheiro));
  await irAoPasso(page, "Quanto se perdeu");
  await page.getByLabel("Duração da recuperação", { exact: true }).fill("15");
  await irAoPasso(page, "Restauração adicional");
  await page.getByLabel("Área do projeto").fill("5,0");
  await irAoPasso(page, "Onde e quanto");
  await page.getByLabel("Área atingida").fill("10.125");
  conferir("número com ponto é repetido como foi lido", (await page.locator(".eco-numero").innerText()).includes("Lido como 10.125 ha"));
  await page.getByLabel("Área atingida").fill("10");
  await page.getByLabel("Área atingida").fill("");
  await irAoPasso(page, "Resultado");
  conferir("pendência do resultado leva ao passo", (await page.locator(".problemas .ir-ao-passo").first().innerText()).includes("Onde e quanto"));
  await page.locator(".problemas .ir-ao-passo").first().click();
  await page.getByRole("heading", { level: 1, name: "Onde e quanto?" }).waitFor();
  await page.getByLabel("Área atingida").fill("10");

  console.log("7. Travas na tela");
  await irAoPasso(page, "Clima e carbono");
  await grupo(page, "Área recuperada").getByRole("radio", { name: /^Nenhum/ }).check();
  await irAoPasso(page, "Resultado");
  cen = await lerCenarios(page);
  conferir("área recuperada sem proteção: crédito zero (R$ 59.720 também no 1º cenário)", cen.conta_duas_areas?.esforco === "R$ 59.720", JSON.stringify(cen.conta_duas_areas));
  await irAoPasso(page, "Clima e carbono");
  await grupo(page, "Área recuperada").getByRole("radio", { name: "Servidão ambiental averbada na matrícula" }).check();
  await irAoPasso(page, "Conferência");
  await page.getByRole("checkbox", { name: "O valor dos serviços informado exclui a emissão do evento" }).uncheck();
  conferir("trava: v que inclui a emissão é bloqueado", (await page.locator(".problema.erro").count()) > 0);
  await page.getByRole("checkbox", { name: "O valor dos serviços informado exclui a emissão do evento" }).check();

  console.log("8. Guardado no aparelho (IndexedDB) e reaberto");
  await page.waitForTimeout(700);
  await page.reload();
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.getByRole("link", { name: "Meus casos" }).click();
  await page.locator(".lista-casos").waitFor();
  conferir("caso digitado continua na lista depois de recarregar", (await page.getByRole("button", { name: /^TESTE 0001\/2026/ }).count()) === 1);

  console.log("9. Importar arquivo do esquema anterior (v1)");
  await page.getByLabel("Arquivo de caso em JSON").setInputFiles(join(raiz, "packages/core/test/fixtures/caso-9-1.schema-v1.json"));
  await page.getByText(/convertido para o esquema 15/).waitFor();
  conferir("aviso de migração do esquema 1 para o atual (15), no topo do caso aberto", (await page.locator('[data-aviso="recalculo"]').count()) === 1 && /#.+\//.test(await page.evaluate(() => location.hash)));
  await page.locator('[data-aviso="recalculo"]').getByRole("button", { name: "Entendi" }).click();
  conferir("o aviso fecha com o botão", (await page.locator('[data-aviso="recalculo"]').count()) === 0);
  await irAoPasso(page, "Resultado");
  await page.locator("[data-cenario]").first().waitFor();
  cen = await lerCenarios(page);
  conferir("arquivo v1 importado dá os mesmos totais", cen.conta_duas_areas?.esforco === "R$ 37.500" && cen.so_projeto?.esforco === "R$ 59.720" && cen.clima_dinheiro?.esforco === "R$ 77.870", JSON.stringify(cen));
  writeFileSync(join(saida, "invalido.json"), "{ isto não é um caso");
  await page.getByRole("link", { name: "Meus casos" }).click();
  await page.getByLabel("Arquivo de caso em JSON").setInputFiles(join(saida, "invalido.json"));
  await page.getByText("O arquivo não é um JSON válido.").waitFor();
  conferir("arquivo inválido é recusado na página inicial, com o motivo", (await page.locator(".modulo-abrir").count()) === 3);

  console.log("10. Modo de triagem (padrões da tabela)");
  await page.locator('.modulo-abrir[data-modulo="desmatamento"]').click();
  await irAoPasso(page, "Onde e quanto");
  await page.getByRole("radio", { name: /^Simples/ }).check();
  await page.getByLabel("Área atingida").fill("10");
  await page.getByLabel("Vegetação que havia (fitofisionomia)").selectOption({ label: "Cerrado denso, típico e ralo" });
  await irAoPasso(page, "Como recuperar");
  await grupo(page, "Técnica indicada pelo diagnóstico").getByRole("checkbox", { name: /^Condução da regeneração natural/ }).check();
  const custo = grupo(page, "Custo da recuperação por hectare");
  conferir("triagem: custo da condução vem da tabela (1.907,65, Portaria corrigida pelo IPCA)", await aguardarValor(custo.getByLabel("Valor", { exact: true }), "1907,65"));
  conferir("simples: padrão marcado, sem campo de fonte (a fonte aparece em letra pequena)", (await custo.getByLabel("Fonte do valor").count()) === 0 && /Padrão das notas/.test(await custo.innerText()));
  conferir("triagem: mostra tabela e versão", /custos-portaria-118-ipca, versão 2026\.12-ipca-2026-11/.test(await custo.innerText()));
  await custo.getByLabel("Valor", { exact: true }).fill("2000");
  conferir("simples: trocar o padrão abre o campo de fonte", (await custo.getByLabel("Fonte do valor").count()) === 1);
  await custo.getByLabel("Fonte do valor").fill("Orçamento do caso (teste)");
  await irAoPasso(page, "Clima e carbono");
  conferir("triagem: estoque de 39,92 tC/ha", await aguardarValor(grupo(page, "Estoque de carbono").getByLabel("Valor", { exact: true }), "39,92"));
  conferir("simples: sem data do evento, a tela pede a data para buscar o câmbio do dia", /Informe a data do evento \(tE\) para a calculadora buscar o câmbio do dia/.test(await page.locator("section.grupo", { has: page.getByRole("heading", { name: "Câmbio, correção e juros" }) }).innerText()));
  conferir("simples: data-base e 'atualizado até' visíveis", /Séries atualizadas até: PTAX 11\/12\/2026; IPCA nov\/2026/.test(await page.locator("section.grupo", { has: page.getByRole("heading", { name: "Câmbio, correção e juros" }) }).innerText()));
  await axe(page, "triagem, clima");

  console.log("11. Módulo de incêndio (NT 027/2026)");
  await page.getByRole("link", { name: "Meus casos" }).click();
  await page.getByRole("button", { name: /Incêndio em 10 ha de cerrado/ }).click();
  // 1.5.7: o incêndio abre nas três etapas (Enquadrar, Dados do caso, Proposta); o cálculo detalhado fica em "Ver o cálculo e ajustar".
  await page.getByRole("heading", { level: 1, name: "Qual a faixa do caso?" }).waitFor();
  await axe(page, "incêndio, enquadrar");
  await irAoPasso(page, "Dados do caso");
  await axe(page, "incêndio, dados do caso");
  await irAoPasso(page, "Proposta");
  conferir("incêndio: o exemplo abre com a proposta liberada", (await page.locator("[data-proposta='bloqueada'], .peca-bloqueada").count()) === 0 && (await page.locator(".reuniao").count()) > 0);
  await axe(page, "incêndio, proposta");
  await irAoPasso(page, "Quanto se perdeu");
  conferir("incêndio: 9,0 ha-ano de perda interina", (await page.locator("#conteudo").innerText()).includes("9,0 ha-ano"));
  await axe(page, "incêndio, estratos");
  await irAoPasso(page, "Clima");
  const textoFogo = await page.locator("#conteudo").innerText();
  conferir("incêndio: 235,5 tCO₂, 249,6 tCO₂e e R$ 6.865", textoFogo.includes("235,5 tCO₂") && textoFogo.includes("249,6 tCO₂e") && textoFogo.includes("R$ 6.865"), "");
  conferir("incêndio: nenhuma caixa para creditar a rebrota espontânea", (await page.getByRole("checkbox", { name: /rebrota/i }).count()) === 0);
  await axe(page, "incêndio, clima");
  await irAoPasso(page, "Recuperar e compensar");
  const textoCompI = await page.locator("#conteudo").innerText();
  conferir("incêndio: 0,3877 ha × R$ 1.898,15/ha (Portaria Ibama nº 118/2022 corrigida pelo IPCA) = R$ 736", textoCompI.includes("0,39 ha") && textoCompI.includes("R$ 736"), "");
  conferir("incêndio: rótulo da Portaria Ibama nº 118/2022 na tela", textoCompI.includes("Portaria Ibama nº 118/2022, corrigida pelo IPCA"));
  await irAoPasso(page, "Resultado");
  await page.locator("[data-cenario]").first().waitFor();
  const textoResI = await page.locator("#conteudo").innerText();
  conferir("incêndio: com o nexo hipotético do exemplo, a memória não é preliminar", !textoResI.includes("Memória preliminar"));
  conferir("incêndio: custos de combate pendentes de prova, nunca R$ 0", (await page.locator('[data-parcela="combate"]').getAttribute("data-estado")) === "pendente_prova");
  conferir("incêndio: faixa 1 e Promotoria local", (await page.locator(".rito").getAttribute("data-faixa")) === "1" && (await page.locator('.atribuicao [data-orgao="local"]').count()) === 1);
  await page.getByRole("tab", { name: "Proposta de compromisso" }).click();
  conferir("incêndio: proposta de compromisso com a obrigação de recuperar", /Recuperar 10,00 ha/.test(await page.locator(".papel").innerText()));
  await page.getByRole("tab", { name: "Memória de cálculo" }).click();
  const pdfFogo = await baixar(page, "Memória de cálculo em PDF");
  conferir("incêndio: PDF da memória gerado", readFileSync(pdfFogo).subarray(0, 5).toString() === "%PDF-");
  try {
    const t = execFileSync("pdftotext", ["-layout", pdfFogo, "-"], { encoding: "utf8" });
    conferir("incêndio: PDF traz a fórmula da perda e os critérios do rito", t.includes("PI = A × d × tₑ") || (t.includes("PI = A") && t.includes("Critérios do rito")));
  } catch {
    console.log("  (pdftotext indisponível: conteúdo do PDF NÃO EXECUTADO)");
  }
  await axe(page, "incêndio, resultado");
  await page.screenshot({ path: join(saida, "07-incendio-resultado.png"), fullPage: true });

  console.log("11b. Módulo de mineração (NT 028/2026)");
  await page.getByRole("link", { name: "Meus casos" }).click();
  await page.getByRole("button", { name: /Cascalheira de 2 ha em cerrado/ }).click();
  await page.getByRole("heading", { level: 1, name: "Qual a faixa do caso?" }).waitFor();
  await axe(page, "mineração, enquadrar");
  await irAoPasso(page, "Dados do caso");
  await axe(page, "mineração, dados do caso");
  await irAoPasso(page, "Proposta");
  conferir("mineração: Para a reunião mostra o custo estimado da execução", /Custo estimado da execução/.test(await page.locator("#conteudo").innerText()));
  await axe(page, "mineração, proposta");
  await irAoPasso(page, "Quanto se perdeu");
  const textoMin = await page.locator("#conteudo").innerText();
  conferir("mineração: 4,0 + 26,0 = 30,0 ha-ano", textoMin.includes("4,0 ha-ano") && textoMin.includes("26,0 ha-ano") && textoMin.includes("30,0 ha-ano"));
  await irAoPasso(page, "Recuperar e compensar");
  const textoMinC = await page.locator("#conteudo").innerText();
  conferir("mineração: 1,46 ha de compensação e plano de R$ 60.000", textoMinC.includes("1,46 ha") && textoMinC.includes("R$ 60.000"));
  await irAoPasso(page, "Clima");
  const textoMinClima = await page.locator("#conteudo").innerText();
  conferir("mineração: 293,6 tCO₂ e R$ 8.074", textoMinClima.includes("293,6 tCO₂") && textoMinClima.includes("R$ 8.074"));
  await axe(page, "mineração, clima");
  await irAoPasso(page, "Água e contaminação");
  await page.getByRole("group", { name: "Há indício de mercúrio, cianeto ou outro produto tóxico?" }).getByRole("radio", { name: "Sim" }).check();
  await irAoPasso(page, "Rito e atribuição");
  conferir("mineração: indício de tóxico leva à faixa 3", (await page.locator(".rito").getAttribute("data-faixa")) === "3");
  await axe(page, "mineração, rito");
  await irAoPasso(page, "Resultado");
  conferir("mineração: contaminação exige perícia", (await page.locator('[data-parcela="contaminacao"]').getAttribute("data-estado")) === "exige_pericia");
  await page.getByRole("tab", { name: "Comunicação à ANM e ao MPF" }).click();
  conferir("mineração: minuta de comunicação à ANM e ao MPF", (await page.locator(".papel").innerText()).includes("Minuta gerada pela calculadora"));
  const docxMin = await baixar(page, "Comunicação à ANM e ao MPF em Word");
  const xmlMin = lerDoZip(readFileSync(docxMin), "word/document.xml");
  conferir("DOCX no padrão das notas: Times New Roman, justificado, recuo de 1,25 cm", xmlMin.includes('w:ascii="Times New Roman"') && xmlMin.includes('<w:jc w:val="both"/>') && xmlMin.includes('w:firstLine="709"'));
  await axe(page, "mineração, resultado");
  await page.screenshot({ path: join(saida, "08-mineracao-resultado.png"), fullPage: true });

  console.log("12. Teclado");
  await page.goto(BASE);
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.keyboard.press("Tab");
  conferir("primeiro Tab leva ao atalho para o conteúdo", (await page.evaluate(() => document.activeElement?.textContent?.trim())) === "Ir para o conteúdo");
  await page.locator('.modulo-abrir[data-modulo="desmatamento"]').focus();
  await page.keyboard.press("Enter");
  await page.getByRole("heading", { level: 1, name: /^Qual a faixa do caso/ }).waitFor();
  await page.waitForTimeout(100);
  conferir("ao trocar de passo, o foco vai para o título", (await page.evaluate(() => document.activeElement?.tagName)) === "H1");
  await irAoPasso(page, "Onde e quanto");
  await page.getByRole("radio", { name: /^Simples/ }).focus();
  await page.keyboard.press("ArrowDown");
  conferir("opções mudam pelas setas", await page.getByRole("radio", { name: /^Completo/ }).isChecked());
  await page.getByRole("link", { name: /^Avançar/ }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("heading", { level: 1, name: "Desde quando?" }).waitFor();
  conferir("avançar de passo só com o teclado", true);

  console.log("13. Sem internet");
  await page.goto(BASE);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.waitForTimeout(1500);
  await contexto.setOffline(true);
  await page.reload();
  await page.getByRole("heading", { level: 1 }).waitFor();
  conferir("abre sem internet", (await page.locator(".modulo-abrir").count()) === 3);
  await page.getByRole("button", { name: /Supressão de 10 ha de cerrado/ }).click();
  await irAoPasso(page, "Resultado");
  await page.locator("[data-cenario]").first().waitFor();
  cen = await lerCenarios(page);
  conferir("calcula sem internet", cen.clima_dinheiro?.esforco === "R$ 77.870");
  const pdfOff = await baixar(page, "Memória de cálculo em PDF");
  conferir("gera PDF sem internet", readFileSync(pdfOff).subarray(0, 5).toString() === "%PDF-");
  const docxOff = await baixar(page, "Memória de cálculo em Word");
  conferir("gera DOCX sem internet", existsSync(docxOff));
  await contexto.setOffline(false);

  const manifesto = await (await fetch(`${BASE}manifest.webmanifest`)).json();
  conferir("manifesto instalável (nome, ícones 192 e 512, tela cheia)", manifesto.display === "standalone" && manifesto.icons.some((i) => i.sizes === "192x192") && manifesto.icons.some((i) => i.sizes === "512x512") && manifesto.lang === "pt-BR");

  console.log("14. Celular (390 px)");
  const celular = await navegador.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "pt-BR" });
  const m = await celular.newPage();
  await m.goto(BASE);
  await m.getByRole("heading", { level: 1 }).waitFor();
  await semRolagemLateral(m, "início no celular");
  await m.getByRole("button", { name: /O mesmo caso, com revisão no marco/ }).click();
  await m.getByRole("heading", { level: 1, name: /^Qual a faixa do caso/ }).waitFor();
  await semRolagemLateral(m, "passo 1 no celular");
  for (const passo of ["Quanto se perdeu", "Restauração adicional", "Clima e carbono", "Faixa e atribuição", "Acompanhar os marcos", "Resultado"]) {
    await irAoPasso(m, passo);
    await m.waitForTimeout(150);
    await semRolagemLateral(m, `${passo} no celular`);
  }
  await axe(m, "resultado no celular");
  const alvos = await m.evaluate(() =>
    [...document.querySelectorAll("a.botao, button.botao, .passo-link, .aba")].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height < 43.5;
    }).length,
  );
  conferir("botões e passos com pelo menos 44 px de altura no celular", alvos === 0, `${alvos} abaixo`);
  await m.screenshot({ path: join(saida, "05-celular-resultado.png"), fullPage: true });
  await irAoPasso(m, "Quanto se perdeu");
  await m.screenshot({ path: join(saida, "06-celular-perda.png"), fullPage: true });
  await celular.close();

  console.log("15. Privacidade e erros");
  conferir("nenhum pedido a endereço externo", externos.length === 0, externos.slice(0, 3).join(", "));
  conferir("nenhum erro no console do navegador", errosConsole.length === 0, errosConsole.slice(0, 3).join(" | "));
} catch (erro) {
  falhas += 1;
  console.error("ERRO NA EXECUÇÃO:", erro);
} finally {
  await navegador?.close();
  servidor.kill();
}

const aprovados = resultados.filter((r) => r.ok).length;
console.log(`\nNAVEGADOR AUTOMATIZADO: ${aprovados} de ${resultados.length} conferências aprovadas; ${falhas} falha(s).`);
writeFileSync(join(saida, "relatorio.json"), JSON.stringify({ aprovados, total: resultados.length, falhas, resultados }, null, 2));
process.exit(falhas === 0 ? 0 : 1);
