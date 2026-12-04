// Páginas de módulo con video (29/11/2026): 12 módulos estrella, cada uno con un video de 15 s en formato computadora
// (1280×720) y otro en celular (540×960). Los videos se hicieron con las pantallas reales del sistema y datos de
// ejemplo (personas y montos inventados); viven en /public/landing/videos/{video}-escritorio.mp4 y -movil.mp4, con su
// póster .webp al lado. Regla de docs/pagina-inicio.md: solo funciones en producción y textos verificados.
// «reloj-checador» ya tenía página de detalle (src/lib/sitio/detalles.js): ahí solo se agregan los videos.

export const MODULOS_VIDEO = [
  {
    slug: "reloj-checador", video: "reloj", nombre: "Reloj checador facial", categoria: "Control de tiempo", color: "#2c56e8",
    titulo: "Checa con tu rostro.", acento: "Solo dentro de la geocerca.",
    lead: "Tu gente checa con su cara desde el celular o una tablet. ADAMIA valida el rostro y la ubicación, y la entrada llega a RH al instante.",
    resumen: ["Checada con rostro desde el celular o una tablet"],
    alt: "Video: una persona checa su entrada con el rostro en el celular; se valida que está dentro de la geocerca y la checada aparece en el reloj de la empresa.",
  },
  {
    slug: "monitor-en-vivo", video: "monitor", nombre: "Monitor en vivo", categoria: "Control de tiempo", color: "#2c56e8",
    titulo: "Toda tu operación,", acento: "en vivo.",
    lead: "Quién trabaja, quién está en comida, quién no ha llegado y quién pide atención: al momento y sin llamar a nadie.",
    resumen: ["Contadores de trabajando, en comida, por entrar y no han llegado", "Personas agrupadas por lo que necesita atención", "Se actualiza solo, sin recargar"],
    puntos: [
      { t: "Lo urgente primero", d: "Arriba aparece quien no ha llegado o ya se pasó de su comida, para que actúes antes de que sea un problema." },
      { t: "La jornada de cada persona", d: "Entrada, horario y cuánto lleva de su jornada, con avisos de retardo y hora extra." },
      { t: "Toca y corrige", d: "Abre el reloj del día de cualquier persona para revisar sus checadas." },
      { t: "Todas tus sucursales", d: "Filtra por área y ve a todo tu equipo, esté donde esté." },
    ],
    faq: [
      { p: "¿Necesito recargar la página?", r: "No. El monitor se actualiza solo mientras lo tienes abierto." },
      { p: "¿Qué pasa cuando alguien no llega?", r: "Aparece en «Requiere atención» con cuánto tiempo lleva de retraso, para que lo resuelvas a tiempo." },
    ],
    alt: "Video: el monitor muestra contadores de personas trabajando, en comida y que no han llegado; una persona checa y su estado cambia al instante.",
  },
  {
    slug: "horas-extra", video: "horas", movil: "semana", nombre: "Horas extra", categoria: "Control de tiempo", color: "#2c56e8",
    titulo: "Horas extra,", acento: "según la ley.",
    lead: "ADAMIA cuenta las horas trabajadas contra el límite legal de cada semana y separa las extra al doble y al triple. Tú solo autorizas.",
    resumen: ["Horas trabajadas contra el límite legal de cada año", "Dobles y triples según la Ley Federal del Trabajo", "Autoriza o marca como reposición en un clic"],
    puntos: [
      { t: "Reporte de horas", d: "Trabajadas, programadas, extra al doble, extra al triple y por autorizar, por persona y por semana." },
      { t: "Alertas de ley", d: "Te avisa cuando alguien pasa de 4 horas extra en un día o de 12 horas de jornada." },
      { t: "Quién autoriza", d: "Cada hora extra queda con la persona que la autorizó. Solo cuentan las autorizadas." },
      { t: "Tiempo por reponer", d: "Los permisos por horas se descuentan solos cuando la persona trabaja tiempo de más." },
    ],
    faq: [
      { p: "¿Calcula el pago de las horas extra?", r: "El reporte está en horas: dobles y triples según la ley. El pago se arma en Nómina." },
      { p: "¿Qué pasa con las horas que no se autorizan?", r: "No cuentan como extra. Puedes marcarlas como no autorizadas o como reposición." },
    ],
    alt: "Video: el reporte de horas trabajadas muestra horas extra al doble y al triple; se autorizan las horas extra de una persona desde su reloj del día.",
  },
  {
    slug: "vacaciones", video: "vacaciones", nombre: "Vacaciones según la ley", categoria: "Ausencias", color: "#16a34a",
    titulo: "Vacaciones", acento: "sin Excel.",
    lead: "Los días disponibles se calculan con la tabla de la LFT según la antigüedad. Tu gente los pide desde su celular y el jefe aprueba en un clic o desde WhatsApp.",
    resumen: ["Días disponibles con la tabla de la LFT", "Solicitud desde la app del empleado", "Aprobación en el panel o por WhatsApp"],
    puntos: [
      { t: "Saldo siempre al día", d: "Cada persona ve cuántos días le quedan; RH ve los de todos." },
      { t: "Pide en segundos", d: "Elige fechas desde el celular y la solicitud llega a su jefe." },
      { t: "Aprueba donde estés", d: "En el panel de solicitudes de tu equipo o directo desde WhatsApp." },
      { t: "Planeación del año", d: "Un calendario para que no falte nadie clave en temporada alta." },
    ],
    faq: [
      { p: "¿Cómo sabe cuántos días le tocan a cada quien?", r: "Con la fecha de ingreso y la tabla de vacaciones de la Ley Federal del Trabajo." },
      { p: "¿El jefe necesita entrar a ADAMIA para aprobar?", r: "No es necesario: puede aprobar o rechazar desde WhatsApp." },
    ],
    alt: "Video: una persona pide vacaciones desde su celular; en la computadora su jefe la aprueba y llega otra solicitud por WhatsApp.",
  },
  {
    slug: "permisos", video: "permisos", nombre: "Permisos por día u hora", categoria: "Ausencias", color: "#16a34a",
    titulo: "Permisos por día", acento: "o por horas.",
    lead: "Llegar tarde, salir antes o faltar, con o sin goce. Todo queda registrado y se refleja solo en la asistencia.",
    resumen: ["Permisos por día completo o por unas horas", "Con o sin goce de sueldo", "Aprobación del jefe, también por WhatsApp"],
    puntos: [
      { t: "Unas horas", d: "Para llegar tarde, salir antes o salir y regresar el mismo día." },
      { t: "Sin papelitos", d: "La solicitud, el motivo y la respuesta quedan en el historial." },
      { t: "Asistencia correcta", d: "El permiso aprobado se aplica a la asistencia: no cuenta como falta ni retardo." },
      { t: "Tiempo por reponer", d: "Si el permiso se repone, ADAMIA lleva la cuenta de lo que se debe." },
    ],
    faq: [
      { p: "¿Quién aprueba los permisos?", r: "El jefe de cada persona, desde el panel o por WhatsApp; RH ve todos." },
      { p: "¿El empleado ve si ya se aprobó?", r: "Sí. En su app ve cada solicitud como pendiente, aprobada o rechazada." },
    ],
    alt: "Video: una persona pide salir temprano por unas horas desde su celular; su jefe aprueba el permiso desde la computadora y por WhatsApp.",
  },
  {
    slug: "nomina", video: "nomina", nombre: "Nómina", categoria: "Personal", color: "#5a3cf4",
    titulo: "Nómina en minutos,", acento: "con la asistencia real.",
    lead: "ADAMIA calcula días, faltas, retardos, horas extra, bonos y descuentos con las checadas del periodo. Tú revisas, autorizas y cada quien firma su recibo desde su celular.",
    resumen: ["Calculada con las checadas reales del periodo", "Bonos, descuentos y préstamos incluidos", "Recibos que se firman desde el celular"],
    puntos: [
      { t: "Crear y calcular", d: "Elige la periodicidad y las fechas: ADAMIA arma la nómina de todo tu equipo." },
      { t: "Revisa antes de pagar", d: "Neto a pagar, transferencias, efectivo, faltas y horas extra por persona." },
      { t: "ISR e IMSS", d: "La pre-nómina formal calcula ISR e IMSS para que la valides con tu contador." },
      { t: "Recibos firmados", d: "Al autorizar, cada persona recibe su recibo en PDF para firmarlo." },
    ],
    faq: [
      { p: "¿Los recibos están timbrados?", r: "No. Son recibos de pre-nómina, no CFDI; valida los cálculos con tu contador." },
      { p: "¿Qué periodos maneja?", r: "Semanal, catorcenal, quincenal, mensual, diario y por hora." },
    ],
    alt: "Video: se crea una nómina quincenal, se calcula con la asistencia del periodo, se autoriza y se envían los recibos; el empleado la ve en su celular.",
  },
  {
    slug: "firma-en-linea", video: "firma", movil: "contratos", nombre: "Firma en línea", categoria: "Documentos y equipo", color: "#d97706",
    titulo: "Contratos firmados,", acento: "sin imprimir.",
    lead: "Genera el documento con los datos del empleado y mándalo a firmar. La persona firma con el dedo desde su celular y queda una foto como evidencia.",
    resumen: ["Plantillas que se llenan solas", "Firma con trazo desde el celular", "Foto como evidencia al firmar"],
    puntos: [
      { t: "Generar documentos", d: "Contratos, actas y constancias con nombre, CURP, puesto y salario ya llenos." },
      { t: "Firma con el dedo", d: "Un enlace personal: la persona revisa el documento y firma desde donde esté." },
      { t: "Evidencia", d: "Al firmar se toma una foto; trazo y foto quedan guardados con el documento." },
      { t: "Estado de cada firma", d: "Ve qué está por firmar y qué ya se firmó, sin perseguir a nadie." },
    ],
    faq: [
      { p: "¿La persona necesita instalar algo?", r: "No. Firma desde el enlace en su celular o computadora." },
      { p: "¿Qué documentos puedo mandar a firmar?", r: "Contratos, actas administrativas, recibos de pago y las plantillas de tu empresa." },
    ],
    alt: "Video: se genera un contrato con los datos del empleado, la persona lo firma con el dedo en su celular y aparece como firmado con su foto de evidencia.",
  },
  {
    slug: "expediente-360", video: "expediente", nombre: "Expediente 360°", categoria: "Personal", color: "#5a3cf4",
    titulo: "Todo de cada persona,", acento: "en un solo lugar.",
    lead: "Datos, documentos, contratos, permisos, vacaciones y asistencia de cada persona, sin carpetas ni archiveros.",
    resumen: ["Ficha completa de cada persona", "Documentos con su vigencia", "Historial de permisos, asistencias y contratos"],
    puntos: [
      { t: "Ficha completa", d: "Información personal, laboral, contacto y dirección en una sola vista." },
      { t: "Documentos", d: "INE, comprobantes, contratos y recibos firmados, con aviso de los que están por vencer." },
      { t: "Historial", d: "Permisos, asistencias, entradas y salidas, vacaciones, actas y finiquitos por pestaña." },
      { t: "Directorio", d: "Busca a cualquier persona y salta de un expediente a otro en segundos." },
    ],
    faq: [
      { p: "¿Puedo agregar datos propios de mi empresa?", r: "Sí, con campos personalizados en la ficha de cada persona." },
      { p: "¿Quién puede ver los expedientes?", r: "Solo los usuarios a los que les des permiso." },
    ],
    alt: "Video: el panel de empleado muestra la ficha de una persona con su asistencia, información laboral y la lista de documentos con su vigencia.",
  },
  {
    slug: "reclutador-ia", video: "reclutador", nombre: "Reclutador IA por WhatsApp", categoria: "Talento y cultura", color: "#0f766e",
    titulo: "Tu reclutador", acento: "con IA.",
    lead: "Tus candidatos escriben al WhatsApp de la vacante. Adamia AI les contesta en segundos, los entrevista y les agenda la cita. Tú ves a cada uno calificado y entras cuando hace falta.",
    resumen: ["Contesta y entrevista por WhatsApp", "Califica y agenda entrevistas solo", "Tomas el control del chat cuando quieras"],
    puntos: [
      { t: "Responde en segundos", d: "Sueldo, horario, sucursal más cercana y dudas de la vacante, a cualquier hora." },
      { t: "Califica", d: "Cada candidato queda calificado en comunicación, actitud, experiencia y disponibilidad." },
      { t: "Agenda", d: "Ofrece horarios, agenda la entrevista y manda el recordatorio." },
      { t: "Tú decides", d: "Te avisa cuando un candidato pide hablar con una persona y tomas el control del chat." },
    ],
    faq: [
      { p: "¿Cómo sabe qué contestar?", r: "Con la información de tu vacante: sueldo, horario, sucursales y requisitos." },
      { p: "¿Puedo apagar la IA?", r: "Sí. Puedes apagar el agente o tomar el control de cualquier conversación." },
    ],
    alt: "Video: un candidato escribe por chat, el asistente de IA le contesta, le agenda una entrevista y en ADAMIA aparece calificado; RH toma el control del chat.",
  },
  {
    slug: "clima-laboral", video: "clima", nombre: "Clima laboral y NOM-035", categoria: "Talento y cultura", color: "#0f766e",
    titulo: "Mide el clima", acento: "y actúa.",
    lead: "Encuestas anónimas, pulso diario y el cuestionario oficial de la NOM-035, con un plan de acción sugerido por Adamia AI.",
    resumen: ["Encuestas 100% anónimas", "NOM-035 con nivel de riesgo", "Plan de acción sugerido por IA"],
    puntos: [
      { t: "Pulso diario", d: "Un «¿Cómo te fue hoy?» opcional y anónimo, de un toque." },
      { t: "Resultados claros", d: "% favorable, eNPS, participación y resultados por dimensión." },
      { t: "NOM-035", d: "Cuestionario oficial, nivel de riesgo, buzón y expediente para inspección." },
      { t: "Plan de acción con IA", d: "Adamia AI propone acciones con el porqué y tú las agregas al plan." },
    ],
    faq: [
      { p: "¿Las respuestas son anónimas?", r: "Sí. Nadie de tu empresa ve el nombre junto a las respuestas." },
      { p: "¿Sirve para la inspección de la NOM-035?", r: "Incluye el cuestionario oficial, el nivel de riesgo y el expediente para inspección." },
    ],
    alt: "Video: una persona contesta el pulso y una encuesta anónima desde su celular; en la computadora se ven los resultados y Adamia AI propone un plan de acción.",
  },
  {
    slug: "evaluacion-desempeno", video: "evaluacion", movil: "desempeno", nombre: "Evaluación de desempeño", categoria: "Talento y cultura", color: "#0f766e",
    titulo: "Evaluaciones 360°,", acento: "sin Excel.",
    lead: "Campañas de evaluación con jefe, colaboradores, pares y autoevaluación. Resultados por persona y por categoría, y resúmenes con IA.",
    resumen: ["Evaluaciones 360° con pesos por perspectiva", "Resultados por persona y por categoría", "Borradores y resúmenes con Adamia AI"],
    puntos: [
      { t: "Evalúa en un toque", d: "Escala de 1 a 5 por pregunta, desde el celular o la computadora." },
      { t: "360° real", d: "Jefe, colaboradores, pares y autoevaluación, cada uno con su peso." },
      { t: "Adamia AI", d: "Prepara borradores de comentarios y resume fortalezas y oportunidades." },
      { t: "Objetivos", d: "Objetivos con métrica, peso y avance para cada persona." },
    ],
    faq: [
      { p: "¿Quién ve los resultados?", r: "RH y los jefes según sus permisos; cada persona ve los suyos." },
      { p: "¿La IA califica sola?", r: "No. La IA ayuda a redactar y resumir; la calificación la ponen las personas." },
    ],
    alt: "Video: un jefe evalúa a una persona con la escala del 1 al 5 y Adamia AI le ayuda a redactar; en la computadora se ven los resultados 360° y el resumen.",
  },
  {
    slug: "adamia-ai", video: "ia", nombre: "Adamia AI", categoria: "Tu empresa", color: "#0b1033",
    titulo: "Pregúntale", acento: "a la ley.",
    lead: "Resuelve dudas de la Ley Federal del Trabajo con el texto oficial y el artículo, y dudas de cómo usar ADAMIA.",
    resumen: ["Respuestas con el artículo de la LFT", "Cálculos de aguinaldo, vacaciones y horas extra", "Guías de cómo usar ADAMIA"],
    puntos: [
      { t: "Ley laboral", d: "Pregunta en tus palabras y recibe la respuesta con el artículo exacto." },
      { t: "Con cálculo", d: "Aguinaldo proporcional, días de vacaciones, prima vacacional y más." },
      { t: "Cómo usar ADAMIA", d: "Te lleva a la guía de la pantalla que necesitas." },
      { t: "Siempre a la mano", d: "Un botón en cualquier pantalla del panel." },
    ],
    faq: [
      { p: "¿Sustituye a mi abogado?", r: "No. Es orientación con base en la LFT vigente; no sustituye asesoría legal." },
      { p: "¿Guarda mis preguntas?", r: "Sí, en tu historial, para que vuelvas a consultarlas." },
    ],
    alt: "Video: en el panel se abre Adamia AI, se pregunta cómo calcular un aguinaldo proporcional y responde con el cálculo y el artículo de la ley.",
  },
];

