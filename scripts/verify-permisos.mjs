// Verificación en navegador de PERMISOS con el ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md; piezas en
// src/components/tabla/estandar/). Backend SIMULADO con datos de demostración (nada sale a internet), a 1920, 1366 y
// 390 px (ANCHOS=…). Revisa:
//   · lista: título Outfit sin caja, «+ Nuevo permiso» azul, franja de indicadores (ResumenFranja, [data-resumen-franja])
//     con el total y la leyenda Aprobados · Pendientes · Rechazados · Todos (cifras en el <b> de cada botón) que FILTRA
//     por estado, fila de filtros con buscador por persona/área/empresa y Formato Tabla · Calendario, BarraTabla arriba
//     de la tabla ([data-barra-tabla], «1–4 de 4» en [data-rango]); tabla de UNA línea por permiso (renglón ≤ 56 px),
//     datos de 13 px, encabezados de 12.5 px, Unidad y Departamento en columnas propias, tipo con ícono, estado en
//     etiqueta redonda (ámbar, verde, rojo), acciones a la vista (estándar de acciones 01/12/2026): Aprobar y Rechazar
//     SOLO en pendientes, luego Editar y Eliminar (botones de ícono de 32 px con aria-label), sin «⋯»;
//   · aprobar y rechazar desde la lista (PATCH de siempre) y que el renglón cambie de estado;
//   · picar el renglón abre la ficha /panel/permisos/[id] (estándar de fichas: EncabezadoFicha, FranjaDatos y secciones
//     Persona · Motivo y goce · Fechas · Observaciones y seguimiento);
//   · aprobar y rechazar desde la ficha (Editar es la principal azul) y un folio que no existe (404);
//   · nuevo: UN solo empleado con lista desplegable con buscador (sin casillas), ?empleado= preseleccionado, errores en
//     rojo con el foco al primero, por horas, y «Guardar y ver permiso» manda UN arreglo de una persona y lleva al detalle;
//   · las reglas de diseño (scripts/lib/reglasDiseno.mjs) en el formulario; la ficha sigue el estándar de fichas
//     (revisarFicha: 13 px, secciones de 15, botones de 36) y la lista el de listas (13 px, etiquetas de 12; ahí solo se
//     revisa que no haya desborde).
// Uso (después de «NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build»):
//   CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=/opt/node22/lib/node_modules/playwright node scripts/verify-permisos.mjs
import assert from "node:assert/strict";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";
import { elegir } from "./lib/desplegable.mjs";
import { revisarDiseno } from "./lib/reglasDiseno.mjs";

const OUT = process.env.CAPTURAS || null;
const ZONA = "America/Mexico_City";
const EMPRESA = [{ id_empresa: 7, nombre: "Comercializadora Demo", zona_horaria: ZONA }];
const RH = { id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Usuario", apellido_paterno: "Demo", correo: "rh@demo.mx", id_empresa: 7, id_empleado: 16,
  empresas: [7], empresas_detalle: EMPRESA, zona_horaria: ZONA };
const PERSONAS = [
  { id_empleado: 15, id_empresa: 7, nombre: "Persona", apellido_paterno: "Uno", apellido_materno: "Demo", puesto: "Cajera", estado: "Activo", dias_trabajo: "Lunes,Martes,Miércoles,Jueves,Viernes" },
  { id_empleado: 16, id_empresa: 7, nombre: "Persona", apellido_paterno: "Dos", apellido_materno: "Demo", puesto: "Jefa de RH", estado: "Activo", dias_trabajo: "Lunes,Martes,Miércoles,Jueves,Viernes" },
  { id_empleado: 17, id_empresa: 7, nombre: "Persona", apellido_paterno: "Tres", apellido_materno: "Demo", puesto: "Almacenista", estado: "Activo", dias_trabajo: "Lunes,Martes,Miércoles,Jueves,Viernes,Sábado" },
];
const T = (id, nombre, alcance, goce, horas, cambia, o = {}) => ({ id, clave: `T${id}`, nombre, id_empresa: null, es_base: true, alcance, goce_sueldo: goce,
  horas_no_trabajadas: horas, cambia_al_aplicar: cambia, fijo_ley: 0, cuenta_como_asistencia: alcance === "dia" ? 0 : 1, es_permiso: alcance === "dia" ? 0 : 1, ...o });
