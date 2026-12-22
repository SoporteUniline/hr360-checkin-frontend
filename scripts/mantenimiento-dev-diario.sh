#!/usr/bin/env bash
# La comprobacion inicial la ejecuta systemd con ExecStartPre.
set -euo pipefail
root="$HOME/adamia/mantenimiento-dev"
for env in dev prod; do
active=$(docker inspect --format='{{index .Config.Labels "org.opencontainers.image.revision"}}' "adamia_frontend_$env")
[[ "$active" =~ ^[0-9a-f]{40}$ ]] || { echo 'Revision de dev desconocida.' >&2; exit 1; }
bash "$root/retencion-frontend.sh" "$env" "$active" --mantener
bash "$root/mantenimiento-frontend.sh" "$env"
python3 "$root/retencion-imagenes-frontend.py" "$env"
done
