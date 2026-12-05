// (05/12/2026) Verificación en navegador del asistente «Nueva nómina» en 3 pasos, «← Volver a la nómina» y el ajuste de una
// nómina ya pagada, con el backend simulado:
//   - «Nueva nómina» de la lista abre /panel/nomina/nueva; paso 1 con quién entra, quién no y «Revisar sueldos» en una
//     ventana (sin salir: misma URL); fechas inválidas no dejan continuar;
//   - paso 2: solo lo pendiente; filtros; acciones de un clic con los endpoints de Asistencias (horas extra, horario
//     normal, estado del día), «Deshacer», «Dejar así»; «Así se pagaría hoy» cambia; «Ver el día» y «Abrir Asistencias»
//     llevan ?volver=; en Asistencias el botón «← Volver a la nueva nómina» regresa al mismo paso con las mismas fechas;
//     una ruta ajena en ?volver= no muestra nada;
//   - paso 3: «Generar nómina (borrador)» crea con el endpoint de siempre y abre la ficha; sus avisos llevan ?volver=;
//   - nómina autorizada: «Ajustar» un día de falta calcula y guarda el ajuste; la nota «Ajustada en la nómina …»;
//   - celular (390 px) sin desbordes.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-nomina-asistente.mjs
//      (CAPTURAS=carpeta guarda las capturas a 1440 y 390).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";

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
const captura = (pg, nombre) => (process.env.CAPTURAS ? pg.screenshot({ path: `${process.env.CAPTURAS}/${nombre}.png`, fullPage: true }) : null);

const URL_PASO = (paso) => `/panel/nomina/nueva?paso=${paso}&periodicidad=Quincenal&desde=2026-11-16&hasta=2026-11-30&empresa=7`;
const PENDIENTES = [
  { clave: "falta:3:2026-11-17", tipo: "falta", id_empleado: 3, nombre: "Carlos Terriquez", fecha: "2026-11-17", id_asistencia: 503, tipo_registro: "Sin Checar" },
  { clave: "retardo:4:2026-11-20", tipo: "retardo", id_empleado: 4, nombre: "Ana León", fecha: "2026-11-20", id_asistencia: 504, entrada: "09:42", hora_entrada: "09:00" },
  { clave: "extra:1:2026-11-23", tipo: "extra", id_empleado: 1, nombre: "Luis Ángel García", fecha: "2026-11-23", id_asistencia: 501, minutos: 122, entrada: "09:00", salida: "20:02", hora_salida: "18:00" },
  { clave: "sin_salida:2:2026-11-25", tipo: "sin_salida", id_empleado: 2, nombre: "Valeria Castillo", fecha: "2026-11-25", id_asistencia: 502, entrada: "09:01", hora_salida: "18:00" },
  { clave: "extra:5:2026-11-28", tipo: "extra", id_empleado: 5, nombre: "Alondra Munguía", fecha: "2026-11-28", id_asistencia: 505, minutos: 240 },
];
const estado = {
  sueldos: [{ motivo: "diferencia", id_empleado: 6, nombre: "Pedro Ruiz", folio: "CT-0006", sueldo_ficha: 5200, periodo_ficha: "Quincenal", contrato_en_periodo_ficha: 5000 }],
  resueltos: new Set(), neto: 38427.77, extraMin: 0, faltas: 3, llamadas: [], ajustes: [], ajusteAplicado: false,
};
const recibo = (id, idEmp, nombre, dias = []) => ({ id, id_empleado: idEmp, estado: "vigente", envio_estado: "enviado", transferencia_editada: null,
  datos: { empleado: { nombre, puesto: "Vendedor", periodo_pago: "Quincenal" }, resumen: { diasPagados: 14, diasRango: 15, diasTrabajados: 10, minTrabajados: 4800, faltas: 1, retardos: 0, minDobles: 0, minTriples: 0, sueldo: 500000 }, alertas: [], dias },
  total_percepciones: 4666.67, total_descuentos: 0, neto: 4666.67, transferencia: 4666.67, efectivo: 0, lineas: [] });
