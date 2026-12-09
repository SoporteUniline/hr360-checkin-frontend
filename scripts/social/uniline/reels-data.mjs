import { E } from "./escenas.mjs";
const o = (s) => `<span class="o">${s}</span>`, n = (s) => `<span class="n">${s}</span>`;
const dd = (t) => `animation-delay:${t.toFixed(2)}s`;
const precio = (faltan) => E.raw({ bg: "navy", dur: 4.2, html: (t0) => `<p class="kick a" style="${dd(t0 + .1)}">Precio de preventa</p>
 <div class="a" style="display:flex;align-items:center;gap:34px;margin-top:20px;${dd(t0 + .25)}"><span class="big" style="font-size:280px;color:#fff">$399</span><span class="p" style="background:#ff6a13;color:#fff;font-family:BC;font-weight:800;font-size:96px;padding:12px 30px;border-radius:24px;${dd(t0 + .7)}">−50%</span></div>
 <p class="sub a" style="${dd(t0 + .6)}">MXN · Después sube a $799</p>
 ${faltan ? `<p class="big o p" style="font-size:150px;margin-top:60px;text-transform:uppercase;${dd(t0 + 1.1)}">${faltan}</p>` : ""}` });
const prm = (s) => `<span class="o">&gt;</span> ${s}`;

