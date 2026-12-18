#!/usr/bin/env bash
# Solo se eliminan releases cuyo health check fue registrado por este flujo.
set -euo pipefail
entorno=${1:?Falta entorno}
sha=${2:?Falta SHA}
mode=${3:---ejecutar}
case "$entorno" in dev|prod) ;; *) exit 1 ;; esac
case "$mode" in --simular|--ejecutar|--mantener) ;; *) exit 2 ;; esac
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || exit 1
if [[ "$mode" == --simular ]]; then
  if [[ -f "$HOME/adamia/.frontend-maintenance.lock" && ! -L "$HOME/adamia/.frontend-maintenance.lock" ]]; then
    exec 9<"$HOME/adamia/.frontend-maintenance.lock"
    flock -sn 9 || { echo "Hay una operacion de mantenimiento en curso." >&2; exit 1; }
  else
    echo "Aviso: sin archivo de bloqueo existente; simulacion sin bloqueo."
  fi
else
  exec 9>"$HOME/adamia/.frontend-maintenance.lock"
  flock -x 9
fi
base="$HOME/adamia/releases"
release="$base/frontend-$entorno-$sha"
[[ -d "$release" && ! -L "$release" && -f "$release/frontend-image.tar.gz" ]] || exit 1

# No limpiar si no es posible identificar la imagen que atiende actualmente.
container="adamia_frontend_$entorno"
active=$(docker inspect --format='{{index .Config.Labels "org.opencontainers.image.revision"}}' "$container")
[[ "$active" == "$sha" ]] || { echo "La imagen activa no corresponde al despliegue; no se limpia."; exit 1; }
# Proteger tambien la revision elegida para rollback de dev.
rollback=""
if [[ "$entorno" == dev && -f "$HOME/adamia/.last-dev-commit" ]]; then
  rollback=$(cat "$HOME/adamia/.last-dev-commit")
fi
# (18/12/2026, INC-DISCO-001) En prod el rollback es la revisión de la imagen «rollback-<activa>».
if [[ "$entorno" == prod ]]; then
  rollback=$(docker inspect --format='{{index .Config.Labels "org.opencontainers.image.revision"}}' "adamia-frontend-prod:rollback-$active" 2>/dev/null || true)
  [[ "$rollback" =~ ^[0-9a-f]{40}$ ]] || rollback=""
fi
checkout_dir=frontend; [[ "$entorno" == dev ]] && checkout_dir=frontend-dev
checkout=$(git -C "$HOME/adamia/$checkout_dir" rev-parse --verify 'HEAD^{commit}')
# La marca solo se crea tras el health check externo exitoso.
if [[ "$mode" == --ejecutar ]]; then
  touch "$release/.deploy-success"
  rm -f -- "$release/.deploy-pending"
else
  echo "No se crean ni eliminan marcas de exito."
fi
if [[ "$mode" != --simular && ! -f "$HOME/adamia/.frontend-retention-enabled" ]]; then
  echo "Retencion desactivada: se conserva todo."
  exit 0
