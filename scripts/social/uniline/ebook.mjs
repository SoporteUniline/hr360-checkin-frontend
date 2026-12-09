// Ebook «10 cosas que le debes pedir a Claude al programar» (estilo B) → PDF con Playwright.
import { createRequire } from "node:module"; import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const D = "/tmp/claude-0/s/826247413018/scratchpad/uniline/", OUT = D + "cal/ebook/"; fs.mkdirSync(OUT, { recursive: true });
const b = (f) => fs.readFileSync(D + f).toString("base64");
const font = (fam, f, w) => `@font-face{font-family:${fam};src:url(data:font/woff2;base64,${b(f)}) format("woff2");font-weight:${w}}`;
const ZORRO = `data:image/png;base64,${b("zorro.png")}`, LOGO = `data:image/png;base64,${b("logo-uniline.png")}`;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const P = [
 { t: "Code review como senior", para: "Detectar bugs, casos borde y problemas de mantenimiento antes de que lleguen a producción.",
  p: `Actúa como un desarrollador senior haciendo code review de este cambio.
Contexto: [qué hace el código, stack y dónde se despliega].

Revisa en este orden:
1) bugs y errores de lógica
2) casos borde y manejo de errores
3) seguridad
4) rendimiento
5) legibilidad

Para cada hallazgo dame: archivo/línea, severidad (alta/media/baja), por qué es un problema y el cambio sugerido. No reescribas todo el archivo y no inventes problemas donde no los hay.

[pega aquí el diff o el código]`,
  tip: "Pásale el diff (git diff) en vez del archivo completo: el review se enfoca en lo que cambió.",
  err: "Preguntar «¿está bien mi código?» sin contexto. Obtienes comentarios genéricos." },
 { t: "Pruebas primero, código después", para: "Definir qué debe hacer tu código antes de escribirlo, para que «funciona» signifique algo verificable.",
  p: `Quiero implementar [función o feature].
Antes de escribir la implementación, escribe las pruebas con [Jest / pytest / tu framework] que definan el comportamiento esperado:
- casos normales
- casos borde (vacíos, nulos, límites)
- errores esperados

Explica en una línea qué valida cada prueba. No escribas la implementación todavía.

(Después:) Ahora escribe la implementación mínima que haga pasar estas pruebas, sin modificar las pruebas.`,
  tip: "Corre las pruebas tú y confirma que fallan antes de implementar. Luego que pasen (rojo → verde).",
  err: "Dejar que modifique las pruebas para que «pasen». Si una prueba cambia, que sea porque tú lo decidiste." },
 { t: "Explicar un bug con hipótesis", para: "Entender la causa real de un error antes de tocar código, en lugar de poner parches sobre el síntoma.",
  p: `Tengo este error: [mensaje y stack trace completo].
Pasos para reproducir: [pasos].
Esperaba [X] y ocurre [Y].
Ya intenté: [lo que probaste].

No cambies código todavía. Dame de 3 a 5 hipótesis ordenadas por probabilidad. Para cada una:
- por qué podría ser la causa
- cómo confirmarla o descartarla (log, prueba o comando)
- qué archivo revisarías primero`,
  tip: "Incluye versiones (lenguaje, framework, librerías) y el entorno donde falla: muchos bugs viven ahí.",
  err: "Escribir solo «arréglalo». Obtienes un parche que oculta el síntoma y el bug regresa." },
 { t: "Refactor sin cambiar comportamiento", para: "Limpiar código difícil de mantener sin romper lo que ya funciona.",
  p: `Refactoriza este código para mejorar [legibilidad / duplicación / funciones demasiado largas] SIN cambiar su comportamiento observable: misma API pública, mismas entradas y salidas, mismos efectos secundarios.

- Hazlo en pasos pequeños y explica cada uno.
- Si ves un bug, repórtalo aparte, pero no lo corrijas en este refactor.
- Si no hay pruebas que cubran este código, primero propón pruebas que fijen el comportamiento actual.

[pega el código]`,
  tip: "Haz commit antes de empezar y corre las pruebas después de cada paso.",
  err: "Mezclar refactor con features nuevas en el mismo cambio. Si algo se rompe, no sabrás qué fue." },
 { t: "Revisión de seguridad (OWASP)", para: "Encontrar vulnerabilidades comunes antes de que alguien más las encuentre.",
  p: `Revisa este código como auditor de seguridad de aplicaciones. Usa como guía el OWASP Top 10 y busca:
- inyección (SQL, comandos)
- XSS
- autenticación y control de acceso rotos
- secretos expuestos (API keys, contraseñas)
- validación de entrada faltante
- datos sensibles en logs
- dependencias con riesgos conocidos

Para cada hallazgo: ubicación, riesgo, cómo podría explotarse, severidad y el fix concreto. Si algo no se puede determinar con el código que te doy, dilo.`,
  tip: "Compleméntalo con herramientas: npm audit / pip-audit y un escáner de secretos en el repo.",
  err: "Tomarlo como auditoría definitiva. Es una primera revisión: no sustituye una auditoría profesional." },
 { t: "Documentar para el que sigue", para: "Que otra persona (o tú en seis meses) entienda, instale y use el código sin preguntarte.",
  p: `Documenta este módulo para un desarrollador que llega nuevo al proyecto:
1) README: qué hace, cómo instalarlo, cómo correrlo y qué variables de entorno necesita
2) comentarios de documentación (JSDoc / docstrings) en las funciones públicas: parámetros, retorno y errores
3) un ejemplo de uso

Documenta solo lo que el código hace realmente. Si algo no está claro, márcalo como pregunta en lugar de suponer.`,
  tip: "Pide que explique el «por qué» de las decisiones raras, no el «qué» obvio.",
  err: "Comentar cada línea obvia. Más texto no es mejor documentación: es ruido." },
 { t: "Plan de arquitectura antes de codificar", para: "Tomar las decisiones grandes con calma, antes de que cambiarlas cueste semanas.",
  p: `Voy a construir [descripción del sistema].
Requisitos: [usuarios, volumen, integraciones, plazo y presupuesto].
Stack actual o preferido: [stack].

Antes de escribir código, propón:
- componentes y responsabilidades
- modelo de datos inicial
- flujo principal
- 2 alternativas con pros y contras
- riesgos y qué construir primero (MVP)

Hazme las preguntas que necesites antes de decidir.`,
  tip: "Pídele que te haga preguntas: los supuestos que nadie dijo en voz alta son los que salen caros.",
  err: "Empezar con «hazme toda la app». Obtienes mucho código y ninguna decisión pensada." },
 { t: "Migraciones de BD reversibles", para: "Cambiar la estructura de la base de datos en producción sin perder datos y con salida de emergencia.",
  p: `Necesito este cambio en la base de datos: [cambio].
Motor: [PostgreSQL / MySQL / …]. La tabla tiene aprox. [N] registros y está en producción.

Escribe la migración con su «up» y su «down» (rollback).
- Evita pérdida de datos y bloqueos largos; si hace falta, divídela en pasos (columna nullable → backfill → constraint).
- Explica qué pasa con el código desplegado mientras corre la migración.
- Dime cómo verificar que salió bien.`,
  tip: "Pruébala primero en una copia o en staging, incluido el «down».",
  err: "Renombrar o borrar una columna en un solo paso mientras el código anterior todavía la usa." },
 { t: "Rendimiento: medir antes de optimizar", para: "Encontrar por qué algo es lento y arreglar lo que de verdad importa.",
  p: `Este endpoint / función tarda [X ms o s] con [volumen de datos].
Te comparto el código y [el plan de ejecución (EXPLAIN) / el resultado del profiler].

Antes de optimizar:
- dime cómo medir dónde se va el tiempo
- identifica cuellos de botella probables (consultas N+1, índices faltantes, trabajo repetido, I/O)
- propón cambios ordenados por impacto esperado vs. esfuerzo

Para cada propuesta, dime cómo verificar la mejora.`,
  tip: "Mide antes y después con los mismos datos. Sin número de antes, no hay mejora que presumir.",
  err: "Optimizar sin medir: complicas el código y el cuello de botella real sigue ahí." },
 { t: "Checklist de deploy", para: "Llegar a producción sin sorpresas y con un plan si algo sale mal.",
  p: `Voy a desplegar este cambio a producción: [resumen o diff].
Dame un checklist específico para este cambio:
- variables de entorno y secretos nuevos
- migraciones y en qué orden van
- pruebas que deben pasar
- compatibilidad con versiones o clientes anteriores
- plan de rollback
- qué monitorear las primeras horas (logs, métricas, errores)
- qué avisar al equipo o a los usuarios

Marca lo que no puedas verificar desde el código.`,
  tip: "Guárdalo como plantilla del repo (por ejemplo, en la descripción de cada PR).",
  err: "Desplegar sin plan de rollback. Si algo falla, improvisas en producción." },
];

