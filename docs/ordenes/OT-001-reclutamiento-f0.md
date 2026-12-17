# OT-001 · Reclutamiento F0 · correcciones y cimientos · 2026-12-17
Pedido original del dueño: «Aprobar modelo y F0» (D-003).

## Objetivo
Corregir lo que hoy falla en Reclutamiento sin cambiar pantallas grandes, para que las fases siguientes partan de una base correcta.

F0 se divide en órdenes pequeñas, cada una verificable por separado:

| Orden | Qué | Dónde | Riesgo |
|---|---|---|---|
| OT-001a | Conteo único de candidatos, descartar con diálogo en el tablero, regresar con filtros y posición | Frontend | Bajo |
| OT-001b | El agente guarda respuestas por id de pregunta, no por número | Backend (agente) | Medio |
| OT-001c | Contratar: persona de baja, candidato con cuenta de bolsa, puesto duplicado | Backend | Alto (requiere decisión) |
| OT-001d | Ruta heredada de estatus alineada con el proceso | Backend | Medio |

## OT-001a · Frontend
Estado actual (código):
- `VacanciesView.jsx:115-121` suma dos veces a los de WhatsApp que ya son postulaciones; `VacancyDetail.jsx:62-65` y «Candidatos recibidos» (`:164`) cuentan distinto.
- `SelectionBoard.jsx:138-147` mueve a Descartado sin pedir motivo; la ficha sí lo pide con `DialogoDescartar` (`ProcesoWhatsapp.jsx:110`).
- Filtros y página viven en estado de React; al volver de la ficha se pierden; «← Candidatos» siempre va a la lista general.

Incluye:
- Una sola función de conteo por vacante, usada en lista, ficha de vacante, franja y tablero.
- Descartar desde el tablero (arrastre o selector) abre `DialogoDescartar`; cancelar deja la tarjeta donde estaba.
- Búsqueda, filtros, orden y página en la URL; al regresar se recupera la fila y el desplazamiento. «←» regresa al origen real.
No incluye: cambiar la regla del motivo (sigue opcional), rediseño de pantallas, cambios de backend o BD.

Listo cuando:
- Dada una vacante con postulaciones web, postulaciones por WhatsApp y conversaciones sin proceso, lista, ficha y franja muestran el mismo número.
- Arrastrar a Descartado muestra el diálogo; cancelar no cambia nada; confirmar guarda motivo en el historial.
- Filtrar, paginar, abrir un candidato y regresar deja los mismos filtros, página y fila visible.
Verificación: prueba unitaria del conteo, verificación Playwright del tablero y del regreso, 390 px sin desbordes.

## OT-001b · Agente por id — ✅ cerrada (D-005)
Revisión 17/12/2026: falso positivo. `contextoAgente.js:54` carga las preguntas una vez por mensaje y el prompt, `herramientas.js:121` y `[[FILTRO: n]]` usan esa misma lista; el historial que ve el modelo es solo texto (`lumo/bloques.js:187`) y `wa_respuestas` guarda `id_pregunta`. El paso a identificadores estables se hace en F2 (banco único).

Estado actual: `lumo/severidadFiltro.js:55` toma `preguntas[a.numero - 1]`; si el orden cambia entre turnos, una respuesta vieja puede guardarse en otra pregunta.
Incluye: el agente recibe y reporta un identificador estable por pregunta; se conserva el número solo para mostrar; respuestas sin id válido se ignoran y quedan registradas.
Listo cuando: reordenar preguntas a mitad de una entrevista simulada no cruza respuestas (prueba con conversación grabada, sin enviar mensajes reales).

