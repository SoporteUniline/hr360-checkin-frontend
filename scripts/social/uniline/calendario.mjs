// Calendario final Uniline Academic (9 dic 2026 – 6 ene 2027): 10 reels + 2 imágenes + 3 carruseles.
import { posts } from "./posts.mjs";
const U = (c, path = "diagnostico") => `https://www.uniline.mx/${path}?utm_source=facebook&utm_medium=social&utm_campaign=${c}`;
const CURSO = "https://uniline.online/curso/agentes-ia-skills?utm_source=facebook&utm_medium=social&utm_campaign=curso";
const byslug = Object.fromEntries(posts.map((p) => [p.slug, p]));
const est = (slug) => { const p = byslug[slug]; return { fecha: p.fecha, hora: p.hora, slug, tipo: p.formato.startsWith("carrusel") ? "carrusel" : "imagen", formato: p.formato, publico: p.publico, tema: p.tema, content: p.content, n: p.slides.length }; };
const reel = (fecha, hora, slug, publico, tema, title, content) => ({ fecha, hora, slug, tipo: "reel", formato: "reel", publico, tema, title, content });
const ref = (s, fecha, hora) => ({ ...est(s), fecha, hora });

export const calendario = [
 reel("2026-12-09", "08:30", "si-se-repite", "empresas", "Si se repite, se automatiza", "Si se repite, se automatiza",
`¿Tu equipo hace lo mismo todos los días? 🔁
Capturar pedidos, perseguir pagos, armar el mismo reporte…

✅ Pedidos de WhatsApp directo a tu sistema
✅ Cobranza con recordatorios automáticos
✅ Reportes en Power BI en vivo, 24/7
✅ Atención al cliente al instante con agentes de IA

Si se repite, se automatiza.
👉 Diagnóstico gratis en 4 minutos: ${U("empresa")}

#Automatizacion #InteligenciaArtificial #AgentesDeIA #Pymes #Uniline`),
 est("comenta-claude"),
 reel("2026-12-13", "21:00", "curso-preventa", "programadores / makers", "Curso agentes IA: preventa (faltan 8 días)", "Crea agentes de IA con skills: preventa",
`Nuevo curso: De Cero a Experto: Crea Agentes de IA con Skills Personalizados 🤖
«Diseña, programa y despliega agentes inteligentes usando Claude y Vibe Coding desde cero.»

✅ 10 módulos · 106 clases
✅ De tu primera app en una tarde a llevarla a producción
✅ Para desarrolladores, makers, emprendedores y freelancers. No necesitas ser experto.

🔓 PREVENTA: $399 MXN (−50 %). Abre el 21 de diciembre y después sube a $799. ¡Faltan 8 días!
👉 ${CURSO}

#AgentesDeIA #Claude #VibeCoding #CursosOnline #Uniline`),
 est("procesos-automatizar"),
 reel("2026-12-17", "21:00", "curso-temario", "programadores / makers", "Curso agentes IA: temario (faltan 4 días)", "De simples prompts a agentes reales",
`De simples prompts a agentes reales: así es el temario 👇

✅ Tu primera app en una tarde
✅ Trabaja sin miedo a romper
✅ Skills: guarda tu forma de construir
✅ Agentes: separa quién hace qué
✅ Tu equipo de desarrollo · Tu kit reutilizable
✅ Proyecto final · De prototipo a producción · Mantén y entrega tu software

⏳ Faltan 4 días: preventa a $399 MXN (−50 %); el 21 de diciembre sube a $799.
👉 ${CURSO}

#VibeCoding #AgentesDeIA #Claude #Programacion #Uniline`),
 reel("2026-12-19", "21:00", "curso-clase-gratis", "programadores / makers", "Curso agentes IA: clase gratis (faltan 2 días)", "Mira una clase gratis",
`Faltan 2 días ⏳ Antes de decidir, mira una clase gratis: «Crear mis cuentas en Claude y Github».

Es para ti si eres:
✅ Desarrollador o maker
✅ Emprendedor o freelancer
✅ Curioso de la tecnología
No necesitas ser experto: basta con tener ganas de construir, manejo básico de computadora y una cuenta para usar Claude.

🔓 Preventa $399 MXN (−50 %). El 21 de diciembre abren las clases y sube a $799.
👉 ${CURSO}

#Claude #VibeCoding #AgentesDeIA #AprendeIA #Uniline`),
 reel("2026-12-21", "08:30", "agente-o-personal", "empresas", "¿Agente de IA o más personal?", "¿Agente de IA o más personal?", byslug["agente-o-personal"].content),
 ref("errores-vibe-coding", "2026-12-23", "21:00"),
 est("diagnostico-navidad"),
 reel("2026-12-27", "12:30", "nocode-vs-medida", "empresas", "No-code vs software a medida", "¿No-code o software a medida?",
`¿No-code o software a medida? Depende 👇

✅ No-code: rápido y económico para empezar
✅ A medida: control total y escala sin límites
✅ La decisión depende del volumen, la complejidad y qué tanto tu proceso es único

Por eso en Uniline no siempre la respuesta es «te lo programo»: según tu caso, usamos, mejoramos o creamos. También migramos tu operación desde Excel o AppSheet.

👉 Diagnóstico gratis: ${U("empresa")}

#NoCode #SoftwareAMedida #AppSheet #Automatizacion #Pymes`),
 reel("2026-12-29", "21:00", "prompts-claude", "programadores", "3 prompts para programar con Claude", "3 prompts para programar mejor con Claude",
`3 prompts para programar mejor con Claude 🧠

✅ Plan antes de código: que te diga qué va a tocar antes de tocarlo
✅ Pruebas primero: defines el comportamiento y luego el código
✅ Debug con hipótesis: primero entender, después arreglar

💬 Comenta CLAUDE y te mando el ebook gratis con los 10 prompts.
¿Quieres pasar de prompts a agentes? Curso «De Cero a Experto: Crea Agentes de IA con Skills Personalizados»: ${CURSO}

#VibeCoding #Claude #Programacion #DevsMexico #AgentesDeIA`),
 reel("2026-12-31", "08:30", "proposito-2027", "empresas", "Propósito 2027: si se repite, se automatiza", "Propósito 2027", byslug["proposito-2027"].content),
 est("proyectos-reales"),
 reel("2027-01-04", "21:00", "curso-abierto", "programadores / makers", "Curso agentes IA: ya abrió + Uniline Ilimitado", "Ya abrió: crea agentes de IA con skills",
`Ya abrieron las clases 🎓 De Cero a Experto: Crea Agentes de IA con Skills Personalizados.

✅ 10 módulos · 106 clases, de tu primera app a producción
✅ Certificado al terminar y acceso de por vida
✅ En tu celular y en la app

¿Quieres todo? Uniline Ilimitado: $208 MXN/mes (pago anual de $2,499) con este y todos los cursos de Uniline.
👉 ${CURSO}

#AgentesDeIA #Claude #VibeCoding #CursosOnline #Uniline`),
 reel("2027-01-06", "08:30", "live-4-semanas", "empresas", "De la idea al deploy en 4 semanas", "De la idea al deploy en 4 semanas", byslug["live-4-semanas"].content),
];
