// Verificación en navegador de permisos por horas (R1): etiqueta en Asistencias, «Repone» en horas extra
// cuando el empleado debe horas, alta de un permiso por horas y la cuenta de horas en la ficha.
// (02/12/2026, maqueta «¿A qué sales?» · Lo que ve RH) «Sale y regresa» con lo real: Motivo de Asistencias («Permiso
// 10:00–11:00 a.m. · salió 11:15 a.m. a 12:20 p.m. (1 h 05 min)» y «+5 min más de lo pedido» / «Dentro de lo pedido») y la
// ficha del permiso (Pidió / Salió / Fuera / A su cuenta de horas y la línea del día).
// Backend simulado, nada sale a internet. Uso: npm run build && node scripts/verify-permisos-horas.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { elegir, textosOpciones, valorDe, elegirEnLista } from "./lib/desplegable.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const secret = randomUUID();
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"],
  { stdio: "ignore", env: { ...process.env, JWT_SECRET: secret } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
const payload = Buffer.from(JSON.stringify({ tipo_usuario: "Recruiter", id_usuario: -1, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
const token = `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;
const empresa = { id_empresa: 10, nombre: "Empresa prueba", estado: "Activo", zona_horaria: "America/Mexico_City" };
const usuario = { id_usuario: -1, tipo_usuario: "Recruiter", id_empresa: 10, nombre: "RH Prueba", id_empleado: 7, empresas: [10], empresas_detalle: [empresa], zona_horaria: "America/Mexico_City" };

const base_reg = {
  apellido_paterno: "Prueba", apellido_materno: "", nip: "1", departamento: "Operación", unidad_negocio: "Matriz",
  zona_horaria: "America/Mexico_City", tipo_registro_nombre: "Asistencia", id_tipo_permiso: 14, asistencia: 1, correccion: 0,
  estadoAsistencia: "Presente", hrs_comida: 1, hora_entrada_programada: "08:00:00", hora_salida_programada: "17:00:00", hrs_extra: 0,
};
const registros = [
  // Juan: permiso de llegar hasta las 11:00 que se repone; llegó 11:00 → por reponer 3 h.
  { ...base_reg, id: 1, id_empleado: 300, nombre: "Juan", fecha: "2026-11-17", entrada: "2026-11-17 11:00:00", salida: "2026-11-17 17:00:00",
    permiso_horas: { id: 5, tipo_horas: "llega_tarde", tratamiento: "repone", hora_inicio: null, hora_fin: "11:00", minutos: 180, estado: "calculado" } },
  // Juan otro día se quedó 2 h de más: como debe horas, «Repone» aparece sugerida.
  { ...base_reg, id: 2, id_empleado: 300, nombre: "Juan", fecha: "2026-11-18", entrada: "2026-11-18 08:00:00", salida: "2026-11-18 19:00:00" },
  // Pedro no debe horas: solo Sí / No.
  { ...base_reg, id: 3, id_empleado: 301, nombre: "Pedro", fecha: "2026-11-18", entrada: "2026-11-18 08:00:00", salida: "2026-11-18 19:00:00" },
  // (02/12/2026) Carlos: «Sale y regresa» 10–11; salió «con mi permiso» 11:15 a 12:20 → 5 min más de lo pedido.
  { ...base_reg, id: 4, id_empleado: 302, nombre: "Carlos", fecha: "2026-11-19", entrada: "2026-11-19 08:00:00", salida: "2026-11-19 17:00:00",
    permiso_horas: { id: 31, tipo_horas: "sale_regresa", tratamiento: "repone", hora_inicio: "10:00", hora_fin: "11:00", minutos: 65, estado: "calculado",
      minutos_pedidos: 60, minutos_reales: 65, excedente: 5, salida_real: "11:15", regreso_real: "12:20",
      huecos: [{ salida: "11:15", regreso: "12:20", minutos: 65, parte: "medio", con_permiso: true }] } },
  // Ana: «Sale y regresa» 12–2; salió 12:05 a 1:40 → dentro de lo pedido.
  { ...base_reg, id: 5, id_empleado: 303, nombre: "Ana", fecha: "2026-11-19", entrada: "2026-11-19 08:00:00", salida: "2026-11-19 17:00:00",
    permiso_horas: { id: 32, tipo_horas: "sale_regresa", tratamiento: "repone", hora_inicio: "12:00", hora_fin: "14:00", minutos: 95, estado: "calculado",
      minutos_pedidos: 120, minutos_reales: 95, excedente: 0, salida_real: "12:05", regreso_real: "13:40",
      huecos: [{ salida: "12:05", regreso: "13:40", minutos: 95, parte: "medio" }] } },
];
// Ficha del permiso de Carlos (GET /solicitudes-permiso/31 con tiempo_real).
const permisoCarlos = { id: 31, id_empresa: 10, id_empleado: 302, empleado_nombre: "Carlos Prueba", estado: "Aprobado", modalidad: "horas",
  tipo_horas: "sale_regresa", hora_inicio: "10:00:00", hora_fin: "11:00:00", tratamiento: "repone", fecha_inicio: "2026-11-19", fecha_fin: "2026-11-19",
  tipo_permiso_nombre: "Permiso personal", motivo_permiso: "Trámite en el banco", goce_sueldo: 1, departamento: "Operación", puesto: "Operador",
  tiempo_real: { ...registros[3].permiso_horas, horario: { entrada: "08:00", salida: "17:00", salida_comida: "14:00", regreso_comida: "15:00" },
    comida: { salida: "14:00", regreso: "15:00", origen: "reloj" } } };
let cuenta = {
  debe: 180, total_cargos: 180, total_repuesto: 0, total_cerrado: 0,
  cargos: [{ id_solicitud: 5, fecha: "2026-11-17", tipo_horas: "llega_tarde", hora_inicio: null, hora_fin: "11:00", minutos: 180, estado: "calculado" }],
  reposiciones: [], cierres: [],
};

const puts = [];
const posts = [];
const cierres = [];
const pedidosCuenta = [];
let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 }, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await ctx.addCookies([{ name: "token", value: token, url: base }]);
  const page = await ctx.newPage();
  const errores = []; page.on("pageerror", (e) => errores.push(e.message));
  await page.route("**/*", async (route) => {
    const req = route.request(); const url = new URL(req.url());
    if (url.origin === base && !url.pathname.startsWith("/api/")) return route.continue();
    const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" }, body: JSON.stringify(data) });
    if (req.method() === "OPTIONS") return json({});
    const p = url.pathname;
    if (p.endsWith("/users/verify/token")) return json({ user: usuario });
    if (p.endsWith("/checador/tiposPermiso")) return json({ tiposPermiso: [{ id: 14, nombre: "Asistencia" }, { id: 30, nombre: "Permiso personal", es_permiso: 1, goce_sueldo: 1 }] });
    // (24/11/2026) Motivo del catálogo de motivos (tipos de registro con goce; ver verify-tipos-goce.mjs).
    if (p.endsWith("/checador/motivos-permiso")) return json({ ok: true, motivos: [{ id: 1, nombre: "Visita al médico", global: true }, { id: 6, nombre: "Otro", global: true }] });
    if (p.endsWith("/checador/asistencias") && req.method() === "GET") return json({ registros, total: registros.length, page: 1, aplicarPaginacion: false });
    if (/\/checador\/asistencias\/\d+$/.test(p) && req.method() === "PUT") {
      const cuerpo = JSON.parse(req.postData() || "{}");
      puts.push({ id: Number(p.split("/").pop()), cuerpo });
      Object.assign(registros.find((r) => r.id === Number(p.split("/").pop())), cuerpo);
      return json({ asistencia: {} });
    }
    if (/\/checador\/asistencias\/\d+\/cambios$/.test(p)) return json({ disponible: true, cambios: [] });
    if (p.endsWith("/checador/cuenta-horas") && req.method() === "GET") {
      pedidosCuenta.push(url.searchParams.get("empleados"));
      const repuso = registros.some((r) => r.id === 2 && Number(r.hrs_extra) && r.forma_pago_extras === "Reposición de tiempo por tiempo");
      return json({ ok: true, data: { 300: repuso ? 60 : 180 } });
    }
    if (p.endsWith("/checador/cuenta-horas/300") && req.method() === "GET") return json({ ok: true, data: cuenta });
    if (p.endsWith("/checador/cuenta-horas/300/cierres") && req.method() === "POST") {
      const cuerpo = JSON.parse(req.postData() || "{}");
      cierres.push(cuerpo);
      // (26/11/2026) Un «Rebajar» recién hecho aún no está en una nómina: nomina = null.
      cuenta = { ...cuenta, debe: cuenta.debe - cuerpo.minutos, total_cerrado: cuenta.total_cerrado + cuerpo.minutos,
        cierres: [...cuenta.cierres, { id: 9 + cierres.length, tipo: cuerpo.tipo, minutos: cuerpo.minutos, nota: cuerpo.nota ?? null, creado_por_nombre: "RH Prueba",
          creado_en: "2026-11-19 10:00:00", ...(cuerpo.tipo === "rebaja" ? { nomina: null } : {}) }] };
      return json({ ok: true, data: cuenta });
    }
    if (p.endsWith("/checador/empleados/panel-empleado/lista")) {
      return json({ lista_empleados: [{ id_empleado: 300, nombre_completo: "Juan Prueba", puesto: "Operador", departamento: "Operación", estado: "Activo", empresa: "Empresa prueba" }] });
    }
    if (p.endsWith("/checador/empleados/panel-empleado/300/detalle")) {
      return json({ informacion_general: { id_empleado: 300, nombre_completo: "Juan Prueba" }, permisos: { resumen: {}, historial: [] } });
    }
    if (p.endsWith("/checador/empleados/activos")) return json({ data: [{ id_empleado: 300, nombre: "Juan", apellido_paterno: "Prueba" }, { id_empleado: 301, nombre: "Pedro", apellido_paterno: "Prueba" }] });
    if (p.endsWith("/checador/solicitudes-permiso") && req.method() === "POST") { posts.push(JSON.parse(req.postData() || "{}")); return json({ message: "Solicitud creada", id: 99 }); }
    if (p.endsWith("/checador/solicitudes-permiso/31")) return json(permisoCarlos);
    if (p.endsWith("/checador/solicitudes-permiso")) return json({ data: [], total: 0, estadisticas: { total: 0, pendientes: 0, aprobados: 0, rechazados: 0, cancelados: 0 } });
    if (p.includes("eventos-checada")) return route.abort();
    return json({});
  });

  // 1) Asistencias: etiqueta del permiso.
  await page.goto(base + "/panel/registro-asistencia", { waitUntil: "domcontentloaded" });
  await page.getByRole("tab", { name: "Registros" }).click(); // (22/11/2026) Asistencias abre en «Hoy»
  await page.getByText("Juan", { exact: false }).first().waitFor({ timeout: 30000 });
  const filaPermiso = page.locator("tr", { hasText: "Permiso · por reponer 3 h" });
  await filaPermiso.waitFor({ timeout: 15000 });
  assert.equal(await filaPermiso.getByText("Permiso · por reponer 3 h").getAttribute("title"), "Llega tarde · hasta 11:00 a.m. · va a su cuenta de horas");
  // (24/11/2026) «Repone» ya no está en la tabla: las horas extra se deciden en el reloj de cada fila con «¿Quién
  // autoriza?» y dobles/triples/tiempo por tiempo lo decide la ley por semana (ver verify-reloj-dia.mjs).
  assert.equal(await page.getByRole("button", { name: "Repone", exact: true }).count(), 0, "sin «Repone» en la tabla");
  if (process.env.CAPTURAS) await page.screenshot({ path: process.env.CAPTURAS + "/permiso-horas-asistencias.png" });
  // (02/12/2026) «Sale y regresa» con lo real en Motivo y su etiqueta (ámbar si pasó de lo pedido, verde si no).
  const espacio = (t) => t.replace(/\s+/g, " ").trim();
  const filaCarlos = page.locator("tr", { hasText: "Carlos" }).filter({ has: page.locator("[data-permiso-real]") });
  await filaCarlos.waitFor({ timeout: 15000 });
  assert.equal(espacio(await filaCarlos.locator("[data-permiso-real-texto]").innerText()), "Permiso 10:00–11:00 a.m. · salió 11:15 a.m. a 12:20 p.m. (1 h 05 min)");
  const pastillaCarlos = filaCarlos.locator("[data-permiso-real-etiqueta]");
  assert.deepEqual([await pastillaCarlos.innerText(), await pastillaCarlos.getAttribute("data-permiso-real-etiqueta")], ["+5 min más de lo pedido", "ambar"]);
  const filaAna = page.locator("tr", { hasText: "Ana" }).filter({ has: page.locator("[data-permiso-real]") });
  assert.equal(espacio(await filaAna.locator("[data-permiso-real-texto]").innerText()), "Permiso 12:00–2:00 p.m. · salió 12:05 p.m. a 1:40 p.m. (1 h 35 min)");
  assert.deepEqual([await filaAna.locator("[data-permiso-real-etiqueta]").innerText(), await filaAna.locator("[data-permiso-real-etiqueta]").getAttribute("data-permiso-real-etiqueta")],
    ["Dentro de lo pedido", "verde"]);
  // Va en la columna Motivo (Estado queda limpio).
  assert.equal(await filaCarlos.locator("[data-columna-motivo] [data-permiso-real]").count(), 1, "en Motivo");
  await filaCarlos.locator("[data-permiso-real]").scrollIntoViewIfNeeded();
  if (process.env.CAPTURAS) await page.screenshot({ path: process.env.CAPTURAS + "/permiso-sale-regresa-asistencias.png" });

  // Ficha del permiso: franja Pidió / Salió / Fuera / A su cuenta de horas y la línea del día.
  await page.goto(base + "/panel/permisos/31", { waitUntil: "domcontentloaded" });
  const franja = page.locator("[data-franja-tiempo-real]");
  await franja.waitFor({ timeout: 30000 });
  const datoDe = async (d) => espacio(await franja.locator(`[data-dato=${d}]`).innerText());
  assert.equal(await datoDe("pidio"), "Pidió 10:00 a 11:00 a.m. (1 h)");
  assert.equal(await datoDe("salio"), "Salió 11:15 a.m. a 12:20 p.m.");
  assert.equal(await datoDe("fuera"), "Fuera 1 h 05 min · +5 min");
  assert.equal(await datoDe("a-su-cuenta"), "A su cuenta de horas 1 h 05 min");
  const linea = page.locator("[data-linea-dia-permiso]");
  assert.deepEqual(await linea.locator("[data-segmento]").evaluateAll((l) => l.map((e) => [e.dataset.segmento, e.textContent])),
    [["comida", "Comida"], ["pedido", "Pidió 10:00–11:00"], ["real", "Fuera 1 h 05 min"]]);
  const real = await linea.locator("[data-segmento=real]").evaluate((e) => getComputedStyle(e).backgroundColor);
  assert.match(real, /rgb\(124, 58, 237\)|oklch\(0\.541 0\.281 293\.009\)/, `lleno en violeta (${real})`);
  assert.equal(await linea.locator("[data-segmento=pedido]").evaluate((e) => getComputedStyle(e).borderTopStyle), "dashed", "lo pedido punteado");
  await page.getByRole("heading", { name: "Su día" }).waitFor();
  if (process.env.CAPTURAS) await page.screenshot({ path: process.env.CAPTURAS + "/permiso-sale-regresa-detalle.png", fullPage: true });
  // Celular: la franja en 2 columnas y la línea sin desborde.
  await page.setViewportSize({ width: 390, height: 844 });
  await dormir(400);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "390: sin desborde horizontal");
  if (process.env.CAPTURAS) await page.screenshot({ path: process.env.CAPTURAS + "/permiso-sale-regresa-detalle-390.png", fullPage: true });
  await page.setViewportSize({ width: 1600, height: 1000 });

  // 2) Permisos › Nuevo permiso › Por horas.
  await page.goto(base + "/panel/permisos", { waitUntil: "domcontentloaded" });
  // (28/11/2026) El permiso ya no es ventana: «Nuevo permiso» abre /panel/permisos/nuevo (FormularioPermiso.jsx).
  await page.getByText("Sin permisos para mostrar").waitFor({ timeout: 30000 }); // ya cargó la lista
  await page.getByRole("button", { name: /Nuevo permiso/ }).first().click();
  await page.waitForURL(/\/panel\/permisos\/nuevo/, { timeout: 30000 });
  const dialogo = page.locator("[data-vista='formulario-permiso']");
  await dialogo.waitFor({ timeout: 30000 });
  await dialogo.getByRole("radio", { name: "Por horas" }).click();
  // Sin datos completos no se guarda.
  await page.getByRole("button", { name: "Guardar y ver permiso" }).click();
  await dialogo.getByText("Elige el tipo de permiso por horas.").first().waitFor({ timeout: 5000 });
  // (28/11/2026, estilo ADAMIA) Con una sola empresa ya viene puesta; la persona es UNA, con lista desplegable con buscador.
  // (24/11/2026) «Qué pasó» + «Motivo» (verify-quepaso-motivo.mjs): un tipo propio marcado como permiso se sigue pidiendo.
  await elegir(dialogo.getByLabel("Qué pasó"), { label: "Permiso personal" });
  await elegirEnLista(dialogo.locator("#permiso-empleado"), "Juan Prueba", { buscar: "juan" });
  await dialogo.locator('input[type="date"]').fill("2026-11-24");
  await elegir(dialogo.getByLabel("Tipo de permiso por horas"), "sale_regresa");
  await dialogo.getByLabel("Desde qué hora").fill("10:00");
  await dialogo.getByLabel("Hasta qué hora").fill("12:00");
  await dialogo.getByRole("radio", { name: /Se repone/ }).click();
  await elegir(dialogo.getByLabel("Motivo", { exact: true }), { label: "Visita al médico" });
  if (process.env.CAPTURAS) await page.screenshot({ path: process.env.CAPTURAS + "/permiso-horas-form.png" });
  await page.getByRole("button", { name: "Guardar y ver permiso" }).click();
  for (let i = 0; i < 60 && !posts.length; i++) await dormir(100);
  assert.deepEqual(posts[0], {
    id_empleado: 300, id_tipo_permiso: 30, motivo: null, modalidad: "horas", tipo_horas: "sale_regresa", tratamiento: "repone",
    hora_inicio: "10:00", hora_fin: "12:00", fecha_inicio: "2026-11-24", fecha_fin: "2026-11-24",
    id_motivo_permiso: 1, goce: "con",
  });
  // «Guardar y ver permiso»: al detalle del permiso creado (el servidor regresa { id: 99 }), con el aviso.
  await page.waitForURL(/\/panel\/permisos\/99$/, { timeout: 15000 });
  await page.getByText("Permiso por horas creado.").first().waitFor({ timeout: 5000 });

  // 3) Cuenta de horas en la ficha: debe 3 h, condonar 1 h con nota.
  await page.goto(base + "/panel/panel-empleado?emp=300", { waitUntil: "domcontentloaded" });
  const pestana = page.getByRole("tab", { name: /Permisos/ });
  await pestana.first().waitFor({ timeout: 30000 });
  {
    await pestana.first().click();
    const seccion = page.getByRole("region", { name: "Cuenta de horas" });
    await seccion.waitFor({ timeout: 15000 });
    assert.match(await seccion.innerText(), /Debe 3 h[\s\S]*Llega tarde · hasta 11:00 a\.m\.[\s\S]*\+3 h/);
    await seccion.getByRole("button", { name: "Condonar" }).click();
    await seccion.getByLabel("Horas").fill("1");
    await seccion.getByLabel("Nota").fill("Buen desempeño");
    await seccion.getByRole("button", { name: "Guardar" }).click();
    for (let i = 0; i < 60 && !cierres.length; i++) await dormir(100);
    assert.deepEqual(cierres[0], { tipo: "condonacion", minutos: 60, nota: "Buen desempeño" });
    await seccion.getByText("Debe 2 h", { exact: true }).waitFor({ timeout: 10000 });
    assert.match(await seccion.innerText(), /Condonado[\s\S]*Buen desempeño · por RH Prueba[\s\S]*−1 h/);
    assert.equal(await seccion.getByLabel("Horas").count(), 0, "el formulario se cierra al guardar");
    if (process.env.CAPTURAS) await page.screenshot({ path: process.env.CAPTURAS + "/permiso-horas-cuenta.png" });

    // (26/11/2026) «Rebajar» 1 h: dice que se descontará en la próxima nómina y se puede deshacer.
    await seccion.getByRole("button", { name: "Rebajar" }).click();
    await seccion.getByLabel("Horas").fill("1");
    await seccion.getByRole("button", { name: "Guardar" }).click();
    for (let i = 0; i < 60 && cierres.length < 2; i++) await dormir(100);
    assert.deepEqual(cierres[1], { tipo: "rebaja", minutos: 60 });
    await seccion.getByText("Se descontará en la próxima nómina").waitFor({ timeout: 10000 });
    assert.equal(await seccion.getByRole("button", { name: "Deshacer cierre" }).count(), 2);
    // Ya autorizada esa nómina: dice en cuál se descontó, con su importe, y ya no ofrece Deshacer.
    cuenta.cierres.at(-1).nomina = { id_periodo: 4, fecha_inicio: "2026-11-16", fecha_fin: "2026-11-22", estado: "autorizado", importe: 37.5, bloqueado: true };
    await page.reload({ waitUntil: "domcontentloaded" });
    await pestana.first().click();
    const nomina = seccion.locator("[data-nomina-cierre]");
    await nomina.waitFor({ timeout: 15000 });
    assert.equal((await nomina.innerText()).replace(/\s/g, " "), "Descontado en la nómina del 16 al 22 nov 2026 · $37.50");
    assert.equal(await seccion.getByRole("button", { name: "Deshacer cierre" }).count(), 1, "solo la condonación se deshace");
    if (process.env.CAPTURAS) await seccion.screenshot({ path: process.env.CAPTURAS + "/panel-empleado-rebaja-en-nomina.png" });
  }

  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK permisos por horas · «Sale y regresa» con lo real en Motivo y en la ficha (Pidió / Salió / Fuera / A su cuenta y la línea del día)");
  console.log("OK permisos por horas · etiqueta en Asistencias (sin «Repone»: la extra se decide en el reloj) · alta por horas (sale y regresa, se repone) · cuenta en la ficha (condonar con nota; rebajar dice en qué nómina se descuenta y ya no se deshace si está autorizada)");
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