## OT-001c · Contratar (D-006, aprobada por el dueño «Aprobar OT-001c»)
Estado actual (código): reutiliza a un empleado de baja encontrado por correo o teléfono; un candidato con cuenta de bolsa recibe error al usar su correo; el puesto se crea con el título de la vacante.
Decidido (D-006): RH decide. Defecto comprobado en `contratacion.js` (backend): si encuentra una ficha por correo o teléfono la enlaza aunque esté de baja; la ficha queda de baja, sin alta en checadores ni facturación (`nuevo: false` salta `efectosAlta`).
Orden de trabajo (aprobada 17/12/2026):
- Backend: ficha encontrada de baja y sin `recontratacion` → 409 `EX_EMPLEADO` con #, nombre, último puesto, sucursal y fecha de baja (solo de esa empresa). `recontratacion: "reactivar"` → estado Activo, fecha de ingreso, sucursal y puesto nuevos, sin fecha de baja; mismos efectos que la reactivación de Asistencia (checadores, facturación) y evento en el historial. `"nuevo"` → ficha nueva; el correo no puede repetirse en la empresa (regla actual `validarCorreoCurpNssYRfc`).
- Frontend: `HiringForm` muestra el aviso con las dos opciones; botón verde «Reactivar y contratar» o azul «Crear ficha y contratar».
- Sin cambios de base de datos. Empleado ACTIVO encontrado: sigue como hoy (se enlaza) — ❓ PENDIENTE aparte.
- Pruebas: unitarias del servicio (baja sin elección → 409; reactivar; nuevo con correo repetido → 400; idempotencia) y navegador 1440/390.
El puesto del catálogo en la vacante necesita una columna nueva: se hace en F1 con la vacante nueva.

## OT-001d · Ruta heredada de estatus
Estado actual: `PUT /api/estatusPostulaciones/:id` cambia el estatus y envía correo sin tocar el proceso nuevo. El panel actual no la usa (búsqueda en el frontend: 0 llamadas). No comprobado si otra aplicación la usa.
Incluye: registrar su uso y alinearla al proceso; no se retira hasta comprobar que nadie la llama.

## Reglas que no se rompen
Empresa siempre desde la sesión; registros ajenos → 404; historial de cada cambio; sin tocar producción ni datos reales; sin enviar mensajes a candidatos; pruebas antes de DEV; producción solo con autorización.

## Estado
- OT-001a: ✅ TERMINADA (17/12/2026, OK del dueño «Ejecutar OT-001a»). Evidencia: `verify-reclutamiento-f0.mjs` RED con
  el código anterior y GREEN con el nuevo (1440 y 390); unidad conteo 3/3 y regreso 7/7; `verify-reclutamiento-agendar`
  y `verify-reclutamiento-escribir-whatsapp` siguen en verde. Incidente: `docs/incidentes/INC-RECLUTAMIENTO-F0-001.md`.
  Nota: el conteo «por revisar» ahora incluye a los de WhatsApp sin proceso en etapa Nuevo (antes solo postulaciones).
  Hallazgo fuera de alcance (no tocado): el diálogo de Reclutamiento (`Modal` de RecruitmentUI) muestra el título pegado
  al borde y la «×» abajo; queda para revisión visual con mockup.
- OT-001b, OT-001d: después de OT-001a.
- OT-001c: ✅ CONSTRUIDA (17/12/2026), pendiente de subir a DEV. Backend (`claude-diego`): `contratacion.js` +
  `tests/recontratacionBd.test.cjs` (RED 4/4 con el código anterior, GREEN 4/4; suites afectadas 64/64); incidente
  `docs/incidentes/INC-RECLUTAMIENTO-001-recontratar-baja.md` (backend). Frontend: `AvisoExEmpleado.jsx` + `HiringForm`;
  unidad del adaptador 9/9; `verify-reclutamiento-recontratar.mjs` en verde 1440/390 y agregado a CI; siguen en verde
  `verify-reclutamiento-f0`, `-agendar`, `-escribir-whatsapp` y la agenda de `verify-whatsapp`. La ficha ya contratada
  dice «Se usó su ficha de empleado existente.» (antes «Se enlazó…», falso al reactivar); el detalle queda en Seguimiento.
  Ayuda actualizada (`contratar.md`). Fuera de alcance: ❓ empleado ACTIVO encontrado (se enlaza como hoy) y ❓ candidato con
  cuenta de bolsa que no puede usar su correo.
