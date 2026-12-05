// Guías de «Recursos RH» (05/12/2026, docs/marketing-rh.md): artículos fijos del blog en la categoría «Recursos RH». Viven
// en /blog/<slug> como cualquier artículo (BlogPosting, migas, RSS y sitemap) y se listan en /blog/recursos.
// Reglas: solo artículos de la LFT revisados contra el texto de la Cámara de Diputados y resúmenes públicos de ISO; sin
// cifras inventadas; lo que depende de cada empresa se dice así. Nada de esto es asesoría legal.
// `pasos` (opcional): genera además el dato estructurado HowTo. `recursos`: plantillas y generadores relacionados.
const F = {
  lft: { titulo: "Cámara de Diputados · Ley Federal del Trabajo (texto vigente)", url: "https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf" },
  iso9001: { titulo: "ISO · ISO 9001 Quality management systems — Requirements", url: "https://www.iso.org/standard/62085.html" },
  isoPrincipios: { titulo: "ISO · Quality management principles", url: "https://www.iso.org/publication/PUB100080.html" },
  iso9000: { titulo: "ISO · ISO 9001 and related standards — Quality management", url: "https://www.iso.org/iso-9001-quality-management.html" },
};

export const AVISO_RECURSOS = "Esta guía es informativa y no sustituye la asesoría de un abogado laboral o de un consultor certificado. Revisa siempre el texto vigente de la ley o de la norma en su fuente oficial.";
export const CATEGORIA_RECURSOS = "Recursos RH";