const DIAS = [{ fecha: "2026-11-16", estado: "trabajado", min: 480 }, { fecha: "2026-11-17", estado: "falta", min: 0 }, { fecha: "2026-11-18", estado: "trabajado", min: 480 }];

async function rutas(ctx) {
  const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS" };
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.hostname !== "api.prueba.invalid") return route.abort();
    const ok = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace("/api", "");
    const cuerpo = () => { try { return req.postDataJSON() ?? {}; } catch { return {}; } };
    const registra = () => estado.llamadas.push({ metodo: req.method(), p, q: Object.fromEntries(url.searchParams), b: cuerpo() });
    if (p.endsWith("/users/verify/token")) return ok({ user: { id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Ana RH", empresas: [7], empresas_detalle: [{ id_empresa: 7, nombre: "Comercial" }] } });
    if (p === "/checador/nomina/periodos" && req.method() === "GET") return ok({ ok: true, periodos: [], puede_autorizar: true });
    if (p === "/checador/nomina/periodos/previa") {
      registra();
      return ok({ ok: true, entran: 7, personas: [], puede_crear: !estado.sueldos.length, sueldos_por_revisar: estado.sueldos,
        fuera_del_periodo: [
          { id_empleado: 8, nombre: "María López", puesto: "Cajera", motivos: [{ codigo: "ingreso", texto: "Ingresó el 03/12/2026, después del periodo.", arreglo: "trabajo" }] },
          { id_empleado: 9, nombre: "Sofía Mena", puesto: null, motivos: [{ codigo: "periodo_pago", texto: "Su periodo de pago es Semanal, no Quincenal.", arreglo: "pago" }] },
        ] });
    }
    if (p === "/checador/contratos/revisar-sueldos" && req.method() === "GET") {
      return ok({ ok: true, migracion: true, duplicados: [], periodicidades: [],
        diferencias: estado.sueldos.map((s) => ({ ...s, id_contrato: 61, salario_contrato: 10000, periodicidad_contrato: "Mensual" })) });
    }
    if (p === "/checador/contratos/revisar-sueldos/resolver") { registra(); estado.sueldos = []; return ok({ ok: true }); }
    if (p === "/checador/nomina/periodos/pendientes") {
      registra();
      const pendientes = PENDIENTES.filter((x) => !estado.resueltos.has(x.clave));
      const conteo = { total: pendientes.length, extra: 0, sin_salida: 0, falta: 0, retardo: 0, minutos_extra: 0 };
      for (const x of pendientes) { conteo[x.tipo] += 1; if (x.tipo === "extra") conteo.minutos_extra += x.minutos; }
      return ok({ ok: true, pendientes, conteo, asi_se_pagaria: { personas: 7, minutos_extra: estado.extraMin, faltas: estado.faltas, neto: estado.neto },
        tipos_falta: [{ clase: "con_goce", id: 3, nombre: "Permiso con goce de sueldo", goce: 1, pide_folio: false }, { clase: "incapacidad", id: 4, nombre: "Incapacidad", goce: 0, pide_folio: true }],
        autorizadores: [{ id: 20, nombre: "Ana RH" }, { id: 21, nombre: "Dueño" }] });
    }
    const he = /^\/checador\/horas-extra\/empleado\/(\d+)$/.exec(p);
    if (he) {
      registra();
      if (req.method() === "GET") {
        return ok({ ok: true, registros: [], jornadas: {}, avisos: [], semana: [],
          propuestas: he[1] === "1" ? [{ fecha: "2026-11-23", desde: "2026-11-23 18:00:00", hasta: "2026-11-23 20:02:00", minutos: 122, origen: "reloj" }] : [] });
      }
      const b = cuerpo();
      if (b.registros?.length) {
        estado.resueltos.add("extra:1:2026-11-23"); estado.extraMin += 122; estado.neto += 170;
        return ok({ ok: true, registros: [{ id: 900, fecha: "2026-11-23", desde: "2026-11-23 18:00:00", hasta: "2026-11-23 20:02:00", minutos: 122, origen: "reloj" }], avisos: [] });
      }
      if (b.quitar?.length) { estado.resueltos.delete("extra:1:2026-11-23"); estado.extraMin -= 122; estado.neto -= 170; return ok({ ok: true, registros: [], avisos: [] }); }
    }
    if (p === "/checador/asistencias/masivo/horario-normal") { registra(); estado.resueltos.add("sin_salida:2:2026-11-25"); return ok({ ok: true, aplicados: 1, omitidos: [] }); }
    if (/^\/checador\/asistencias\/503\/estado-dia$/.test(p)) { registra(); estado.resueltos.add("falta:3:2026-11-17"); estado.faltas -= 1; estado.neto += 333.33; return ok({ ok: true, asistencia: {} }); }
    if (p === "/checador/nomina/periodos" && req.method() === "POST") { registra(); return ok({ ok: true, id: 55, fuera_del_periodo: [] }, 201); }
    const det = /^\/checador\/nomina\/periodos\/(55|56)$/.exec(p);
    if (det) {
      const pagada = det[1] === "56";
      const periodo = { id: Number(det[1]), id_empresa: 7, periodicidad: "Quincenal", fecha_inicio: "2026-11-16", fecha_fin: "2026-11-30", estado: pagada ? "autorizado" : "borrador", version: 1,
        empleados: 1, total_neto: 4666.67, total_transferencia: 4666.67, total_efectivo: 0, creado_por_nombre: "Ana RH" };
      return ok({ ok: true, periodo, recibos: [recibo(11, 3, "Carlos Terriquez", DIAS)], puede_autorizar: true, sueldos_por_revisar: pagada ? [] : estado.sueldos.length ? estado.sueldos : [{ motivo: "diferencia", id_empleado: 6, nombre: "Pedro Ruiz", sueldo_ficha: 5200, periodo_ficha: "Quincenal", contrato_en_periodo_ficha: 5000 }],
        fiscal: null, formal_empresa: false, ajustes_disponible: pagada, ajustes: pagada ? estado.ajustes : [],
        fuera_del_periodo: pagada ? [] : [{ id_empleado: 9, nombre: "Sofía Mena", puesto: null, motivos: [{ codigo: "periodo_pago", texto: "Su periodo de pago es Semanal, no Quincenal.", arreglo: "pago" }] }],
        extra_por_autorizar: pagada ? { minutos: 0, personas: [] } : { minutos: 240, personas: [{ id_empleado: 5, nombre: "Alondra Munguía", minutos: 240, dias: 1, fechas: ["2026-11-28"] }] } });
    }
    if (/^\/checador\/nomina\/periodos\/(55|56)\/prenomina$/.test(p)) {
      return ok({ ok: true, periodo: { id: 55, estado: "borrador" }, anterior: null, departamentos: [], totales: { personas: 1, percepciones: 4666.67, deducciones: 0, isr: 0, imss: 0, imss_patronal: 0, neto: 4666.67, con_avisos: 0 }, filas: [] });
    }
    if (p === "/checador/nomina/ajustes/calcular") { registra(); return ok({ ok: true, disponible: true, importe: 333.33, concepto: "falta del 17/11 justificada (incapacidad)", antes: "falta", despues: "permiso_con_goce", destino: "la siguiente nómina quincenal de la persona", nombre: "Carlos Terriquez" }); }
    if (p === "/checador/nomina/ajustes" && req.method() === "POST") {
      registra();
      estado.ajustes = [{ id: 4, id_empleado: 3, nombre: "Carlos Terriquez", fecha: "2026-11-17", cambio: "con_goce", concepto: "falta del 17/11 justificada (incapacidad)", importe: 333.33, importe_aplicado: null,
        estado: "pendiente", motivo: "Trajo la incapacidad del IMSS", creado_por_nombre: "Ana RH", creado_en: "2026-12-04 10:00", aplicado_en: null, destino: null }];
      return ok({ ok: true, id: 4, importe: 333.33 }, 201);
    }
    return ok([]);
  });
}

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "es-MX" });
  await ctx.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
  await rutas(ctx);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errores.push(`${page.url()} ${e.message}`));

  // 0) «Nueva nómina» de la lista abre el asistente (con la empresa).
  await page.goto(base + "/panel/nomina/nominas", { waitUntil: "domcontentloaded" });
  const boton = page.locator("[data-nueva-nomina]");
  await boton.waitFor({ timeout: 20000 });
  assert.equal(await boton.getAttribute("href"), "/panel/nomina/nueva?paso=1&empresa=7");
  await boton.click();
  await page.waitForURL(/\/panel\/nomina\/nueva\?paso=1/);
  await page.locator("[data-paso-fechas]").waitFor();

  // 1) Paso 1: quién entra, quién no y sueldos por revisar (ventana, sin salir).
  await page.goto(base + URL_PASO(1), { waitUntil: "domcontentloaded" });
  await page.getByText("Entran 7 personas con pago quincenal.").waitFor({ timeout: 20000 });
  assert.equal(await page.locator("[data-campo='periodicidad']").inputValue(), "Quincenal");
  assert.equal(await page.locator("[data-campo='desde']").inputValue(), "2026-11-16");
  await page.getByText("No entrarían 2 personas a esta nómina").waitFor();
  const avisoSueldos = page.locator("[data-aviso='sueldos-por-revisar']");
  await avisoSueldos.getByText("No se puede crear esta nómina: hay sueldos por revisar.").waitFor();
  await captura(page, "1-fechas-1440");
  await avisoSueldos.locator("[data-revisar-sueldos-aqui]").click();
  const ventana = page.locator("[data-dialogo-revisar-sueldos]");
  await ventana.locator("[data-diferencia='6']").waitFor();
  await captura(page, "1b-revisar-sueldos-ventana-1440");
  await ventana.locator("[data-accion='usar_contrato']").click();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await ventana.getByText("Todo en orden").waitFor();
  assert.ok(estado.llamadas.some((l) => l.p === "/checador/contratos/revisar-sueldos/resolver" && l.b.decision === "usar_contrato"));
  await ventana.locator("[data-listo-sueldos]").click();
  await ventana.waitFor({ state: "detached" });
  await avisoSueldos.waitFor({ state: "detached" });
  assert.equal(new URL(page.url()).pathname + new URL(page.url()).search, URL_PASO(1), "Revisar sueldos no sacó de la nómina");
  // Fechas inválidas: aviso y no se puede continuar.
  await page.locator("[data-campo='hasta']").fill("2026-11-10");
  await page.getByText("«Hasta» no puede ser antes de «Desde».").waitFor();
  assert.equal(await page.locator("[data-continuar='2']").isDisabled(), true);
  await page.locator("[data-campo='hasta']").fill("2026-11-30");
  await page.getByText("Entran 7 personas con pago quincenal.").waitFor();
  await page.locator("[data-continuar='2']").click();
  await page.waitForURL((u) => u.search.includes("paso=2") && u.search.includes("hasta=2026-11-30"));

  // 2) Paso 2: solo lo pendiente, filtros y acciones de un clic.
  const lista = page.locator("[data-lista-pendientes]");
  await lista.waitFor({ timeout: 20000 });
  assert.equal(await lista.locator("[data-pendiente]").count(), 5);
  await page.locator("[data-subtitulo-paso='2']").getByText("5 pendientes · nada bloquea").waitFor();
  await page.locator("[data-filtro='falta']").click();
  assert.equal(await lista.locator("[data-pendiente]").count(), 1);
  await page.locator("[data-filtro='todos']").click();
  const neto = () => page.locator("[data-asi-se-pagaria] [data-cifra='neto'] dd").innerText();
  assert.equal(await neto(), "$38,427.77");
  const fila = (clave) => lista.locator(`[data-pendiente='${clave}']`);
  // «Ver el día» lleva ?volver= con el paso 2 y las fechas.
  const verDia = new URL(await fila("retardo:4:2026-11-20").locator("[data-ver-dia]").getAttribute("href"), base);
  assert.equal(verDia.pathname, "/panel/registro-asistencia");
  assert.equal(verDia.searchParams.get("volver"), URL_PASO(2));
  // Horas extra: sin quién autoriza, avisa; con él, autoriza con el mismo endpoint de Asistencias y se puede deshacer.
  await page.locator("[data-campo='autoriza']").selectOption("20");
  await fila("extra:1:2026-11-23").locator("[data-accion='autorizar']").click();
  await fila("extra:1:2026-11-23").getByText("✓ Autorizadas (2 h 2 min)").waitFor();
  const put = estado.llamadas.find((l) => l.metodo === "PUT" && l.p === "/checador/horas-extra/empleado/1");
  assert.deepEqual(put.b, { registros: [{ fecha: "2026-11-23", desde: "2026-11-23 18:00:00", hasta: "2026-11-23 20:02:00", motivo: "Autorizada al revisar la nómina", origen: "reloj" }], quitar: [], id_autoriza: 20, forma_pago: "Pago de horas extras" });
  await page.locator("[data-asi-se-pagaria] [data-cifra='extra']").getByText("2 h 2 min").waitFor();
  await fila("extra:1:2026-11-23").locator("[data-deshacer]").click();
  await fila("extra:1:2026-11-23").locator("[data-accion='autorizar']").waitFor();
  assert.ok(estado.llamadas.some((l) => l.metodo === "PUT" && l.p === "/checador/horas-extra/empleado/1" && l.b.quitar?.[0] === 900), "deshacer quita el registro");
  await fila("extra:1:2026-11-23").locator("[data-accion='autorizar']").click();
  await fila("extra:1:2026-11-23").getByText("✓ Autorizadas (2 h 2 min)").waitFor();
  // Sin salida: horario normal (cierra a la salida del horario).
  await fila("sin_salida:2:2026-11-25").locator("[data-accion='poner-salida']").click();
  await fila("sin_salida:2:2026-11-25").getByText("✓ Salida 6:00 p.m. registrada").waitFor();
  assert.deepEqual(estado.llamadas.find((l) => l.p === "/checador/asistencias/masivo/horario-normal").b.ids, [502]);
  // Falta: permiso con goce con el estado del día (con el motivo de la corrección); el neto sube.
  await fila("falta:3:2026-11-17").locator("[data-accion='falta-con_goce']").click();
  await fila("falta:3:2026-11-17").getByText("✓ Permiso con goce de sueldo").waitFor();
  const ed = estado.llamadas.find((l) => l.p === "/checador/asistencias/503/estado-dia");
  assert.equal(ed.b.id_tipo_permiso, 3);
  assert.equal(ed.b.motivo_correccion, "Corregido al revisar la nómina");
  await page.locator("[data-asi-se-pagaria] [data-cifra='neto']").getByText("$38,931.10").waitFor();
  // Retardo: «Dejar así» (marca local) con «Deshacer».
  await fila("retardo:4:2026-11-20").locator("[data-accion='dejar-asi']").click();
  await fila("retardo:4:2026-11-20").getByText("✓ Se queda así").waitFor();
  await page.locator("[data-subtitulo-paso='2']").getByText("1 pendiente · nada bloquea").waitFor();
  assert.equal((await page.locator("[data-asi-se-pagaria] [data-cifra='pendientes'] dd").innerText()).trim(), "1");
  assert.match(await page.locator("[data-nota-pendientes]").innerText(), /las horas extra sin autorizar no se pagan/);
  await captura(page, "2-revisar-1440");

  // «Abrir Asistencias completo» → «← Volver a la nueva nómina» → mismo paso, mismas fechas, lo revisado sigue.
  const abrir = page.locator("[data-abrir-asistencias]");
  assert.equal(new URL(await abrir.getAttribute("href"), base).searchParams.get("volver"), URL_PASO(2));
  await abrir.click();
  await page.waitForURL(/\/panel\/registro-asistencia/);
  const volver = page.locator("[data-volver-nomina-boton]");
  await volver.waitFor({ timeout: 20000 });
  assert.equal((await volver.innerText()).trim(), "Volver a la nueva nómina");
  await captura(page, "3-asistencias-con-volver-1440");
  await volver.click();
  await page.waitForURL((u) => u.pathname === "/panel/nomina/nueva");
  assert.equal(new URL(page.url()).pathname + new URL(page.url()).search, URL_PASO(2), "regresa al mismo paso y fechas");
  await lista.waitFor();
  await fila("retardo:4:2026-11-20").getByText("✓ Se queda así").waitFor();
  await page.locator("[data-subtitulo-paso='2']").getByText("1 pendiente · nada bloquea").waitFor();
  // Recargar: igual.
  await page.reload({ waitUntil: "domcontentloaded" });
  await lista.waitFor({ timeout: 20000 });
  assert.equal(await page.locator("[data-paso-revisar]").count(), 1);

  // Ruta ajena en ?volver=: no hay botón.
  await page.goto(base + "/panel/registro-asistencia?volver=" + encodeURIComponent("https://malo.example/panel/nomina"), { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  assert.equal(await page.locator("[data-volver-nomina]").count(), 0, "sin redirección abierta");

  // 3) Paso 3: generar con el endpoint de siempre y abrir la ficha.
  await page.goto(base + URL_PASO(3), { waitUntil: "domcontentloaded" });
  await page.locator("[data-resumen-generar]").getByText(/Listo para generar: 7 personas · Quincenal · 16\/11 al 30\/11\/2026 · 1 pendiente sin resolver/).waitFor({ timeout: 20000 });
  await captura(page, "4-generar-1440");
  await page.locator("[data-generar]").click();
  await page.waitForURL(/\/panel\/nomina\/55$/);
  const crear = estado.llamadas.find((l) => l.metodo === "POST" && l.p === "/checador/nomina/periodos");
  assert.deepEqual(crear.b, { id_empresa: 7, periodicidad: "Quincenal", fecha_inicio: "2026-11-16", fecha_fin: "2026-11-30" });
  await page.getByRole("heading", { name: /Nómina del/ }).waitFor({ timeout: 20000 });
  // Avisos de la ficha con ?volver=/panel/nomina/55.
  const v55 = encodeURIComponent("/panel/nomina/55");
  assert.equal(await page.locator("[data-aviso='sueldos-por-revisar'] a").getAttribute("href"), `/panel/contratos/revisar-sueldos?volver=${v55}`);
  assert.equal(await page.locator("[data-revisar-extra]").getAttribute("href"), `/panel/registro-asistencia?desde=2026-11-16&hasta=2026-11-30&volver=${v55}`);
  if ((await page.locator("[data-ver-fuera]").getAttribute("aria-expanded")) !== "true") await page.locator("[data-ver-fuera]").click();
  assert.equal(await page.locator("[data-fuera='9'] [data-arreglo='pago']").getAttribute("href"), `/panel/empleados/9/editar?pestana=pago&volver=${v55}`);
  // Revisar sueldos (página) con «← Volver a la nómina».
  await page.locator("[data-aviso='sueldos-por-revisar'] a").click();
  await page.waitForURL(/\/panel\/contratos\/revisar-sueldos/);
  await page.locator("[data-volver-nomina-boton]").getByText("Volver a la nómina").waitFor({ timeout: 20000 });
  await page.locator("[data-volver-nomina-boton]").click();
  await page.waitForURL(/\/panel\/nomina\/55$/);

  // 4) Nómina pagada: ajustar un día de falta.
  await page.goto(base + "/panel/nomina/56", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /Nómina del/ }).waitFor({ timeout: 20000 });
  await page.getByRole("tab", { name: "Asistencia y pago" }).click();
  await page.locator("tr[data-recibo='11'] button[aria-expanded]").click();
  await page.locator("[data-ajustar-dia='2026-11-17']").click();
  const dlg = page.locator("[data-dialogo-ajuste]");
  await dlg.locator("[data-opcion-ajuste='incapacidad']").check();
  await dlg.locator("[data-calculo-ajuste]").getByText("Se le devuelven $333.33").waitFor();
  await dlg.locator("textarea").fill("Trajo la incapacidad del IMSS");
  await captura(page, "5-ajuste-1440");
  await dlg.locator("[data-aplicar-ajuste]").click();
  await dlg.waitFor({ state: "detached" });
  const aj = estado.llamadas.find((l) => l.p === "/checador/nomina/ajustes" && l.metodo === "POST");
  assert.deepEqual(aj.b, { id_periodo: 56, id_empleado: 3, fecha: "2026-11-17", cambio: "con_goce", tipo_nombre: "Incapacidad", motivo: "Trajo la incapacidad del IMSS" });
  await page.locator("[data-ajuste='4']").getByText(/Pendiente: entra en su siguiente nómina/).waitFor();
  estado.ajustes = [{ ...estado.ajustes[0], estado: "aplicado", importe_aplicado: 333.33, aplicado_en: "2026-12-16 10:00", destino: { id: 57, estado: "autorizado", fecha_inicio: "2026-12-01", fecha_fin: "2026-12-15" } }];
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("[data-ajuste='4']").getByText("Ajustada en la nómina 01/12–15/12/2026 (+$333.33) el 16/12/2026").waitFor({ timeout: 20000 });
  await captura(page, "6-nomina-pagada-nota-1440");
  // ?ajuste= (desde Asistencias, día ya pagado) abre el ajuste de ese día.
  await page.goto(base + "/panel/nomina/56?ajuste=3:2026-11-17", { waitUntil: "domcontentloaded" });
  await page.locator("[data-dialogo-ajuste]").waitFor({ timeout: 20000 });

  // 5) Celular: pasos apilados, sin desbordes.
  const movil = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "es-MX", isMobile: true, hasTouch: true });
  await movil.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
  await rutas(movil);
  const m = await movil.newPage();
  m.on("pageerror", (e) => errores.push(`móvil ${m.url()} ${e.message}`));
  for (const [paso, nombre] of [[1, "1-fechas-390"], [2, "2-revisar-390"], [3, "4-generar-390"]]) {
    await m.goto(base + URL_PASO(paso), { waitUntil: "domcontentloaded" });
    await m.locator(`[data-asistente-nomina][data-paso='${paso}']`).waitFor({ timeout: 20000 });
    if (paso === 2) await m.locator("[data-lista-pendientes], [data-sin-pendientes]").first().waitFor({ timeout: 20000 });
    else await m.waitForTimeout(800);
    const ancho = await m.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(ancho <= 392, `sin desborde a 390 (paso ${paso}: ${ancho})`);
    await captura(m, nombre);
  }
  await movil.close();

  const propios = errores.filter((e) => !/registro-asistencia|contratos\/revisar-sueldos/.test(e));
  assert.deepEqual(propios, [], "sin errores de página en la nómina");
  if (errores.length > propios.length) console.log(`(avisos de pantallas ajenas con el backend simulado: ${errores.length - propios.length})`);
  exito = true;
  console.log("verify-nomina-asistente: OK");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch {}
  if (!exito) process.exitCode = 1;
}