export const RUTA_VIDEOS = "/landing/videos";
export const videoDe = (m, formato) => `${RUTA_VIDEOS}/${formato === "movil" ? (m.movil || m.video) : m.video}-${formato}`;
export const moduloVideo = (slug) => MODULOS_VIDEO.find((m) => m.slug === slug);

// Datos para PaginaDetalle (src/components/landing/sitio/PaginaDetalle.jsx) a partir de un módulo con video.
export const detalleDe = (m) => ({
  ruta: `/funcionalidades/${m.slug}`,
  color: m.color,
  eyebrow: `${m.categoria} · ${m.nombre}`,
  titulo: m.titulo,
  acento: m.acento,
  lead: m.lead,
  resumen: m.resumen,
  bloques: [{ titulo: "Lo que hace por ti", texto: "Funciona con la asistencia, los permisos y los datos que ya tienes en ADAMIA: nada que capturar dos veces.", puntos: m.puntos }],
  faq: m.faq,
});

// «Otras funciones» en las páginas con video: las demás páginas de módulo.
export const OTRAS_VIDEO = MODULOS_VIDEO.map((m) => ({ href: `/funcionalidades/${m.slug}`, nombre: m.nombre, texto: m.resumen?.[0] || m.lead }));

export const metadataDe = (m) => ({
  title: { absolute: `${m.nombre} | ADAMIA` },
  description: m.lead.length > 158 ? `${m.lead.slice(0, 155).replace(/\s+\S*$/, "")}…` : m.lead,
  alternates: { canonical: `/funcionalidades/${m.slug}` },
});
