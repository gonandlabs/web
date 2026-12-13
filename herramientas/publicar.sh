#!/usr/bin/env bash
# Sube la web a la Raspberry (gonlabs.es).
#   1. Se trae a git las entradas del blog publicadas desde la zona de desarrollador
#      (en la Raspberry mandan ellas: se guardan como un commit local).
#   2. Hace una copia de seguridad en la Raspberry.
#   3. Copia la web (lo último guardado en git) SIN tocar las entradas ni las
#      imágenes del blog que hay en la Raspberry, y comprueba que se ve.
# Necesita tu clave SSH para gonie@raspgon (solo la tienes tú). No hace push a GitHub.
set -e
cd "$(dirname "$0")/.."

echo "== Trayendo las entradas del blog de la web =="
ssh -o BatchMode=yes gonie@raspgon 'cd /var/www/gonie.es && tar -cf - blog/entradas.json blog/img' | tar -xf - -C gonie.es
if [ -n "$(git status --porcelain -- gonie.es/blog)" ]; then
    git add -A gonie.es/blog
    git commit -q -m "Blog: copia de las entradas publicadas en la web"
    echo "Entradas nuevas guardadas en git."
else
    echo "El blog ya estaba al día."
fi

echo "== Copia de seguridad =="
ssh -o BatchMode=yes gonie@raspgon 'tar -czf ~/backup-web-$(date +%F-%H%M).tar.gz -C /var/www gonie.es && echo "Copia de seguridad: OK"'

echo "== Subiendo la web =="
git archive --format=tar HEAD gonie.es/index.html gonie.es/favicon.ico gonie.es/favicon.svg gonie.es/assets gonie.es/proyectos gonie.es/blog gonie.es/dev \
  | ssh -o BatchMode=yes gonie@raspgon 'set -e; T=$(mktemp -d); K=$(mktemp -d); tar -xf - -C "$T" --strip-components=1; test -f "$T/index.html"; cd /var/www/gonie.es; if [ -f blog/entradas.json ]; then cp -a blog/entradas.json "$K/"; fi; if [ -d blog/img ]; then cp -a blog/img "$K/"; fi; find . -mindepth 1 -delete; cp -a "$T"/. .; if [ -f "$K/entradas.json" ]; then cp -a "$K/entradas.json" blog/; fi; if [ -d "$K/img" ]; then mkdir -p blog/img; cp -a "$K/img/." blog/img/; fi; rm -rf "$T" "$K"; chmod -R u=rwX,go=rX .; echo "Web copiada: OK"'

codigo=$(curl -s -o /dev/null -w "%{http_code}" "https://gonlabs.es/blog/entradas.json?nc=$RANDOM")
echo "gonlabs.es/blog responde: $codigo"
