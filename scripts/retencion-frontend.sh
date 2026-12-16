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
count=0
while IFS= read -r -d '' marker; do
  dir=${marker%/.deploy-success}
  name=${dir##*/}
  candidate=${name#frontend-$entorno-}
  [[ "$candidate" =~ ^[0-9a-f]{40}$ && -d "$dir" && ! -L "$dir" ]] || continue
  count=$((count + 1))
  if (( count <= 5 )) || [[ "$candidate" == "$active" || "$candidate" == "$checkout" || "$candidate" == "$rollback"* && -n "$rollback" ]]; then
    echo "Conservar: $name"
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
