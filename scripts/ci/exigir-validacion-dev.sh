#!/usr/bin/env bash
# (17/12/2026, proyecto 4 · optimización de pruebas — opción 1 aprobada por el dueño)
# Puerta de producción: solo deja publicar si ESTA versión (mismo árbol de archivos que el commit que se publica) pasó
# las pruebas completas en el flujo de DEV: todos los jobs cuyo nombre empieza con «Validate · » en verde.
#
# Uso (en un job de GitHub Actions con permisos actions:read y contents:read):
#   GH_TOKEN=… bash scripts/ci/exigir-validacion-dev.sh <archivo-del-flujo-dev.yml> <mínimo-de-jobs-Validate>
# Variables: GITHUB_REPOSITORY y GITHUB_SHA (las pone Actions). ESPERA_MAX_SEG (por defecto 2400) — si las pruebas de esa
# versión siguen corriendo, espera a que terminen en lugar de fallar.
#
# Se compara el árbol (tree) y no el commit porque el PR dev→main crea un commit de merge nuevo con el mismo contenido.
# Si main tiene algo que dev no (un cambio directo), no habrá árbol igual y la publicación se detiene: eso es lo deseado.
set -euo pipefail

FLUJO="${1:?falta el archivo del flujo de dev}"
MINIMO="${2:?falta el mínimo de jobs Validate}"
REPO="${GITHUB_REPOSITORY:?}"
SHA="${GITHUB_SHA:?}"
ESPERA_MAX_SEG="${ESPERA_MAX_SEG:-2400}"
PAUSA=30

arbol() { gh api "repos/$REPO/commits/$1" --jq '.commit.tree.sha'; }

ARBOL=$(arbol "$SHA")
echo "Versión a publicar: $SHA (árbol $ARBOL)"

inicio=$(date +%s)
while :; do
  estado="sin-validacion"
  # Las ejecuciones recientes del flujo de dev (push y manuales), de la más nueva a la más vieja.
  while IFS=$'\t' read -r id cabeza; do
    [ -n "$id" ] || continue
    [ "$(arbol "$cabeza")" = "$ARBOL" ] || continue
    jobs=$(gh api "repos/$REPO/actions/runs/$id/jobs?per_page=100" \
      --jq '[.jobs[] | select(.name | startswith("Validate · "))]')
    total=$(jq 'length' <<<"$jobs")
    verdes=$(jq '[.[] | select(.conclusion == "success")] | length' <<<"$jobs")
    corriendo=$(jq '[.[] | select(.status != "completed")] | length' <<<"$jobs")
    # Ejecuciones sin jobs «Validate · » (anteriores a este cambio, o canceladas antes de empezar) no cuentan.
    [ "$total" -gt 0 ] || continue
    echo "Ejecución $id (commit $cabeza): $verdes de $total jobs Validate en verde, $corriendo corriendo"
    if [ "$total" -ge "$MINIMO" ] && [ "$verdes" -eq "$total" ]; then
      echo "✅ Esta versión pasó todas las pruebas en DEV (ejecución $id). Se puede publicar."
      exit 0
    fi
    if [ "$corriendo" -gt 0 ]; then estado="corriendo"; elif [ "$estado" != "corriendo" ]; then estado="fallo:$id"; fi
  done < <(gh api "repos/$REPO/actions/workflows/$FLUJO/runs?branch=dev&per_page=40" \
    --jq '.workflow_runs[] | [.id, .head_sha] | @tsv')

  if [ "$estado" = "corriendo" ] && [ $(( $(date +%s) - inicio )) -lt "$ESPERA_MAX_SEG" ]; then
    echo "Las pruebas de esta versión siguen corriendo; espero ${PAUSA}s…"
    sleep "$PAUSA"
    continue
  fi
  break
done

case "$estado" in
  corriendo) echo "::error::Las pruebas de esta versión no terminaron en $((ESPERA_MAX_SEG / 60)) min. Vuelve a lanzar la publicación cuando terminen." ;;
  fallo:*) echo "::error::Esta versión NO pasó las pruebas completas en DEV (ejecución ${estado#fallo:}). Corrige y vuelve a publicar en DEV; producción no se tocó." ;;
  *) echo "::error::No encontré pruebas completas de esta versión en DEV (¿main tiene cambios que dev no?). Lanza «$FLUJO» a mano sobre dev o publica desde dev; producción no se tocó." ;;
esac
exit 1
