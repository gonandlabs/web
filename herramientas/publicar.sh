#!/usr/bin/env bash
# Sube la web a la Raspberry (gonlabs.es).
#   1. Bloquea un momento la zona de desarrollador (que nadie cambie proyectos mientras).
#   2. Se trae a git lo publicado desde la zona de desarrollador:
#        - las entradas del blog (en la Raspberry mandan ellas);
#        - los proyectos y fotos cambiados en la web, que se mezclan (git merge) con
#          lo que hayas cambiado en el PC. Si los dos habéis tocado lo mismo, para y avisa.
#   3. Hace una copia de seguridad en la Raspberry.
#   4. Copia la web (lo último guardado en git) sin tocar el blog de la Raspberry,
#      y comprueba que se ve.
# Necesita tu clave SSH para gonie@raspgon (solo la tienes tú). No hace push a GitHub.
set -e
cd "$(dirname "$0")/.."
PI="ssh -o BatchMode=yes gonie@raspgon"

if [ -n "$(git status --porcelain)" ]; then
    echo "Tienes cambios sin guardar en git. Haz commit antes de publicar:"
    git status --short
    exit 1
fi

$PI 'mkdir -p ~/gtl-dev && touch ~/gtl-dev/publicando'
trap '$PI "rm -f ~/gtl-dev/publicando"' EXIT

echo "== Trayendo las entradas del blog de la web =="
$PI 'cd /var/www/gonie.es && tar -cf - blog/entradas.json blog/img' | tar -xf - -C gonie.es
git add -A gonie.es/blog
if ! git diff --cached --quiet -- gonie.es/blog; then
    git commit -q -m "Blog: copia de las entradas publicadas en la web"
    echo "Entradas nuevas guardadas en git."
else
    echo "El blog ya estaba al día."
fi

echo "== Trayendo los proyectos cambiados en la web =="
LISTA=$($PI 'sort -u ~/gtl-dev/cambios.txt 2>/dev/null' || true)
if [ -n "$LISTA" ]; then
    BASE=$($PI 'cat ~/gtl-dev/desplegado 2>/dev/null' || true)
    git cat-file -e "${BASE:-x}^{commit}" 2>/dev/null || BASE=HEAD
    WT=$(mktemp -d)
    git worktree add -q --detach "$WT" "$BASE"
    # shellcheck disable=SC2086
    $PI "cd /var/www/gonie.es && tar -cf - --ignore-failed-read $(echo $LISTA)" | tar -xf - -C "$WT/gonie.es"
    git -C "$WT" add -A gonie.es
    if git -C "$WT" diff --cached --quiet; then
        echo "Nada nuevo."
        git worktree remove --force "$WT"
    else
        git -C "$WT" commit -q -m "Cambios hechos desde la zona de desarrollador"
        C=$(git -C "$WT" rev-parse HEAD)
        git worktree remove --force "$WT"
        if ! git merge -q --no-edit -m "Mezcla los cambios hechos desde la zona de desarrollador" "$C"; then
            git merge --abort
            echo
            echo "CONFLICTO: has cambiado en el PC lo mismo que en la web. No he publicado nada."
            echo "Los cambios de la web están en el commit $C."
            echo "Mézclalos a mano (git merge $C), resuelve el conflicto, haz commit y vuelve a publicar."
            exit 1
        fi
        echo "Cambios de la web guardados en git:"
        echo "$LISTA" | sed 's/^/  /'
    fi
else
    echo "No hay cambios de proyectos hechos en la web."
fi

echo "== Copia de seguridad =="
$PI 'tar -czf ~/backup-web-$(date +%F-%H%M).tar.gz -C /var/www gonie.es && echo "Copia de seguridad: OK"'

echo "== Subiendo la web =="
git archive --format=tar HEAD gonie.es/index.html gonie.es/escritorio.html gonie.es/curriculum.html gonie.es/favicon.ico gonie.es/favicon.svg gonie.es/assets gonie.es/proyectos gonie.es/blog gonie.es/dev gonie.es/apps \
  | $PI 'set -e; T=$(mktemp -d); K=$(mktemp -d); tar -xf - -C "$T" --strip-components=1; test -f "$T/index.html"; test -f "$T/escritorio.html"; test -f "$T/curriculum.html"; cd /var/www/gonie.es; if [ -f blog/entradas.json ]; then cp -a blog/entradas.json "$K/"; fi; if [ -d blog/img ]; then cp -a blog/img "$K/"; fi; find . -mindepth 1 -delete; cp -a "$T"/. .; if [ -f "$K/entradas.json" ]; then cp -a "$K/entradas.json" blog/; fi; if [ -d "$K/img" ]; then mkdir -p blog/img; cp -a "$K/img/." blog/img/; fi; rm -rf "$T" "$K"; chmod -R u=rwX,go=rX .; echo "Web copiada: OK"'

# Lo que hay ahora en la web es este commit: los próximos cambios de la web se mezclan desde aquí
$PI "echo $(git rev-parse HEAD) > ~/gtl-dev/desplegado && : > ~/gtl-dev/cambios.txt"

codigo=$(curl -s -o /dev/null -w "%{http_code}" "https://gonlabs.es/blog/entradas.json?nc=$RANDOM")
echo "gonlabs.es/blog responde: $codigo"