export const reels = [
 { slug: "si-se-repite", escenas: [
   E.hook({ kick: "Pregunta honesta", t: `¿Tu equipo hace lo mismo ${o("todos los días?")}`, fs: 140 }),
   E.lista({ kick: "Hoy", t: "Lo que se repite", x: true, items: ["Capturar pedidos de WhatsApp a Excel", "Perseguir pagos uno por uno", "Armar el mismo reporte cada semana", "Contestar las mismas dudas"] }),
   E.lista({ bg: "navy", kick: "Con agentes de IA", t: `Eso ${o("se automatiza")}`, items: ["Pedidos: de WhatsApp a tu sistema", "Cobranza: recordatorios con tacto", "Reportes: Power BI en vivo, 24/7", "Atención: respuestas al instante"] }),
   E.cierre({ kick: "Diagnóstico gratis · 4 min", t: `Si se repite, ${n("se automatiza")}`, btn: "Haz tu diagnóstico", url: "uniline.mx/diagnostico" })] },
 { slug: "curso-preventa", escenas: [
   E.hook({ kick: "Preventa · abre el 21 de diciembre", t: `Crea agentes de IA ${o("con skills")} personalizados`, fs: 136 }),
   E.hook({ kick: "Nuevo curso", t: `De cero ${o("a experto")}`, sub: "«Diseña, programa y despliega agentes inteligentes usando Claude y Vibe Coding desde cero.»", dur: 4.4 }),
   E.lista({ kick: "10 módulos · 106 clases", t: "Lo que construyes", items: ["Tu primera app en una tarde", "Skills: guarda tu forma de construir", "Agentes: separa quién hace qué", "De prototipo a producción"] }),
   precio("Faltan 8 días"),
   E.cierre({ kick: "Con Diego Alonso León de Dios", t: `Apártalo ${n("hoy")}`, btn: "Ver el curso", url: "uniline.online", dur: 3.6 })] },
 { slug: "curso-temario", escenas: [
   E.hook({ kick: "Faltan 4 días · preventa", t: `De simples prompts a ${o("agentes reales")}`, fs: 140 }),
   E.lista({ bg: "navy", kick: "Temario · parte 1", t: "Construye", fs: 104, dur: 5.4, items: ["Tu primera app en una tarde", "Trabaja sin miedo a romper", "Skills: guarda tu forma de construir", "Agentes: separa quién hace qué", "Tu equipo de desarrollo"] }),
   E.lista({ kick: "Temario · parte 2", t: `Y llévalo a ${o("producción")}`, fs: 104, dur: 5, items: ["Tu kit reutilizable", "Proyecto final: la app otra vez", "De prototipo a producción", "Mantén y entrega tu software"] }),
   precio(""),
   E.cierre({ kick: "10 módulos · 106 clases", t: `Apártalo ${n("hoy")}`, btn: "Ver el curso", url: "uniline.online", dur: 3.6 })] },
 { slug: "curso-clase-gratis", escenas: [
   E.hook({ bg: "orange", kick: "Faltan 2 días", t: `Mira una clase ${n("gratis")}`, fs: 160 }),
   E.term({ kick: "Curso · Agentes de IA con skills", t: "Empieza por aquí", file: "modulo-01.md", dur: 4.6, lines: [prm("Módulo 01 · Bienvenida"), prm("Clase 2:"), "&nbsp;&nbsp;Crear mis cuentas en", "&nbsp;&nbsp;Claude y Github", `<span class="cm"># 8 min · Ver gratis</span>`] }),
   E.lista({ kick: "¿Es para mí?", t: "Es para ti si eres", dur: 4.8, items: ["Desarrollador o maker", "Emprendedor o freelancer", "Curioso de la tecnología", "No necesitas ser experto"] }),
   E.cierre({ kick: "Preventa · $399 MXN (−50 %)", t: `El 21 de diciembre ${n("abren las clases")}`, fs: 112, btn: "Ver clase gratis", url: "uniline.online", dur: 4 })] },
 { slug: "agente-o-personal", escenas: [
   E.hook({ kick: "La pregunta del año", t: `¿Agente de IA o ${o("más personal?")}`, fs: 150 }),
   E.lista({ kick: "Contratar", t: "Suma capacidad, pero…", x: true, dur: 4.2, items: ["Costo fijo", "Tiempo de capacitación", "Horario limitado"] }),
   E.lista({ bg: "navy", kick: "Agente de IA", t: `Trabaja ${o("24/7")}`, dur: 4.2, items: ["Atiende 24/7", "Escala sin límite", "Le quita lo repetitivo a tu equipo"] }),
   E.zorro({ t: `No reemplaza ${n("a tu equipo")}`, a: "Lo libera", b2: "para lo importante.", p: "Que se enfoque en lo que sí requiere una persona." }),
   E.cierre({ kick: "Diagnóstico gratis", t: `Te decimos qué ${n("te conviene")}`, btn: "Haz tu diagnóstico", url: "uniline.mx/diagnostico", dur: 3.6 })] },
 { slug: "nocode-vs-medida", escenas: [
   E.hook({ bg: "light", kick: "Decisión de negocio", t: `¿No-code o ${o("software a medida?")}`, fs: 150 }),
   E.hook({ kick: "No-code", t: `Rápido y económico ${o("para empezar")}`, fs: 130, dur: 3 }),
   E.hook({ bg: "orange", kick: "A medida", t: `Control total y ${n("escala sin límites")}`, fs: 130, dur: 3 }),
   E.lista({ kick: "Nuestra respuesta", t: `Usamos, mejoramos ${o("o creamos")}`, fs: 100, dur: 6, items: ["Usamos la herramienta correcta, configurada a tu medida", "Mejoramos tu sistema y le sumamos IA", "Creamos software a la medida desde cero"] }),
   E.cierre({ kick: "Diagnóstico gratis", t: `Te decimos ${n("qué te conviene")}`, btn: "Haz tu diagnóstico", url: "uniline.mx/diagnostico", dur: 3.6 })] },
 { slug: "prompts-claude", escenas: [
   E.hook({ kick: "// Vibe coding", t: `3 prompts para programar mejor con ${o("Claude")}`, fs: 136 }),
   E.term({ kick: "01 · Plan antes de código", t: "Qué va a tocar", file: "plan.md", dur: 4.6, lines: [prm("Antes de escribir código,"), "propón un plan: archivos,", "riesgos y cómo lo probamos.", "Espera mi OK."] }),
   E.term({ kick: "02 · Pruebas primero", t: "Define el comportamiento", file: "tests.md", dur: 4.6, lines: [prm("Escribe primero las pruebas"), "del comportamiento esperado:", "casos normales, bordes y", "errores. No implementes aún."] }),
   E.term({ kick: "03 · Debug con hipótesis", t: "Primero entender", file: "bug.md", dur: 4.6, lines: [prm("No cambies código aún."), "Dame 3 hipótesis de por qué", "falla y cómo confirmar", "cada una."] }),
   E.cierre({ kick: "Ebook gratis · 10 prompts", t: `Comenta ${n("«CLAUDE»")}`, fs: 150, sub: "y te lo mando por inbox.", btn: "Comenta «CLAUDE»", dur: 3.8 })] },
 { slug: "proposito-2027", escenas: [
   E.hook({ bg: "orange", kick: "Propósito 2027", t: `Dejar de hacer a mano ${n("lo que se repite")}`, fs: 136 }),
   E.lista({ kick: "Tacha lo que hoy te pasa", t: "Adiós a…", x: true, items: ["Excel que se rompe cada semana", "Cobranza a mano por WhatsApp", "Reportes que tardan 3 días", "Clientes esperando respuesta"] }),
   E.lista({ bg: "navy", kick: "En 2027", t: "Hola a…", items: ["Tu software propio, a tu medida", "Procesos automatizados con IA", "Power BI en vivo, 24/7", "Cobros y CFDI sin tocar Excel"] }),
   E.cierre({ kick: "Empieza con el diagnóstico gratis", t: `Si se repite, ${n("se automatiza")}`, btn: "Haz tu diagnóstico", url: "uniline.mx/diagnostico" })] },
 { slug: "curso-abierto", escenas: [
   E.hook({ kick: "Ya abrió el curso", t: `Crea agentes de IA ${o("con skills")} personalizados`, fs: 136 }),
   E.zorro({ t: `De cero ${n("a experto")}`, fs: 130, a: "Claude +", b2: "Vibe Coding", p: "Diseña, programa y despliega agentes inteligentes desde cero.", dur: 4.2 }),
   E.lista({ kick: "10 módulos · 106 clases", t: "Incluye", items: ["De tu primera app a producción", "Certificado al terminar", "Acceso de por vida", "En tu celular y en la app"] }),
   E.raw({ bg: "navy", dur: 4.2, html: (t0) => `<p class="kick a" style="${dd(t0 + .1)}">Uniline Ilimitado</p><p class="big a" style="font-size:240px;margin-top:20px;${dd(t0 + .25)}">$208 <span style="font-size:90px">MXN/mes</span></p><p class="sub a" style="${dd(t0 + .6)}">Este y todos los cursos de Uniline, los nuevos y los talleres en vivo. Pago anual de $2,499.</p>` }),
   E.cierre({ kick: "uniline.online", t: `Empieza ${n("hoy")}`, fs: 160, btn: "Ver el curso", url: "uniline.online", dur: 3.6 })] },
 { slug: "live-4-semanas", escenas: [
   E.hook({ kick: "Cómo trabajamos", t: `De la idea al deploy ${o("en 4 semanas")}`, fs: 146 }),
   E.lista({ kick: "Sin letra chica", t: "Paso a paso", fs: 110, dur: 6.2, items: ["Día 0 · Diagnóstico gratis (30 min)", "48 horas · Plan: alcance, tiempos y precio", "4 semanas · Lanzamos, con demo semanal", "Siempre · Mejoras y soporte por WhatsApp"] }),
   E.zorro({ t: `+500 proyectos ${n("en 15 países")}`, fs: 120, a: "Usamos, mejoramos", b2: "o creamos.", p: "No siempre la respuesta es «te lo programo»." }),
   E.cierre({ bg: "navy", kick: "Empieza tu 2027", t: `Diagnóstico ${o("gratis")}`, fs: 150, btn: "Agenda tu diagnóstico", url: "uniline.mx/diagnostico" })] },
];
