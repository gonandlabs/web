#!/usr/bin/env bash
# Instala la zona de desarrollador en la Raspberry. Ejecútalo EN la Raspberry:
#     bash ~/gtl-dev/instalar.sh
# Pide tu contraseña de sudo (para el servicio y nginx) y luego la nueva
# contraseña de la zona de desarrollador.
set -e
cd "$(dirname "$0")"

SITIO=/etc/nginx/sites-available/gonie.es

echo "== 1/4 Servicio gtl-dev =="
sudo cp gtl-dev.service /etc/systemd/system/gtl-dev.service
sudo systemctl daemon-reload

echo "== 2/4 nginx =="
if sudo grep -q "location /dev/api/" "$SITIO"; then
    echo "nginx ya estaba configurado."
else
    sudo cp "$SITIO" "$SITIO.antes-zona-dev"
    # Mete el bloque justo antes de la última llave del server
    sudo python3 - "$SITIO" nginx-zona-dev.conf <<'PY'
import sys
sitio, bloque = sys.argv[1], open(sys.argv[2]).read()
texto = open(sitio).read()
i = texto.rstrip().rfind("}")
open(sitio, "w").write(texto[:i] + "\n" + bloque + "}\n")
PY
fi
# Registro de páginas vistas para la pestaña «Visitas» (bloque http, en conf.d)
VISITAS=/etc/nginx/conf.d/gtl-visitas.conf
sudo cp nginx-visitas.conf "$VISITAS"
if ! sudo nginx -t; then
    echo "La configuración de nginx tiene un error: dejo la de antes."
    sudo rm -f "$VISITAS"
    [ -f "$SITIO.antes-zona-dev" ] && sudo cp "$SITIO.antes-zona-dev" "$SITIO"
    exit 1
fi
sudo systemctl reload nginx

echo "== 3/4 Contraseña de la zona de desarrollador =="
if [ -f config.json ]; then
    read -r -p "Ya hay contraseña. ¿Cambiarla? (s/N) " r
    [ "$r" = "s" ] && python3 servidor.py --cambiar-clave
else
    python3 servidor.py --cambiar-clave
fi

echo "== 4/4 Arrancar =="
sudo systemctl enable --now gtl-dev
sudo systemctl restart gtl-dev
sleep 1
systemctl is-active gtl-dev && echo "Listo: entra en https://gonlabs.es/dev/"
