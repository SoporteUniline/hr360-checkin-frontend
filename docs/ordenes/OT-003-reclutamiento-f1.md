# OT-003 · Reclutamiento F1 «La vacante como centro»

- **Origen:** plan aprobado D-005 (F1). Mockup aprobado por el dueño el 17/12/2026 («Aprobar mockup F1»):
  pestañas de la vacante Candidatos · Publicación · Configuración; Candidatos en tabla y Kanban con indicadores;
  paginación en el servidor; mover y descartar varios con validación; Selección y Contrataciones dentro de Candidatos.
- **Estado:** aprobada por el dueño («Aprobar OT-003», 17/12/2026). **Construida** y **en DEV** el 17/12/2026 (pedido del dueño «Subir OT-003 a
  DEV»): backend PR #312 → CI/CD — Backend Dev run 50145899385 en verde (rápidas, BD, deploy, Health Check); frontend
  PR #494 → CI/CD — Dev run 50146575932 en verde (el grupo navegador 3/6 falló una vez por tiempo en
  `verify-empleado-adamia`, ajena a F1, pasa 2/2 en local; reintento en verde). **Publicada en producción** el 17/12/2026 con autorización del dueño: backend PR #313 → Deploy
  Backend run 50151227361; frontend PR #495 → Deploy run 50151710214 (pruebas completas, deploy y Health Check en
  verde; main igual a dev en ambos). Evidencia:
  - F1a backend (`claude-diego`): `tests/candidatosPanelBd.test.cjs` RED (ruta inexistente) → GREEN 12/12; 2,000
    postulaciones ≈15 ms por página; EXPLAIN: proceso por `eq_ref`; postulaciones con el mismo acceso que `/resumen`
    (índices de producción ❓ sin comprobar desde aquí; no se propuso migración). Grupo rápido 1774/0 fallos; suite con
    BD 817/0 fallos; ESLint limpio.
  - F1b/F1c frontend: `verify-reclutamiento-f1.mjs` (nuevo, en CI) en verde 1440/390; `verify-reclutamiento-f0`,
    `-agendar` (adaptada: título «Candidatos» y lista del servidor), `-escribir-whatsapp`, `-recontratar`,
    `verify-whatsapp` (agenda) y `verify-catalogos-faltantes` en verde; unidad reclutamiento + ayuda 46/46; compilación OK.
  - Observación (no es parte de F1): a 390 px la tira común de pestañas (`PestanasFicha`) deja «Configuración» a medio
    ver y se desliza de lado, igual que en las demás fichas.

## Lo que hay hoy (comprobado en código)
- La vacante tiene 5 pestañas (`VacancyDetail.jsx`: vacancy, form, candidates, whatsapp, publication).
- `GET /reclutamiento/panel/resumen` trae las postulaciones de la empresa (página fija de 500) y el panel filtra,
  ordena y pagina en el navegador (`CandidatesView`, `SelectionBoard`).
- Menú: Dashboard, Vacantes, Candidatos, Selección, Entrevistas, Contrataciones, Catálogos.
- Mover etapa: una por una (`PUT /postulaciones/:id/etapa` → `cambiarEtapa`, con historial y agente de WhatsApp).
- Índices existentes: `rec_postulacion_proceso (id_empresa, etapa)` y `(id_vacante, etapa)`; `rec_eventos (id_postulacion, id)`.
  Índices de `postulaciones` en producción: ❓ no comprobado (se mide con EXPLAIN en DEV antes de proponer uno).

## Partes (una sola subida a DEV al final; backend primero porque es compatible)

### F1a · Backend
1. `GET /reclutamiento/panel/postulaciones?vacante=&etapa=&origen=&q=&orden=&pagina=&por_pagina=` → `{ datos, total,
   conteos_por_etapa, pagina, por_pagina }`. Empresa de la sesión; vacante ajena → 404; `por_pagina` 25/50/100 (tope 100);
   búsqueda por nombre, correo o teléfono; orden por nombre, etapa, postulación o última actividad. Incluye a los de
   WhatsApp sin proceso con el mismo criterio de conteo único de OT-001a (`conteo.mjs` / servidor).
2. `POST /reclutamiento/panel/postulaciones/etapa-varias { ids (máx. 100), etapa, motivo? }` → `{ movidos, omitidos:
   [{ id, razon }] }`. Cada una pasa por `cambiarEtapa` (historial, agente). Contratado no se permite (se contrata una
   por una); ya contratadas, ajenas o en la misma etapa se omiten con su razón. Descartar acepta un motivo para todas.
3. Pruebas con MySQL real: filtros, orden, página, conteos, empresa ajena, 2,000 postulaciones (tiempo medido y EXPLAIN),
   mover varios (omitidos, historial, agente detenido al descartar), RED antes de construir.
4. Sin migración salvo que el EXPLAIN pida un índice; si lo pide, se te muestra antes (las migraciones las corres tú).

### F1b · Frontend: vacante y Candidatos
1. Pestañas de la vacante: Candidatos (abre primero) · Publicación · Configuración (Datos, Formulario y WhatsApp juntos,
   con los mismos componentes de hoy).
2. Candidatos (vacante y global): franja con total, barra por etapa (filtra) y lugares libres; filtros en caja
   (búsqueda, etapa, origen; en global también vacante); Tabla | Kanban; todo en la dirección (Regla 1, OT-001a).
3. Tabla: candidato y origen, (vacante en global), etapa, postulación, última actividad, botón según etapa; paginación
   del servidor; selección con «Mover a…» / «Descartar» / «Quitar selección» y diálogo que avisa qué se omite.
4. Kanban: arrastrar en escritorio (a Descartado pide motivo con `DialogoDescartar`; a Contratado abre «Contratar»);
   en celular, etapa a mostrar y «Mover a…» por tarjeta. Reutiliza lo de `SelectionBoard`.
5. 390 px sin desbordes, botones de 44 px, colores por intención.

### F1c · Menú y redirecciones
- Menú: «Dashboard» → «Resumen»; quitar Selección y Contrataciones (Candidatos los absorbe).
- `/seleccion` → `/candidatos?vista=kanban`; `/contrataciones` → `/candidatos?etapa=oferta,contratado`;
  `?seccion=vacancy|form|whatsapp` → `?seccion=configuracion` (conservando el resto de la dirección).
- Ayuda: `candidatos-y-seleccion.md` y `contratar.md` con las rutas nuevas.

## Pruebas (no se quita ninguna; se adaptan a su lugar nuevo)
- Unidad de lo nuevo en `src/lib/reclutamiento` (dirección ↔ filtros, resumen de omitidos).
- Navegador 1440/390 (nuevo `verify-reclutamiento-f1.mjs`, en CI): pestañas, tabla paginada, filtros en la dirección,
  Kanban (arrastrar y «Mover a…»), mover varios con omitidos, descartar varios con motivo, redirecciones.
- `verify-reclutamiento-f0`, `-agendar`, `-escribir-whatsapp`, `-recontratar` y `verify-whatsapp` (agenda) siguen en
  verde; lo de Selección pasa a la vista Kanban de Candidatos.

## Fuera de F1
Agenda (F6), Seguimiento y responsable (F7), cuestionario único (F2), proceso configurable (F5), Catálogos → Configuración.

## Reglas
Empresa siempre de la sesión; registros ajenos → 404/omitidos; historial de cada cambio; sin mensajes a candidatos;
producción solo con autorización.