const TIPOS = [
  T(1, "✅ Asistencia", "dia", 1, null, 0, { cuenta_como_asistencia: 1 }),
  T(2, "❌ Falta injustificada", "dia", 0, null, 0, { fijo_ley: 1 }),
  T(3, "📝 Falta justificada", "dia", 0, null, 1, { es_permiso: 1 }),
  T(4, "⌚ Entrada después de tiempo", "entrada", 1, "reponen", 1),
  T(5, "🚶 Salir en medio turno", "medio", 1, "reponen", 1),
];
const MOTIVOS = [{ id: 1, nombre: "Visita al médico", global: true }, { id: 2, nombre: "Permiso personal", global: true }, { id: 6, nombre: "Otro", global: true }];
const base = (id, o) => ({
  id, id_empresa: 7, empleado_id_empresa: 7, modalidad: "dias", tipo_horas: null, tratamiento: null, hora_inicio: null, hora_fin: null,
  marca_tiempo: "2026-11-25 09:30:00", fecha_actualizacion: null, actualizado_por_nombre: null, notas: null, dias_trabajo: "Lunes,Martes,Miércoles,Jueves,Viernes",
  empresa_nombre: "Comercializadora Demo", ...o,
});
const inicial = () => [
  base(501, { id_empleado: 15, empleado_nombre: "Persona Uno Demo", departamento: "Ventas", puesto: "Cajera", id_tipo_permiso: 3, tipo_permiso_nombre: "📝 Falta justificada",
    fecha_inicio: "2026-12-07", fecha_fin: "2026-12-09", estado: "Pendiente", motivo: "Trámite en el banco", id_motivo_permiso: 2, motivo_permiso: "Permiso personal", goce_sueldo: 0 }),
  base(502, { id_empleado: 16, empleado_nombre: "Persona Dos Demo", departamento: "Recursos Humanos", puesto: "Jefa de RH", id_tipo_permiso: 3, tipo_permiso_nombre: "📝 Falta justificada",
    fecha_inicio: "2026-12-10", fecha_fin: "2026-12-10", estado: "Pendiente", motivo: null, id_motivo_permiso: 1, motivo_permiso: "Visita al médico", goce_sueldo: 1 }),
  base(503, { id_empleado: 17, empleado_nombre: "Persona Tres Demo", departamento: "Almacén", puesto: "Almacenista", id_tipo_permiso: 4, tipo_permiso_nombre: "⌚ Entrada después de tiempo",
    fecha_inicio: "2026-12-02", fecha_fin: "2026-12-02", estado: "Aprobado", modalidad: "horas", tipo_horas: "llega_tarde", hora_fin: "11:00:00", motivo_permiso: "Visita al médico",
    goce_sueldo: 1, horas_no_trabajadas: "reponen", actualizado_por_nombre: "Usuario Demo", fecha_actualizacion: "2026-11-26 10:00:00" }),
  base(504, { id_empleado: 15, empleado_nombre: "Persona Uno Demo", departamento: "Ventas", puesto: "Cajera", id_tipo_permiso: 3, tipo_permiso_nombre: "📝 Falta justificada",
    fecha_inicio: "2026-11-16", fecha_fin: "2026-11-17", estado: "Rechazado", motivo: "Sin aviso previo", id_motivo_permiso: 2, motivo_permiso: "Permiso personal", goce_sueldo: 0,
    actualizado_por_nombre: "Usuario Demo", fecha_actualizacion: "2026-11-15 12:00:00" }),
];
let PERMISOS = inicial();
const pet = { masivo: [], crear: [], estado: [], listas: [] };
const stats = (filas) => ({ total: filas.length, pendientes: filas.filter((p) => p.estado === "Pendiente").length,
  aprobados: filas.filter((p) => p.estado === "Aprobado").length, rechazados: filas.filter((p) => p.estado === "Rechazado").length, cancelados: 0 });

function manejar({ ruta, metodo, url, cuerpo, json }) {
  const r = ruta.replace(/^\/checador/, "");
  if (r.startsWith("/empleados/activos")) return json({ data: PERSONAS });
  const emp = /^\/empleados\/(\d+)$/.exec(r);
  if (emp) return json(PERSONAS.find((p) => String(p.id_empleado) === emp[1]) ?? {});
  if (r.startsWith("/tiposPermiso")) return json({ tiposPermiso: TIPOS, total: TIPOS.length });
  if (r.startsWith("/motivos-permiso")) return json({ ok: true, motivos: MOTIVOS });
  if (r.startsWith("/holidays")) return json({ festivos: [{ fecha: "2026-12-08", descripcion: "Festivo de prueba" }] });
  if (r.startsWith("/vacaciones/saldo")) return json({ saldo: null });
  if (r.startsWith("/solicitudes-permiso/whatsapp")) return json({ ok: true, respuestas: [], total: 0 });
  if (r === "/solicitudes-permiso/masivo" && metodo === "POST") {
    pet.masivo.push(cuerpo);
    const p = PERSONAS.find((x) => x.id_empleado === cuerpo.ids_empleados[0]);
    PERMISOS.unshift(base(901, { id_empleado: p.id_empleado, empleado_nombre: `${p.nombre} ${p.apellido_paterno} ${p.apellido_materno}`, departamento: "Ventas", puesto: p.puesto,
      id_tipo_permiso: cuerpo.id_tipo_permiso, tipo_permiso_nombre: TIPOS.find((t) => t.id === cuerpo.id_tipo_permiso).nombre, fecha_inicio: cuerpo.fecha_inicio,
      fecha_fin: cuerpo.fecha_fin, estado: "Aprobado", motivo: cuerpo.motivo, id_motivo_permiso: cuerpo.id_motivo_permiso, motivo_permiso: "Permiso personal", goce_sueldo: 0 }));
    return json({ message: "Permisos creados y aprobados correctamente.", ids: [901] });
  }
  if (r === "/solicitudes-permiso" && metodo === "POST") { pet.crear.push(cuerpo); return json({ message: "Solicitud creada", id: 902 }); }
  const est = /^\/solicitudes-permiso\/(\d+)\/estado$/.exec(r);
  if (est && metodo === "PATCH") {
    pet.estado.push({ id: Number(est[1]), ...cuerpo });
    const p = PERMISOS.find((x) => String(x.id) === est[1]);
    if (p) Object.assign(p, { estado: cuerpo.estado, actualizado_por_nombre: "Usuario Demo", fecha_actualizacion: "2026-11-28 10:00:00" });
    return json({ ok: true });
  }
  const uno = /^\/solicitudes-permiso\/(\d+)$/.exec(r);
  if (uno && metodo === "GET") {
    const p = PERMISOS.find((x) => String(x.id) === uno[1]);
    return p ? json({ ...p }) : json({ error: "Permiso no encontrado" }, 404);
  }
  if (r === "/solicitudes-permiso") {
    pet.listas.push(url.search);
    const desde = url.searchParams.get("desde");
    const hasta = url.searchParams.get("hasta");
    const filas = PERMISOS.filter((p) => (!desde || (p.fecha_fin ?? p.fecha_inicio) >= desde) && (!hasta || p.fecha_inicio <= hasta));
    const limit = Number(url.searchParams.get("limit") || 10);
    const page = Number(url.searchParams.get("page") || 1);
    return json({ success: true, data: filas.slice((page - 1) * limit, page * limit), total: filas.length, estadisticas: stats(filas), page, limit });
  }
  return undefined;
}

