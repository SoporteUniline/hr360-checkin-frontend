#!/usr/bin/env bash
# Comprobaciones de seguridad antes de cualquier limpieza automatica de dev.
set -euo pipefail
root="$HOME/adamia"
for name in rollback-dev.sh rollback-prod.sh; do
  [[ -f "$root/$name" && ! -L "$root/$name" ]] || { echo "Falta $name" >&2; exit 1; }
  grep -Fxq '# ADAMIA_SHARED_ROLLBACK_V1' "$root/$name" || { echo "Rollback sin bloqueo: $name" >&2; exit 1; }
done
