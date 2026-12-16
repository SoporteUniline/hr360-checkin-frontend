# INC-014 · «Usar esta plantilla» abría el editor solo con el nombre · ventana del navegador al salir

Fecha: 16/12/2026 · Severidad: alta (la función nueva no servía y una plantilla reabierta no se podía guardar) · Estado: corregido

## Qué vio el dueño
1. En Evaluación de desempeño, «Usar esta plantilla» abría el editor con el nombre, pero sin categorías ni preguntas.
2. Al salir con cambios aparecía la ventana del navegador «Tienes cambios sin guardar. ¿Quieres salir de esta pantalla?».

## Causa (comprobada)
1. El backend sí copia la plantilla completa (6–7 categorías, preguntas, escala y semáforo; comprobado con
   `Base.plantillaBase` + `normalizeTemplate` + `validateTemplate`, 0 errores). `GET /templates/:id` responde
   el encabezado arriba y el contenido dentro de `definition` (`templateModel.presentTemplate`).
   El front (`src/lib/evaluaciones/api.mjs` → `normalizeTemplate`) leía `categories`, `scale` y `bands` arriba,
   así que quedaban vacíos. Por la misma razón, la versión salía como «undefined» y, al guardar, `bands` iba sin valor.
   Afectaba a cualquier plantilla abierta en el editor, no solo a las copiadas.
2. `useUnsavedGuard` (ResponseView.jsx) usaba `window.confirm` en lugar de la ventana de ADAMIA (`CambiosPendientes`).

## Por qué no lo detectó la prueba
El simulado de `verify-evaluaciones-plantillas` devolvía el contenido arriba, que no es la forma real del backend,
y la prueba solo revisaba el título.

## Corrección
- `normalizeTemplate` lee `definition` (categorías, escala, bandas) y `currentVersion`.
- `useUnsavedGuard(dirty, guardar)` delega en `useGuardiaSalida`: Guardar y salir · Salir sin guardar · Seguir editando.
  Se conecta con el guardado real del editor de plantillas, del asistente de evaluación y de la respuesta (borrador).
  Se quitó el escucha `evaluation-before-navigate`, que nadie disparaba.

## Regresión
- `scripts/test-evaluaciones-api.mjs`: respuesta con la forma real → categorías, preguntas, escala, bandas y versión
  (RED sin la corrección, GREEN con ella).
- `scripts/verify-evaluaciones-plantillas.mjs`: el simulado ahora tiene la forma de `presentTemplate`. Después de copiar,
  revisa que estén todas las categorías y la «Versión 1». Al salir con cambios aparece `[data-dialogo-cambios]` y cero ventanas
  del navegador; «Seguir editando» conserva lo capturado y «Salir sin guardar» sale. Pasa a 1440, 1280, 820 y 390.

## Aprendizaje
Los simulados de API deben copiar la forma real del backend (función que arma la respuesta), no la que espera la pantalla.
