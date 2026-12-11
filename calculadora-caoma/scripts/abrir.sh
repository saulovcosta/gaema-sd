#!/usr/bin/env bash
# Abre a Calculadora CAOMA neste computador: instala o que faltar, gera a versão web
# e a serve em http://127.0.0.1:4173/ (só nesta máquina). Encerrar: Ctrl+C.
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v node >/dev/null 2>&1; then
  echo "Falta o Node.js (versão 20 ou mais nova). Instale em https://nodejs.org e rode de novo."
  exit 1
fi

[ -d node_modules ] || npm install
npm run build
echo
echo "Calculadora CAOMA aberta em http://127.0.0.1:4173/  (Ctrl+C para encerrar)"
npm run preview
