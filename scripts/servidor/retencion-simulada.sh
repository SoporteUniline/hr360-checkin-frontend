# shellcheck shell=sh
# (16/12/2026, INC-013 · descargas cortadas) Retención SIMULADA de versiones en el servidor. SOLO IMPRIME: no borra,
# no mueve, no etiqueta. Muestra prod y dev POR SEPARADO y qué se propondría quitar.
#
# Se ejecuta con appleboy/ssh-action (`script_path`): sh POSIX, sin shebang efectivo. Variables (vía `envs`):
#   COMPONENTE  frontend | backend   (releases «<COMPONENTE>-<entorno>-<sha>», imágenes «adamia-<COMPONENTE>-<entorno>»)
#   CONSERVAR   cuántas versiones sanas recientes se conservan además de las protegidas (3)
#   BASE        $HOME/adamia
#
# Protegidas (nunca se proponen): la ACTIVA (revisión de la imagen del contenedor adamia_<componente>_<entorno>), la de
# ROLLBACK (revisión de la imagen etiquetada «rollback-<sha activo>»), las CONSERVAR más recientes SANAS (con la marca
# «.verificada» que deja el health check; si ninguna la tiene se toman las más recientes y se avisa) y toda imagen que
# use un contenedor. Se rechazan nombres inesperados y enlaces simbólicos. Los volúmenes no se tocan ni se listan.

set -u
set -f # sin comodines: las rutas que vienen de find nunca se expanden
COMPONENTE=${COMPONENTE:-frontend}
CONSERVAR=${CONSERVAR:-3}
BASE=${BASE:-$HOME/adamia}
RELEASES="$BASE/releases"

case "$COMPONENTE" in frontend|backend) ;; *) echo "::error::COMPONENTE inesperado: $COMPONENTE"; exit 1 ;; esac
case "$CONSERVAR" in ''|*[!0-9]*) echo "::error::CONSERVAR no numérico: $CONSERVAR"; exit 1 ;; esac

echo "════ RETENCIÓN SIMULADA · $COMPONENTE · $(date -u '+%Y-%m-%d %H:%M UTC') ════"
echo "SIMULACIÓN: este paso NO borra nada. Lo marcado «se quitaría» es solo una propuesta para revisión de Luis."

es_sha() { printf '%s' "$1" | grep -Eq '^[0-9a-f]{40}$'; }

# Revisión (label org.opencontainers.image.revision) de una imagen o contenedor; vacío si no hay.
revision_de() {
  docker inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$1" 2>/dev/null | grep -E '^[0-9a-f]{40}$' || true
}

# IDs de imagen que usa algún contenedor (en marcha o detenido): nunca se proponen.
imagenes_en_uso=$(docker ps -aq 2>/dev/null | while read -r c; do docker inspect --format '{{.Image}}' "$c" 2>/dev/null; done | sort -u)

if [ -L "$RELEASES" ]; then
  echo "::error::$RELEASES es un enlace simbólico: se rechaza la simulación de carpetas."
  RELEASES=""
elif [ ! -d "$RELEASES" ]; then
  echo "(sin carpeta $RELEASES)"
  RELEASES=""
fi

