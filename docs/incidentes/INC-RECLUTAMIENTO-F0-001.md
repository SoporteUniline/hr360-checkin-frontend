# INC-RECLUTAMIENTO-F0-001 · Conteo distinto, descarte sin confirmar y regreso sin filtros

- **Fecha:** 17/12/2026 · **Rama:** `claude/quirky-goldberg-6bfj23` · **Orden:** OT-001a (F0, D-003).
- **Origen:** auditoría del rediseño de Reclutamiento (capturas con datos ficticios).
- **Severidad:** media (cifras que no cuadran y una acción que cambia el proceso sin confirmar; sin pérdida de datos).

## Causa comprobada

| # | Dónde | Qué pasaba | Causa |
|---|---|---|---|
| 1 | `VacanciesView.jsx` (info) | La lista de vacantes mostraba más candidatos que la vacante y que «Candidatos recibidos» (p. ej. 12 / 11 / 10). | Sumaba los de WhatsApp sin proceso **más** las postulaciones con origen WhatsApp, que ya estaban en el total. «Candidatos recibidos» no contaba a los de WhatsApp sin proceso. Cada pantalla tenía su propia cuenta. |
| 2 | `SelectionBoard.jsx` (move) | Arrastrar o elegir «Descartado» en Selección descartaba al instante, sin motivo. | Solo la ficha usaba `DialogoDescartar`; el tablero llamaba directo a `changeStage`. |
| 3 | `CandidatesView`, `SelectionBoard`, `CandidatePanel` | Al volver de la ficha se perdían página, tamaño, búsqueda de Selección y la pestaña de la vacante; «←» siempre iba a Candidatos. | Filtros en estado de React (no en la dirección) y regreso fijo a `/candidatos`. |

## Reproducción (RED) y corrección (GREEN)

- `scripts/verify-reclutamiento-f0.mjs` (navegador, backend simulado, 1440 y 390) corrido contra el código ANTERIOR:
  falla en las tres partes (la lista no muestra 15 candidatos; no aparece «¿Descartar a …?»; la dirección no guarda
  orden ni búsqueda). Contra el código nuevo: pasa completo.
- Unidad: `scripts/test-reclutamiento-conteo.mjs` (3) y `scripts/test-reclutamiento-regreso.mjs` (7).

## Corrección

- `src/lib/reclutamiento/conteo.mjs`: una sola cuenta por vacante (postulaciones + WhatsApp sin proceso, sin traslape).
- Selección reutiliza `DialogoDescartar` (motivo opcional, igual que la ficha); cancelar no guarda.
- `src/lib/reclutamiento/regreso.mjs` + `useRegresoLista.js`: filtros en la dirección, `?volver=` validado (solo rutas
  de Reclutamiento) y fila marcada al volver (mismo patrón que `tareas/Revisar.jsx`).

## Aprendizaje

Una cifra que aparece en varias pantallas se calcula en una sola función con prueba. Toda acción que mueve a
Descartado pasa por el mismo diálogo, venga de donde venga. Ambos casos quedan cubiertos en CI (`ci-dev.yml`).
