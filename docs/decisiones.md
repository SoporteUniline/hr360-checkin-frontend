# Decisiones

### D-001 · plataforma · 2026-11-13
**Decisión:** instalar el método Uniline (CLAUDE.md, AGENTS.md, `.claude/` con skills, roles y hooks; sincronizador `.uniline/`) desde `DiegoUniline/uniline-plantilla@c96965d`.
**Quién:** dueño (petición directa).
**Evidencia:** PR SoporteUniline/hr360-checkin-frontend#39.

### D-002 · jornadas · 2026-11-13
**Decisión:** el motor de cálculo de jornadas y las tablas nuevas viven en el backend `redlab_back` (una sola fuente de verdad para asistencia).
**Quién:** dueño (respuesta a P-001: A).
**Pendiente:** owner/repo del backend para agregarlo a la sesión.

### D-008 · organigrama · 2026-12-18
**Decisión:** en el organigrama, «Diseñar» cambia de verdad el jefe inmediato del empleado (`empleados.id_jefe_inmediato`), siempre con confirmación. No es un borrador aparte.
**Quién:** dueño («Que lo cambie pero que pida confirmación», 18/12/2026), después de aprobar el mockup («Aprobado»).
**Por qué importa:** el jefe inmediato lo usan unos 30 archivos (permisos y su aprobación por WhatsApp, Mi equipo, tareas, asistencia, actas, evaluaciones y talento, Clima/NOM-035, avisos, comunicados, inducción). La confirmación debe decir lo que cambia.
**💡 PROPUESTO:** los «escenarios» (borradores de reestructura sin efecto) quedan para después, si el dueño los pide.

### D-007 · reclutamiento · 2026-12-17
**Decisión (responde D12):** la calificación es 100% configurable por quien arma el cuestionario: estilo (números, estrellas, caritas, puntos o solo etiquetas), número de niveles y nombre de cada nivel; nada fijo. Además, **RH tiene la última palabra**: el agente es un asistente; cualquier respuesta o calificación que haga el agente se puede corregir en RH.
**Quién:** dueño, al revisar el mockup F2 («Que la gente configure 100% todo con estrellitas con caritas con puntos… el agente es un asistente»).
**💡 PROPUESTO en el mockup (por aprobar):** de 2 a 10 niveles; escalas guardadas de la empresa para reusar; lo que anotó el agente queda en el historial con quién y cuándo lo corrigió; el agente solo sugiere calificación si RH lo activa en la pregunta.

### D-006 · reclutamiento · 2026-12-17
**Decisión:** al contratar a alguien que ya fue empleado de la empresa y está de baja, **RH decide**: el sistema avisa con los datos de la ficha anterior y RH elige reactivarla o crear una nueva. Nada se une solo.
**Quién:** dueño (respuesta a OT-001c).

### D-005 · reclutamiento · 2026-12-17
**Decisión:** se aprueba el nuevo orden de fases (D9 de la propuesta): F0 correcciones → F1 vacante como centro → F2 cuestionario único → F3 entrevista universal → F4 IA sobre la entrevista → F5 proceso configurable → F6 agenda universal → F7 seguimiento → F8 persona → F9 documentos → F10 oferta y contratación → F11 reportes. Sustituye el orden de D-003.
**Quién:** dueño («Aprobar nuevo orden»).
**Consecuencia:** OT-001b se cierra en F0 como falso positivo (el cruce entre mensajes no ocurre: lista y guardado usan la misma carga por turno; los números no se guardan entre mensajes). El agente pasa a identificar preguntas por id dentro de F2, junto con el banco único. 🧭 Criterio: no se cambia ahora el prompt del agente en vivo porque F2 lo rehace.
**Pendiente:** D10–D11 se preguntan en F2/F3 (D12 resuelta en D-007).

### D-004 · reclutamiento · 2026-12-17
**Decisión (requisito del dueño):** entrevista universal. Las preguntas de cada vacante sirven para entrevistas humanas y automatizadas, sin importar el origen del candidato (página, bolsa, WhatsApp, alta manual). En la ficha de cualquier candidato: «Iniciar entrevista» / «Continuar entrevista». El entrevistador consulta las preguntas, ve lo que obtuvo la IA, registra respuestas, agrega preguntas durante la entrevista, deja observaciones privadas, califica con los criterios configurados, guarda y continúa, hace 2.ª o 3.ª entrevista con otros responsables, pide sugerencias a la IA y obtiene un resumen. Las preguntas improvisadas pertenecen a esa entrevista y pueden pasar al banco de la vacante con permiso. Por pregunta se configura quién la hace: agente, RH o cualquiera. Todo debe funcionar sin WhatsApp ni IA; la IA es opcional.
**Quién:** dueño (mensaje del 17/12/2026). Debe quedar en el plan maestro antes de seguir desarrollando.
**Análisis y mockup:** sección 13 de la propuesta (artifact privado del dueño) y su mockup `entrevista.html`. Hoy hay dos bancos de preguntas (`wa_vacante_preguntas` para el agente y `rec_vacantes.preguntas` para la página), dos almacenes de respuestas (`wa_respuestas`, que exige conversación de WhatsApp, y `rec_respuestas`, en un JSON por postulación) y ninguna captura de entrevista humana.
**✅ Aprobado en D-005 (D9):** nuevo orden: F0 → F1 vacante → F2 cuestionario único (antes F5) → F3 entrevista universal (nueva) → F4 IA sobre la entrevista (antes F6 y F7) → F5 proceso configurable → F6 agenda → F7 seguimiento → F8 persona → F9 documentos → F10 oferta → F11 reportes.
**❓ PENDIENTE:** D10 quién ve las observaciones privadas; D11 permiso para sumar preguntas al banco; D12 resuelta en D-007 (escala configurable).

### D-003 · reclutamiento · 2026-12-17
**Decisión:** se aprueba el modelo general del rediseño de Reclutamiento (vacante como centro, etapas configurables con tipo de sistema, modalidad de entrevista por ronda, cuestionario y respuestas únicos, agenda universal, seguimiento, persona única, documentos previos, oferta con versiones) y el orden de fases F0–F11. Se empieza por F0.
**Quién:** dueño («Aprobar modelo y F0»).
**Pendiente:** decisiones D2–D8 de la propuesta (se piden en la fase que las necesite).