const estilo = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { fondo: s.backgroundColor, borde: s.borderTopColor, ancho: s.borderTopWidth, abajo: s.borderBottomWidth, colorAbajo: s.borderBottomColor, radio: s.borderTopLeftRadius, alto: el.getBoundingClientRect().height, letra: s.fontSize, peso: s.fontWeight, familia: s.fontFamily }; });
const AZUL = "rgb(37, 99, 235)";
// (01/12/2026, aprobado por el dueño: en fichas y formularios todo el texto negro) Etiquetas en negritas slate-900 y
// valores slate-900 (Tailwind 4 en oklch).
const NEGRO = "oklch(0.208 0.042 265.755)";
// (01/12/2026, maqueta «versión A») Campo «en línea»: sin caja, solo una línea #cbd5e1 abajo, fondo transparente, 36 px.
const enLinea = (c) => c.ancho === "0px" && c.abajo === "1px" && ["rgb(203, 213, 225)", "rgb(37, 99, 235)"].includes(c.colorAbajo) && c.radio === "0px" && c.fondo === "rgba(0, 0, 0, 0)" && Math.round(c.alto) === 36;
const SUAVE = "rgb(245, 246, 251)";
// (01/12/2026) La ficha sigue el estándar de fichas (docs/estandar-fichas.md), no las reglas de 16 px de los formularios:
// etiqueta y valor de 13 px, títulos de sección de 15 px en 700, botones con texto del encabezado (Aprobar, Rechazar,
// Editar) de 36 px y 13 px, sin degradados y sin desborde horizontal.
async function revisarFicha(page, movil, donde) {
  // (16/12/2026, regla 6 de las decisiones definitivas) Botones del encabezado: 36 px en escritorio, 44 o más en celular.
  const r = await page.evaluate(([NEGRO, enCelular]) => {
    const raiz = document.querySelector("[data-vista='detalle-permiso']");
    const visible = (el) => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    const px = (el) => parseFloat(getComputedStyle(el).fontSize);
    const alto = (el) => Math.round(el.getBoundingClientRect().height);
    const campos = [...raiz.querySelectorAll("dt, dd")].filter(visible).filter((el) => px(el) !== 13).map((el) => `${el.tagName} ${px(el)}px «${el.textContent.trim().slice(0, 30)}»`);
    const secciones = [...raiz.querySelectorAll("h2")].filter(visible).filter((el) => px(el) !== 15 || Number(getComputedStyle(el).fontWeight) !== 700).map((el) => el.textContent.trim());
    const encabezado = [...raiz.querySelectorAll("button, a")].filter(visible).filter((el) => /^(Aprobar|Rechazar|Editar)$/.test(el.textContent.trim()));
    const textos = encabezado.filter((el) => (enCelular ? alto(el) < 44 : alto(el) !== 36) || px(el) !== 13).map((el) => `${el.textContent.trim()} ${alto(el)}px ${px(el)}px`);
    const degradados = [...raiz.querySelectorAll("*")].filter(visible).filter((el) => /gradient/.test(getComputedStyle(el).backgroundImage)).map((el) => el.tagName);
    const etiquetas = [...raiz.querySelectorAll("dt")].filter(visible).filter((el) => getComputedStyle(el).color !== NEGRO || getComputedStyle(el).fontWeight !== "600").map((el) => `${el.textContent.trim()} ${getComputedStyle(el).color}/${getComputedStyle(el).fontWeight}`);
    const valores = [...raiz.querySelectorAll("dd")].filter(visible).filter((el) => !el.className.includes("italic") && !/amber|red/.test(el.className))
      .filter((el) => getComputedStyle(el).color !== NEGRO).map((el) => `${el.textContent.trim().slice(0, 30)} ${getComputedStyle(el).color}`);
    return { campos, secciones, textos, encabezado: encabezado.length, degradados, etiquetas, valores, doc: document.documentElement.scrollWidth, ventana: window.innerWidth };
  }, [NEGRO, Boolean(movil)]);
  assert.deepEqual(r.etiquetas, [], `${donde}: etiquetas que no son negras (slate-900) en negritas`);
  assert.deepEqual(r.valores, [], `${donde}: valores que no son negros (slate-900)`);
  assert.deepEqual(r.campos, [], `${donde}: etiquetas y valores que no son de 13 px`);
  assert.deepEqual(r.secciones, [], `${donde}: títulos de sección que no son de 15 px en 700`);
  assert.ok(r.encabezado >= 1, `${donde}: botones del encabezado`);
  assert.deepEqual(r.textos, [], `${donde}: botones del encabezado que no son de 36 px y 13 px`);
  assert.deepEqual(r.degradados, [], `${donde}: fondos degradados`);
  assert.ok(r.doc <= r.ventana + 1, `${donde}: desborde horizontal (${r.doc} > ${r.ventana}${movil ? ", celular" : ""})`);
}
async function esperar(cond, texto) {
  for (let i = 0; i < 100; i++) { if (cond()) return; await dormir(100); }
  throw new Error(`No llegó: ${texto}`);
}
const captura = async (page, nombre) => { if (OUT) { await dormir(400); await page.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: true }); } };
const filasVisibles = (page, movil) => page.locator(movil ? "[data-permiso-movil]" : "tr[data-permiso]");
const idsVisibles = async (page, movil) => (await filasVisibles(page, movil).evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => Number(e.dataset.permiso ?? e.dataset.permisoMovil))));

