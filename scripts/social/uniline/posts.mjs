import { A, B, C, bub, lista, card, term } from "./plantillas.mjs";
const U = (c, path = "diagnostico") => `https://www.uniline.mx/${path}?utm_source=facebook&utm_medium=social&utm_campaign=${c}`;
const HE = "#Automatizacion #InteligenciaArtificial #Pymes #AgentesDeIA #Uniline";
const sm = (...c) => `<div class="sm">${c.join("")}</div>`;
const grid = (...c) => `<div class="sm" style="display:grid;grid-template-columns:1fr 1fr;gap:18px">${c.join("")}</div>`;
const p = (s) => `<p class="p" style="color:#334155">${s}</p>`;
const pw = (s) => `<p class="p" style="color:#c7d2f2">${s}</p>`;
const prompt = (s) => `<span class="o">&gt;</span> ${s}`;
const dosCol = (a, b) => `<div style="display:flex;gap:24px">${a}${b}</div>`;
const caja = (tit, items, dark) => `<div style="flex:1;border-radius:28px;padding:34px 32px;${dark ? "background:var(--n);color:#fff" : "background:#fff;border:2px solid #e3e7f2;color:var(--n)"}"><p class="bc" style="font-size:52px;margin-bottom:22px;${dark ? "color:var(--o)" : ""}">${tit}</p>${lista(items, { color: dark ? "#fff" : "var(--n)", x: !dark, fs: 32 })}</div>`;
const antes = (a, c, stat) => `<div class="card" style="gap:16px"><em>ANTES</em><span style="font-size:34px">${a}</span></div>
 <div class="card" style="background:var(--n);border-color:var(--n);gap:16px"><em>CON UNILINE</em><span style="font-size:34px;color:#fff">${c}</span></div>
 ${stat ? `<p class="bc o" style="font-size:64px">${stat}</p><p style="font-size:22px;color:#64748b;margin-top:-22px">Dato publicado en uniline.mx</p>` : ""}`;

