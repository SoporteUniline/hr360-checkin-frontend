#!/usr/bin/env bash
# (18/12/2026, INC-DISCO-001) La retención del frontend también quita las imágenes de Docker de versiones viejas,
# conservando la activa, «latest», la de rollback, las 3 versiones sanas más recientes, las que use un contenedor y
# las que sigan en curso. Usa un `docker` falso con estado en archivos (sin Docker real).
set -euo pipefail
script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
fixture=$(mktemp -d); trap 'rm -rf -- "$fixture"' EXIT
export HOME="$fixture/home" ESTADO="$fixture/estado"
mkdir -p "$HOME/adamia/releases" "$HOME/adamia/frontend" "$fixture/bin" "$ESTADO"
sha() { printf '%040d' "$1"; }
cat > "$fixture/bin/docker" <<'DOCKER'
#!/usr/bin/env bash
# Estado: $ESTADO/etiquetas («repo:etiqueta id»), $ESTADO/contenedores («cid id»), $ESTADO/activa_<contenedor>.
set -u
case "$1" in
  inspect)
    if [[ "$2" == *revision* && "$3" == *:* ]]; then
      id=$(awk -v t="$3" '$1==t{print $2}' "$ESTADO/etiquetas"); [[ -n "$id" ]] || exit 1
      awk -v i="$id" '$2==i{sub(/^[^:]*:/, "", $1); if ($1 ~ /^[0-9]{40}$/) print $1}' "$ESTADO/etiquetas" | head -1; exit
    fi
    if [[ "$2" == *revision* ]]; then cat "$ESTADO/activa_$3"; exit; fi
    awk -v c="$4" '$1==c{print $2}' "$ESTADO/contenedores" ;;
  ps) awk '{print $1}' "$ESTADO/contenedores" ;;
  image)
    case "$2" in
      inspect) r=$(awk -v t="$5" '$1==t{print $2}' "$ESTADO/etiquetas"); [[ -n "$r" ]] && echo "$r" || exit 1 ;;
      ls) awk -v r="$3" 'index($1, r":")==1{sub(/^[^:]*:/, "", $1); print $1}' "$ESTADO/etiquetas" ;;
      prune) echo prune >> "$ESTADO/registro" ;;
    esac ;;
  rmi)
    id=$(awk -v t="$2" '$1==t{print $2}' "$ESTADO/etiquetas"); [[ -n "$id" ]] || exit 1
    otras=$(awk -v t="$2" -v i="$id" '$2==i && $1!=t' "$ESTADO/etiquetas" | wc -l)
    if (( otras == 0 )) && awk -v i="$id" '$2==i{f=1} END{exit !f}' "$ESTADO/contenedores"; then exit 1; fi
    awk -v t="$2" '$1!=t' "$ESTADO/etiquetas" > "$ESTADO/t" && mv "$ESTADO/t" "$ESTADO/etiquetas"
    echo "rmi $2" >> "$ESTADO/registro" ;;
esac
DOCKER
printf '#!/bin/sh\nprintf "%%040d\\n" 9\n' > "$fixture/bin/git"
chmod +x "$fixture/bin/docker" "$fixture/bin/git"; export PATH="$fixture/bin:$PATH"

# Versiones 1..8 publicadas y sanas (1 la más vieja); la 9 es la nueva activa; la 10 está en curso (sin marca).
r=adamia-frontend-prod
: > "$ESTADO/etiquetas"; : > "$ESTADO/registro"
for i in 1 2 3 4 5 6 7 8 9 10; do
  d="$HOME/adamia/releases/frontend-prod-$(sha "$i")"; mkdir -p "$d"; touch "$d/frontend-image.tar.gz"
  if (( i <= 8 )); then touch "$d/.deploy-success"; touch -d "$((20 - i)) hours ago" "$d/.deploy-success"; fi
  echo "$r:$(sha "$i") id$i" >> "$ESTADO/etiquetas"
  (( i >= 2 && i <= 9 )) && echo "$r:rollback-$(sha "$i") id$((i - 1))" >> "$ESTADO/etiquetas"
done
touch "$HOME/adamia/releases/frontend-prod-$(sha 10)/.deploy-pending"
echo "$r:latest id9" >> "$ESTADO/etiquetas"
echo "otra-app:latest id2" >> "$ESTADO/etiquetas"       # otra app que comparte la imagen 2: no se toca
printf 'c1 id9\nc2 id3\n' > "$ESTADO/contenedores"      # un contenedor viejo detenido aún usa la imagen 3
sha 9 > "$ESTADO/activa_adamia_frontend_prod"
tiene() { grep -q "^$1 " "$ESTADO/etiquetas"; }

# Simulación: no quita nada.
bash "$script_dir/retencion-frontend.sh" prod "$(sha 9)" --simular > "$fixture/sim.txt"
grep -q "SIMULACION: quitaria imagen: $r:$(sha 1)" "$fixture/sim.txt" || { echo 'fallo: la simulación no propone la imagen vieja'; exit 1; }
! grep -q '^rmi' "$ESTADO/registro" || { echo 'fallo: la simulación quitó imágenes'; exit 1; }

# Sin el interruptor del servidor: no se toca nada.
bash "$script_dir/retencion-frontend.sh" prod "$(sha 9)" >/dev/null
tiene "$r:$(sha 1)" || { echo 'fallo: limpió sin el interruptor'; exit 1; }

touch "$HOME/adamia/.frontend-retention-enabled"
bash "$script_dir/retencion-frontend.sh" prod "$(sha 9)" > "$fixture/real.txt"
for i in 9 8 7 6 5; do tiene "$r:$(sha "$i")" || { echo "fallo: quitó la versión conservada $i"; exit 1; }; done
tiene "$r:latest" && tiene "$r:rollback-$(sha 9)" || { echo 'fallo: quitó latest o el rollback de la activa'; exit 1; }
tiene "$r:$(sha 10)" || { echo 'fallo: quitó la versión en curso'; exit 1; }
tiene "$r:$(sha 3)" || { echo 'fallo: quitó una imagen que usa un contenedor'; exit 1; }
tiene "otra-app:latest" || { echo 'fallo: tocó otra app'; exit 1; }
for i in 1 2 4; do ! tiene "$r:$(sha "$i")" || { echo "fallo: conservó la imagen vieja $i"; exit 1; }; done
[[ ! -d "$HOME/adamia/releases/frontend-prod-$(sha 4)" ]] || { echo 'fallo: conservó la carpeta vieja 4'; exit 1; }
[[ -d "$HOME/adamia/releases/frontend-prod-$(sha 5)" ]] || { echo 'fallo: quitó la carpeta conservada 5'; exit 1; }
grep -q '^prune' "$ESTADO/registro" || { echo 'fallo: no limpió capas sin etiqueta'; exit 1; }
echo 'imágenes: conserva activa, latest, rollback, 3 recientes, en uso y en curso; quita las viejas: OK'
