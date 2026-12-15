#!/usr/bin/env bash
# Arma la página: genera los HTML desde build/*.py, copia assets/, minifica y revisa el JavaScript.
# Uso: bash build.sh   (necesita python3 con rcssmin y rjsmin, y node)
# Después: git add -A && git commit -m "qué cambió" && git push  → Cloudflare publica solo en 1 a 2 minutos.
set -euo pipefail
cd "$(dirname "$0")"
LM_OUT="$PWD/site" LM_V="${LM_V:-$(date +%y%m%d%H%M)}" python3 build/build.py >/dev/null
rm -rf site/assets && cp -r assets site/assets
python3 build/minify.py site
for f in site/assets/js/*.js; do node --check "$f"; done
echo "Listo: site/ actualizado. Revisa con: cd site && python3 -m http.server 8000"