fi
# (18/12/2026, INC-DISCO-001) Versiones sanas recientes que se conservan además de la activa, el checkout y el rollback.
CONSERVAR=3
conservadas=" $active $checkout "
count=0
while IFS= read -r -d '' marker; do
  dir=${marker%/.deploy-success}
  name=${dir##*/}
  candidate=${name#frontend-$entorno-}
  [[ "$candidate" =~ ^[0-9a-f]{40}$ && -d "$dir" && ! -L "$dir" ]] || continue
  # La activa, el checkout y el rollback se conservan siempre y no cuentan entre las 3 recientes.
  protegida=0
  [[ "$candidate" == "$active" || "$candidate" == "$checkout" || "$candidate" == "$rollback"* && -n "$rollback" ]] && protegida=1
  (( protegida )) || count=$((count + 1))
  if (( protegida || count <= CONSERVAR )); then
    echo "Conservar: $name"
    conservadas="$conservadas$candidate "
  else
    if find "$dir" -mindepth 1 -maxdepth 1 ! -name frontend-image.tar.gz ! -name .deploy-success ! -name .deploy-pending ! -name .verificada -print -quit | grep -q .; then
      echo "Contenido inesperado; conservar: $name"
      continue
    fi
    if [[ -e "$dir/.verificada" || -L "$dir/.verificada" ]]; then
      [[ -f "$dir/.verificada" && ! -L "$dir/.verificada" ]] || { echo "Marca invalida; conservar: $name"; continue; }
    fi
    command -v fuser >/dev/null || { echo "Falta fuser; no se elimina $name" >&2; continue; }
    files=("$dir" "$dir/.deploy-success")
    [[ ! -e "$dir/frontend-image.tar.gz" ]] || files+=("$dir/frontend-image.tar.gz")
    [[ ! -e "$dir/.deploy-pending" ]] || files+=("$dir/.deploy-pending")
    [[ ! -e "$dir/.verificada" ]] || files+=("$dir/.verificada")
    set +e
    output=$(fuser "${files[@]}" 2>&1); result=$?
    set -e
    if (( result != 1 )) || [[ -n "$output" ]]; then echo "En uso o no verificable: $name"; continue; fi
    if [[ "$mode" == --simular ]]; then
      echo "SIMULACION: eliminaria release obsoleta: $name"
    else
      echo "Eliminar release obsoleta: $name"
      rm -rf --one-file-system -- "$dir"
    fi
  fi
done < <(find "$base" -mindepth 2 -maxdepth 2 -type f -path "$base/frontend-$entorno-*/.deploy-success" -printf '%T@ %p\0' | sort -zrn | cut -z -d ' ' -f2-)
echo "Las releases sin marca de health check se conservan."

# ── (18/12/2026, INC-DISCO-001) Imágenes de Docker ──
# Antes solo se borraban carpetas y cada versión dejaba su imagen (~920 MB): el disco se llenó con 57 imágenes.
# Se quita la etiqueta de toda versión que no se conserva. NUNCA se toca: una imagen que use un contenedor, «latest», la
# de rollback de la activa, las versiones conservadas arriba, ni una versión cuya carpeta siga sin marca de éxito (en
# curso o sin revisar). `docker rmi` sin -f: si algo la usa, Docker se niega y se sigue con la siguiente.
repo="adamia-frontend-$entorno"
id_de() { docker image inspect --format '{{.Id}}' "$1" 2>/dev/null || true; }
protegidas_id=" $(docker ps -aq 2>/dev/null | while read -r c; do docker inspect --format '{{.Image}}' "$c" 2>/dev/null; done | tr '\n' ' ') "
protegidas_id="$protegidas_id$(id_de "$repo:latest") $(id_de "$repo:rollback-$active") "
for s_conservada in $conservadas; do protegidas_id="$protegidas_id$(id_de "$repo:$s_conservada") "; done
while IFS= read -r -d '' carpeta; do
  s_carpeta=${carpeta##*/frontend-$entorno-}
  [[ -f "$carpeta/.deploy-success" ]] || protegidas_id="$protegidas_id$(id_de "$repo:$s_carpeta") "
done < <(find "$base" -mindepth 1 -maxdepth 1 -type d -name "frontend-$entorno-*" -print0)

if [[ "$mode" != --simular ]]; then
  # Mismo candado que los despliegues y rollbacks: nunca se quitan imágenes mientras otro opera Docker.
  exec 8>>"$HOME/adamia/.candado-despliegue"
  flock -w 1200 8 || { echo "Otro despliegue sigue operando Docker: no se limpian imágenes esta vez."; exit 0; }
fi
liberadas=0
while read -r etiqueta; do
  [[ -n "$etiqueta" ]] || continue
  if ! [[ "$etiqueta" =~ ^(rollback-)?[0-9a-f]{40}$ || "$etiqueta" == latest ]]; then
    echo "Etiqueta inesperada; conservar imagen: $repo:$etiqueta"; continue
  fi
  id=$(id_de "$repo:$etiqueta")
  [[ -n "$id" ]] || continue
  case "$protegidas_id" in *" $id "*) echo "Conservar imagen: $repo:$etiqueta"; continue ;; esac
  if [[ "$mode" == --simular ]]; then
    echo "SIMULACION: quitaria imagen: $repo:$etiqueta"
  elif docker rmi "$repo:$etiqueta" >/dev/null 2>&1; then
    echo "Quitar imagen: $repo:$etiqueta"; liberadas=$((liberadas + 1))
  else
    echo "Docker no permitio quitar $repo:$etiqueta; se conserva."
  fi
done < <(docker image ls "$repo" --format '{{.Tag}}' 2>/dev/null || true)
if [[ "$mode" != --simular ]]; then
  # Solo capas sin etiqueta que ningún contenedor usa (lo que dejan las etiquetas quitadas).
  docker image prune -f >/dev/null 2>&1 || echo "No se pudieron limpiar capas sin etiqueta."
fi
echo "Etiquetas de imagen quitadas: $liberadas"
