#!/usr/bin/env bash
set -euo pipefail
script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
fixture=$(mktemp -d)
export HOME="$fixture/home"; mkdir -p "$HOME/adamia/releases" "$HOME/adamia/frontend" "$HOME/adamia/frontend-dev" "$fixture/bin"
cat > "$fixture/bin/docker" <<'EOF'
#!/bin/sh
printf '%040d\n' 9
EOF
cat > "$fixture/bin/git" <<'EOF'
#!/bin/sh
printf '%040d\n' 8
EOF
chmod +x "$fixture/bin/docker" "$fixture/bin/git"
export PATH="$fixture/bin:$PATH"
sha=$(printf '%040d' 1); dir="$HOME/adamia/releases/frontend-prod-$sha"; mkdir "$dir"; touch "$dir/.deploy-pending" "$dir/frontend-image.tar.gz"; touch -d '3 days ago' "$dir/.deploy-pending"
bash "$script_dir/mantenimiento-frontend.sh" prod --simular
[[ -d "$dir" && ! -e "$HOME/adamia/.frontend-maintenance.lock" ]] || { echo 'fallo: simulacion modifico el entorno'; exit 1; }
bash "$script_dir/mantenimiento-frontend.sh" prod
[[ -d "$dir" ]] || { echo 'fallo: limpieza activada sin autorizacion'; exit 1; }
touch "$HOME/adamia/.frontend-retention-enabled"
bash "$script_dir/mantenimiento-frontend.sh" prod
[[ ! -e "$dir" ]] || { echo 'fallo: intento antiguo sigue presente'; exit 1; }
sha=$(printf '%040d' 2); dir="$HOME/adamia/releases/frontend-prod-$sha"; mkdir "$dir"; touch "$dir/.deploy-pending" "$dir/frontend-image.tar.gz"
bash "$script_dir/mantenimiento-frontend.sh" prod
[[ -e "$dir" ]] || { echo 'fallo: intento reciente eliminado'; exit 1; }
echo 'intentos antiguos y recientes: OK'

# Desarrollo no elimina releases de produccion aunque esten vencidas.
sha=$(printf '%040d' 4); prod_dir="$HOME/adamia/releases/frontend-prod-$sha"; mkdir "$prod_dir"; touch "$prod_dir/.deploy-pending" "$prod_dir/frontend-image.tar.gz"; touch -d '3 days ago' "$prod_dir/.deploy-pending"
sha=$(printf '%040d' 5); dev_dir="$HOME/adamia/releases/frontend-dev-$sha"; mkdir "$dev_dir"; touch "$dev_dir/.deploy-pending" "$dev_dir/frontend-image.tar.gz"; touch -d '3 days ago' "$dev_dir/.deploy-pending"
bash "$script_dir/mantenimiento-frontend.sh" dev
[[ -d "$prod_dir" && ! -d "$dev_dir" ]] || { echo 'fallo: aislamiento de entorno'; exit 1; }
echo 'aislamiento de desarrollo: OK'

for i in 1 2 3 4 5 6 7; do
  sha=$(printf '%040d' "$i"); dir="$HOME/adamia/releases/frontend-dev-$sha"; mkdir -p "$dir"; touch "$dir/frontend-image.tar.gz" "$dir/.deploy-success" "$dir/.verificada"; touch -d "$(($i+1)) days ago" "$dir/.deploy-success"
done
rollback=$(printf '%040d' 7); printf '%s\n' "$rollback" > "$HOME/adamia/.last-dev-commit"
sha=$(printf '%040d' 9); dir="$HOME/adamia/releases/frontend-dev-$sha"; mkdir -p "$dir"; touch "$dir/frontend-image.tar.gz"
bash "$script_dir/retencion-frontend.sh" dev "$sha" --simular
[[ ! -e "$dir/.deploy-success" ]] || { echo 'fallo: simulacion creo una marca'; exit 1; }
[[ $(find "$HOME/adamia/releases" -name .deploy-success | wc -l) == 7 ]] || { echo 'fallo: simulacion altero releases'; exit 1; }
bash "$script_dir/retencion-frontend.sh" dev "$sha" --mantener
[[ ! -e "$dir/.deploy-success" ]] || { echo 'fallo: mantenimiento marco exito sin health check'; exit 1; }
count=$(find "$HOME/adamia/releases" -name .deploy-success | wc -l)
# (18/12/2026, INC-DISCO-001) 3 sanas recientes (1, 2, 3) + el rollback (7); se quitan 4, 5 y 6.
[[ "$count" == 4 ]] || { echo "fallo: exitos conservados: $count"; exit 1; }
[[ ! -e "$HOME/adamia/releases/frontend-dev-$(printf '%040d' 6)" ]] || { echo 'fallo: release elegible con marca conservada'; exit 1; }
[[ -f "$HOME/adamia/releases/frontend-dev-$rollback/.verificada" ]] || { echo 'fallo: rollback con marca eliminado'; exit 1; }
[[ -f "$HOME/adamia/releases/frontend-dev-$(printf '%040d' 1)/.verificada" ]] || { echo 'fallo: release reciente con marca eliminada'; exit 1; }
bash "$script_dir/retencion-frontend.sh" dev "$sha"
count=$(find "$HOME/adamia/releases" -name .deploy-success | wc -l)
# La activa (9) y el rollback (7) no cuentan entre las 3: quedan 9, 1, 2, 3 y 7.
[[ "$count" == 5 ]] || { echo "fallo: exitos conservados: $count"; exit 1; }
echo 'activa, rollback y tres exitos conservados: OK'

sha=$(printf '%040d' 3); dir="$HOME/adamia/releases/frontend-prod-$sha"; mkdir "$dir"; touch "$dir/.deploy-pending" "$dir/frontend-image.tar.gz"; touch -d '3 days ago' "$dir/.deploy-pending"
bash -c 'exec 3<"$1"; sleep 5' _ "$dir/frontend-image.tar.gz" & holder=$!
sleep 0.2
bash "$script_dir/mantenimiento-frontend.sh" prod
[[ -d "$dir" ]] || { echo 'fallo: archivo en uso eliminado'; exit 1; }
wait "$holder"
bash "$script_dir/mantenimiento-frontend.sh" prod
[[ ! -d "$dir" ]] || { echo 'fallo: no se recupero tras liberar archivo'; exit 1; }
echo 'archivo en uso y recuperacion: OK'
