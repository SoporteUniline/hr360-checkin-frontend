# OT-002 · Botón «Agendar entrevista» en Entrevistas · 2026-12-17
Pedido original del dueño: «aqui falta poder crear tambien una cita claro» (WhatsApp › Entrevistas). Alcance elegido:
«Hacerlo ahora» (solo candidatos con conversación de WhatsApp). Mockup aprobado: «Aprobar mockup».

## Objetivo
Crear una cita desde Entrevistas sin tener que descubrir el clic en un horario libre.

## Estado antes
Solo se podía filtrando por una vacante y haciendo clic en un horario libre (`Entrevistas.jsx`, `DialogoAgendarAqui.jsx`).
La cita exige conversación de WhatsApp (`wa_citas.id_conversacion`).

## Cambios
- `DialogoAgendarNueva.jsx` (nuevo): paso 1 vacante (la del filtro si hay) y candidato; paso 2 horario libre
  (`SelectorHorario`, el mismo de la ficha y el chat); `POST /citas` igual que «Agendar aquí».
- `SelectorCandidatoVacante` extraído de `DialogoAgendarAqui.jsx` y reutilizado por ambos diálogos (sin duplicar).
- `Entrevistas.jsx`: botón azul «Agendar entrevista» en la barra superior.
- Sin cambios de backend ni de base de datos.

No incluye: candidatos sin WhatsApp (página o bolsa) → F3 agenda universal.

## Criterios de aceptación
- Con vacante en el filtro, el diálogo la trae elegida; sin candidato o sin vacante avisa y no avanza.
- Elegir horario y «Agendar» manda un solo `POST /citas` con conversación, vacante e inicio; cancelar no guarda.
- En teléfono: botón ≥ 44 px, diálogo a pantalla completa, sin desborde.
- «Agendar aquí» desde el calendario sigue igual.

## Verificación
- `SOLO_AGENDA=1 node scripts/verify-whatsapp.mjs` (sección Entrevistas, 1440 y 390, backend simulado, sin mensajes
  reales): ✅ pasa con la compilación de CI. Agregado a `ci-dev.yml` (grupo 1).
- Capturas revisadas: paso 1 (vacante del filtro + candidato), paso 2 (horario elegido), teléfono a pantalla completa.
- Hallazgo aparte (no de este cambio): `verify-whatsapp.mjs` completo falla antes, en «11. Administración por empresa»
  (espera un botón «WhatsApp (reclutamiento)» en el menú de administración). Ese script completo no corre en CI.
  ❓ PENDIENTE: revisar si cambió el menú o la prueba quedó vieja.

## Estado
✅ En DEV: PR #490 unido a dev; CI/CD — Dev run 50119270797 todo en verde. ✅ En producción (PR #491, Deploy run 50123612896 en verde, autorizado por el dueño 17/12/2026).