const css = `${font("BC","BarlowCondensed-800.woff2",800)}${font("B","Barlow-500.woff2",500)}${font("B","Barlow-700.woff2",700)}${font("M","JetBrainsMono-500.woff2",500)}${font("M","JetBrainsMono-700.woff2",700)}
@page{size:180mm 225mm;margin:0}
*{margin:0;padding:0;box-sizing:border-box}
html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:B,sans-serif;color:#e6ebff}
.pg{position:relative;width:180mm;height:225mm;overflow:hidden;page-break-after:always;background:radial-gradient(circle at 90% 5%,#1d2d63 0%,#0f1b3d 45%,#0a1229 100%);padding:44px 48px 0}
.pg:last-child{page-break-after:auto}
.o{color:#ff6a13}
h1,h2,.bc{font-family:BC;font-weight:800;text-transform:uppercase;line-height:.95}
.kick{font-family:M;font-weight:700;font-size:13px;letter-spacing:.08em;color:#ff6a13;text-transform:uppercase}
.pill{display:inline-block;background:#fff;border-radius:12px;padding:6px 12px}.pill img{width:72px;display:block}
.num{position:absolute;right:40px;top:22px;font-family:BC;font-weight:800;font-size:150px;color:rgba(255,255,255,.06);line-height:1}
.para{font-size:15.5px;line-height:1.45;color:#c7d2f2;margin-top:12px}
.lbl{font-family:M;font-weight:700;font-size:11px;letter-spacing:.1em;color:#8ea0d6;text-transform:uppercase;margin-top:18px;margin-bottom:6px}
.term{background:#0b1430;border:1.5px solid #24346b;border-radius:14px;overflow:hidden}
.term .bar{background:#16224a;padding:8px 12px;display:flex;gap:6px;align-items:center}
.term .bar i{width:9px;height:9px;border-radius:50%}
.term .bar span{margin-left:8px;color:#8ea0d6;font-family:M;font-size:11px}
.term pre{padding:14px 16px;font-family:M;font-weight:500;font-size:12.3px;line-height:1.5;white-space:pre-wrap;color:#e6ebff}
.term pre b{color:#ff6a13;font-weight:700}
.duo{display:flex;gap:12px;margin-top:14px}
.box{flex:1;border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:1.4}
.box p.h{font-family:M;font-weight:700;font-size:11px;letter-spacing:.1em;margin-bottom:5px}
.tip{background:rgba(255,106,19,.12);border-left:4px solid #ff6a13}.tip p.h{color:#ff6a13}
.err{background:rgba(255,95,87,.10);border-left:4px solid #ff5f57}.err p.h{color:#ff8a84}
.foot{position:absolute;left:48px;right:48px;bottom:22px;display:flex;justify-content:space-between;font-size:11px;color:#6b7fbf;font-family:M}
.rule{display:flex;gap:14px;margin-top:16px}.rule b{font-family:BC;font-size:34px;color:#ff6a13;line-height:1;min-width:34px}
.rule div{font-size:15px;line-height:1.45;color:#c7d2f2}.rule div strong{color:#fff;display:block;font-size:17px}
ul.sv{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:8px 16px;margin-top:10px}
ul.sv li{font-size:14px;color:#e6ebff;padding-left:18px;position:relative}ul.sv li:before{content:"";position:absolute;left:0;top:6px;width:8px;height:8px;border-radius:50%;background:#ff6a13}
.cta{background:#ff6a13;color:#fff;border-radius:16px;padding:16px 18px;margin-top:18px}
`;
const foot = (n) => `<div class="foot"><span>uniline.mx · Si se repite, se automatiza</span><span>${n} / 14</span></div>`;
const hl = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<b>[$1]</b>');