export const posts = [
 { fecha: "2026-12-09", hora: "08:30", slug: "si-se-repite", publico: "empresas", formato: "imagen", tema: "Si se repite, se automatiza",
  slides: [A({ kick: "Si se repite, se automatiza", t: '¿Tu equipo hace lo mismo <span class="o">todos los días?</span>', w: 640, fs: 104, zorro: true, zy: 640,
   body: lista(["Capturar pedidos de WhatsApp a Excel", "Perseguir pagos uno por uno", "Reportes que tardan 3 días"]), btn: "Eso se automatiza →" })],
  content: `¿Cuántas horas a la semana se le van a tu equipo en capturar, copiar y pegar? 🤔

Si se repite, se automatiza:
✅ Pedidos que llegan por WhatsApp y se capturan a mano
✅ Cobranza uno por uno
✅ Reportes que tardan 3 días
✅ Clientes esperando respuesta

En Uniline construimos el software, las automatizaciones y los agentes de IA que hacen ese trabajo por tu equipo.

👉 Descubre en 4 minutos qué tan lista está tu empresa para automatizar (gratis): ${U("empresa")}

${HE}` },

 { fecha: "2026-12-11", hora: "21:00", slug: "comenta-claude", publico: "programadores", formato: "imagen", tema: "Campaña ebook: Comenta CLAUDE",
  slides: [B({ kick: "// Ebook gratis para devs", t: '10 cosas que le debes pedir a <span class="o">Claude</span> al programar', fs: 104, zorro: true,
   body: term("vibe-coding.md", `${prompt("Revisa este código como un senior y<br>&nbsp;&nbsp;dime qué se rompe en producción.")}<br><span class="cm"># 01 de 10 · Code review sin piedad</span><br>${prompt("Escribe primero las pruebas, luego<br>&nbsp;&nbsp;el código que las pase.")}<span style="background:var(--o);color:var(--o)">_</span>`),
   btn: "Comenta «CLAUDE» y te lo mando" })],
  content: `¿Le pides a Claude «hazme una app» y luego pasas horas arreglando lo que salió? 😅
El problema casi nunca es la IA: es el prompt.

Armamos un ebook GRATIS: «10 cosas que le debes pedir a Claude al programar» 📘
✅ Code review como senior
✅ Pruebas primero, código después
✅ Debug con hipótesis antes de tocar nada
✅ Seguridad, migraciones, rendimiento y deploy
Cada uno con el prompt listo para copiar, un tip y el error común.

💬 Comenta CLAUDE y te lo mando por inbox.

#VibeCoding #Claude #Programacion #IA #DesarrolloDeSoftware` },

 { fecha: "2026-12-13", hora: "12:30", slug: "por-que-ia", publico: "empresas", formato: "carrusel (4)", tema: "¿Por qué tu empresa necesita IA?",
  slides: [
   C({ pag: "1/4", t: '¿Por qué tu empresa <span class="n">necesita IA?</span>', bubble: bub("Lo que se repite,", "lo hace un agente.", "Responde, captura y da seguimiento mientras tu equipo vende."), btn: "Desliza y descúbrelo →" }),
   A({ pag: "2/4", kick: "01 · Tus clientes no esperan", t: 'Escriben a cualquier hora. <span class="o">¿Quién les contesta?</span>', fs: 96, next: "Desliza →",
    body: p("Un agente de IA atiende 24/7, escala sin límite y no reemplaza a tu equipo: le quita lo repetitivo para que se enfoque en lo que sí requiere una persona.") + lista(["Responde por WhatsApp, web y redes", "Califica y da seguimiento", "Escala a un humano cuando hace falta"]) }),
   A({ pag: "3/4", kick: "02 · Tu equipo está para algo mejor", t: 'La IA no viene a reemplazarte', fs: 96, next: "Desliza →", gap: 40,
    body: p("Viene a quitarte del camino lo que te frena.") + dosCol(caja("Sin IA", ["Más trabajo.", "Más tiempo.", "Menos resultados."]), caja("Con IA", ["Menos esfuerzo.", "Más enfoque.", "Mejores resultados."], true)) }),
   C({ pag: "4/4", t: '¿Por dónde <span class="n">empiezo?</span>', bubble: bub("Diagnóstico gratis", "en 4 minutos", "20 preguntas rápidas. Te enviamos tu diagnóstico en PDF por WhatsApp."), btn: "uniline.mx/diagnostico" })],
  content: `¿Por qué tu empresa necesita IA? 🦊 Desliza 👉

No es moda: es dejar de perder clientes y horas en lo que se repite.
✅ Tus clientes escriben a cualquier hora y esperan respuesta
✅ Tu equipo pierde el día capturando y persiguiendo pagos
✅ La IA no viene a reemplazarte — viene a quitarte del camino lo que te frena

¿Por dónde empezar? Haz el diagnóstico gratis (20 preguntas, 4 minutos) y te mandamos tu resultado en PDF por WhatsApp:
${U("carrusel")}

#InteligenciaArtificial #AgentesDeIA #Automatizacion #Pymes #Uniline` },

 { fecha: "2026-12-15", hora: "08:30", slug: "procesos-automatizar", publico: "empresas", formato: "carrusel (5)", tema: "5 procesos que ya deberías automatizar",
  slides: [
   A({ pag: "1/5", kick: "Guía rápida", t: '5 procesos que tu empresa <span class="o">ya debería automatizar</span>', w: 650, fs: 100, zorro: true, zy: 660, next: "Desliza →",
    body: p("Casi cualquier tarea repetitiva y basada en reglas puede automatizarse.") }),
   A({ pag: "2/5", kick: "01 · Cobranza", t: 'Links de pago automáticos <span class="o">por WhatsApp</span>', fs: 88, next: "Desliza →", gap: 26,
    body: antes("Pierdes ventas porque cobrar es lento y manual.", "El cliente dice «lo quiero», la IA genera el link de Stripe, lo manda por WhatsApp y avisa cuando paga.", "+47% cobros en 7 días") }),
   A({ pag: "3/5", kick: "02 · Facturación", t: 'Facturas CFDI 4.0 <span class="o">sin tocar Excel</span>', fs: 88, next: "Desliza →", gap: 26,
    body: antes("Cada factura toma 15 min y aún así sale mal.", "La IA lee la venta, valida el RFC, timbra y manda el PDF al cliente.", "−96% tiempo por factura") }),
   A({ pag: "4/5", kick: "03 · Ventas 24/7", t: 'Un agente IA que <span class="o">califica leads</span> mientras duermes', fs: 84, next: "Desliza →", gap: 26,
    body: antes("Llegan leads a las 11pm, los contestas a las 10am. Ya se fueron.", "Un bot que responde en segundos, califica y agenda en tu calendario.") }),
   A({ pag: "5/5", kick: "04 y 05 · Pedidos y reportes", t: 'Y lo que más <span class="o">se repite</span>', fs: 96, gap: 26,
    body: card("Pedidos", "Un agente recibe pedidos por WhatsApp, los arma y los manda a tu sistema, solo.", "04 · TOMAPEDIDOS") + card("Reportes", "Power BI en vivo, 24/7. Adiós a los reportes que tardan 3 días.", "05 · DASHBOARDS") + `<div class="btn">Diagnóstico gratis en uniline.mx</div>` })],
  content: `5 procesos que tu empresa ya debería automatizar 👇 (desliza)

✅ Cobranza: links de pago automáticos por WhatsApp
✅ Facturación: CFDI 4.0 sin tocar Excel
✅ Ventas: un agente de IA que responde y califica leads 24/7
✅ Pedidos: de WhatsApp directo a tu sistema
✅ Reportes: Power BI en vivo, no reportes que tardan 3 días

Si se repite, se automatiza. ¿Cuál te quita más tiempo hoy? Te decimos qué automatizar primero con el diagnóstico gratis:
${U("carrusel")}

#Automatizacion #Pymes #Cobranza #FacturacionElectronica #AgentesDeIA` },

 { fecha: "2026-12-17", hora: "21:00", slug: "prompts-claude", publico: "programadores", formato: "carrusel (4)", tema: "3 prompts para programar con Claude",
  slides: [
   B({ pag: "1/4", kick: "// Vibe coding", t: '3 prompts que cambian cómo programas con <span class="o">Claude</span>', fs: 104, next: "Desliza →",
    body: term("prompts.md", `${prompt("Antes de escribir código...")}<br>${prompt("Escribe primero las pruebas...")}<br>${prompt("No cambies nada todavía...")}<br><span class="cm"># 3 de los 10 del ebook gratis</span>`) }),
   B({ pag: "2/4", kick: "// 01 · Plan antes de código", t: 'Que te diga qué va a tocar <span class="o">antes de tocarlo</span>', fs: 84, next: "Desliza →", gap: 30,
    body: term("plan.md", prompt("Antes de escribir código, propón un plan: qué archivos vas a tocar, qué riesgos ves y cómo lo vamos a probar. Espera mi OK.")) + `<div class="tip"><b>Tip:</b> corriges el rumbo en un minuto, no después de 400 líneas.</div>` }),
   B({ pag: "3/4", kick: "// 02 · Pruebas primero", t: 'Define el comportamiento, <span class="o">luego el código</span>', fs: 84, next: "Desliza →", gap: 30,
    body: term("tests.md", prompt("Escribe primero las pruebas que definen el comportamiento esperado: casos felices, bordes y errores. No implementes todavía.")) + `<div class="tip"><b>Tip:</b> léelas tú. Si la prueba está mal, el código «correcto» también.</div>` }),
   B({ pag: "4/4", kick: "// 03 · Debug con hipótesis", t: 'Primero entender, <span class="o">después arreglar</span>', fs: 84, gap: 30,
    body: term("bug.md", prompt("No cambies código aún. Dame 3 hipótesis de por qué falla, cómo confirmar cada una y cuál revisarías primero.")) + `<div class="btn">¿Quieres los 10? Comenta «CLAUDE»</div>` })],
  content: `3 prompts que cambian cómo programas con Claude 🧠 (desliza)

✅ Plan antes de código: que te diga qué va a tocar antes de tocarlo
✅ Pruebas primero: defines el comportamiento y luego el código
✅ Debug con hipótesis: primero entender, después arreglar

Son 3 de los 10 del ebook gratis «10 cosas que le debes pedir a Claude al programar».
💬 Comenta CLAUDE y te lo mando por inbox.
¿Tu proyecto necesita un equipo? ${U("devs", "")} o WhatsApp +52 1 317 103 5768

#VibeCoding #Claude #Programacion #DevsMexico #IA` },

 { fecha: "2026-12-19", hora: "12:30", slug: "agentes-por-area", publico: "empresas", formato: "carrusel (4)", tema: "Agentes de IA por área",
  slides: [
   C({ pag: "1/4", t: 'Un agente de IA <span class="n">para cada área</span>', bubble: bub("10 agentes,", "una tarea cada uno.", "Empleados de inteligencia artificial que atienden, venden, cobran y agendan por WhatsApp, web y redes."), btn: "Desliza →" }),
   A({ pag: "2/4", kick: "Ventas y clientes", t: 'Que ningún cliente <span class="o">se quede esperando</span>', fs: 84, gap: 30, top: 230, next: "Desliza →",
    body: grid(card("Ventas", "Atiende, califica y cierra clientes 24/7 por WhatsApp, web y redes.") + card("Atención al cliente", "Resuelve dudas al instante y escala a un humano solo cuando hace falta.") + card("Cotizaciones", "Arma y envía cotizaciones por WhatsApp en segundos, con tus precios reales.") + card("Seguimiento de prospectos", "Reactiva y nutre a cada prospecto hasta que compra o dice que no.")) }),
   A({ pag: "3/4", kick: "Operación y finanzas", t: 'Lo operativo, <span class="o">en automático</span>', fs: 90, gap: 26, next: "Desliza →",
    body: sm(card("Tomapedidos", "Recibe pedidos por WhatsApp, los arma y los manda a tu sistema, solo.") + card("Cobranza", "Recuerda, gestiona y da seguimiento a pagos por WhatsApp, con tacto.") + card("Agenda de citas", "Agenda, confirma y recuerda citas por WhatsApp, sin llamadas.")) }),
   A({ pag: "4/4", kick: "Equipo y datos", t: 'Pregúntale <span class="o">a tu empresa</span>', fs: 90, gap: 26,
    body: sm(card("Soporte", "Primer nivel de soporte técnico automático, con escalamiento inteligente.") + card("Recursos Humanos", "Responde dudas del personal, filtra candidatos y automatiza trámites.") + card("Información empresarial", "Ventas, inventario y datos, en lenguaje natural.")) })],
  content: `¿En qué área de tu empresa pondrías un agente de IA primero? 🤖 (desliza)

✅ Ventas, atención al cliente, cotizaciones y seguimiento de prospectos
✅ Pedidos, cobranza y agenda de citas
✅ Soporte, Recursos Humanos e información de tu empresa en lenguaje natural

10 agentes, cada uno especializado en una tarea, trabajando por WhatsApp, web y redes.
👉 Haz el diagnóstico gratis y te decimos cuál conviene primero: ${U("carrusel")}

#AgentesDeIA #InteligenciaArtificial #WhatsAppBusiness #Automatizacion #Uniline` },

 { fecha: "2026-12-21", hora: "08:30", slug: "agente-o-personal", publico: "empresas", formato: "imagen", tema: "¿Agente de IA o más personal?",
  slides: [A({ kick: "La pregunta del año", t: '¿Agente de IA o <span class="o">más personal?</span>', fs: 100, gap: 34, top: 230,
   body: dosCol(caja("Contratar", ["Costo fijo", "Tiempo de capacitación", "Horario limitado"]), caja("Agente IA", ["Atiende 24/7", "Escala sin límite", "Le quita lo repetitivo a tu equipo"], true)) + p("No reemplaza a tu equipo: lo libera para lo que sí requiere una persona.") })],
  content: `¿Contratas a alguien más o pones un agente de IA? 🤔

Contratar suma capacidad, pero también costo fijo, tiempo de capacitación y horario.
Un agente de IA:
✅ Atiende 24/7
✅ Escala sin límite
✅ No reemplaza a tu equipo: le quita lo repetitivo para que se enfoque en lo que sí requiere una persona

La respuesta correcta depende de tu operación. Te ayudamos a verlo con el diagnóstico gratis:
${U("empresa")}

#AgentesDeIA #Pymes #Productividad #InteligenciaArtificial #Uniline` },

 { fecha: "2026-12-23", hora: "21:00", slug: "errores-vibe-coding", publico: "programadores", formato: "carrusel (5)", tema: "5 errores típicos del vibe coding",
  slides: [
   B({ pag: "1/5", kick: "// Vibe coding", t: '5 errores que <span class="o">te cuestan caro</span>', fs: 120, next: "Desliza →",
    body: term("terminal", `<span class="cm">$</span> git commit -m "ya quedó"<br><span style="color:#ff5f57">✗ 0 pruebas</span><br><span style="color:#ff5f57">✗ API key en el código</span><br><span style="color:#ff5f57">✗ 2,300 líneas que nadie leyó</span>`) }),
   B({ pag: "2/5", kick: "// Errores 01 y 02", t: 'Aceptar sin leer y <span class="o">pedir todo de golpe</span>', fs: 84, next: "Desliza →", gap: 28,
    body: `<div class="tip"><b>01 · Aceptar código sin leerlo.</b><br>Pide que te explique el cambio y sus riesgos antes de aceptarlo.</div><div class="tip"><b>02 · «Hazme toda la app» en un prompt.</b><br>Divide en tareas chicas, cada una con un criterio claro de «terminado».</div>` }),
   B({ pag: "3/5", kick: "// Errores 03 y 04", t: 'Sin pruebas y <span class="o">con secretos expuestos</span>', fs: 84, next: "Desliza →", gap: 28,
    body: `<div class="tip"><b>03 · Cero pruebas.</b><br>Pide las pruebas antes del código y córrelas tú, no solo «se ve bien».</div><div class="tip"><b>04 · API keys pegadas en el código.</b><br>Variables de entorno, .env fuera de git y una revisión de seguridad antes del deploy.</div>` }),
   B({ pag: "4/5", kick: "// Error 05", t: 'Programar <span class="o">sin commits</span>', fs: 110, next: "Desliza →", gap: 30,
    body: `<div class="tip"><b>05 · Trabajar horas sin control de versiones.</b><br>Haz commit antes de cada cambio grande: si algo sale mal, regresas en segundos.</div>` + term("terminal", `<span class="cm">$</span> git commit -am "checkpoint"<br><span class="cm">$</span> git diff   <span class="cm"># revisa lo que cambió</span>`) }),
   B({ pag: "5/5", kick: "// Ebook gratis", t: '10 prompts para <span class="o">no cometerlos</span>', fs: 116, zorro: true, gap: 40,
    body: pw("Code review, pruebas, seguridad, migraciones, rendimiento y deploy. Cada uno listo para copiar.") + `<div class="btn">Comenta «CLAUDE» 👇</div>` })],
  content: `5 errores del vibe coding que te cuestan caro 💸 (desliza)

✅ Aceptar código sin leerlo
✅ Pedir «hazme toda la app» en un solo prompt
✅ Cero pruebas
✅ API keys pegadas en el código
✅ Trabajar horas sin commits

La IA acelera, pero tú sigues siendo responsable de lo que llega a producción.
💬 Comenta CLAUDE y te mando el ebook gratis con 10 prompts para evitarlos.
¿Quieres ir de prompts a agentes? Curso «De Cero a Experto: Crea Agentes de IA con Skills Personalizados»: https://uniline.online/curso/agentes-ia-skills?utm_source=facebook&utm_medium=social&utm_campaign=curso

#VibeCoding #Programacion #Claude #DevsMexico #CodeReview` },

 { fecha: "2026-12-25", hora: "12:30", slug: "diagnostico-navidad", publico: "empresas", formato: "imagen", tema: "Diagnóstico gratis (Navidad)",
  slides: [C({ t: 'Regálale a tu empresa <span class="n">4 minutos</span>', fs: 120, by: 620,
   bubble: bub("Diagnóstico gratis", "", "20 preguntas rápidas. Descubre tu nivel en Sistematización, Automatización e IA. Te llega en PDF por WhatsApp."), btn: "uniline.mx/diagnostico" })],
  content: `Feliz Navidad 🎄 Este año regálale a tu empresa 4 minutos.

Responde 20 preguntas rápidas y descubre tu nivel en:
✅ Sistematización
✅ Automatización
✅ Inteligencia Artificial
Te enviamos tu diagnóstico en PDF por WhatsApp. Sin costo · Sin compromiso.

👉 ${U("empresa")}

#FelizNavidad #Pymes #Automatizacion #InteligenciaArtificial #Uniline` },

 { fecha: "2026-12-27", hora: "12:30", slug: "nocode-vs-medida", publico: "empresas", formato: "carrusel (4)", tema: "No-code vs software a medida",
  slides: [
   A({ pag: "1/4", kick: "Decisión de negocio", t: '¿No-code o <span class="o">software a medida?</span>', w: 650, fs: 108, zorro: true, zy: 640, next: "Desliza →",
    body: p("La decisión correcta depende del volumen, la complejidad y qué tanto tu proceso es único.") }),
   A({ pag: "2/4", kick: "Opción 1", t: 'No-code', fs: 140, next: "Desliza →", gap: 34,
    body: p("Rápido y económico para empezar.") + lista(["Validar una idea rápido", "Procesos sencillos y poco volumen", "Herramientas como AppSheet y Apps Script"], { fs: 42 }) }),
   A({ pag: "3/4", kick: "Opción 2", t: 'A <span class="o">medida</span>', fs: 140, next: "Desliza →", gap: 34,
    body: p("Control total y escala sin límites.") + lista(["Procesos únicos de tu operación", "Mucho volumen e integraciones", "El sistema queda tuyo, exacto a tu proceso"], { fs: 42 }) }),
   A({ pag: "4/4", kick: "Cómo lo resolvemos", t: 'Usamos, mejoramos <span class="o">o creamos</span>', fs: 80, gap: 20, top: 215,
    body: sm(card("Usamos", "Si ya existe la herramienta correcta, la implementamos y la configuramos a tu medida.", "01") + card("Mejoramos", "Si ya tienes un sistema o proceso, lo optimizamos y le sumamos IA.", "02") + card("Creamos", "Cuando nada encaja con tu operación, desarrollamos software a la medida desde cero.", "03")) })],
  content: `¿No-code o software a medida? Depende 👇 (desliza)

✅ No-code: rápido y económico para empezar
✅ A medida: control total y escala sin límites
✅ La decisión depende del volumen, la complejidad y qué tanto tu proceso es único

Por eso en Uniline no siempre la respuesta es «te lo programo»: según tu caso, usamos, mejoramos o creamos. También migramos tu operación desde Excel o AppSheet.

👉 Diagnóstico gratis: ${U("carrusel")}

#NoCode #SoftwareAMedida #AppSheet #Automatizacion #Pymes` },

 { fecha: "2026-12-29", hora: "21:00", slug: "prompt-seguridad", publico: "programadores", formato: "imagen", tema: "Prompt de revisión de seguridad",
  slides: [B({ kick: "// Prompt 05 de 10 · Seguridad", t: 'Antes del deploy, <span class="o">pídele esto</span>', fs: 108, zorro: true, gap: 32,
   body: term("seguridad.md", prompt("Revisa este código como auditor de seguridad. Busca inyección SQL, XSS, autenticación y permisos rotos, secretos expuestos y validación faltante (OWASP Top 10). Para cada hallazgo: archivo, riesgo, cómo se explotaría y el fix.")) + `<div class="tip"><b>Ojo:</b> no sustituye una auditoría. Verifica cada hallazgo.</div>`, btn: "Comenta «CLAUDE» por los 10" })],
  content: `Antes de hacer deploy, pídele esto a Claude 🔐

«Revisa este código como auditor de seguridad. Busca inyección SQL, XSS, autenticación y permisos rotos, secretos expuestos y validación faltante (OWASP Top 10). Para cada hallazgo: archivo, riesgo, cómo se explotaría y el fix.»

✅ Te obliga a ver lo que no revisas cuando tienes prisa
✅ Cada hallazgo con evidencia y propuesta de arreglo
⚠️ No sustituye una auditoría ni tus pruebas: verifica cada hallazgo

Es el prompt #5 del ebook gratis «10 cosas que le debes pedir a Claude al programar».
💬 Comenta CLAUDE y te lo mando.
¿Tu proyecto necesita un equipo? ${U("devs", "")}

#VibeCoding #Claude #Ciberseguridad #OWASP #Programacion` },

 { fecha: "2026-12-31", hora: "08:30", slug: "proposito-2027", publico: "empresas", formato: "imagen", tema: "Propósito 2027: si se repite, se automatiza",
  slides: [A({ kick: "Propósito 2027", t: 'Dejar de hacer a mano <span class="o">lo que se repite</span>', w: 660, fs: 100, zorro: true, zy: 640, gap: 34,
   body: lista(["Excel que se rompe cada semana", "Cobranza a mano por WhatsApp", "Reportes que tardan 3 días", "Clientes esperando respuesta"], { x: true }) + `<div class="btn">Si se repite, se automatiza</div>` })],
  content: `Propósito 2027 para tu empresa: dejar de hacer a mano lo que se repite 🥂

Tacha lo que hoy te pasa:
❌ Excel que se rompe cada semana
❌ Cobranza a mano por WhatsApp
❌ Reportes que tardan 3 días
❌ Clientes esperando respuesta

En 2027:
✅ Tu software propio, a tu medida
✅ Procesos automatizados con IA
✅ Power BI en vivo, 24/7
✅ Cobros y CFDI sin tocar Excel

Empieza con el diagnóstico gratis: ${U("empresa")}

#Proposito2027 #Automatizacion #Pymes #InteligenciaArtificial #Uniline` },

 { fecha: "2027-01-02", hora: "12:30", slug: "proyectos-reales", publico: "empresas", formato: "carrusel (5)", tema: "Proyectos reales de Uniline",
  slides: [
   A({ pag: "1/5", kick: "Proyectos", t: 'Software real, <span class="o">operando en empresas reales</span>', w: 650, fs: 98, zorro: true, zy: 660, next: "Desliza →",
    body: p("Sistemas que desarrollamos y hoy corren la operación de nuestros clientes todos los días.") }),
   A({ pag: "2/5", kick: "Ventas y restaurantes", t: 'Rutapp <span class="o">y Comody</span>', fs: 110, gap: 26, next: "Desliza →",
    body: card("Rutapp", "ERP de venta en ruta con GPS en vivo, app móvil offline, cobranza y CFDI en un solo lugar.", "VENTA EN RUTA") + card("Comody", "POS y pedidos por WhatsApp con agente IA que toma la orden, arma el ticket y cobra solo.", "RESTAURANTES") }),
   A({ pag: "3/5", kick: "IA en WhatsApp", t: 'Conversa <span class="o">y Apunta</span>', fs: 110, gap: 26, next: "Desliza →",
    body: card("Conversa", "Bots con Gemini que responden, califican leads y cierran ventas 24/7 desde WhatsApp.", "AGENTES IA · WHATSAPP") + card("Apunta", "Control de gastos por WhatsApp: mandas un mensaje y la IA lo clasifica y registra solo.", "GASTOS · IA") }),
   A({ pag: "4/5", kick: "Servicios", t: 'Clínicas, talleres <span class="o">y estéticas</span>', fs: 92, gap: 22, next: "Desliza →",
    body: sm(card("Noura", "Expedientes, citas y recordatorios por WhatsApp con IA.", "CLÍNICAS") + card("Mecasoft", "Órdenes de servicio, refacciones y seguimiento por WhatsApp.", "TALLERES MECÁNICOS") + card("Salon Pro", "Agenda, cobros y recordatorios con IA y WhatsApp integrados.", "ESTÉTICAS Y BARBERÍAS")) }),
   A({ pag: "5/5", kick: "RH y finanzas", t: 'Adamia <span class="o">y PrestApp</span>', fs: 110, gap: 24,
    body: sm(card("Adamia", "Control de asistencia, expedientes y RH para equipos, con reportes y reglas a la medida.", "RECURSOS HUMANOS") + card("PrestApp", "Gestión de créditos con amortización francesa/alemana, cobranza y facturación automática.", "PRÉSTAMOS")) + `<div class="btn">¿El siguiente es el tuyo? →</div>` })],
  content: `Software real, operando en empresas reales 🦊 (desliza)

✅ Rutapp — ERP de venta en ruta con GPS en vivo, app offline, cobranza y CFDI
✅ Comody — POS y pedidos por WhatsApp con agente IA
✅ Conversa — bots con Gemini que responden, califican y cierran ventas 24/7
✅ Apunta — control de gastos por WhatsApp con IA
✅ Noura, Mecasoft, Salon Pro, Adamia y PrestApp — clínicas, talleres, estéticas, RH y préstamos

+500 proyectos en 15 países. ¿El siguiente es el tuyo?
👉 ${U("carrusel")}

#SoftwareAMedida #AgentesDeIA #Automatizacion #Pymes #Uniline` },

 { fecha: "2027-01-04", hora: "21:00", slug: "checklist-deploy", publico: "programadores", formato: "imagen", tema: "Prompt de checklist de deploy",
  slides: [B({ kick: "// Prompt 10 de 10 · Deploy", t: 'El último prompt <span class="o">antes de producción</span>', fs: 100, zorro: true, gap: 32,
   body: term("deploy.md", prompt("Antes de desplegar este cambio, dame un checklist: variables de entorno, migraciones, pruebas, plan de rollback, monitoreo y qué avisar al equipo. Marca lo que no puedas verificar desde el código.")) + `<div class="tip"><b>Tip:</b> si no hay plan de rollback, no hay deploy.</div>`, btn: "Comenta «CLAUDE» por el ebook" })],
  content: `El último prompt antes de producción 🚀

«Antes de desplegar este cambio, dame un checklist: variables de entorno, migraciones, pruebas, plan de rollback, monitoreo y qué avisar al equipo. Marca lo que no puedas verificar desde el código.»

✅ Detecta lo que se te olvida a las 11 de la noche
✅ Te obliga a tener plan de rollback
✅ Separa lo verificado de lo que tienes que revisar tú

Es el prompt #10 del ebook gratis «10 cosas que le debes pedir a Claude al programar».
💬 ¿Aún no lo tienes? Comenta CLAUDE y te lo mando.
¿Tu proyecto necesita un equipo? ${U("devs", "")}

#VibeCoding #Claude #DevOps #Programacion #DevsMexico` },

 { fecha: "2027-01-06", hora: "08:30", slug: "live-4-semanas", publico: "empresas", formato: "imagen", tema: "De la idea al deploy en 4 semanas",
  slides: [A({ kick: "Cómo trabajamos", t: 'De la idea al deploy <span class="o">en 4 semanas</span>', fs: 96, gap: 30, top: 240,
   body: grid(card("Diagnóstico gratis", "30 min para entender tu operación y qué automatizar.", "01 · DÍA 0") + card("Plan claro", "Alcance, tiempos y precio. Sin letra chica.", "02 · 48 HORAS") + card("Lanzamos", "Sprints semanales con demo. Lo pruebas mientras se construye.", "03 · 4 SEMANAS") + card("Mejoras continuas", "Soporte por WhatsApp y features nuevas cada mes.", "04 · SIEMPRE")) + `<div class="btn">Agenda tu diagnóstico gratis</div>` })],
  content: `¿Cuánto tarda tener tu propio software? Menos de lo que crees ⏱️

✅ Día 0 — Diagnóstico gratis: 30 min para entender tu operación y qué automatizar
✅ 48 horas — Plan claro: alcance, tiempos y precio. Sin letra chica
✅ 4 semanas — Lanzamos: sprints semanales con demo
✅ Siempre — Mejoras continuas y soporte por WhatsApp

Empieza este 2027 con el diagnóstico gratis: ${U("empresa")}

#SoftwareAMedida #Automatizacion #Pymes #TransformacionDigital #Uniline` },
];
