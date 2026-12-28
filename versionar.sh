#!/bin/sh
# Rode antes de cada commit: muda o endereço dos arquivos alterados, para o navegador não usar cópia antiga.
set -e
h(){ sha256sum "$1" | cut -c1-8; }
sed -i -E "s#'app\.js(\?v=[0-9a-f]*)?'#'app.js?v=$(h app.js)'#" entrada.js
for f in fumaca.js entrada.js; do sed -i -E "s#src=\"$f(\?v=[0-9a-f]*)?\"#src=\"$f?v=$(h $f)\"#" index.html; done
