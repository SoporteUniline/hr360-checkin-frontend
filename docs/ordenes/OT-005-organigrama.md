# OT-005 · Organigrama R1 «El organigrama que se arma solo»

- **Origen:** pedido del dueño (18/12/2026). Mockup aprobado («Aprobado»), artifact privado «Organigrama ADAMIA».
  D-008: mover a una persona cambia de verdad su jefe inmediato, con confirmación.
- **Estado:** ❓ por aprobar (`APROBADO R1`).

## Lo que hay hoy (comprobado en código)
- `empleados.id_jefe_inmediato` (lo usan ~30 archivos de producto), `empleados.departamento` (texto),
  `empleados.id_puesto` → `puestos`, `empleados.sucursal` (texto que se une con `unidades_de_negocio.nombre`),
  `empleados.foto_perfil`. Ficha en `/panel/empleados/:id`.
- `departamentos` y `puestos` no tienen jerarquía ni responsable.
- Al guardar un empleado desde el panel **no se revisan círculos** de jefes (solo la API de integraciones impide ser
  su propio jefe). Inferido por lectura; se reproduce con prueba (RED) en esta orden.
- No hay historial de cambios de jefe.
- `vacantes` tiene `id_puesto`, `id_departamento`, `id_sucursal` y `puestos_disponibles`; no dice a quién reportará.
- Ya instaladas: `html-to-image` y `jspdf` (descarga PNG y PDF).

## Alcance
**Backend (`claude-diego`)**
1. Migración aditiva `organigrama`: tabla `org_diseno` (estilo por empresa: tarjeta, color por, qué mostrar) y tabla
   `empleados_cambios_jefe` (empleado, jefe anterior, jefe nuevo, quién, cuándo, origen: organigrama, ficha o API).
2. `GET /organigrama?empresa&unidad`: empleados activos de la empresa (id, nombre, puesto, departamento, unidad,
   foto, jefe) más las vacantes abiertas por puesto. Siempre filtrado por la empresa de la sesión.
3. `PUT /organigrama/jefe/:idEmpleado` con `{id_jefe}`: valida misma empresa, jefe activo, que no sea él mismo y que
   no forme círculo; guarda en historial. Antes de confirmar, `GET .../efectos` devuelve lo que cambia (cuántas
   solicitudes pendientes de aprobar tiene y a quién pasan).
4. La misma validación de círculo y el historial al editar el jefe en la ficha (corrige el defecto de arriba).
5. `GET/PUT /organigrama/diseno` para el estilo.

**Frontend (`claude/quirky-goldberg-6bfj23`)**
6. Menú Personas › «Organigrama» (`/panel/organigrama`), con permiso de Empleados.
7. Vistas Por persona, Por puesto y Por departamento; filtros empresa y unidad; buscador; árbol o lista (lista por
   defecto en teléfono); zoom; plegar equipos; clic lleva a la ficha.
8. «Diseñar»: arrastrar o elegir «Reporta a», confirmación con efectos, estilos guardados por empresa.
9. Descarga PNG y PDF de lo que se ve.
10. Ayuda en el Centro de ayuda.

## Reglas
- 🧭 Criterio: el árbol nunca se cuelga por un círculo ya existente: lo marca («Revisar jefe de X»).
- 🧭 Criterio: un jefe dado de baja o de otra empresa no se muestra; su equipo aparece arriba con «Sin jefe activo».
- 🧭 Criterio: si en un departamento varias personas reportan fuera de él, la tarjeta muestra a todas como responsables.
- Las vacantes en «Por persona» quedan para después: hoy no se sabe a quién reportan (❓ PENDIENTE: agregar «reporta a»
  a la vacante).
- Sin datos sensibles en la tarjeta (solo nombre, puesto, departamento, unidad y foto).

## Qué pasa si…
- Dos personas de RH mueven a la misma persona a la vez → gana el último, ambos quedan en el historial.
- La empresa tiene 1,000 empleados → una sola consulta; la vista abre plegada a 3 niveles; se mide el tiempo.
- Un empleado no tiene foto → círculo con sus iniciales.
- La unidad se renombró y ya no coincide el texto → aparece en «Sin unidad».

## Pruebas
- Backend con BD (RED primero): aislamiento entre empresas, círculo rechazado (organigrama y ficha), jefe de baja,
  historial, efectos, diseño por empresa.
- Frontend: reglas puras (árbol, puestos, departamentos, círculos) en unitarias; `verify-organigrama.mjs` 1440/390 en CI.
