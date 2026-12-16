# shellcheck shell=sh
# (16/12/2026, INC-013 · descargas cortadas) Revisión de espacio ANTES de copiar o activar una versión. SOLO LEE.
#
# Se ejecuta en el servidor con appleboy/ssh-action (`script_path`), que manda el contenido como un solo script: por eso
# no hay shebang efectivo y está escrito en sh POSIX. Variables (vía `envs`):
#   ENTORNO            prod | dev                         (solo para los mensajes)
#   COMPONENTE         frontend | backend                 (solo para los mensajes)
#   PAQUETE_BYTES      tamaño del paquete a copiar (frontend-image.tar.gz). Si está vacío se usa el tamaño de la
#                      imagen del contenedor CONTENEDOR_REFERENCIA (p. ej. el backend, que compila en el servidor).
#   CONTENEDOR_REFERENCIA  contenedor cuya imagen sirve de referencia cuando no hay paquete.
#   PAQUETE_BYTES_RESPALDO tamaño a suponer (con aviso) si no hay paquete ni imagen de referencia; sin él, se frena.
#   FACTOR (3), RESERVA_MB (2048), INODOS_MAX (90), BASE ($HOME/adamia)
#
# Regla: en cada sistema de archivos que interviene (~/adamia, raíz de Docker y /tmp, donde scp deja el tar antes de
# extraerlo) el libre debe ser ≥ PAQUETE × FACTOR + RESERVA y el uso de inodos ≤ INODOS_MAX %. Si no, sale con 1 y
# NO se copia nada. No borra nada: liberar espacio es una decisión de Luis con la simulación de retención a la vista.

set -u
ENTORNO=${ENTORNO:-?}
COMPONENTE=${COMPONENTE:-frontend}
FACTOR=${FACTOR:-3}
RESERVA_MB=${RESERVA_MB:-2048}
INODOS_MAX=${INODOS_MAX:-90}
BASE=${BASE:-$HOME/adamia}
PAQUETE_BYTES=${PAQUETE_BYTES:-}
CONTENEDOR_REFERENCIA=${CONTENEDOR_REFERENCIA:-}
PAQUETE_BYTES_RESPALDO=${PAQUETE_BYTES_RESPALDO:-}

echo "── Espacio previo · $COMPONENTE $ENTORNO ──"

es_numero() { case "$1" in ''|*[!0-9]*) return 1 ;; *) return 0 ;; esac; }

if ! es_numero "$PAQUETE_BYTES" && [ -n "$CONTENEDOR_REFERENCIA" ]; then
  imagen=$(docker inspect --format '{{.Image}}' "$CONTENEDOR_REFERENCIA" 2>/dev/null || true)
  if [ -n "$imagen" ]; then
    PAQUETE_BYTES=$(docker image inspect --format '{{.Size}}' "$imagen" 2>/dev/null || true)
    echo "Referencia: imagen actual de $CONTENEDOR_REFERENCIA ($PAQUETE_BYTES bytes)"
  fi
fi
if ! es_numero "$PAQUETE_BYTES" && es_numero "$PAQUETE_BYTES_RESPALDO"; then
  echo "::warning::No se pudo medir la imagen de referencia ('${CONTENEDOR_REFERENCIA:-ninguna}'): se supone $PAQUETE_BYTES_RESPALDO bytes."
  PAQUETE_BYTES=$PAQUETE_BYTES_RESPALDO
fi
if ! es_numero "$PAQUETE_BYTES"; then
  echo "::error::No se conoce el tamaño del paquete (PAQUETE_BYTES='$PAQUETE_BYTES'). No se copia nada."
  exit 1
fi
for valor in "$FACTOR" "$RESERVA_MB" "$INODOS_MAX"; do
  es_numero "$valor" || { echo "::error::Parámetro no numérico: $valor"; exit 1; }
done

requerido_kb=$(( PAQUETE_BYTES * FACTOR / 1024 + RESERVA_MB * 1024 ))
echo "Paquete: $(( PAQUETE_BYTES / 1048576 )) MB · requerido libre por partición: $(( requerido_kb / 1024 )) MB" \
  "(paquete × $FACTOR + reserva $RESERVA_MB MB) · inodos máx. $INODOS_MAX %"

raiz_docker=$(docker info --format '{{.DockerRootDir}}' 2>/dev/null || true)
[ -n "$raiz_docker" ] || { echo "::warning::No se pudo leer la raíz de Docker (docker info); se revisa /var/lib/docker"; raiz_docker=/var/lib/docker; }

fallas=0
vistos=" "
for ruta in "$BASE" "$raiz_docker" /tmp; do
  [ -e "$ruta" ] || { echo "::warning::No existe $ruta"; continue; }
  linea=$(df -P -k "$ruta" 2>/dev/null | awk 'NR==2')
  [ -n "$linea" ] || { echo "::warning::df no pudo medir $ruta"; continue; }
  montaje=$(echo "$linea" | awk '{print $6}')
  case "$vistos" in *" $montaje "*) echo "  $ruta → mismo sistema de archivos que $montaje (ya medido)"; continue ;; esac
  vistos="$vistos$montaje "
  libre_kb=$(echo "$linea" | awk '{print $4}')
  uso=$(echo "$linea" | awk '{gsub("%","",$5); print $5}')
  inodos=$(df -P -i "$ruta" 2>/dev/null | awk 'NR==2{gsub("%","",$5); print $5}')
  echo "  $ruta → $montaje · libre $(( libre_kb / 1024 )) MB · uso ${uso}% · inodos ${inodos:-?}%"
  if es_numero "$uso" && [ "$uso" -ge 85 ]; then
    echo "::warning::$montaje al ${uso}% (umbral de alerta 85 %)"
  elif es_numero "$uso" && [ "$uso" -ge 75 ]; then
    echo "::warning::$montaje al ${uso}% (umbral de aviso 75 %)"
  fi
  if es_numero "$libre_kb" && [ "$libre_kb" -lt "$requerido_kb" ]; then
    echo "::error::ESPACIO INSUFICIENTE en $montaje ($ruta): libre $(( libre_kb / 1024 )) MB < requerido $(( requerido_kb / 1024 )) MB."
    fallas=$(( fallas + 1 ))
  fi
  # Algunos sistemas de archivos (btrfs, por ejemplo) no reportan inodos: «-» se ignora.
  if es_numero "${inodos:-x}" && [ "$inodos" -gt "$INODOS_MAX" ]; then
    echo "::error::INODOS AL ${inodos}% en $montaje ($ruta), arriba del máximo ${INODOS_MAX}%."
    fallas=$(( fallas + 1 ))
  fi
done

echo "── docker system df ──"
docker system df 2>&1 || echo "::warning::docker system df no respondió"

if [ "$fallas" -gt 0 ]; then
  echo "❌ No se copió ni activó nada: el servidor no tiene margen para este despliegue de $COMPONENTE $ENTORNO."
  echo "   Revisa el paso «Retención simulada» (qué se podría quitar, sin tocar activa ni rollback) y"
  echo "   docs/incidentes/INC-013-descargas-cortadas.md. Liberar espacio lo autoriza y lo hace Luis; este paso no borra nada."
  exit 1
fi
echo "✅ Hay margen para copiar y activar."
