#!/usr/bin/env bash
# Sube la web (con las entradas del blog) a la Raspberry: gonlabs.es
#   1. Guarda los cambios de gonie.es/blog en git (un commit local; no hace push).
#   2. Hace una copia de seguridad en la Raspberry.
#   3. Copia la web y comprueba que se ve.
# Necesita tu clave SSH para gonie@raspgon (solo la tienes tú).
set -e
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain -- gonie.es/blog)" ]; then
    git add -A gonie.es/blog
    git commit -q -m "Blog: actualizar entradas"
    echo "Cambios del blog guardados en git."
else
    echo "No hay cambios nuevos en el blog; se sube lo último guardado."
fi

ssh -o BatchMode=yes gonie@raspgon 'tar -czf ~/backup-web-$(date +%F-%H%M).tar.gz -C /var/www gonie.es && echo "Copia de seguridad: OK"'

git archive --format=tar HEAD gonie.es/index.html gonie.es/favicon.ico gonie.es/favicon.svg gonie.es/assets gonie.es/proyectos gonie.es/blog \
  | ssh -o BatchMode=yes gonie@raspgon 'set -e; T=$(mktemp -d); tar -xf - -C "$T" --strip-components=1; test -f "$T/index.html"; cd /var/www/gonie.es && find . -mindepth 1 -delete && cp -a "$T"/. . && rm -rf "$T" && chmod -R u=rwX,go=rX . && echo "Web copiada: OK"'

codigo=$(curl -s -o /dev/null -w "%{http_code}" "https://gonlabs.es/blog/entradas.json?nc=$RANDOM")
echo "gonlabs.es/blog responde: $codigo"