for ENTORNO in prod dev; do
  contenedor="adamia_${COMPONENTE}_${ENTORNO}"
  repo="adamia-${COMPONENTE}-${ENTORNO}"
  activa=$(revision_de "$contenedor")
  rollback=""
  [ -n "$activa" ] && rollback=$(revision_de "$repo:rollback-$activa")
  echo ""
  echo "──────── $COMPONENTE $ENTORNO ────────"
  echo "Activa   : ${activa:-(no determinada: contenedor $contenedor sin label de revisión)}"
  echo "Rollback : ${rollback:-(no determinada: falta $repo:rollback-<activa>)}"

  # ── Carpetas de releases ──
  protegidas=" $activa $rollback "
  candidatas=""
  total_kb=0
  if [ -n "$RELEASES" ]; then
    # Más recientes primero. find no sigue enlaces simbólicos (-P); cada entrada se valida abajo.
    entradas=$(find -P "$RELEASES" -mindepth 1 -maxdepth 1 -name "$COMPONENTE-$ENTORNO-*" -printf '%T@ %p\n' 2>/dev/null \
      | sort -rn | cut -d' ' -f2-)
    sanas=0
    hay_marcas=0
    for ruta in $entradas; do [ -f "$ruta/.verificada" ] && hay_marcas=1; done
    [ "$hay_marcas" -eq 1 ] || echo "⚠️  Ninguna versión tiene la marca .verificada (anteriores a INC-013): «sana» = más reciente."
    printf '%-11s %9s  %s\n' "ESTADO" "MB" "CARPETA"
    for ruta in $entradas; do
      nombre=$(basename "$ruta")
      sha=${nombre#"$COMPONENTE-$ENTORNO-"}
      if [ -L "$ruta" ]; then
        printf '%-11s %9s  %s  ← enlace simbólico\n' "RECHAZADA" "-" "$ruta"; continue
      fi
      if [ ! -d "$ruta" ] || ! es_sha "$sha"; then
        printf '%-11s %9s  %s  ← nombre o tipo inesperado\n' "RECHAZADA" "-" "$ruta"; continue
      fi
      kb=$(du -sk "$ruta" 2>/dev/null | awk '{print $1}')
      mb=$(( ${kb:-0} / 1024 ))
      case "$protegidas" in
        *" $sha "*)
          if [ "$sha" = "$activa" ]; then motivo="activa"; else motivo="rollback"; fi
          printf '%-11s %9s  %s  (%s)\n' "PROTEGIDA" "$mb" "$ruta" "$motivo"; continue ;;
      esac
      es_sana=0
      if [ "$hay_marcas" -eq 1 ]; then [ -f "$ruta/.verificada" ] && es_sana=1; else es_sana=1; fi
      if [ "$es_sana" -eq 1 ] && [ "$sanas" -lt "$CONSERVAR" ]; then
        sanas=$(( sanas + 1 ))
        printf '%-11s %9s  %s  (sana reciente %s/%s)\n' "CONSERVAR" "$mb" "$ruta" "$sanas" "$CONSERVAR"
        protegidas="$protegidas$sha "
        continue
      fi
      printf '%-11s %9s  %s\n' "SE QUITARÍA" "$mb" "$ruta"
      candidatas="$candidatas $sha"
      total_kb=$(( total_kb + ${kb:-0} ))
    done
    [ -n "$entradas" ] || echo "(sin carpetas $COMPONENTE-$ENTORNO-*)"
  fi
  echo "Carpetas: se recuperarían ~$(( total_kb / 1024 )) MB (simulado)."

  # ── Imágenes por etiqueta ──
  echo "Imágenes $repo:"
  lista=$(docker image ls "$repo" --format '{{.Tag}} {{.ID}} {{.CreatedSince}}|{{.Size}}' 2>/dev/null || true)
  if [ -z "$lista" ]; then echo "  (ninguna)"; continue; fi
  printf '  %-11s %-14s %-10s %s\n' "ESTADO" "ID" "TAMAÑO" "ETIQUETA (creada)"
  echo "$lista" | while read -r etiqueta id resto; do
    creada=${resto%|*}; tam=${resto##*|}
    completo=$(docker image inspect --format '{{.Id}}' "$repo:$etiqueta" 2>/dev/null || echo "?")
    rev=$(revision_de "$repo:$etiqueta")
    estado="SE QUITARÍA"
    if printf '%s\n' "$imagenes_en_uso" | grep -qx "$completo"; then estado="EN USO"
    elif [ "$etiqueta" = "latest" ]; then estado="PROTEGIDA"
    elif [ -n "$activa" ] && [ "$etiqueta" = "rollback-$activa" ]; then estado="PROTEGIDA"
    elif [ -n "$rev" ]; then case "$protegidas" in *" $rev "*) estado="CONSERVAR" ;; esac
    fi
    case "$etiqueta" in latest|rollback-*) ;; *) es_sha "$etiqueta" || estado="REVISAR" ;; esac
    printf '  %-11s %-14s %-10s %s (%s)\n' "$estado" "$id" "$tam" "$repo:$etiqueta" "$creada"
  done
  echo "  Nota: quitar una etiqueta solo libera espacio si ninguna otra etiqueta ni contenedor usa ese mismo ID."
done

echo ""
echo "Imágenes sin etiqueta (dangling) — solo informativo:"
docker image ls --filter dangling=true --format '  {{.ID}} {{.Size}} ({{.CreatedSince}})' 2>/dev/null || true
echo "Volúmenes: no se listan ni se tocan."
echo "════ FIN DE LA SIMULACIÓN · no se borró nada ════"
