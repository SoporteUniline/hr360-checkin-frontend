# OT-004 · Reclutamiento F2 «Cuestionario único» · 2026-12-17

- **Origen:** plan aprobado D-005 (F2). Mockup aprobado por el dueño el 17/12/2026 («Aprobado»), con su decisión
  D-007 (escala 100% configurable; RH tiene la última palabra sobre el agente).
- **Estado:** 💡 por aprobar (orden de trabajo).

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
