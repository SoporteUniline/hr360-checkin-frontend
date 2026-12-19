// Verificación en navegador de las pantallas de Nómina R1, con el backend simulado en memoria:
// RH crea la nómina, revisa un recibo, edita un importe con motivo, envía a autorizar (no ve «Autorizar»);
// el dueño autoriza; el empleado ve «Mis recibos» y firma. También: celular sin desbordes.
// (01/12/2026, homologación: docs/homologacion.md) Lista con ResumenFranja + BarraTabla + «Ver» en la columna de
// acciones; el detalle es una ficha del estándar (EncabezadoFicha con lo secundario en «⋯», FranjaDatos, PestanasFicha)
// y se revisan sus medidas (13 px, botones de 36 px) con scripts/lib/estandarNomina.mjs.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npm run build && node scripts/verify-nomina.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import { elegir, textosOpciones, valorDe } from "./lib/desplegable.mjs";
import { revisarEstandarNomina } from "./lib/estandarNomina.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const secreto = crypto.randomBytes(24).toString("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (tipo) => { const c = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: tipo, exp: Math.floor(Date.now() / 1000) + 3600 })}`; return `${c}.${crypto.createHmac("sha256", secreto).update(c).digest("base64url")}`; };
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const captura = (pg, nombre) => (process.env.CAPTURAS ? pg.screenshot({ path: `${process.env.CAPTURAS}/${nombre}.png` }) : null);

// Backend simulado.
const estado = { periodos: [], ediciones: [], posts: [], asistencias: [], personas: [], conceptosNuevos: [] };
const recibo = () => ({
  id: 11, id_empleado: 15, estado: "vigente", envio_estado: null, transferencia_editada: null,
  datos: { empleado: { nombre: "Ana Torres", puesto: "Empacadora", medio_pago: "Mixto", monto_transferencia: 1000 }, resumen: { diasPagados: 4.67, diasRango: 7, diasTrabajados: 4, minTrabajados: 2040, minExtra: 120, minDobles: 120, minTriples: 0, faltas: 2, sinGoce: 0, retardos: 1, domingos: 0, festivosTrab: 0, sueldo: 210000, diario: 30000, periodoPago: "Semanal" }, alertas: [],
    dias: [["2026-11-16", "trabajado", 600, 120, false], ["2026-11-17", "trabajado", 480, 0, false], ["2026-11-18", "trabajado", 480, 0, true], ["2026-11-19", "trabajado", 480, 0, false], ["2026-11-20", "falta", 0, 0, false], ["2026-11-21", "falta", 0, 0, false], ["2026-11-22", "descanso", 0, 0, false]].map(([fecha, estado, min, extra, retardo]) => ({ fecha, estado, min, extra, retardo, programado: estado === "descanso" ? 0 : 480, entrada: min ? (retardo ? "09:10" : "09:00") : null, salida: min ? (extra ? "19:00" : "17:00") : null, pagos: extra ? [{ texto: "2 h extra al doble", importe: 15000 }] : fecha === "2026-11-17" ? [{ texto: "2 h no trabajadas · se descuentan", importe: -12000 }] : undefined })),
    // (05/12/2026) «Tus días del periodo» como lo guarda el backend al calcular (services/nominaReciboDias.js).
    desglose_dias: DESGLOSE },
  total_percepciones: 1600, total_descuentos: 0, neto: 1600, transferencia: 1000, efectivo: 600,
  lineas: [
    { clave: "sueldo", concepto: "Sueldo (días pagados)", tipo: "percepcion", cantidad: 4.67, importe: 1400, importe_sugerido: 1400, editado: 0, origen: "calculo" },
    { clave: "concepto:1", concepto: "Despensa", tipo: "percepcion", cantidad: null, importe: 200, importe_sugerido: 200, editado: 0, origen: "concepto", id_concepto: 1 },
    { clave: "concepto:2", concepto: "Puntualidad", tipo: "percepcion", cantidad: null, importe: 0, importe_sugerido: 0, editado: 0, origen: "concepto", nota: "No cumple: 1 retardo" },
  ],
});
const filaDia = (fecha, dia, entrada, salida, trabajado, debia, extra, desc_dias, desc_min, tipo, etiqueta, texto, o = {}) => ({ fecha, dia, entrada, salida, trabajado, debia, extra, desc_dias, desc_min, tipo, etiqueta, texto, ...o });
const DESGLOSE = {
  version: 1,
  filas: [
    filaDia("2026-11-16", "Lun 16/11", "9:00", "19:00", 600, 480, 120, 0, 0, "extra", "Hora extra", "2 h extra autorizadas"),
    filaDia("2026-11-17", "Mar 17/11", "9:00", "15:00", 360, 480, 0, 0, 120, "incompleto", "Incompleto", "Permiso por horas sin goce: 2 h"),
    filaDia("2026-11-18", "Mié 18/11", "9:10", "17:00", 470, 480, 0, 0, 0, "incompleto", "Incompleto", "Retardo de 10 min", { sin_descuento: "retardo" }),
    filaDia("2026-11-19", "Jue 19/11", "9:00", "17:00", 480, 480, 0, 0, 0, "ok", "Asistió", "Completo"),
    filaDia("2026-11-20", "Vie 20/11", null, null, 0, 480, 0, 1, 0, "falta", "Falta", "Falta: sin checadas ni permiso"),
    filaDia("2026-11-21", "Sáb 21/11", null, null, 0, 480, 0, 1, 0, "falta", "Falta", "Falta: sin checadas ni permiso"),
    filaDia("2026-11-22", "Dom 22/11", null, null, 0, 0, 0, 0.3333, 0, "gris", "No laboral", "Descanso: se paga 4/6 del día (art. 72)"),
  ],
  totales: { trabajado: 1910, debia: 2880, extra: 120, faltas: 2, sin_goce: 0, inactivos: 0, desc_dias: 2.33, desc_min: 120 },
  cuenta: { modo: "periodo", diasRango: 7, restas: [{ dias: 2, texto: "2 faltas" }, { dias: 0.33, texto: "0.33 días de descanso no pagados" }], diasPagados: 4.67, divisor: 7, cantidad: 4.67, diario: 30000,
    texto: "7 días − 2 faltas − 0.33 días de descanso no pagados = 4.67 días × $300.00 = $1,400.00", importe: 140000,
    extras: [{ clave: "horas_dobles", texto: "Horas extra: 2 h al doble ($37.50 la hora × 2) = $150.00", importe: 15000 }] },
};
let rol = "rh";
async function rutas(ctx, usuario) {
  const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS" };
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.hostname !== "api.prueba.invalid") return route.abort();
    const ok = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace("/api", "");
    if (p.endsWith("/users/verify/token")) return ok({ user: usuario() });
    if (p === "/checador/nomina/periodos" && req.method() === "GET") return ok({ ok: true, periodos: estado.periodos.map(({ recibos, ...x }) => x), puede_autorizar: rol === "dueno" });
    if (p === "/checador/nomina/periodos" && req.method() === "POST") {
      const b = req.postDataJSON();
      assert.equal(b.id_empresa, 7);
      estado.periodos.push({ id: 5, id_empresa: 7, periodicidad: b.periodicidad, fecha_inicio: b.fecha_inicio, fecha_fin: b.fecha_fin, estado: "borrador", version: 1, empleados: 1, total_neto: 1600, total_transferencia: 1000, total_efectivo: 600, creado_por_nombre: "RH Prueba", recibos: [recibo()] });
      return ok({ ok: true, id: 5 }, 201);
    }
    // (29/11/2026) Prenómina del detalle (GET de solo lectura; no es una acción del flujo).
    if (p === "/checador/nomina/periodos/5/prenomina") {
      const r = estado.periodos[0].recibos[0];
      return ok({ ok: true, periodo: { id: 5, estado: estado.periodos[0].estado }, anterior: null, departamentos: ["Empaque"],
        totales: { personas: 1, percepciones: r.total_percepciones, deducciones: 0, isr: 0, imss: 0, imss_patronal: 0, neto: r.neto, con_avisos: 0 },
        filas: [{ id_recibo: 11, id_empleado: 15, nombre: "Ana Torres", puesto: "Empacadora", departamento: "Empaque", percepciones: r.total_percepciones, deducciones: 0, isr: 0, imss: 0, imss_patronal: 0, neto: r.neto, anterior_neto: null, diferencia: null, cambio: null, cambio_grande: false, nuevo: false, avisos: [] }] });
    }
    const m = /^\/checador\/nomina\/periodos\/5(?:\/(\w+))?$/.exec(p);
    if (m) {
      const per = estado.periodos[0];
      if (!m[1]) return ok({ ok: true, periodo: per, recibos: per.recibos, puede_autorizar: rol === "dueno", cfdi: estado.cfdi ?? null });
      const b = req.postDataJSON() ?? {};
      // (19/12/2026, INC-NOMINA-CFDI-001) Cancelar con CFDI pendientes: 409 con el conteo y nada cambia.
      if (m[1] === "cancelar" && estado.cfdi409) {
        estado.posts.push({ accion: "cancelar-bloqueada", rol, motivo: b.motivo });
        return ok({ ok: false, codigo: "CFDI_VIGENTES", error: "Esta nómina tiene recibos fiscales pendientes de cancelación ante el SAT.", cfdi: estado.cfdi409 }, 409);
      }
      estado.posts.push({ accion: m[1], rol, version: b.version });
      assert.equal(b.version, per.version, "manda la versión que vio");
      per.version += 1;
      if (m[1] === "enviar") per.estado = "por_autorizar";
      if (m[1] === "autorizar") { per.estado = "autorizado"; per.recibos[0].envio_estado = "enviado"; }
      return ok({ ok: true });
    }
    if (p === "/checador/nomina/recibos/11" && req.method() === "PUT") {
      const b = req.postDataJSON();
      estado.ediciones.push(b);
      const r = estado.periodos[0].recibos[0];
      for (const l of b.lineas ?? []) Object.assign(r.lineas.find((x) => x.clave === l.clave), { importe: l.importe, editado: 1, motivo: l.motivo, editado_por_nombre: "RH Prueba" });
      for (const a of b.agregar ?? []) r.lineas.push({ clave: `concepto:${a.id_concepto}`, concepto: "Bono de productividad", tipo: "percepcion", importe: a.importe, importe_sugerido: 0, editado: 1, origen: "manual", id_concepto: a.id_concepto });
      r.neto = r.lineas.reduce((t, l) => t + Number(l.importe), 0);
      r.total_percepciones = r.neto;
      r.efectivo = r.neto - 1000;
      estado.periodos[0].version += 1;
      return ok({ ok: true });
    }
    // Asistencias (la ventana del reloj del día que se abre desde «Corregir»).
    if (p === "/checador/asistencias" && req.method() === "GET") {
      assert.deepEqual([url.searchParams.get("fechaInicio"), url.searchParams.get("fechaFin"), url.searchParams.get("filtroEmpleado")], ["2026-11-18", "2026-11-18", "15"]); // por número de empleado (30/11/2026)
      return ok({ registros: [{ id: 501, id_empleado: 15, nombre: "Ana", apellido_paterno: "Torres", fecha: "2026-11-18", entrada: "2026-11-18 09:10:00", salida: "2026-11-18 17:00:00", asistencia: 1, hora_entrada_programada: "09:00:00", hora_salida_programada: "17:00:00", zona_horaria: "America/Mexico_City", tipo_registro_nombre: "Asistencia" }], total: 1, page: 1 });
    }
    if (/^\/checador\/asistencias\/501$/.test(p) && req.method() === "PUT") { estado.asistencias.push(req.postDataJSON()); return ok({ ok: true }); }
    // El día se corrige en el reloj (la misma ventana que en Asistencias y el Monitor).
    if (/^\/checador\/asistencias\/501\/reloj$/.test(p) && req.method() === "GET") {
      return ok({ ok: true, migracion: true, asistencia: { id: 501, id_empleado: 15, nombre: "Ana Torres", departamento: "Empaque", fecha: "2026-11-18" },
        horario: { entrada: "09:00", salida: "17:00", salida_comida: null, regreso_comida: null }, dia: { tipo: "normal", nombre: "Día normal", pago: "" },
        registros: [{ id: 81, entrada: "2026-11-18 09:10:00", salida: "2026-11-18 17:00:00", entrada_reloj: "2026-11-18 09:10:00", salida_reloj: "2026-11-18 17:00:00",
          concepto: "jornada", motivo: null, origen: "reloj", anulado: false, id_autoriza: null, autoriza_no: false }],
        motivos: { permisos: [], correccion: [{ clave: "olvido", nombre: "Olvidó checar" }, { clave: "reloj", nombre: "Falla del reloj" }] }, autorizadores: [] });
    }
    if (/^\/checador\/asistencias\/501\/reloj$/.test(p) && req.method() === "PUT") { estado.asistencias.push(req.postDataJSON()); return ok({ ok: true, asistencia: {} }); }
    // Misma forma que el backend real ({ data: [...] }): la ventana necesita la lista, no el objeto.
    if (p === "/checador/empleados") return ok({ data: [{ id_empleado: 15, nombre: "Ana", apellido_paterno: "Torres" }, { id_empleado: 3, nombre: "Luis", apellido_paterno: "Jefe" }], total: 2 });
    if (p === "/checador/tiposPermiso") return ok({ tiposPermiso: [{ id: 1, nombre: "Asistencia" }] });
    // Ficha del empleado (clic en su nombre en cualquier pantalla).
    if (p === "/checador/empleados/15") { estado.fichas = (estado.fichas ?? 0) + 1; return ok({ id_empleado: 15, id_empresa: 7, nombre: "Ana", apellido_paterno: "Torres", apellido_materno: "Paz", puesto: "Empacadora", estado: "Activo", correo: "ana@x.mx", nip: "1515" }); }
    if (p === "/checador/nomina/conceptos" && req.method() === "POST") { estado.conceptosNuevos.push(req.postDataJSON()); return ok({ ok: true, id: 9 }, 201); }
    if (/^\/checador\/nomina\/conceptos\/\d+\/personas$/.test(p)) { estado.personas.push({ id: Number(p.split("/")[4]), ...req.postDataJSON() }); return ok({ ok: true }); }
    if (p === "/checador/nomina/conceptos") return ok({ ok: true, conceptos: [{ id: 1, nombre: "Despensa", tipo: "percepcion", forma: "fijo", valor: 200, activo: 1 }] });
    if (p === "/checador/nomina/mis-recibos") return ok({ ok: true, recibos: [{ id: 11, id_empresa: 7, folio: "N5-11", neto: 1650, transferencia: 1000, efectivo: 650, fecha_inicio: "2026-11-16", fecha_fin: "2026-11-22", firma_estatus: "pendiente" }] });
    if (p === "/checador/firma-digital/solicitudes/documento") { assert.equal(url.searchParams.get("tipo_documento"), "RECIBO_NOMINA"); return ok({ success: true, solicitud: { estatus: "pendiente", url_firma: "/firmar/tok-recibo" } }); }
    return ok([]);
  });
}

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];
  const rh = () => ({ id_usuario: 1, tipo_usuario: "Recruiter", nombre: rol === "dueno" ? "Dueño" : "RH Prueba", empresas: [7], empresas_detalle: [{ id_empresa: 7, nombre: "Empacadora" }] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "es-MX" });
  await ctx.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
  await rutas(ctx, rh);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errores.push(e.message));

  // 1) Lista vacía → nueva nómina semanal (fechas sugeridas) → detalle.
  // (29/11/2026) La lista de nóminas está en /panel/nomina/nominas (la entrada del módulo es el dashboard).
  await page.goto(base + "/panel/nomina/nominas", { waitUntil: "domcontentloaded" });
  await page.getByText("Aún no hay nóminas.").waitFor({ timeout: 20000 });
  // (05/12/2026) «Nueva nómina» abre el asistente en 3 pasos (/panel/nomina/nueva): se va al paso 3 y se genera.
  await page.getByRole("link", { name: "Nueva nómina" }).first().click();
  await page.waitForURL(/\/panel\/nomina\/nueva/);
  await page.locator("[data-ir-paso='3']").click();
  await page.locator("[data-generar]:not([disabled])").click();
  await page.waitForURL("**/panel/nomina/5");
  await page.getByRole("heading", { name: /Nómina del/ }).waitFor();
  await page.getByText("$1,600.00").first().waitFor();
  // Ficha del estándar: a la vista la acción principal y la destructiva; Recalcular y Excel de pagos en «⋯».
  await page.getByRole("button", { name: "Más acciones" }).first().click();
  for (const t of ["Recalcular", "Excel de pagos"]) await page.getByRole("menuitem", { name: t }).waitFor();
  await page.keyboard.press("Escape");
  await revisarEstandarNomina(page, "ficha de nómina 1440", "[data-ficha-nomina]");
  // La tabla dice cuánto trabajó, faltas, retardos y horas extra (no solo el total). Está en la pestaña «Asistencia y pago».
  await page.getByRole("tab", { name: "Asistencia y pago" }).click();
  await page.getByRole("region", { name: "Asistencia del periodo y pago" }).waitFor();
  const fila = page.getByRole("row", { name: /Ana Torres/ });
  for (const t of ["4 d", "34 h", "2 h", "4.67"]) assert.ok((await fila.innerText()).includes(t), `fila con ${t}`);
  assert.equal(await page.getByRole("button", { name: "Autorizar y enviar recibos" }).count(), 0, "RH no ve Autorizar");
  await captura(page, "nomina-detalle");

  // 2) Clic en Ana: se despliega su asistencia día por día (entrada, salida, horas, extra, retardo) y el porqué del sueldo.
  await page.getByRole("button", { name: "Ver asistencia de Ana Torres" }).click();
  const asistencia = page.getByRole("region", { name: "Asistencia de Ana Torres" });
  await asistencia.waitFor();
  const mie = asistencia.getByRole("row", { name: /mié 18/ });
  for (const t of ["Trabajó", "Retardo", "09:10", "17:00", "8 h"]) assert.ok((await mie.innerText()).includes(t), `miércoles con ${t}`);
  const lun = await asistencia.getByRole("row", { name: /lun 16/ }).innerText();
  for (const t of ["2 h extra autorizada", "+$150.00", "2 h extra al doble"]) assert.ok(lun.includes(t), `lunes con ${t}`);
  // (24/11/2026) Descuento de horas no trabajadas («se descuentan»): renglón de pagos con importe negativo, en rojo y con «−».
  const mar = asistencia.getByRole("row", { name: /mar 17/ });
  assert.ok((await mar.innerText()).includes("−$120.00 2 h no trabajadas · se descuentan"), await mar.innerText());
  assert.match(await mar.locator("[data-pago-dia] b").getAttribute("class"), /text-rose-700/);
  assert.ok((await asistencia.getByRole("row", { name: /vie 20/ }).innerText()).includes("Falta"));
  await asistencia.getByText(/\$2,100\.00 semanal × 4\.67 días pagados ÷ 7 días del periodo/).waitFor();
  await captura(page, "nomina-desplegado");
  // «Corregir» abre AQUÍ MISMO la ventana de edición de Asistencias de ese día; al guardar la nómina se recalcula sola.
  await mie.getByRole("button", { name: /Corregir/ }).click();
  const ventana = page.getByRole("dialog", { name: /Ana Torres/ });
  await ventana.getByLabel("Entrada").waitFor({ timeout: 10000 });
  assert.equal(await ventana.getByLabel("Entrada").inputValue(), "09:10");
  assert.equal(page.url().includes("/panel/nomina/5"), true, "no salió de la nómina");
  await dormir(500);
  await captura(page, "nomina-corregir");
  await ventana.getByLabel("Entrada").fill("09:00");
  await elegir(ventana.getByLabel("Motivo"), "reloj"); // cambiar una hora en el reloj pide motivo
  await ventana.getByRole("button", { name: "Guardar" }).click();
  await page.getByText(/Asistencia corregida: la nómina se recalculó/).waitFor();
  assert.equal(estado.asistencias[0].registros[0].entrada, "2026-11-18 09:00:00");
  assert.equal(estado.asistencias[0].registros[0].motivo, "reloj");
  assert.deepEqual(estado.posts.at(-1).accion, "calcular");
  estado.posts.length = 0;
  // Otro clic lo cierra; el botón abre el recibo para ajustar importes.
  await asistencia.getByRole("button", { name: "Revisar recibo y ajustar importes" }).click();
  await page.getByText("No cumple: 1 retardo").waitFor();
  // (19/12/2026, INC-NOMINA-RECIBO-001) Más del tope: se avisa antes de enviar y no llega nada al servidor.
  await page.getByLabel("Importe de Despensa").fill("10000001");
  await page.getByRole("button", { name: "Guardar cambios (1)" }).click();
  await page.getByText("Revisa los importes: cada uno debe ser de $0 a $10,000,000.").waitFor();
  assert.equal(estado.ediciones.length, 0, "no se envió");
  assert.equal(await page.getByLabel("Importe de Despensa").getAttribute("max"), "10000000");
  await page.getByLabel("Importe de Despensa").fill("250");
  await page.getByPlaceholder("Motivo del cambio (opcional)").fill("Ajuste acordado");
  await page.getByRole("button", { name: "Guardar cambios (1)" }).click();
  await page.getByText(/Editado por RH Prueba: Ajuste acordado/).waitFor();
  assert.equal(await page.getByRole("dialog").getByRole("button", { name: /Corregir/ }).count(), 7, "el panel del recibo también deja corregir cada día");
  // Desde el panel del recibo también abre la ventana encima; cancelar no recalcula.
  const posts = estado.posts.length;
  await page.getByRole("dialog").getByRole("button", { name: "Corregir asistencia del mié 18" }).click();
  await page.getByRole("dialog", { name: /Ana Torres/ }).getByLabel("Entrada").waitFor();
  await page.getByRole("dialog", { name: /Ana Torres/ }).getByRole("button", { name: "Cancelar" }).click();
  await page.getByLabel("Entrada").waitFor({ state: "detached" });
  assert.equal(estado.posts.length, posts, "cancelar no recalcula");
  await captura(page, "nomina-recibo");
  // (05/12/2026) «Tus días del periodo» en el panel del recibo, igual que el PDF: abierta en escritorio, totales y cuenta.
  const diasRecibo = page.getByRole("dialog").locator("[data-dias-recibo]");
  await diasRecibo.locator("[data-dias-tabla]").waitFor();
  assert.equal(await diasRecibo.locator("tbody tr[data-dia]").count(), 7);
  const viernes = await diasRecibo.locator("tr[data-dia='2026-11-20']").innerText();
  for (const x of ["Vie 20/11", "8 h", "1 día", "Falta: sin checadas ni permiso"]) assert.ok(viernes.includes(x), `viernes con ${x}: ${viernes}`);
  assert.match(await diasRecibo.locator("tr[data-dia='2026-11-20']").getAttribute("class"), /bg-rose-50/);
  assert.ok((await diasRecibo.locator("tr[data-dia='2026-11-18']").innerText()).includes("Retardo de 10 min"));
  assert.ok((await diasRecibo.locator("tr[data-dia='2026-11-16']").innerText()).includes("2 h extra autorizadas"));
  const total = await diasRecibo.locator("[data-dias-total]").innerText();
  for (const x of ["31 h 50 min", "48 h", "2 h", "2.33 días + 2 h"]) assert.ok(total.includes(x), `total con ${x}: ${total}`);
  await diasRecibo.getByText("7 días − 2 faltas − 0.33 días de descanso no pagados = 4.67 días × $300.00 = $1,400.00").waitFor();
  await diasRecibo.getByText(/pide a Recursos Humanos que lo revise antes de firmar/).waitFor();
  await diasRecibo.scrollIntoViewIfNeeded();
  await captura(page, "nomina-recibo-dias-1440");
  assert.deepEqual(estado.ediciones[0], { version: 2, lineas: [{ clave: "concepto:1", importe: 250, motivo: "Ajuste acordado" }] });
  // Desde el recibo: crear un bono nuevo (se agrega y se le asigna para las próximas nóminas) y quitar uno para siempre.
  const panelRecibo = page.getByRole("dialog").first();
  await panelRecibo.getByRole("button", { name: "Crear uno nuevo" }).click();
  const formNuevo = page.getByRole("dialog", { name: "Nuevo bono o descuento" });
  await formNuevo.getByLabel("Nombre").fill("Bono de productividad");
  await formNuevo.getByLabel("Valor ($)").fill("500");
  await formNuevo.getByRole("button", { name: "Guardar" }).click();
  await page.getByText("Agregado y asignado para las próximas nóminas.").waitFor();
  assert.deepEqual([estado.conceptosNuevos[0].nombre, estado.conceptosNuevos[0].valor], ["Bono de productividad", 500]);
  assert.deepEqual(estado.ediciones.at(-1).agregar, [{ id_concepto: 9, importe: 500 }]);
  // La asignación a su ficha va después de guardar el recibo: se espera a que llegue.
  for (let i = 0; i < 50 && !estado.personas.length; i++) await dormir(100);
  assert.deepEqual(estado.personas.at(-1), { id: 9, cambios: [{ id_empleado: 15, lo_tiene: true }] });
  await panelRecibo.getByRole("button", { name: "Quitárselo para siempre" }).first().click();
  await page.getByText("Quitado de esta nómina y de su ficha.").waitFor();
  assert.deepEqual(estado.personas.at(-1), { id: 1, cambios: [{ id_empleado: 15, lo_tiene: false }] });
  assert.deepEqual(estado.ediciones.at(-1).lineas, [{ clave: "concepto:1", importe: 0, motivo: "Se le quitó (también de su ficha)" }]);
  await page.keyboard.press("Escape");

  // 2b) Clic en el NOMBRE: abre aquí mismo su ficha (la misma de Empleados), ya editable; Ctrl+clic sería
  // otra pestaña.
  const enlace = page.getByRole("row", { name: /Ana Torres/ }).first().getByRole("link", { name: "Ana Torres" });
  assert.equal(await enlace.getAttribute("href"), "/panel/empleados?id=15");
  await enlace.click();
  const ficha = page.getByRole("dialog", { name: "Ficha de Ana Torres Paz" });
  await ficha.getByRole("button", { name: "Guardar" }).first().waitFor({ timeout: 20000 });
  assert.ok(page.url().endsWith("/panel/nomina/5"), "no salió de la nómina");
  assert.equal(estado.fichas, 1);
  await dormir(400);
  await captura(page, "ficha-flotante");
  assert.equal(await ficha.getByRole("button", { name: "Editar", exact: true }).count(), 0, "abre editable, sin «Editar»");
  assert.equal(await ficha.locator("[data-boton-guardar]:visible").isDisabled(), true, "sin cambios, Guardar deshabilitado");
  // Con cambios, cerrar la ventana pregunta antes («Salir sin guardar» la cierra).
  await ficha.locator('input[name="telefono"]').fill("8110000000");
  await ficha.getByRole("button", { name: "Cerrar" }).first().click();
  await page.getByRole("alertdialog").getByText("Tienes cambios sin guardar").waitFor();
  await page.getByRole("alertdialog").getByRole("button", { name: "Salir sin guardar" }).click();
  await ficha.waitFor({ state: "detached" });
  await page.getByRole("region", { name: "Asistencia de Ana Torres" }).waitFor(); // la fila desplegada sigue igual

  // 3) Enviar a autorizar (confirmación).
  await page.getByRole("button", { name: "Enviar a autorizar" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Enviar" }).click();
  await page.getByText("Enviada al dueño de la cuenta para su autorización.").waitFor();

  // 4) El dueño ve «Autorizar» y autoriza.
  rol = "dueno";
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Autorizar y enviar recibos" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Autorizar" }).click();
  await page.getByRole("tab", { name: "Asistencia y pago" }).click(); // el estado del envío está en esa tabla
  await page.getByText("Enviado").first().waitFor({ timeout: 5000 });
  assert.deepEqual(estado.posts.map((x) => [x.accion, x.rol]), [["enviar", "rh"], ["autorizar", "dueno"]]);

  // 4c) (19/12/2026, INC-NOMINA-CFDI-001) Con CFDI pendientes no se cancela. a) El detalle ya lo sabe: el botón abre el
  // aviso sin pedir motivo ni llamar al servidor. b) El servidor lo descubre al cancelar (409): mismo aviso, con «Sin
  // confirmar». En los dos, «Revisar recibos fiscales» lleva a Timbrado de ESTA nómina y la nómina sigue autorizada.
  estado.cfdi = { vigentes: 12, en_cancelacion: 2, sin_confirmar: 0, cancelados: 6, por_verificar: 0, bloquea: true };
  await page.reload({ waitUntil: "domcontentloaded" });
  const postsAntes = estado.posts.length;
  await page.getByRole("button", { name: "Cancelar nómina" }).click();
  const aviso = page.locator("[data-aviso-cfdi]");
  await aviso.getByRole("heading", { name: "No puedes cancelar esta nómina" }).waitFor();
  await aviso.getByText("Esta nómina tiene recibos fiscales pendientes de cancelación ante el SAT.").waitFor();
  const filasAviso = async () => (await aviso.locator("tbody tr").allInnerTexts()).map((t) => t.split(/\s*\t\s*|\n/).map((x) => x.trim()).filter(Boolean));
  assert.deepEqual(await filasAviso(), [["Vigentes", "12"], ["Cancelación en proceso", "2"], ["Cancelados", "6"]]);
  assert.equal(await aviso.getByRole("link", { name: "Revisar recibos fiscales" }).getAttribute("href"), "/panel/nomina/5/timbrado");
  assert.equal(await page.locator("textarea").count(), 0, "no pide motivo: no se puede cancelar");
  await dormir(400); // termina la animación de apertura
  await captura(page, "nomina-cfdi-bloqueo");
  await aviso.locator("[data-slot=button]").getByText("Cerrar", { exact: true }).click(); // el del pie (la X también se llama «Cerrar»)
  await aviso.waitFor({ state: "detached" });
  assert.equal(estado.posts.length, postsAntes, "no se llamó al servidor");
  estado.cfdi = null;
  estado.cfdi409 = { vigentes: 0, en_cancelacion: 1, sin_confirmar: 3, cancelados: 6 };
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Cancelar nómina" }).click();
  await page.getByRole("dialog").locator("textarea").fill("Se calculó con checadas incompletas");
  await page.getByRole("dialog").getByRole("button", { name: "Cancelar nómina" }).click();
  await aviso.getByRole("heading", { name: "No puedes cancelar esta nómina" }).waitFor();
  assert.deepEqual(await filasAviso(), [["Vigentes", "0"], ["Cancelación en proceso", "1"], ["Cancelados", "6"], ["Sin confirmar", "3"]]);
  await aviso.getByText(/«Sin confirmar»/).waitFor();
  assert.deepEqual(estado.posts.at(-1), { accion: "cancelar-bloqueada", rol: "dueno", motivo: "Se calculó con checadas incompletas" });
  assert.equal(estado.periodos[0].estado, "autorizado", "la nómina sigue autorizada");
  await aviso.getByRole("link", { name: "Revisar recibos fiscales" }).click();
  await page.waitForURL("**/panel/nomina/5/timbrado");
  estado.cfdi409 = null;
  await page.goto(base + "/panel/nomina/5", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /Nómina del/ }).waitFor({ timeout: 20000 });
  estado.posts.splice(postsAntes);

  // 4b) La lista (estándar de listas): franja con el estado, la fila y «Ver nómina» a la derecha.
  await page.goto(base + "/panel/nomina/nominas", { waitUntil: "domcontentloaded" });
  await page.locator("[data-resumen-franja]").getByText("Autorizadas").waitFor({ timeout: 20000 });
  await page.locator("[data-barra-tabla] [data-rango]").getByText("1–1 de 1").waitFor();
  assert.equal(await page.locator("[data-periodo='5']").getByRole("link", { name: "Ver nómina" }).getAttribute("href"), "/panel/nomina/5");
  await page.locator("[data-resumen-franja]").getByRole("button", { name: /^En borrador/ }).click();
  await page.getByText("No hay nóminas en este estado.").waitFor();
  await page.locator("[data-franja-todos]").click();
  await page.locator("[data-periodo='5']").waitFor();
  await revisarEstandarNomina(page, "lista de nóminas 1440", "[data-modulo-nomina]");
  await page.goto(base + "/panel/nomina/5", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /Nómina del/ }).waitFor({ timeout: 20000 });

  // 5) Celular: el detalle no se desborda.
  await page.setViewportSize({ width: 390, height: 844 });
  await dormir(400);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390), "sin desborde en celular");
  // (05/12/2026) En el celular «Tus días del periodo» empieza cerrada; abierta, la tabla se desliza sin desbordar la hoja.
  await page.getByRole("tab", { name: /Asistencia y pago/ }).click();
  await page.getByRole("button", { name: "Ver asistencia de Ana Torres" }).click();
  await page.getByRole("region", { name: "Asistencia de Ana Torres" }).getByRole("button", { name: "Revisar recibo y ajustar importes" }).click();
  const diasCel = page.getByRole("dialog").locator("[data-dias-recibo]");
  await diasCel.waitFor();
  assert.equal(await diasCel.locator("[data-dias-tabla]").count(), 0, "cerrada en el celular");
  await diasCel.locator("[data-dias-cuenta]").waitFor(); // la cuenta se ve siempre
  await diasCel.getByRole("button", { name: /Ver sus días/ }).click();
  await diasCel.locator("[data-dias-tabla]").waitFor();
  assert.ok(await diasCel.locator("[data-dias-tabla]").evaluate((el) => el.scrollWidth > el.clientWidth), "la tabla se desliza a lo ancho");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390), "sin desborde con la tabla abierta");
  // La sección cabe en el panel: el borde derecho de la tabla no se sale de la hoja (la tabla se desliza por dentro).
  const caja = await diasCel.boundingBox();
  const hoja = await page.getByRole("dialog").first().boundingBox();
  assert.ok(caja.x + caja.width <= hoja.x + hoja.width + 0.5, `la sección no se sale de la hoja (${caja.x + caja.width} > ${hoja.x + hoja.width})`);
  assert.ok(caja.x + caja.width <= 390, "la sección cabe en el celular");
  await diasCel.scrollIntoViewIfNeeded();
  await captura(page, "nomina-recibo-dias-390");
  await ctx.close();

  // 6) Empleado: Mis recibos → Firmar lleva al enlace de firma de SU recibo.
  const ce = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "es-MX" });
  await ce.addCookies([{ name: "token", value: jwt("Empleado"), url: base }]);
  await rutas(ce, () => ({ id_usuario: 15, id_empleado: 15, tipo_usuario: "Empleado", nombre: "Ana Torres", empresas: [7] }));
  const pe = await ce.newPage();
  pe.on("pageerror", (e) => errores.push(e.message));
  await pe.goto(base + "/empleado/panel/mis-recibos", { waitUntil: "domcontentloaded" });
  await pe.getByText("$1,650.00").waitFor({ timeout: 20000 });
  await pe.getByText("Por firmar").waitFor();
  await captura(pe, "nomina-mis-recibos");
  await pe.getByRole("button", { name: "Firmar" }).click();
  await pe.waitForURL("**/firmar/tok-recibo");
  await ce.close();

  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK nómina: crear con fechas sugeridas, recibo con motivo de bono en $0, edición con motivo y versión, enviar (RH sin Autorizar), autorizar (dueño), no cancelar con CFDI pendientes (aviso y Timbrado), estado de envío, celular, Mis recibos → firmar");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
