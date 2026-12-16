#!/usr/bin/env bash
# Solo limpia intentos identificados explicitamente; los anteriores no se clasifican.
set -euo pipefail
export LC_ALL=C
root="$HOME/adamia"
scope=${1:-dev}
mode=${2:---ejecutar}
case "$scope" in dev|prod) ;; *) echo "Entorno invalido: $scope" >&2; exit 2 ;; esac
case "$mode" in --simular|--ejecutar) ;; *) echo "Modo invalido: $mode" >&2; exit 2 ;; esac
if [[ "$mode" == --ejecutar && ! -f "$root/.frontend-retention-enabled" ]]; then
  echo 'Retencion desactivada: se conserva todo.'
  exit 0
fi
if [[ "$mode" == --simular ]]; then
  if [[ -f "$root/.frontend-maintenance.lock" && ! -L "$root/.frontend-maintenance.lock" ]]; then
    exec 9<"$root/.frontend-maintenance.lock"
    flock -sn 9 || { echo "Hay una operacion de mantenimiento en curso." >&2; exit 1; }
  else
    echo "Aviso: sin archivo de bloqueo existente; simulacion sin bloqueo."
  fi
else
  exec 9>"$root/.frontend-maintenance.lock"
  flock -x 9
fi
command -v fuser >/dev/null || { echo 'Falta fuser; se omite la limpieza.' >&2; exit 1; }
df -h "$root/releases"
usage=$(df -P "$root/releases" | awk 'NR==2 {gsub(/%/, "", $5); print $5}')
if (( usage > 80 )); then echo "ADVERTENCIA: disco al $usage%"; fi
for env in "$scope"; do
  active=$(docker inspect --format='{{index .Config.Labels "org.opencontainers.image.revision"}}' "adamia_frontend_$env")
  [[ "$active" =~ ^[0-9a-f]{40}$ ]] || { echo "No se identifica la imagen activa de $env; se omite." >&2; continue; }
  checkout_dir=frontend; [[ "$env" == dev ]] && checkout_dir=frontend-dev
  checkout=$(git -C "$root/$checkout_dir" rev-parse --verify 'HEAD^{commit}') || continue
  rollback=''
  if [[ "$env" == dev && -f "$root/.last-dev-commit" ]]; then rollback=$(cat "$root/.last-dev-commit"); fi
  while IFS= read -r -d '' marker; do
    dir=${marker%/.deploy-pending}; sha=${dir##*/frontend-$env-}
    [[ "$sha" =~ ^[0-9a-f]{40}$ && -d "$dir" && ! -L "$dir" ]] || continue
    [[ ! -e "$dir/.deploy-success" && "$sha" != "$active" && "$sha" != "$checkout" ]] || continue
    [[ -z "$rollback" || "$sha" != "$rollback"* ]] || continue
    if find "$dir" -mindepth 1 -maxdepth 1 ! -name frontend-image.tar.gz ! -name .deploy-pending -print -quit | grep -q .; then continue; fi
    [[ ! -L "$dir/.deploy-pending" && ! -L "$dir/frontend-image.tar.gz" ]] || continue
    files=("$dir" "$marker"); [[ ! -e "$dir/frontend-image.tar.gz" ]] || files+=("$dir/frontend-image.tar.gz")
    set +e
    output=$(fuser "${files[@]}" 2>&1); result=$?
    set -e
    if (( result != 1 )) || [[ -n "$output" ]]; then echo "En uso o no verificable: $dir"; continue; fi
    if [[ "$mode" == --simular ]]; then
      echo "SIMULACION: eliminaria intento fallido o interrumpido: $dir"
    else
      echo "Eliminar intento fallido o interrumpido: $dir"
      rm -rf --one-file-system -- "$dir"
    fi
  done < <(find "$root/releases" -mindepth 2 -maxdepth 2 -type f -path "$root/releases/frontend-$env-*/.deploy-pending" -mmin +2880 -print0)
done
# Transfers go to uniquely named directories, outside the release tree.
if [[ -d "$root/incoming" && ! -L "$root/incoming" ]]; then
  while IFS= read -r -d '' dir; do
    name=${dir##*/}
    [[ "$name" =~ ^frontend-${scope}-[0-9]+-[0-9]+$ && ! -L "$dir" ]] || continue
    if find "$dir" -mindepth 1 -maxdepth 1 ! -name frontend-image.tar.gz -print -quit | grep -q .; then continue; fi
    [[ ! -L "$dir/frontend-image.tar.gz" ]] || continue
    files=("$dir"); [[ ! -e "$dir/frontend-image.tar.gz" ]] || files+=("$dir/frontend-image.tar.gz")
    set +e
    output=$(fuser "${files[@]}" 2>&1); result=$?
    set -e
    if (( result != 1 )) || [[ -n "$output" ]]; then echo "Transferencia en uso o no verificable: $dir"; continue; fi
    if [[ "$mode" == --simular ]]; then
      echo "SIMULACION: eliminaria transferencia incompleta: $dir"
    else
      echo "Eliminar transferencia incompleta: $dir"
      rm -rf --one-file-system -- "$dir"
    fi
  done < <(find "$root/incoming" -mindepth 1 -maxdepth 1 -type d -name 'frontend-*' -mmin +2880 -print0)
fi
df -h "$root/releases"
