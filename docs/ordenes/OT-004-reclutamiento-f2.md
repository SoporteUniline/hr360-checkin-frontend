# OT-004 · Reclutamiento F2 «Cuestionario único» · 2026-12-17

- **Origen:** plan aprobado D-005 (F2). Mockup aprobado por el dueño el 17/12/2026 («Aprobado»), con su decisión
  D-007 (escala 100% configurable; RH tiene la última palabra sobre el agente).
- **Estado:** aprobada por el dueño el 17/12/2026 («Si»). **Subida 1 en DEV** (17/12/2026: backend PR #314, run 50171619120; frontend
  PR #496, run 50171654249; todo en verde); la migración `20271216_reclutamiento_cuestionario.sql` la corre el dueño. Subida 2 después.

## Avance de la subida 1 (17/12/2026)
- **F2a backend** (rama `claude-diego`, commit e4f6d16): tablas `rec_escalas`, `rec_cuestionario_preguntas`,
  `rec_cuestionario_versiones`; reglas puras (`cuestionarioReglas.js`), datos (`cuestionario.js`), escalas
  (`escalas.js`); rutas GET/PUT cuestionario, POST juntar, GET/POST/PUT escalas; escritura doble a
  `rec_vacantes.preguntas` y `wa_vacante_preguntas`; el PUT de la vacante y el del agente rechazan cambiar preguntas
  de una vacante que ya usa el Cuestionario (409 `USA_CUESTIONARIO`); duplicar vacante copia el cuestionario.
  🧭 Criterio: el relleno se hace la primera vez que se abre o guarda el cuestionario de cada vacante (con la vacante
  bloqueada), no con un relleno masivo en SQL — porque así no hay ventana en que la vacante quede a medias.
  Pruebas: `cuestionarioBd` RED→GREEN 10/10 (MySQL), `cuestionarioReglas` 7/7; suite BD 828/0; grupo rápido 1824/0.
- **F2b pantalla** (rama `claude/quirky-goldberg-6bfj23`): «Cuestionario» en Vacante › Configuración, en el asistente
  de alta (paso «Cuestionario», se guarda después de la vacante) y en WhatsApp › Enlaces («Cuestionario de X»);
  editor con dónde se pregunta, uso, regla del filtro, texto para WhatsApp, qué buscar y escala (números, estrellas,
  caritas, puntos o etiquetas; 2–10 niveles con nombre; vista previa; guardar como escala de la empresa); «Juntar en
  una» / «Dejar separadas»; «Copiar de otra vacante»; sugerencias de la IA. Se retiró `QuestionBuilder.jsx`.
  Pruebas: `test-reclutamiento-cuestionario` 7/7 y adaptador RED→GREEN (ya no envía `preguntas`), en CI;
  `verify-reclutamiento-f2.mjs` 1440/390 en verde y en CI; `verify-reclutamiento-f1` ahora espera «Cuestionario».
- Verificaciones fuera de CI que siguen usando la pantalla anterior («Preguntas de la entrevista»):
  `verify-reclutamiento-real.mjs`, `verify-whatsapp-lumo*.mjs` y las secciones de preguntas de `verify-whatsapp.mjs`
  completo. ❓ PENDIENTE: actualizarlas o retirarlas (no corren en CI).

## Objetivo
Una sola lista de preguntas por vacante para la página, la bolsa, el asistente de WhatsApp y la entrevista; cada
respuesta guarda su origen, su autor y la versión de la pregunta; RH corrige y califica con la escala que configure.

## Lo que hay hoy (comprobado en código)
- **Formulario web:** `rec_vacantes.preguntas` (JSON, máx. 30, id de texto), versión de TODO el formulario
  (`version_formulario`); respuestas en `rec_respuestas.respuestas` (JSON, una fila por postulación)
  (`services/panel/reglas.js`, `services/panel/vacantes.js`, `controllers/vacante/read.js`).
- **Agente de WhatsApp:** `wa_vacante_preguntas` (filas, id numérico, sin versión; el PUT borra y vuelve a insertar
  conservando el id si texto+tipo no cambian; máx. 8 filtros / 20 en total) y respuestas en `wa_respuestas`
  (por entrevista, con `texto_pregunta` copiado y origen) (`services/whatsapp/datosAgente.js:52-101, 493-545`).
- **El agente identifica la pregunta por su número en la lista** (`herramientas.js:88, 129, 252-253`:
  `c.preguntas[numero - 1]`), no por id.
- Requisitos (`wa_vacante_requisitos.regla.id_pregunta`) y citas dependen del id numérico de la pregunta del agente.
- No hay puente: quien se postula por la página y luego escribe por WhatsApp vuelve a contestar todo.
- Permisos del panel: solo «RH de la empresa» (`soloRH`); no hay permisos por acción.

## Partes (dos subidas a DEV; cada una con su prueba y sin romper lo de hoy)

### Subida 1 · F2a backend del cuestionario + F2b pantalla «Cuestionario»
- **BD (migración aditiva y reversible; te muestro el SQL antes; tú la corres en DEV y luego en PROD):**
  - `rec_cuestionario_preguntas`: por vacante y empresa; texto, texto para WhatsApp, tipo, opciones, obligatoria,
    dónde se pregunta (página, WhatsApp, entrevista), uso (dato, filtro con regla, se califica), qué buscar, escala,
    «el asistente sugiere», orden, versión actual, activa; liga al id viejo de la página y al del agente.
  - `rec_cuestionario_versiones`: cada versión de cada pregunta tal como estaba (texto, tipo, opciones, escala, regla).
  - `rec_escalas`: escalas guardadas de la empresa (nombre, estilo, niveles 2–10, nombre de cada nivel).
- **Relleno:** cada pregunta actual (página y agente) pasa a ser versión 1 con su id anterior. Se juntan solas solo
  las idénticas (mismo texto normalizado, tipo y opciones); las parecidas quedan separadas y se sugiere «Juntar».
- **Servidor:** `GET/PUT /reclutamiento/panel/vacantes/:id/cuestionario`, `POST …/cuestionario/juntar`,
  `GET/POST/PUT /reclutamiento/panel/escalas`. Cambiar texto, tipo, opciones, regla o escala de una pregunta con
  respuestas crea versión nueva. Límites de hoy: 30 en página, 20 en WhatsApp, 8 filtros.
- **Compatibilidad:** al guardar, el servidor escribe también en `rec_vacantes.preguntas` y `wa_vacante_preguntas`
  (conservando ids), así página, bolsa, agente y requisitos siguen funcionando sin cambios en esta subida.
- **Pantalla:** Vacante › Configuración › «Cuestionario» reemplaza «Formulario de postulación» y «Preguntas de la
  entrevista»; editor con dónde se pregunta, uso, regla, texto para WhatsApp, qué buscar y escala configurable
  (números, estrellas, caritas, puntos o etiquetas; 2–10 niveles; nombres; vista previa; escala guardada);
  aviso de unión con «Juntar en una» / «Dejar separadas»; «Copiar de otra vacante». El asistente de alta de vacante
  y WhatsApp › Enlaces de vacantes (`EnlacesVacantes.jsx`, hoy con `EditorEntrevista`) usan el mismo editor.

## Avance de la subida 2 (18/12/2026)
El dueño aprobó dividirla («Si, empieza con la 2a»): **2a** respuestas, corregir y calificar sin tocar al asistente;
**2b** asistente (no repetir lo contestado en la página y calificación sugerida), después.
- **2a construida** (backend `claude-diego` 082f006; frontend en `claude/quirky-goldberg-6bfj23`):
  migración `20271218_reclutamiento_respuestas.sql` (solo agrega `rec_respuestas_cuestionario`, `rec_respuestas_cambios`
  y `'rh'` en `wa_respuestas.origen`); `GET/PUT /reclutamiento/panel/postulaciones/:id/respuestas`; ficha del candidato ›
  «Respuestas» en el orden del cuestionario con origen, fecha y versión, «Corregir» (motivo e historial; lo del asistente
  también en `wa_respuestas` y se recalifica), «Anotar respuesta» y calificar con la escala; «Datos de contacto» aparte.
  🧭 Criterio: la copia de respuestas se hace al abrir «Respuestas» (no en los 4 lugares que las guardan) — porque así no
  se tocan el envío de la página ni el asistente, y la versión se calcula con la fecha de la respuesta. Las únicas
  líneas del asistente que cambian: no pisar una respuesta corregida por RH y borrar estas respuestas al retirar el aviso.
  Pruebas: backend `respuestasBd` RED→GREEN 9/9 (MySQL), `respuestasReglas` 6/6, suite BD 837/0, grupo rápido 1809/0;
  frontend `test-reclutamiento-respuestas` 5/5 y `verify-reclutamiento-respuestas` 1440/390 (en CI).

### Subida 2 · F2c respuestas únicas + F2d agente por id
- **BD (aditiva):** `rec_respuestas_cuestionario` (postulación o entrevista de WhatsApp, pregunta, versión, valor,
  archivo, origen página|whatsapp|formulario|rh, autor, fecha, calificación, calificación sugerida, quién calificó) y
  `rec_respuestas_cambios` (valor o calificación anterior, nuevo, motivo, quién, cuándo).
- **Relleno:** respuestas web y del agente históricas se copian con su origen y versión; las viejas no se borran.
- **Escritura:** postulación web, agente y formulario por enlace escriben también aquí (además de lo de hoy).
- **No repetir:** si el candidato ya respondió una pregunta en la página (se liga por teléfono, como hoy), el agente
  no se la vuelve a hacer.
- **Agente por id:** herramientas y prompt usan el id de la pregunta (no el número de lista); usa el texto para
  WhatsApp si existe; sugiere calificación solo si la pregunta lo tiene activo.
- **Ficha › «Respuestas»:** lista en el orden del cuestionario con origen, fecha y versión; pendientes con dónde se
  preguntan; «Corregir respuesta» en lo que anotó el agente (con motivo e historial; un filtro se vuelve a revisar);
  calificar con la escala de la pregunta; sugerencia del asistente visible y RH decide.

## 🧭 Criterios tomados (avisados)
- Cuestionario por vacante + «Copiar de otra vacante» (plan F2 y mockup de entrevista aprobados).
- Respuestas web antiguas (D5): se copian al cuestionario, como mostró el mockup aprobado; el original queda intacto.
- Permiso (D11): por ahora edita el cuestionario quien hoy edita la vacante (RH de la empresa); el permiso propio
  llega con los permisos por acción (D7), sin cambiar datos.
- Sin interruptor por empresa: la escritura doble mantiene funcionando lo de hoy y la reversa es regresar el código.

## Fuera de F2
Entrevista universal y rondas (F3), observaciones privadas (D10), IA sobre la entrevista (F4), proceso configurable (F5).

## Reglas
Empresa siempre de la sesión; preguntas o respuestas de otra empresa → 404; nada se borra; cada cambio con historial;
el agente nunca tiene la última palabra; producción solo con autorización; migraciones solo las corre el dueño.

## Criterios de aceptación
- Dado una vacante con formulario y preguntas del agente, al migrar se ve una sola lista con las mismas respuestas.
- Dado una pregunta con 17 respuestas, al cambiar su texto queda versión 2 y las 17 siguen en versión 1.
- Dado una pregunta marcada solo «Entrevista», no aparece en la página ni la hace el agente.
- Dado una candidata que respondió 4 en la página, cuando escribe por WhatsApp el agente solo hace las que faltan.
- Dado una respuesta del agente, RH la corrige con motivo y se ve «Corregida por … · el asistente había anotado …».
- Dado una escala de 3 caritas, al calificar se muestran 3 caritas con sus nombres.
- Qué pasa si se borra una pregunta con respuestas → se desactiva (no se borra) y sus respuestas siguen visibles.
- Qué pasa si una conversación está a media entrevista al cambiar el cuestionario → sigue con sus preguntas por id.

## Pruebas
- Backend con MySQL: relleno (idénticas se juntan, parecidas no), versiones, límites, empresa ajena, escritura doble,
  no repetir, corregir con historial, agente por id (RED primero en cada una).
- Unidad frontend (escalas, adaptador) y navegador 1440/390 (`verify-reclutamiento-f2.mjs`, en CI).
- Siguen en verde: verify f0/f1, agendar, escribir-whatsapp, recontratar, verify-whatsapp, bolsa y pruebas del agente.
