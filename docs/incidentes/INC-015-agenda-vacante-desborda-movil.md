# INC-015 · La Agenda de la vacante se salía 2 px a la derecha en teléfono

- **Fecha:** 22/12/2026 · **Severidad:** baja (visual; permitía arrastrar la ventana de lado en celular, sin pérdida de datos).
- **Dónde:** `src/components/whatsapp/AgendaVacante.jsx`, zona con scroll del diálogo «Agenda de entrevistas».

## Qué pasaba
A 390 px las tarjetas medían 376 px dentro de un espacio de 358 px y terminaban en x = 392 (pantalla de 390).

## Causa
La zona es una cuadrícula (`grid`) sin columnas definidas: su columna implícita toma el ancho mínimo del contenido más
ancho (el horario semanal) y estira todas las tarjetas.

## Reproducción (RED)
`scripts/verify-whatsapp.mjs` paso 21: «agenda de la vacante sin desborde horizontal» fallaba; la depuración mostró las
siete tarjetas con `right = 392`.

## Corrección (GREEN)
`grid-cols-[minmax(0,1fr)]` en la zona con scroll: la columna nunca pasa del ancho disponible y el contenido se acomoda
dentro. El mismo paso pasa y la captura a 390 px se ve completa.

## Aprendizaje
En cuadrículas de una columna con contenido de ancho propio, usar `minmax(0,1fr)` (regla del sistema de diseño).
