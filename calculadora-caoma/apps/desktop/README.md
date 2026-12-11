# Aplicativo de computador (Tauri)

Esta pasta é só o invólucro: ela empacota os arquivos de `apps/web/dist` num programa para Windows, macOS ou Linux. **Não há regra de cálculo aqui.** Toda conta continua em `packages/core`.

## Estado

- Criação do projeto (`npm run criar`: `tauri init`, ajuste do identificador e geração dos ícones): executada numa cópia de teste, com Tauri CLI 2.13.
- Compilação e uso do programa: **NÃO EXECUTADO** (exige Rust e as bibliotecas de sistema do Tauri).

## O que é preciso ter na máquina

- Node.js 20 ou mais novo.
- Rust (instalador `rustup`).
- Windows: "Microsoft C++ Build Tools" e WebView2 (já vem no Windows 11).
- macOS: Xcode Command Line Tools.
- Linux: pacotes `webkit2gtk` e correlatos indicados na documentação do Tauri.

O programa é gerado para o sistema em que o comando roda: para ter o instalador do Windows, gere no Windows.

## Passo a passo

1. Na raiz do projeto:

```bash
npm install
```

```bash
npm run build
```

2. Nesta pasta, instalar a ferramenta e criar o projeto (só na primeira vez). O comando cria `src-tauri/`, ajusta nome, identificador e janela, e gera os ícones a partir de `apps/web/public/icone-512.png`:

```bash
cd apps/desktop
```

```bash
npm install
```

```bash
npm run criar
```

3. Testar em janela, com recarga automática:

```bash
npm run dev
```

4. Gerar o instalador:

```bash
npm run gerar
```

O instalador sai em `src-tauri/target/release/bundle/` (`.msi` ou `.exe` no Windows, `.dmg` no macOS, `.deb` ou `.AppImage` no Linux).

## Antes de distribuir

- Trocar o identificador provisório `app.calculadoracaoma.danoambiental` (em `ajustar.mjs`) pelo que a instituição definir.
- Trocar o ícone provisório pelo institucional e rodar `npm run icones`.
- Assinar o instalador com o certificado da instituição. O certificado não vai para o repositório.

## Observações

- `src-tauri/` é criado pelo script; as pastas `src-tauri/target/` e `src-tauri/gen/` ficam fora do git. Depois de criado, `src-tauri/` pode ser versionado.
- Os casos ficam guardados no perfil local do programa (IndexedDB da WebView).
- **Pendência conhecida, NÃO EXECUTADO:** o salvamento dos arquivos exportados (PDF, DOCX e JSON) de dentro do programa empacotado não foi testado. A interface baixa os arquivos como um navegador faz; se a WebView do sistema não oferecer o salvamento, será preciso acrescentar ao invólucro os plugins de diálogo e de arquivos do Tauri. Isso não muda nenhuma regra de cálculo.
- O service worker só é usado no navegador. No programa empacotado, os arquivos já vão no pacote e funcionam sem internet.