const { base: url, firmar, cerrar } = await levantarNext();
const browser = await chromium.launch({ args: ["--lang=es-MX"] });
let ok = false;
try {
  const ANCHOS = (process.env.ANCHOS || "1920,1366,390").split(",").map(Number);
  for (const ancho of ANCHOS) {
    const movil = ancho < 1024;
    const tabla = ancho >= 768;
    const alto = movil ? 844 : ancho >= 1900 ? 1080 : 900;
    const sufijo = String(ancho);
    PERMISOS = inicial();
    for (const k of Object.keys(pet)) pet[k].length = 0;
    const { ctx, page } = await contexto(browser, { base: url, ancho, alto, cookie: firmar("Recruiter", { id_usuario: 1 }), usuario: () => RH, manejar });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));

    // ——— 1. Lista ———
    await page.goto(url + "/panel/permisos", { waitUntil: "domcontentloaded" });
    const lista = page.locator("[data-vista='lista-permisos']");
    await lista.waitFor({ timeout: 60000 });
    await filasVisibles(page, !tabla).first().waitFor({ timeout: 60000 });
    const h1 = await estilo(page.locator("[data-encabezado-pagina] h1"));
    assert.match(h1.familia, /outfit/i, `lista ${sufijo}: título en Outfit`);
    assert.equal(h1.letra, movil ? "28px" : "34px", `lista ${sufijo}: título de 34 (28 en celular)`);
    assert.equal((await estilo(page.locator("[data-encabezado-pagina]"))).fondo, "rgba(0, 0, 0, 0)", `lista ${sufijo}: título sin caja gris`);
    const titulo = await page.locator("[data-encabezado-pagina]").boundingBox();
    assert.ok(titulo.height <= (movil ? 260 : 120), `lista ${sufijo}: el encabezado no roba espacio (${Math.round(titulo.height)} px)`);
    assert.equal((await estilo(page.getByRole("button", { name: "Nuevo permiso" }))).fondo, AZUL, "«+ Nuevo permiso» azul");
    assert.equal(await page.locator("[data-filtros-permisos] [role=group][aria-label='Formato de permisos'] button").count(), 2, "Formato Tabla · Calendario en la fila de filtros");
    // Franja de indicadores: el total y la leyenda (Aprobados · Pendientes · Rechazados · Todos) con los números del servidor.
    const franja = page.locator("[data-resumen-franja]");
    assert.equal(await franja.count(), 1, "una sola franja de indicadores");
    assert.equal(await page.locator("[data-tarjeta-filtro]").count(), 0, "sin las tarjetas de antes");
    const segmento = (texto) => franja.locator("button[aria-pressed]").filter({ hasText: new RegExp(`^${texto}\\b`) });
    const cifras = async () => Object.fromEntries(await franja.locator("button[aria-pressed]").evaluateAll((els) => els.map((b) => [b.textContent.replace(/\d|✕ quitar/g, "").trim(), b.querySelector("b")?.textContent.trim()])));
    const activos = () => franja.locator("button[aria-pressed=true]").evaluateAll((els) => els.map((b) => b.textContent.replace(/\d|✕ quitar/g, "").trim()));
    assert.deepEqual(await cifras(), { Aprobados: "1", Pendientes: "2", Rechazados: "1", Todos: "4" }, `lista ${sufijo}: números de la franja`);
    assert.deepEqual(await activos(), ["Todos"], `lista ${sufijo}: «Todos» activo al entrar`);
    assert.match(await franja.innerText(), /^4\s*Solicitudes/, "cifra principal: el total del periodo");
    // BarraTabla arriba de la tabla con el rango y la paginación (la de abajo ya no existe).
    const barra = page.locator("[data-tabla-permisos] > [data-barra-tabla]");
    assert.equal(await barra.count(), 1, "BarraTabla arriba de la tabla");
    assert.equal((await barra.locator("[data-rango]").innerText()).trim(), "1–4 de 4", `lista ${sufijo}: rango de la barra`);
    assert.equal(await barra.getByRole("button", { name: "Exportar Excel" }).count(), 1, "Exportar en la barra");
    // Tabla: una línea por permiso, datos de 13 px y encabezados de 12.5 px.
    if (tabla) {
      const tablaEl = page.locator("[data-tabla-permisos] table");
      const ths = await tablaEl.locator("thead th").allInnerTexts();
      assert.deepEqual(ths.map((t) => t.trim()).filter(Boolean),
        ["Empleado", "Unidad", "Departamento", "Tipo de permiso", "Inicio", "Fin", "Días totales", "Días hábiles", "Estado", "Acciones"], "columnas (Acciones solo para el lector de pantalla)");
      const formatos = await tablaEl.locator("thead th").evaluateAll((els) => [...new Set(els.map((e) => { const s = getComputedStyle(e); return `${s.fontSize}/${s.fontWeight}`; }))]);
      assert.deepEqual(formatos, ["12.5px/600"], `encabezados de 12.5 px en 600 (${formatos})`);
      const renglones = await tablaEl.locator("tbody tr").evaluateAll((els) => els.map((tr) => ({ id: tr.dataset.permiso, alto: tr.getBoundingClientRect().height,
        letras: [...new Set([...tr.querySelectorAll("td")].map((td) => getComputedStyle(td).fontSize))] })));
      assert.equal(renglones.length, 4, "4 renglones");
      for (const r of renglones) {
        assert.deepEqual(r.letras, ["13px"], `renglón ${r.id}: datos de 13 px (${r.letras})`);
        assert.ok(r.alto <= 56, `lista ${sufijo}: renglón ${r.id} en una sola línea (${Math.round(r.alto)} px)`);
      }
      // A 1920 cabe completa; más angosta se desplaza DENTRO de la tarjeta (DESPLAZA_TABLA) con Empleado y «⋯» fijos.
      const sobra = await page.locator("[data-tabla-permisos] table").evaluate((el) => el.parentElement.scrollWidth - el.parentElement.clientWidth);
      if (ancho >= 1900) assert.ok(sobra <= 1, `lista ${sufijo}: la tabla cabe sin desplazarse (sobran ${sobra} px)`);
      const fijas = await page.locator('tr[data-permiso="501"]').evaluate((tr) => [getComputedStyle(tr.cells[0]).position, getComputedStyle(tr.cells[tr.cells.length - 1]).position]);
      assert.deepEqual(fijas, ["sticky", "sticky"], "Empleado y acciones fijos al desplazar");
      const fila501 = page.locator('tr[data-permiso="501"]');
      assert.equal((await fila501.locator("td[data-col=empleado]").innerText()).trim(), "Persona Uno Demo", "nombre solo, sin nada apilado");
      assert.equal((await fila501.locator("td[data-col=unidad]").innerText()).trim(), "Comercializadora Demo", "Unidad en su columna");
      assert.equal((await fila501.locator("td[data-col=departamento]").innerText()).trim(), "Ventas", "Departamento en su columna");
      assert.deepEqual([(await fila501.locator("td[data-col=inicio]").innerText()).trim(), (await fila501.locator("td[data-col=fin]").innerText()).trim()], ["07/12/2026", "09/12/2026"], "Inicio y Fin en columnas");
      assert.equal(await fila501.locator("td[data-col=tipo] svg").count(), 1, "tipo con ícono");
      assert.equal(await fila501.locator("[data-dias-totales]").innerText(), "3");
      assert.equal(await fila501.locator("[data-dias-habiles]").innerText(), "2", "días hábiles sin el festivo del 8");
    } else {
      assert.match(await page.locator('[data-permiso-movil="501"]').innerText(), /Persona Uno Demo\s*Ventas · Comercializadora Demo/, "celular: área y empresa debajo del nombre");
    }
    const fila = (id) => page.locator(`${tabla ? "tr[data-permiso" : "[data-permiso-movil"}="${id}"]`);
    const etiqueta = (id) => fila(id).locator("span.rounded-full", { hasText: /^(Pendiente|Aprobado|Rechazado|Cancelado)$/ });
    const etiquetas = [];
    for (const id of [501, 503, 504]) { assert.equal(await etiqueta(id).count(), 1, `etiqueta del ${id}`); etiquetas.push(await estilo(etiqueta(id))); }
    assert.deepEqual(etiquetas.map((e) => e.fondo), // TONOS del estándar: bg-amber-100, bg-green-100 y bg-red-100 de Tailwind 4 (oklch).
      ["oklch(0.962 0.059 95.617)", "oklch(0.962 0.044 156.743)", "oklch(0.936 0.032 17.717)"], "Pendiente ámbar, Aprobado verde, Rechazado rojo (TONOS del estándar)");
    assert.ok(parseFloat(etiquetas[0].radio) >= 999, "etiqueta redonda");
    assert.equal(etiquetas[0].letra, "12px", "etiqueta de 12 px");
    const boton = (id, nombre) => fila(id).getByRole("button", { name: nombre, exact: true });
    const nombresAcciones = (id) => fila(id).locator("[data-no-row-click] button").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
    assert.equal(await boton(503, "Aprobar").count(), 0, "un aprobado no se aprueba otra vez");
    assert.equal(await boton(501, "Aprobar").count(), 1, "pendiente: Aprobar");
    assert.deepEqual(await nombresAcciones(501), ["Aprobar", "Rechazar", "Editar", "Eliminar"], "pendiente: Aprobar · Rechazar · Editar · Eliminar a la vista");
    assert.deepEqual(await nombresAcciones(503), ["Editar", "Eliminar"], "aprobado: Editar · Eliminar a la vista");
    if (tabla) assert.equal(Math.round((await estilo(boton(501, "Aprobar"))).alto), 32, "Aprobar de 32 px");
    await captura(page, `lista-${sufijo}`);
    const desborde = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    assert.ok(desborde[0] <= desborde[1] + 1, `lista ${sufijo}: desborde horizontal (${desborde})`);

    // Filtrar con la franja (otro clic en el activo lo quita).
    await segmento("Pendientes").click();
    await page.waitForFunction(() => [...document.querySelectorAll("[data-resumen-franja] button[aria-pressed=true]")].some((b) => b.textContent.startsWith("Pendientes")));
    await dormir(300);
    assert.deepEqual((await idsVisibles(page, !tabla)).sort(), [501, 502], `lista ${sufijo}: Pendientes`);
    assert.deepEqual(await activos(), ["Pendientes"], "el activo cambia a Pendientes");
    assert.equal((await barra.locator("[data-rango]").innerText()).trim(), "1–2 de 2", "la barra cuenta lo filtrado");
    await captura(page, `lista-pendientes-${sufijo}`);
    await segmento("Pendientes").click();
    await dormir(300);
    assert.equal((await idsVisibles(page, !tabla)).length, 4, "otro clic en el activo lo quita");
    await segmento("Rechazados").click();
    await dormir(300);
    assert.deepEqual(await idsVisibles(page, !tabla), [504], "Rechazados");
    await segmento("Aprobados").click();
    await dormir(300);
    assert.deepEqual(await idsVisibles(page, !tabla), [503], "Aprobados");
    await segmento("Todos").click();
    await dormir(300);
    assert.equal((await idsVisibles(page, !tabla)).length, 4, "Todos");
    // Buscar por persona y por área.
    await page.locator("[data-buscar-permisos]").fill("dos demo");
    await dormir(300);
    assert.deepEqual(await idsVisibles(page, !tabla), [502], "buscar «dos demo»");
    await page.locator("[data-buscar-permisos]").fill("almacen");
    await dormir(300);
    assert.deepEqual(await idsVisibles(page, !tabla), [503], "buscar por área sin acento");
    assert.deepEqual(await cifras(), { Aprobados: "1", Pendientes: "0", Rechazados: "0", Todos: "1" }, "con buscador la franja cuenta lo que coincide");
    await page.getByRole("button", { name: "Limpiar" }).click();
    await dormir(300);
    assert.equal((await idsVisibles(page, !tabla)).length, 4, "Limpiar regresa todo");

    // Aprobar y rechazar desde la lista.
    await boton(501, "Aprobar").click();
    await esperar(() => pet.estado.length === 1, "PATCH aprobar");
    assert.deepEqual(pet.estado[0], { id: 501, estado: "Aprobado", actualizado_por: 1 }, "aprobar: el mismo PATCH de siempre");
    await etiqueta(501).filter({ hasText: /^Aprobado$/ }).waitFor({ timeout: 10000 });
    await boton(502, "Rechazar").click();
    await esperar(() => pet.estado.length === 2, "PATCH rechazar");
    assert.deepEqual(pet.estado[1], { id: 502, estado: "Rechazado", actualizado_por: 1 });
    await etiqueta(502).filter({ hasText: /^Rechazado$/ }).waitFor({ timeout: 10000 });
    // Sin «⋯» en la fila: todas las acciones caben a la vista (máximo 4).
    assert.equal(await fila(503).getByRole("button", { name: "Más acciones" }).count(), 0, "sin menú ⋯ en la fila");

    // ——— 2. Picar el renglón abre el detalle ———
    PERMISOS.find((p) => p.id === 502).estado = "Pendiente"; // otra vez pendiente para aprobarlo en el detalle
    await page.reload({ waitUntil: "domcontentloaded" });
    await fila(502).waitFor({ timeout: 60000 });
    await fila(502).locator("td, div").filter({ hasText: /Falta justificada/ }).first().click();
    await page.waitForURL(/\/panel\/permisos\/502$/, { timeout: 30000 });
    const detalle = page.locator("[data-vista='detalle-permiso']");
    await detalle.waitFor({ timeout: 30000 });
    assert.equal((await detalle.locator("h1").innerText()).trim(), "Persona Dos Demo");
    assert.equal(await detalle.getAttribute("data-estado-permiso"), "Pendiente");
    for (const t of ["Persona", "Motivo y goce", "Fechas", "Observaciones y seguimiento"]) {
      assert.equal(await detalle.getByRole("heading", { level: 2, name: t, exact: true }).count(), 1, `sección ${t}`);
    }
    assert.equal((await detalle.locator("[data-dias-destacado]").innerText()).trim(), "1", "días hábiles en la franja");
    assert.match(await page.locator("[data-goce-detalle]").innerText(), /Con goce/, "goce del permiso");
    await captura(page, `detalle-${sufijo}`);
    await revisarFicha(page, movil, `detalle ${sufijo}`);
    // Aprobar desde la ficha (encabezado, igual en escritorio y celular). Editar es la principal (azul).
    assert.equal((await estilo(detalle.getByRole("link", { name: "Editar", exact: true }))).fondo, AZUL, "Editar es la principal (azul)");
    const aprobarDetalle = detalle.getByRole("button", { name: "Aprobar", exact: true });
    await aprobarDetalle.click();
    await esperar(() => pet.estado.length === 3, "PATCH aprobar en detalle");
    assert.deepEqual(pet.estado[2], { id: 502, estado: "Aprobado", actualizado_por: 1 });
    await page.waitForFunction(() => document.querySelector("[data-estado-permiso]")?.getAttribute("data-estado-permiso") === "Aprobado", null, { timeout: 10000 });
    assert.equal(await detalle.getByRole("button", { name: "Aprobar", exact: true }).count(), 0, "aprobado: ya no se ofrece Aprobar");
    assert.match(await page.locator("[data-ultimo-cambio]").innerText(), /Usuario Demo/, "quién lo cambió");
    // Rechazar desde el detalle (otro pendiente).
    PERMISOS.find((p) => p.id === 501).estado = "Pendiente";
    await page.goto(url + "/panel/permisos/501", { waitUntil: "domcontentloaded" });
    await detalle.waitFor({ timeout: 30000 });
    await detalle.getByRole("button", { name: "Rechazar", exact: true }).click();
    await esperar(() => pet.estado.length === 4, "PATCH rechazar en detalle");
    assert.deepEqual(pet.estado[3], { id: 501, estado: "Rechazado", actualizado_por: 1 });
    await page.waitForFunction(() => document.querySelector("[data-estado-permiso]")?.getAttribute("data-estado-permiso") === "Rechazado", null, { timeout: 10000 });
    // Un folio que no existe (u otra empresa: el servidor responde 404).
    await page.goto(url + "/panel/permisos/999", { waitUntil: "domcontentloaded" });
    await page.getByText("No encontramos este permiso").waitFor({ timeout: 30000 });

    // ——— 3. Nuevo: un solo empleado con lista desplegable con buscador ———
    await page.goto(url + "/panel/permisos", { waitUntil: "domcontentloaded" });
    await filasVisibles(page, !tabla).first().waitFor({ timeout: 60000 });
    await page.getByRole("button", { name: "Nuevo permiso" }).click();
    await page.waitForURL(/\/panel\/permisos\/nuevo/, { timeout: 30000 });
    const vista = page.locator("[data-vista='formulario-permiso']");
    await vista.waitFor({ timeout: 30000 });
    assert.equal(await vista.locator("input[type=checkbox]").count(), 0, "sin casillas: una sola persona");
    const persona = vista.locator("#permiso-empleado");
    await page.waitForFunction(() => !document.querySelector("#permiso-empleado")?.disabled, null, { timeout: 15000 });
    assert.equal(await persona.getAttribute("role"), "combobox", "persona: lista desplegable");
    // (01/12/2026, maqueta «versión A»; docs/estandar-editar.md) TODOS los campos «en línea» de 36 px (sin caja): también
    // «Qué pasó», «Motivo» y «Goce» (variante «estandar» de las piezas de Asistencias, que allá siguen igual).
    assert.equal(await persona.getAttribute("data-variante"), "linea", "persona: en línea como los demás campos");
    assert.ok(enLinea(await estilo(persona)), `persona: campo en línea de 36 px ${JSON.stringify(await estilo(persona))}`);
    // A los lados no quedan huecos: las secciones usan todo el ancho de la página.
    const sec = await vista.locator("[data-seccion-formulario]").first().boundingBox();
    assert.ok(sec.width >= ancho - (movil ? 72 : 400), `nuevo ${sufijo}: la sección usa el ancho (hoja blanca del panel incluida) (${Math.round(sec.width)} de ${ancho})`);
    const quePaso = await estilo(vista.getByLabel("Qué pasó"));
    assert.ok(enLinea(quePaso), `«Qué pasó» en línea de 36 px ${JSON.stringify(quePaso)}`);
    assert.equal(await vista.locator("[data-campo] :is(input, select, textarea, button[role=combobox]):not([data-variante='linea'])").count(), 0, "ningún campo en caja");
    const etiquetaPersona = await estilo(vista.locator("label[for='permiso-empleado']"));
    assert.deepEqual([etiquetaPersona.letra, etiquetaPersona.peso], ["13px", "600"], "etiqueta de 13 px en negritas");
    assert.equal(await vista.locator("label[for='permiso-empleado']").evaluate((el) => getComputedStyle(el).color), NEGRO, "etiqueta negra (slate-900)");
    await captura(page, `nuevo-vacio-${sufijo}`);
    await revisarDiseno(page, movil, `nuevo vacío ${sufijo}`, "[data-vista='formulario-permiso']", { estandar: true });
    // Guardar vacío: errores en rojo y el foco al primero (Persona).
    await page.getByRole("button", { name: "Guardar y ver permiso" }).click();
    const faltan = vista.locator("[data-errores-permiso]");
    await faltan.waitFor({ timeout: 5000 });
    assert.match(await faltan.innerText(), /Selecciona un empleado\.[\s\S]*Selecciona el tipo de permiso\./, "lo que falta, en el orden de la hoja");
    assert.equal(await persona.getAttribute("aria-invalid"), "true", "persona en rojo");
    await page.waitForFunction(() => document.activeElement?.id === "permiso-empleado", null, { timeout: 5000 });
    assert.equal(pet.masivo.length, 0, "sin datos no se manda nada");
    await captura(page, `nuevo-errores-${sufijo}`);
    await revisarDiseno(page, movil, `nuevo con errores ${sufijo}`, "[data-vista='formulario-permiso']", { estandar: true });
    // Elegir persona escribiendo en el buscador.
    await persona.click();
    await page.getByRole("searchbox", { name: "Buscar por nombre o puesto" }).fill("tres");
    await page.getByRole("option", { name: /Persona Tres Demo/ }).click();
    assert.equal(await persona.getAttribute("data-valor"), "17");
    await persona.click();
    await page.getByRole("searchbox", { name: "Buscar por nombre o puesto" }).fill("cajera");
    await page.getByRole("option", { name: /Persona Uno Demo/ }).click();
    assert.equal(await persona.getAttribute("data-valor"), "15", "cambiar de persona: solo queda una");
    // Por horas (captura) y de regreso a días.
    await vista.getByRole("radio", { name: "Por horas" }).click();
    await elegir(vista.getByLabel("Qué pasó"), "3");
    await elegir(vista.getByLabel("Motivo", { exact: true }), { label: "Visita al médico" });
    await vista.locator("#permiso-dia").fill("2026-12-14");
    await elegir(vista.getByLabel("Tipo de permiso por horas"), "sale_regresa");
    await vista.getByLabel("Desde qué hora").fill("10:00");
    await vista.getByLabel("Hasta qué hora").fill("12:00");
    assert.match(await vista.locator("[data-dato-permiso]").innerText(), /Permiso por horas\s*2 h/, "por horas: las horas en la línea de «Cuándo»");
    // El resumen de «Cuándo» es texto dentro de la sección (sin caja aparte).
    assert.equal((await estilo(vista.locator("[data-dato-permiso]"))).ancho, "0px", "resumen de «Cuándo» sin recuadro");
    await page.locator("body").click({ position: { x: 5, y: 5 } }); // sin foco: la línea vuelve a gris
    await dormir(400); // transition-colors
    for (const id of ["#permiso-dia", "#permiso-hora-desde", "#permiso-hora-hasta", "#permiso-tipo-horas"]) {
      const c = await estilo(vista.locator(id));
      assert.ok(enLinea(c), `${id}: en línea de 36 px ${JSON.stringify(c)}`);
    }
    await captura(page, `nuevo-por-horas-${sufijo}`);
    await revisarDiseno(page, movil, `nuevo por horas ${sufijo}`, "[data-vista='formulario-permiso']", { estandar: true });
    await vista.getByRole("radio", { name: "Días completos" }).click();
    await elegir(vista.getByLabel("Motivo", { exact: true }), { label: "Permiso personal" });
    await vista.locator("#permiso-fecha-inicio").fill("2026-12-14");
    await vista.locator("#permiso-fecha-fin").fill("2026-12-18");
    assert.match(await vista.locator("[data-dato-permiso]").innerText(), /5\s*días hábiles[\s\S]*de 5 días naturales/, "días hábiles en grande");
    await captura(page, `nuevo-dias-${sufijo}`);
    if (!movil) {
      // (01/12/2026) Duración, Fecha inicio, Fecha fin en un renglón de 3; Persona (2 columnas) y Empresa en otro.
      const arriba = async (loc) => Math.round((await loc.boundingBox()).y);
      const cuando = await Promise.all([vista.locator("[data-duracion]"), vista.locator("#permiso-fecha-inicio"), vista.locator("#permiso-fecha-fin")].map(arriba));
      assert.ok(Math.max(...cuando) - Math.min(...cuando) <= 2, `nuevo ${sufijo}: Duración y fechas en un renglón (${cuando})`);
      const p1 = await vista.locator("[data-campo='permiso-empleado']").boundingBox();
      const sec = await vista.locator("[data-panel='persona'] [data-caja-blanca] > div").first().boundingBox();
      assert.ok(p1.width > sec.width * 0.6, `nuevo ${sufijo}: Persona ocupa 2 de 3 columnas (${Math.round(p1.width)} de ${Math.round(sec.width)})`);
    }
    await vista.locator("#permiso-observaciones").fill("Trámite personal");
    await page.getByRole("button", { name: "Guardar y ver permiso" }).click();
    await esperar(() => pet.masivo.length === 1, "POST masivo");
    assert.deepEqual(pet.masivo[0], { ids_empleados: [15], id_tipo_permiso: 3, fecha_inicio: "2026-12-14", fecha_fin: "2026-12-18",
      motivo: "Trámite personal", id_motivo_permiso: 2, goce: "sin" }, "un arreglo de UNA persona, como espera el backend");
    await page.waitForURL(/\/panel\/permisos\/901$/, { timeout: 15000 });
    await page.locator("[data-vista='detalle-permiso']").waitFor({ timeout: 30000 });
    assert.equal((await page.locator("[data-vista='detalle-permiso'] h1").innerText()).trim(), "Persona Uno Demo", "«Guardar y ver permiso» lleva al detalle");

    // ——— 4. ?empleado= preseleccionado ———
    await page.goto(url + "/panel/permisos/nuevo?empleado=16", { waitUntil: "domcontentloaded" });
    await vista.waitFor({ timeout: 30000 });
    await page.waitForFunction(() => document.querySelector("#permiso-empleado")?.dataset.valor === "16", null, { timeout: 15000 });
    assert.equal(await page.locator("[data-sin-guardar]").count(), 0, "la persona de la dirección no cuenta como cambio");

    // ——— 5. Salir en medio turno + Visita al médico: «Horas no trabajadas», «Día», «Sale a las» y «Regresa a las» en línea ———
    await page.goto(url + "/panel/permisos/nuevo?empleado=15", { waitUntil: "domcontentloaded" });
    await vista.waitFor({ timeout: 30000 });
    await page.waitForFunction(() => document.querySelector("#permiso-empleado")?.dataset.valor === "15", null, { timeout: 15000 });
    await elegir(vista.getByLabel("Qué pasó"), "5");
    await elegir(vista.getByLabel("Motivo", { exact: true }), { label: "Visita al médico" });
    await vista.locator("#permiso-dia").fill("2026-12-14");
    await vista.getByLabel("Desde qué hora").fill("12:00");
    await vista.getByLabel("Hasta qué hora").fill("14:00");
    await dormir(400); // transition-colors
    for (const loc of [vista.getByLabel("Motivo", { exact: true }), vista.locator("#horas-no-trabajadas"), vista.locator("#permiso-dia"), vista.locator("#permiso-hora-desde"), vista.locator("#permiso-hora-hasta"), vista.locator("#permiso-observaciones")]) {
      const c = await estilo(loc);
      const area = await loc.evaluate((el) => el.tagName === "TEXTAREA");
      assert.ok(area ? c.ancho === "0px" && c.abajo === "1px" && c.fondo === "rgba(0, 0, 0, 0)" : enLinea(c), `medio turno ${sufijo}: campo en línea ${JSON.stringify(c)}`);
    }
    assert.match(await vista.locator("[data-dato-permiso]").innerText(), /Permiso por horas\s*2 h de permiso/, "medio turno: el resumen en la línea de «Cuándo»");
    if (!movil) {
      // Duración | Día | Horas no trabajadas ; Sale a las | Regresa a las | Permiso por horas (3 columnas).
      const y = async (l) => Math.round((await l.boundingBox()).y);
      const r1 = await Promise.all([vista.locator("#permiso-dia"), vista.locator("#horas-no-trabajadas")].map(y));
      const r2 = await Promise.all([vista.locator("#permiso-hora-desde"), vista.locator("#permiso-hora-hasta"), vista.locator("[data-dato-permiso]")].map(y));
      const tops = await Promise.all([vista.getByLabel("Qué pasó"), vista.getByLabel("Motivo", { exact: true })].map(y));
      assert.ok(Math.max(...tops) - Math.min(...tops) <= 2, `medio turno ${sufijo}: Qué pasó y Motivo en un renglón (${tops})`);
      assert.ok(Math.max(...r2.slice(0, 2)) - Math.min(...r2.slice(0, 2)) <= 2 && r2[0] > Math.max(...r1), `medio turno ${sufijo}: Sale y Regresa en el renglón siguiente (${r1} / ${r2})`);
      assert.ok(Math.abs(r1[0] - r1[1]) <= 2, `medio turno ${sufijo}: Día y Horas no trabajadas en un renglón (${r1})`);
      // La hoja mide lo que el formulario: la barra de guardar queda justo después de Observaciones (no al fondo de la pantalla).
      const obs = await vista.locator("#permiso-observaciones").boundingBox();
      const barraG = await page.locator("[data-barra-formulario]").boundingBox();
      const doc = await page.evaluate(() => document.documentElement.scrollHeight);
      if (doc <= alto + 2) assert.ok(barraG.y - (obs.y + obs.height) < 120, `medio turno ${sufijo}: la barra queda junto al último campo (${Math.round(barraG.y - obs.y - obs.height)} px)`);
    }
    await revisarDiseno(page, movil, `nuevo medio turno ${sufijo}`, "[data-vista='formulario-permiso']", { estandar: true });
    await captura(page, `nuevo-medio-turno-${sufijo}`);

    assert.deepEqual(errores.filter((m) => !/ResizeObserver|hydrat/i.test(m)), [], `errores en la página (${sufijo})`);
    await ctx.close();
    console.log(`✔ ${sufijo}: lista estándar (franja que filtra, buscador, etiquetas, aprobar y rechazar), detalle (aprobar y rechazar, 404), nuevo con una sola persona (buscador, errores, por horas, guardar → detalle) y ?empleado=`);
  }
  ok = true;
} finally {
  await browser.close();
  cerrar();
}
if (!ok) process.exit(1);