export const GUIAS_RECURSOS = [
  {
    slug: "como-redactar-una-politica-de-empresa",
    titulo: "Cómo redactar una política de empresa (con ejemplos)",
    descripcion: "Las 6 partes que toda política interna necesita, cómo escribirlas en una página y ejemplos de asistencia, vacaciones y uso de celular. Con plantilla gratis.",
    categoria: CATEGORIA_RECURSOS,
    fecha: "2026-12-05",
    lectura: "7 min",
    palabras_clave: ["cómo redactar una política de empresa", "política interna ejemplo", "políticas de recursos humanos"],
    resumen: [
      "Una política explica UNA regla interna: para qué existe, a quién aplica, qué se hace, qué no y qué pasa si no se cumple.",
      "Escríbela en una página, en lenguaje claro y con ejemplos; pide acuse de recibo a cada persona.",
      "Si la regla trae sanciones, también debe estar en el reglamento interior de trabajo (art. 423 LFT).",
    ],
    secciones: [
      {
        titulo: "Qué es una política (y qué no es)",
        parrafos: [
          "Una política de empresa es un documento corto que explica cómo se hace algo en tu empresa y por qué: cómo se piden las vacaciones, cuándo se puede usar el celular, cómo funciona el home office. Su objetivo es que todos sepan la regla ANTES de que haya un problema.",
          "No es un contrato ni un reglamento. El contrato fija las condiciones de cada persona; el reglamento interior de trabajo reúne las disposiciones obligatorias del centro de trabajo y lo formula una comisión mixta (arts. 422 a 424 LFT). La política aterriza una regla en el día a día y puede apoyarse en el reglamento.",
        ],
      },
      {
        titulo: "Las 6 partes que toda política necesita",
        parrafos: ["Usa siempre la misma estructura; así cualquier persona encuentra rápido lo que busca:"],
        lista: [
          "**1. Objetivo:** para qué existe, en una o dos frases. «Que todos sepamos cómo pedir vacaciones para que el trabajo no se detenga y nadie se quede sin descansar».",
          "**2. A quién aplica:** áreas, puestos, sucursales y modalidades (presencial, home office).",
          "**3. Qué hacemos:** la regla paso a paso, con tiempos y responsables («Pide tus vacaciones con dos semanas de anticipación a tu jefe directo»).",
          "**4. Qué no está permitido:** las conductas concretas que se evitan.",
          "**5. Si no se cumple:** qué pasa y quién lo aplica. Las medidas disciplinarias deben estar en el reglamento interior; la suspensión no puede pasar de ocho días y la persona tiene derecho a ser oída antes (art. 423, fr. X LFT).",
          "**6. Quién la revisa:** responsable, a quién acudir con dudas y cada cuándo se actualiza.",
        ],
      },
      {
        titulo: "Cómo escribirla para que sí se lea",
        lista: [
          "Una página. Si no cabe, probablemente son dos políticas.",
          "Verbos en presente y en primera persona del plural: «registramos», «avisamos».",
          "Un ejemplo por regla difícil. Los ejemplos resuelven más dudas que las definiciones.",
          "Sin copiar artículos de la ley completos: cita el número y deja que el abogado revise que no contradiga la LFT ni el contrato colectivo, si lo hay.",
          "Fecha, número de versión y quién la autorizó, para saber cuál está vigente.",
        ],
      },
      {
        titulo: "Ejemplos por tema",
        parrafos: [
          "**Asistencia y puntualidad:** hora de entrada y salida, tolerancia, cómo se registra la jornada y a quién avisar si llegas tarde. Desde 2027 el registro de la jornada debe ser electrónico (art. 132, fr. XXXIV LFT; las disposiciones de la STPS rigen desde el 1 de enero de 2027).",
          "**Vacaciones:** cómo y con cuánta anticipación se piden, quién las autoriza y cómo se reparten en temporada alta. Los días que corresponden por antigüedad los fija la ley (arts. 76 a 81 LFT); la política solo organiza cómo se piden.",
          "**Uso de celular:** cuándo y dónde se puede usar, qué pasa en áreas de riesgo y cómo se atiende una llamada urgente.",
          "**Home office:** quién puede hacerlo, con qué equipo, horario de conexión y derecho a la desconexión. El teletrabajo tiene su propio capítulo en la LFT (arts. 330-A a 330-K) y la norma NOM-037-STPS-2023.",
          "**Código de vestimenta:** qué se usa en cada área y por qué (imagen, seguridad), y quién entrega el uniforme si lo hay.",
        ],
      },
      {
        titulo: "Cómo publicarla",
        lista: [
          "Revísala con el jefe del área y, si trae sanciones, con tu abogado.",
          "Preséntala en una junta corta y resuelve dudas.",
          "Pide acuse de recibo firmado (en papel o digital) a cada persona.",
          "Guárdala donde todos la encuentren y avisa cada vez que cambie.",
        ],
        cierre: "En la plantilla gratuita de ADAMIA ya vienen las 6 partes, el control de versiones y el acuse de recibo. Si prefieres empezar con un borrador, «Hazlo con IA» te lo arma en un minuto.",
      },
    ],
    pasos: ["Define el objetivo", "Delimita a quién aplica", "Escribe qué hacemos paso a paso", "Lista lo que no está permitido", "Explica qué pasa si no se cumple", "Nombra a quién la revisa y pide acuse de recibo"],
    faq: [
      { p: "¿Una política es obligatoria por ley?", r: "La ley no exige políticas como tales, pero sí obliga a ciertos temas (por ejemplo, el registro de la jornada o el protocolo contra el acoso sexual, art. 132, fr. XXXI LFT). Las políticas son la forma práctica de explicarlos." },
      { p: "¿Puedo sancionar a alguien por no cumplir una política?", r: "Las disposiciones disciplinarias y su procedimiento van en el reglamento interior de trabajo (art. 423, fr. X LFT). Si la política trae sanciones, asegúrate de que estén en el reglamento y revísalo con tu abogado." },
      { p: "¿Cada cuándo se revisa?", r: "Al menos una vez al año y cada vez que cambie la ley o la forma de trabajar." },
    ],
    fuentes: [F.lft],
    recursos: ["plantilla-politica-de-empresa", "ia-politica", "plantilla-reglamento-interior-de-trabajo"],
  },
  {
    slug: "perfil-de-puesto-vs-descripcion-de-puesto",
    titulo: "Perfil de puesto vs. descripción de puesto: la diferencia con un ejemplo",
    descripcion: "El perfil describe a la persona que necesitas; la descripción, el trabajo que hará. Qué lleva cada uno, para qué sirve y un ejemplo completo. Con plantillas gratis.",
    categoria: CATEGORIA_RECURSOS,
    fecha: "2026-12-05",
    lectura: "6 min",
    palabras_clave: ["perfil de puesto", "descripción de puesto", "diferencia entre perfil y descripción de puesto"],
    resumen: [
      "La descripción de puesto habla del TRABAJO: objetivo, funciones, responsabilidades, indicadores y condiciones.",
      "El perfil de puesto habla de la PERSONA: escolaridad, experiencia, conocimientos y competencias.",
      "Primero se hace la descripción y de ahí sale el perfil; los dos alimentan el contrato, el reclutamiento y la capacitación.",
    ],
    secciones: [
      {
        titulo: "La diferencia en una frase",
        parrafos: [
          "La descripción de puesto responde «¿qué se hace en este puesto?»; el perfil de puesto responde «¿quién puede hacerlo bien?». Son dos documentos distintos que se complementan: si solo tienes uno, normalmente te falta el otro.",
        ],
      },
      {
        titulo: "Qué lleva la descripción de puesto",
        lista: [
          "Identificación: nombre del puesto, área, a quién reporta y quién le reporta.",
          "Objetivo: para qué existe el puesto (verbo + qué + para qué).",
          "Funciones principales con su frecuencia.",
          "Responsabilidad y autoridad: de qué responde y qué puede decidir.",
          "Indicadores de desempeño con su meta.",
          "Relaciones internas y externas, y condiciones de trabajo (lugar, riesgos, equipo).",
        ],
        cierre: "Además de ordenar el trabajo, ayuda con el contrato: la LFT pide que el contrato escrito precise el servicio o servicios que se prestarán, con la mayor precisión posible (art. 25, fr. III LFT).",
      },
      {
        titulo: "Qué lleva el perfil de puesto",
        lista: [
          "Escolaridad mínima y carrera, separando lo indispensable de lo deseable.",
          "Experiencia: en qué y cuánto tiempo.",
          "Conocimientos técnicos (programas, normas, equipos) con el nivel requerido.",
          "Competencias o conductas (servicio, trabajo en equipo, liderazgo) con el nivel requerido.",
          "Otros requisitos reales del trabajo: licencia, idiomas, disponibilidad para viajar.",
        ],
        cierre: "Un perfil no puede pedir requisitos discriminatorios: la LFT prohíbe negarse a aceptar trabajadores por origen étnico o nacional, género, edad, discapacidad, condición social, condiciones de salud, religión, opiniones, preferencias sexuales, estado civil o cualquier otro criterio discriminatorio (art. 133, fr. I LFT).",
      },
      {
        titulo: "Ejemplo: cajero de mostrador",
        parrafos: [
          "**Descripción (el trabajo):** objetivo «atender y cobrar a los clientes de mostrador con rapidez y exactitud para que salgan satisfechos y la caja cuadre». Funciones: cobrar en el punto de venta, dar cambio, emitir comprobantes, hacer el corte de caja. Indicador: diferencias de caja por semana.",
          "**Perfil (la persona):** secundaria o bachillerato terminado; experiencia de 6 meses en caja o ventas (deseable); manejo de punto de venta y operaciones básicas (nivel 3 de 4); servicio al cliente y orden (nivel 3 de 4).",
        ],
      },
      {
        titulo: "Para qué te sirven los dos",
        lista: [
          "**Reclutar:** la vacante se escribe con el perfil y la entrevista se califica con él (usa un scorecard con criterios y pesos).",
          "**Contratar:** la descripción aterriza el servicio que se prestará en el contrato.",
          "**Capacitar:** comparar el perfil con lo que la persona sabe hoy te da las brechas (matriz de competencias).",
          "**Evaluar:** los indicadores de la descripción son la base de la evaluación del desempeño.",
        ],
      },
    ],
    faq: [
      { p: "¿Qué hago primero, el perfil o la descripción?", r: "La descripción. Una vez claro el trabajo, defines qué necesita saber y saber hacer la persona." },
      { p: "¿Se puede pedir edad o sexo en un perfil?", r: "No. La LFT prohíbe negarse a aceptar trabajadores por edad, género, estado civil y otros criterios discriminatorios (art. 133, fr. I LFT). Pide solo lo que el trabajo realmente necesita." },
    ],
    fuentes: [F.lft],
    recursos: ["plantilla-descripcion-de-puesto", "plantilla-perfil-de-puesto", "ia-descripcion-puesto", "excel-scorecard-de-entrevista"],
  },
  {
    slug: "sistema-de-gestion-de-calidad-iso-9001",
    titulo: "¿Qué es un sistema de gestión de calidad? ISO 9001 explicado sencillo",
    descripcion: "Qué es ISO 9001, sus 7 principios, el ciclo PHVA y qué le toca a Recursos Humanos: competencia, toma de conciencia y registros. Sin tecnicismos.",
    categoria: CATEGORIA_RECURSOS,
    fecha: "2026-12-05",
    lectura: "7 min",
    palabras_clave: ["qué es un sistema de gestión de calidad", "iso 9001 explicado", "iso 9001 recursos humanos"],
    resumen: [
      "Un sistema de gestión de calidad es la forma ordenada en que una empresa planea, hace, revisa y mejora su trabajo para cumplirle al cliente.",
      "ISO 9001 es la norma internacional que dice qué debe tener ese sistema; una empresa puede certificarse con ella, pero es voluntaria.",
      "A RH le toca sobre todo la competencia del personal: saber qué necesita cada puesto, capacitar y guardar evidencia (cláusula 7.2).",
    ],
    secciones: [
      {
        titulo: "Qué es, en palabras simples",
        parrafos: [
          "Un sistema de gestión de calidad (SGC) es el conjunto de procesos, responsables y registros con los que una empresa se asegura de entregar lo que promete y de mejorar cada vez. No es un papel: es cómo trabajas, escrito y medido.",
          "ISO 9001 es la norma de la Organización Internacional de Normalización (ISO) que establece los requisitos de un sistema de gestión de calidad. Es voluntaria; muchas empresas se certifican porque sus clientes lo piden o para ordenar su operación.",
        ],
      },
      {
        titulo: "Los 7 principios de la gestión de la calidad",
        parrafos: ["ISO describe siete principios en los que se basan sus normas de calidad:"],
        lista: [
          "**Enfoque al cliente:** cumplir lo que el cliente necesita y superar sus expectativas.",
          "**Liderazgo:** la dirección marca el rumbo y da los recursos.",
          "**Compromiso de las personas:** gente competente, con autoridad y comprometida.",
          "**Enfoque a procesos:** entender el trabajo como procesos que se conectan.",
          "**Mejora:** mejorar siempre, no solo corregir.",
          "**Toma de decisiones basada en la evidencia:** decidir con datos.",
          "**Gestión de las relaciones:** cuidar la relación con proveedores y otras partes interesadas.",
        ],
      },
      {
        titulo: "El ciclo PHVA: planificar, hacer, verificar, actuar",
        parrafos: [
          "La norma se apoya en el ciclo PHVA: **planificas** qué vas a lograr y cómo, lo **haces**, **verificas** con datos si funcionó y **actúas** para mejorar. Luego vuelves a empezar. Un ejemplo de RH: planeas la capacitación del año (DNC), la impartes, mides si cerró las brechas de la matriz de competencias y ajustas el plan siguiente.",
        ],
      },
      {
        titulo: "Cómo está organizada la norma",
        parrafos: ["ISO 9001:2015 tiene 10 capítulos; los requisitos están del 4 al 10:"],
        lista: [
          "4. Contexto de la organización · 5. Liderazgo · 6. Planificación",
          "7. Apoyo (recursos, competencia, toma de conciencia, comunicación e información documentada)",
          "8. Operación · 9. Evaluación del desempeño · 10. Mejora",
        ],
        cierre: "ISO revisa sus normas periódicamente: consulta en iso.org cuál es la versión vigente antes de iniciar una certificación.",
      },
      {
        titulo: "Qué le toca a Recursos Humanos",
        lista: [
          "**Competencia (7.2):** determinar la competencia necesaria de las personas, asegurarse de que sean competentes por su educación, formación o experiencia, tomar acciones para que la adquieran (por ejemplo, capacitación), evaluar si funcionaron y conservar evidencia documentada.",
          "**Toma de conciencia (7.3):** que cada persona conozca la política de calidad, cómo contribuye y qué pasa si no se cumple.",
          "**Comunicación interna (7.4):** qué se comunica, cuándo, a quién y cómo.",
          "**Información documentada (7.5):** perfiles de puesto, listas de asistencia a capacitación, constancias y evaluaciones, guardadas y controladas.",
        ],
        cierre: "En la práctica: perfil de puesto para cada puesto, matriz de competencias con brechas, plan de capacitación y sus evidencias. Con eso RH llega preparado a una auditoría.",
      },
    ],
    pasos: ["Define el perfil de cada puesto", "Evalúa la competencia actual con una matriz", "Planea la capacitación para cerrar brechas", "Imparte y guarda evidencia", "Mide si funcionó y ajusta"],
    faq: [
      { p: "¿ISO 9001 es obligatoria?", r: "No. Es una norma voluntaria; algunas empresas la necesitan porque sus clientes lo piden." },
      { p: "¿Qué pide ISO 9001 a Recursos Humanos?", r: "Sobre todo la cláusula 7.2: definir la competencia necesaria, asegurarla con educación, formación o experiencia, evaluar las acciones y conservar evidencia." },
    ],
    fuentes: [F.iso9001, F.isoPrincipios, F.iso9000],
    aviso_legal: AVISO_RECURSOS,
    recursos: ["excel-matriz-de-competencias", "excel-dnc-plan-de-capacitacion", "plantilla-perfil-de-puesto"],
  },
  {
    slug: "reglamento-interior-de-trabajo-lft",
    titulo: "Cómo armar el reglamento interior de trabajo (arts. 422 a 425 LFT)",
    descripcion: "Qué es el reglamento interior de trabajo, qué temas debe tener según el artículo 423 de la LFT, quién lo formula, cómo se deposita y cuándo surte efectos. Con plantilla.",
    categoria: CATEGORIA_RECURSOS,
    fecha: "2026-12-05",
    lectura: "8 min",
    palabras_clave: ["reglamento interior de trabajo", "artículo 423 lft", "cómo hacer un reglamento interior de trabajo"],
    resumen: [
      "Es el conjunto de disposiciones obligatorias para trabajadores y patrones en el desarrollo de los trabajos (art. 422 LFT).",
      "Lo formula una comisión mixta y se deposita dentro de los 8 días siguientes a su firma (art. 424 LFT).",
      "Surte efectos desde su depósito y se reparte y fija en lugares visibles (art. 425 LFT).",
    ],
    secciones: [
      {
        titulo: "Qué es y qué no es",
        parrafos: [
          "Según el artículo 422 de la Ley Federal del Trabajo, el reglamento interior de trabajo es el conjunto de disposiciones obligatorias para trabajadores y patrones en el desarrollo de los trabajos en una empresa o establecimiento.",
          "El mismo artículo aclara que no son materia del reglamento las normas de orden técnico y administrativo que formulen directamente las empresas para ejecutar los trabajos (por ejemplo, un manual de operación de una máquina).",
        ],
      },
      {
        titulo: "Qué temas debe tener (art. 423 LFT)",
        parrafos: ["El artículo 423 enumera lo que contiene el reglamento:"],
        lista: [
          "I. Horas de entrada y salida, tiempo para comidas y periodos de reposo durante la jornada.",
          "II. Lugar y momento en que deben comenzar y terminar las jornadas.",
          "III. Días y horas para la limpieza de establecimientos, maquinaria, aparatos y útiles de trabajo.",
          "IV. Días y lugares de pago.",
          "V. Normas para el uso de los asientos o sillas (art. 132, fr. V).",
          "VI. Normas para prevenir riesgos de trabajo e instrucciones de primeros auxilios.",
          "VII. Labores insalubres y peligrosas que no deben desempeñar los menores y protección de las trabajadoras embarazadas.",
          "VIII. Tiempo y forma de los exámenes médicos y medidas profilácticas.",
          "IX. Permisos y licencias.",
          "X. Disposiciones disciplinarias y procedimientos para aplicarlas: la suspensión no puede exceder de ocho días y la persona tiene derecho a ser oída antes de la sanción.",
          "XI. Las demás normas necesarias según la naturaleza de cada empresa para la seguridad y regularidad del trabajo.",
        ],
      },
      {
        titulo: "Quién lo hace y cómo se deposita (art. 424 LFT)",
        lista: [
          "Lo formula una **comisión mixta** de representantes de los trabajadores y del patrón.",
          "Si las partes se ponen de acuerdo, cualquiera de ellas lo deposita **dentro de los ocho días siguientes a su firma** ante la autoridad laboral que señala el artículo 424 (revisa el texto vigente para saber ante quién).",
          "No producen ningún efecto legal las disposiciones contrarias a la LFT, a sus reglamentos y a los contratos colectivos y contratos-ley.",
          "Trabajadores o patrón pueden pedir en cualquier tiempo que se subsanen omisiones o se revisen disposiciones contrarias a la ley.",
        ],
      },
      {
        titulo: "Cuándo surte efectos (art. 425 LFT)",
        parrafos: [
          "El reglamento surte efectos a partir de la fecha de su depósito. Debe imprimirse, repartirse entre los trabajadores y fijarse en los lugares más visibles del establecimiento. Guarda evidencia de la entrega (acuse firmado o constancia digital).",
        ],
      },
      {
        titulo: "Paso a paso para armarlo",
        lista: [
          "Forma la comisión mixta (representantes de la empresa y de los trabajadores).",
          "Usa la estructura del art. 423 como índice y escribe cada capítulo con la realidad de tu empresa.",
          "Agrega lo que la ley te pide tener por escrito, como el protocolo para prevenir la discriminación por razones de género y atender casos de violencia y acoso u hostigamiento sexual (art. 132, fr. XXXI LFT).",
          "Revisa con tu abogado que nada contradiga la LFT ni el contrato colectivo, si lo hay.",
          "Firmen, depositen dentro de los 8 días, impriman, repartan y fijen en lugares visibles.",
          "Actualízalo cuando cambie la ley: por ejemplo, la reforma de 2026 sobre la jornada y su registro electrónico.",
        ],
      },
    ],
    pasos: ["Forma la comisión mixta", "Escribe cada tema del artículo 423", "Revisa que no contradiga la LFT", "Firma y deposita dentro de 8 días", "Imprime, reparte y fija en lugares visibles"],
    faq: [
      { p: "¿Quién debe elaborar el reglamento interior de trabajo?", r: "Una comisión mixta de representantes de los trabajadores y del patrón (art. 424, fr. I LFT)." },
      { p: "¿Cuándo entra en vigor?", r: "A partir de la fecha de su depósito (art. 425 LFT)." },
      { p: "¿Cuántos días de suspensión se pueden aplicar como sanción?", r: "La suspensión como medida disciplinaria no puede exceder de ocho días, y la persona tiene derecho a ser oída antes (art. 423, fr. X LFT)." },
    ],
    fuentes: [F.lft],
    recursos: ["plantilla-reglamento-interior-de-trabajo", "plantilla-politica-de-empresa", "ia-politica"],
  },
];