const pages = [];
pages.push(`<div class="pg" style="padding:0">
 <div style="position:absolute;left:46px;top:46px" class="pill"><img src="${LOGO}" style="width:88px"></div>
 <p class="kick" style="position:absolute;left:46px;top:190px;font-size:16px">Ebook gratis · Vibe coding</p>
 <h1 style="position:absolute;left:44px;top:222px;width:590px;font-size:88px">10 cosas que le debes pedir a <span class="o">Claude</span> al programar</h1>
 <p style="position:absolute;left:46px;top:590px;width:380px;font-size:19px;line-height:1.35;color:#c7d2f2">Prompts listos para copiar: para qué sirve cada uno, un tip y el error más común.</p>
 <img src="${ZORRO}" style="position:absolute;right:40px;top:462px;width:180px">
 <svg style="position:absolute;left:0;top:0" width="100%" height="100%" viewBox="0 0 680 850" preserveAspectRatio="none"><path d="M-30 745 C 190 690, 450 780, 710 685 L710 900 L-30 900Z" fill="#ff6a13"/></svg>
 <p style="position:absolute;left:46px;bottom:34px;font-size:20px;font-weight:700;color:#fff">uniline.mx</p>
 <p style="position:absolute;right:46px;bottom:38px;font-size:12px;color:#fff;font-family:M">Por UNILINE · Automatizamos tu empresa</p></div>`);
