# Aplicativo de celular (Capacitor)

Esta pasta é só o invólucro: ela empacota os arquivos de `apps/web/dist` num aplicativo Android ou iPhone. **Não há regra de cálculo aqui.** Toda conta continua em `packages/core`.

## Estado

- Criação do projeto Android pelos scripts abaixo (`cap add android` e `cap sync`): executada numa cópia de teste, com Capacitor 8.3.8 e Node 22.
- Compilação, instalação e uso em aparelho: **NÃO EXECUTADO** (exige Android Studio ou Xcode).
- Projeto iPhone: **NÃO EXECUTADO** (exige um Mac).

## O que é preciso ter na máquina

- Node.js 22 ou mais novo.
- Android: Android Studio (traz o SDK e o Java).
- iPhone: um Mac com Xcode e CocoaPods.

## Passo a passo: Android

1. Na raiz do projeto, instalar e gerar a versão web:

```bash
npm install
```

```bash
npm run build
```

2. Nesta pasta, instalar o Capacitor e criar o projeto Android (só na primeira vez):

```bash
cd apps/mobile
```

```bash
npm install
```

```bash
npm run android:criar
```

3. Copiar a versão web para dentro do projeto (repetir a cada mudança):

```bash
npm run sincronizar
```

4. Abrir no Android Studio e usar "Run" para testar no aparelho, ou "Build > Generate Signed App Bundle / APK" para gerar o arquivo de instalação:

```bash
npm run android:abrir
```

Para um APK de teste direto pelo terminal:

```bash
npm run android:apk
```

O arquivo sai em `android/app/build/outputs/apk/debug/`.

## Passo a passo: iPhone

```bash
npm run ios:criar
```

```bash
npm run sincronizar
```

```bash
npm run ios:abrir
```

No Xcode, escolher o aparelho e usar "Run"; para distribuir, "Product > Archive".

## Antes de distribuir

- Trocar o identificador provisório `app.calculadoracaoma.danoambiental` (em `capacitor.config.json`) pelo identificador que a instituição definir. Depois de publicado, ele não muda.
- Definir o ícone e a tela de abertura institucionais (o pacote `@capacitor/assets` gera os tamanhos a partir de uma imagem).
- Assinar o aplicativo com a chave da instituição. A chave não vai para o repositório.

## Observações

- As pastas `android/` e `ios/` são geradas e ficam fora do git.
- Dentro do aplicativo, os casos continuam guardados só no aparelho (IndexedDB da WebView). Desinstalar o aplicativo apaga os casos: exporte o JSON antes.
- **Pendência conhecida, NÃO EXECUTADO:** o salvamento dos arquivos exportados (PDF, DOCX e JSON) de dentro do aplicativo empacotado não foi testado. A interface baixa os arquivos como um navegador faz, e a WebView do celular costuma exigir os plugins de arquivos e de compartilhamento do Capacitor para isso. Acrescentá-los ao invólucro não muda nenhuma regra de cálculo.
- O service worker só é usado no navegador. No aplicativo empacotado, os arquivos já vão no pacote e funcionam sem internet.
