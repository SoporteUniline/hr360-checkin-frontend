#!/usr/bin/env bash
set -euo pipefail
dir=$(cd "$(dirname "$0")" && pwd)
fixture=$(mktemp -d)
trap 'rm -rf -- "$fixture"' EXIT
export HOME="$fixture/home"
mkdir -p "$HOME/adamia"
for env in dev prod; do
  cat > "$HOME/adamia/rollback-$env.sh" <<EOF
#!/bin/bash
docker compose up -d --build frontend-$env
docker exec adamia_nginx nginx -t
docker exec adamia_nginx nginx -s reload
EOF
done
result=$(python3 "$dir/preparar-rollbacks-protegidos.py" --preparar)
proposal=$(printf '%s\n' "$result" | sed -n 's/^Directorio de revision: //p')
[[ -n "$proposal" ]]
flock -x "$HOME/adamia/.frontend-maintenance.lock" -c 'sleep 2' &
holder=$!
sleep 0.2
if python3 "$dir/preparar-rollbacks-protegidos.py" --aplicar "$proposal"; then
  echo 'fallo: instalador ignoro el bloqueo' >&2; exit 1
fi
wait "$holder"
! grep -q ADAMIA_SHARED_ROLLBACK_V1 "$HOME/adamia/rollback-dev.sh"
! grep -q ADAMIA_SHARED_ROLLBACK_V1 "$HOME/adamia/rollback-prod.sh"
python3 "$dir/preparar-rollbacks-protegidos.py" --aplicar "$proposal"
for env in dev prod; do
  grep -Fxq '# ADAMIA_SHARED_ROLLBACK_V1' "$HOME/adamia/rollback-$env.sh"
  bash -n "$HOME/adamia/rollback-$env.sh"
done
grep -q "docker compose up -d --build frontend-dev" "$HOME/adamia/rollback-dev.sh"
grep -q "docker compose up -d --build frontend-prod" "$HOME/adamia/rollback-prod.sh"
echo 'bloqueo instalado sin cambiar el cuerpo de los rollbacks: OK'