pages.push(`<div class="pg"><div class="pill"><img src="${LOGO}"></div>
 <p class="kick" style="margin-top:34px">Antes de empezar</p>
 <h2 style="font-size:52px;margin-top:8px">3 reglas para que <span class="o">Claude</span> te ayude de verdad</h2>
 <div class="rule" style="margin-top:26px"><b>01</b><div><strong>Dale contexto.</strong>Qué hace el proyecto, el stack, qué esperas y qué no se puede romper. Un buen prompt se parece a un buen ticket.</div></div>
 <div class="rule"><b>02</b><div><strong>Un paso a la vez.</strong>Pide plan, luego código, luego pruebas. Revisa cada respuesta antes de seguir; es más fácil corregir el rumbo temprano.</div></div>
 <div class="rule"><b>03</b><div><strong>Tú eres responsable del resultado.</strong>Claude puede equivocarse: lee el código, corre las pruebas y verifica antes de hacer merge. Nunca pegues contraseñas, API keys ni datos personales en el chat.</div></div>
 <div class="term" style="margin-top:26px"><div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span>como-usar.md</span></div><pre>Lo que está entre <b>[corchetes]</b> lo reemplazas tú.
Copia el prompt, ajusta el contexto y pega tu código al final.</pre></div>
 <p style="margin-top:20px;font-size:11.5px;color:#6b7fbf;line-height:1.4">Claude es un asistente de IA de Anthropic. Uniline no está afiliada a Anthropic; estas son recomendaciones de nuestro equipo de desarrollo.</p>
 ${foot(2)}</div>`);
P.forEach((x, i) => {
  const n = String(i + 1).padStart(2, "0");
  pages.push(`<div class="pg"><div class="num">${n}</div><div class="pill"><img src="${LOGO}"></div>
  <p class="kick" style="margin-top:26px">Prompt ${n} de 10</p>
  <h2 style="font-size:46px;margin-top:6px;width:520px">${x.t}</h2>
  <p class="lbl">Para qué sirve</p><p class="para" style="margin-top:0">${x.para}</p>
  <p class="lbl">El prompt · cópialo</p>
  <div class="term"><div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span>prompt-${n}.md</span></div><pre>${hl(x.p)}</pre></div>
  <div class="duo"><div class="box tip"><p class="h">TIP</p>${x.tip}</div><div class="box err"><p class="h">ERROR COMÚN</p>${x.err}</div></div>
  ${foot(i + 3)}</div>`);
});
pages.push(`<div class="pg"><div class="pill"><img src="${LOGO}"></div>
 <p class="kick" style="margin-top:28px">Siguiente nivel · Curso en uniline.online</p>
 <h2 style="font-size:46px;margin-top:8px">De Cero a Experto: <span class="o">Crea Agentes de IA con Skills Personalizados</span></h2>
 <p class="para" style="font-size:16px;font-style:italic">«Diseña, programa y despliega agentes inteligentes usando Claude y Vibe Coding desde cero.»</p>
 <p style="font-size:13px;color:#8ea0d6;margin-top:6px">Un curso de Diego Alonso León de Dios · 10 módulos · 106 clases</p>
 <div style="display:flex;gap:16px;margin-top:14px">
  <ul class="sv" style="grid-template-columns:1fr;gap:6px;flex:1;margin-top:0"><li>Tu primera app en una tarde</li><li>Trabaja sin miedo a romper</li><li>Skills: guarda tu forma de construir</li><li>Agentes: separa quién hace qué</li><li>Tu equipo de desarrollo</li></ul>
  <ul class="sv" style="grid-template-columns:1fr;gap:6px;flex:1;margin-top:0"><li>Tu kit reutilizable</li><li>Proyecto final: la app otra vez</li><li>De prototipo a producción</li><li>Mantén y entrega tu software</li></ul></div>
 <p class="para" style="font-size:14px">Para desarrolladores, makers, emprendedores y freelancers. No necesitas ser experto. Clase gratis: «Crear mis cuentas en Claude y Github».</p>
 <div class="cta" style="display:flex;justify-content:space-between;align-items:center;gap:14px"><div><p class="bc" style="font-size:44px">$399 MXN</p><p style="font-size:13px;line-height:1.35">Preventa −50 %: abre el 21 de diciembre; después sube a $799.</p></div><div style="font-size:13px;line-height:1.35;max-width:220px"><b>Uniline Ilimitado:</b> $208 MXN/mes (pago anual $2,499), con todos los cursos.</div></div>
 <p style="font-family:M;font-weight:700;font-size:13.5px;margin-top:12px"><a style="color:#ff6a13" href="https://uniline.online/curso/agentes-ia-skills?utm_source=facebook&amp;utm_medium=social&amp;utm_campaign=curso">uniline.online/curso/agentes-ia-skills</a></p>
 ${foot(13)}</div>`);
pages.push(`<div class="pg"><div class="pill"><img src="${LOGO}"></div>
 <p class="kick" style="margin-top:30px">¿Y si lo que necesitas es un equipo?</p>
 <h2 style="font-size:54px;margin-top:8px">Si se repite, <span class="o">se automatiza</span></h2>
 <p class="para" style="font-size:16px">En Uniline construimos ERPs, apps, portales y SaaS a la medida, con automatización e IA integradas desde el día uno. Live en 4 semanas.</p>
 <ul class="sv"><li>ERPs a la medida</li><li>Apps móviles</li><li>Portales web</li><li>Plataformas SaaS</li><li>Integraciones y automatización</li><li>Agentes IA en WhatsApp</li><li>Dashboards Power BI</li><li>Migraciones desde Excel/AppSheet</li></ul>
 <p class="para" style="font-size:15px">Usamos, mejoramos o creamos: no siempre la respuesta es «te lo programo».</p>
 <div class="cta"><p class="bc" style="font-size:30px">Diagnóstico gratis</p><p style="font-size:14.5px;line-height:1.4;margin-top:4px">20 preguntas, 4 minutos. Descubre tu nivel en Sistematización, Automatización e IA y te enviamos tu diagnóstico en PDF por WhatsApp.</p><p style="font-family:M;font-weight:700;font-size:14px;margin-top:8px"><a style="color:#fff" href="https://www.uniline.mx/diagnostico?utm_source=facebook&amp;utm_medium=ebook&amp;utm_campaign=devs">uniline.mx/diagnostico</a></p></div>
 <div style="display:flex;gap:12px;margin-top:14px;font-size:14px"><div class="box" style="background:#16224a"><p class="h" style="color:#8ea0d6">WHATSAPP</p>+52 1 317 103 5768<br><span style="font-family:M;font-size:11.5px;color:#8ea0d6"><a style="color:#8ea0d6" href="https://wa.me/5213171035768">wa.me/5213171035768</a></span></div><div class="box" style="background:#16224a"><p class="h" style="color:#8ea0d6">CORREO</p>soporte@uniline.mx<br><span style="font-family:M;font-size:11.5px;color:#8ea0d6">Lun–Vie 9:00–19:00</span></div></div>
 ${foot(14)}</div>`);

const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>10 cosas que le debes pedir a Claude al programar · Uniline</title><style>${css}</style></head><body>${pages.join("")}</body></html>`;
fs.writeFileSync(OUT + "ebook.html", html);
const nav = await chromium.launch(); const pg = await nav.newPage();
await pg.setContent(html); await pg.evaluate(() => document.fonts.ready);
// verificación de desbordes: el contenido de cada página no debe pasar del pie
const over = await pg.evaluate(() => [...document.querySelectorAll(".pg")].map((p, i) => { const pr = p.getBoundingClientRect(); let m = 0; p.querySelectorAll(".duo,.cta,.term,.rule,ul.sv").forEach((e) => { m = Math.max(m, e.getBoundingClientRect().bottom - pr.top); }); return [i + 1, Math.round(m), Math.round(pr.height)]; }));
console.log(JSON.stringify(over));
await pg.pdf({ path: OUT + "10-cosas-que-le-debes-pedir-a-claude.pdf", width: "180mm", height: "225mm", printBackground: true, preferCSSPageSize: true });
// PNG de portada y 2 páginas interiores
const pv = await nav.newPage({ viewport: { width: 680, height: 850 }, deviceScaleFactor: 2 });
await pv.setContent(html); await pv.evaluate(() => document.fonts.ready);
const els = await pv.$$(".pg");
for (const [i, name] of [[0, "portada"], [2, "pagina-03-prompt-01"], [6, "pagina-07-prompt-05"], [12, "pagina-13-curso"], [13, "pagina-14-uniline"]]) await els[i].screenshot({ path: OUT + `${name}.png` });
await nav.close();
