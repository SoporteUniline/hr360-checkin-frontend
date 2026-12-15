// Verificación en navegador de «Traer personas del reloj» (16/01/2027, maqueta aprobada) con el backend simulado, a 1440
// y 390 px:
//   1. Ficha de un reloj ZKTeco que nunca se ha comunicado: botón gris «Conecta el reloj primero» y «Ver la guía».
//   2. Ficha del reloj conectado: «Traer personas del reloj» → POST …/leer → «Pidiendo la lista al reloj…» mientras
//      sondea → llega la lista (aviso y «Ver personas del reloj»); la franja dice cuántas se leyeron.
//   3. «Personas del reloj»: ResumenFranja (Nuevas / Ya están / Revisar), buscador, filtro de situación, «Seleccionar las
//      N nuevas», nombre para la que no trae, departamento al crear, confirmación como la maqueta (empresa, departamento,
//      horario, sin correo ni WhatsApp) y POST …/crear con lo elegido; resultado y «Completar información».
//   4. Empleados › «Por completar»: columna «Falta», «Completar» a la ficha y «Descargar Excel para completar» con la
//      plantilla de «Actualizar» (?por_completar=1).
//   5. Sin la migración del servidor: el botón queda apagado y no se pide nada.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta/capturas PLAYWRIGHT_MODULE_PATH=… node scripts/verify-traer-reloj.mjs
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";
import { revisarDiseno, revisarListaEstandar } from "./lib/reglasDiseno.mjs";
import { RH, backendEmpleados } from "./lib/empleado-simulado.mjs";

const OUT = process.env.CAPTURAS || null;
if (OUT) mkdirSync(OUT, { recursive: true });
const captura = async (page, nombre, completa = false) => { if (OUT) await page.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: completa }); };

const ahoraMx = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
};

const RELOJES = {
  5: { id: 5, serie: "RAG8263700528", nombre: "Acceso Personal", id_empresa: 7, nombre_empresa: "Comercializadora Demo", activo: true },
  6: { id: 6, serie: "CQZ7232560118", nombre: "Bodega", id_empresa: 7, nombre_empresa: "Comercializadora Demo", activo: true },
};
const PERSONAS = [
  { pin: "1001", nombre_reloj: "MARIA LOPEZ", nombre_propuesto: "Maria Lopez", privilegio: 0, administrador: false, registro: { rostro: true, huella: true }, situacion: "nueva", motivo: null, empleado: null },
  { pin: "1002", nombre_reloj: "JUAN PEREZ G", nombre_propuesto: "Juan Perez G", privilegio: 0, administrador: false, registro: { huella: true }, situacion: "nueva", motivo: null, empleado: null },
  { pin: "1003", nombre_reloj: "Rosa Hdz", nombre_propuesto: "Rosa Hdz", privilegio: 0, administrador: false, registro: { rostro: true }, situacion: "nueva", motivo: null, empleado: null },
  { pin: "1004", nombre_reloj: "LUIS ANGEL", nombre_propuesto: "Luis Angel", privilegio: 0, administrador: false, registro: { rostro: true, tarjeta: true }, situacion: "ya_esta", motivo: null, empleado: { id_empleado: 15, nombre: "Luis Ángel García", estado: "Activo" } },
  { pin: "1005", nombre_reloj: "JOSE ADMIN", nombre_propuesto: "Jose Admin", privilegio: 14, administrador: true, registro: { contrasena: true }, situacion: "nueva", motivo: null, empleado: null },
  { pin: "1006", nombre_reloj: "CARLOS R", nombre_propuesto: "Carlos R", privilegio: 0, administrador: false, registro: { huella: true }, situacion: "revisar", motivo: "nombre_distinto", empleado: { id_empleado: 16, nombre: "Frida Serrano", estado: "Activo" } },
  { pin: "1007", nombre_reloj: null, nombre_propuesto: null, privilegio: 0, administrador: false, registro: { contrasena: true }, situacion: "revisar", motivo: "sin_nombre", empleado: null },
];
const POR_COMPLETAR = [
  { id_empleado: 101, id_empresa: 7, nombre: "Maria Lopez", codigo: "1001", departamento: "Ventas", puesto: null, falta: ["Puesto", "CURP", "NSS", "Sueldo", "Correo"] },
  { id_empleado: 102, id_empresa: 7, nombre: "Juan Perez G", codigo: "1002", departamento: "Ventas", puesto: null, falta: ["Puesto", "CURP", "NSS", "Sueldo", "Correo"] },
  { id_empleado: 16, id_empresa: 7, nombre: "Persona Dos", codigo: "0102", departamento: "Almacén", puesto: "Almacenista", falta: ["CURP", "NSS"] },
];

function servidor({ migracion = true } = {}) {
  const S = { lecturas: 0, sondeos: 0, leer: [], crear: [], plantillas: [], porCompletar: [], estado: "sin_leer", sondeosParaLlegar: 2, leidoEn: null };
  const empleados = backendEmpleados();
  const lectura = () => {
    if (S.estado === "esperando" && S.sondeos >= S.sondeosParaLlegar) { S.estado = "lista"; S.leidoEn = ahoraMx(); }
    const terminado = !["esperando", "leyendo"].includes(S.estado);
    return { estado: S.estado, terminado, id: S.lecturas || null, pedida_en: S.lecturas ? ahoraMx() : null, recibida_en: S.estado === "lista" ? S.leidoEn : null, terminada_en: S.estado === "lista" ? S.leidoEn : null, codigo_retorno: S.estado === "lista" ? 0 : null };
  };
  const lista = () => (S.estado === "lista" ? PERSONAS : []);
  const resumen = (l) => ({ total: l.length, nuevas: l.filter((p) => p.situacion === "nueva").length, ya_estan: l.filter((p) => p.situacion === "ya_esta").length, revisar: l.filter((p) => p.situacion === "revisar").length });
  async function manejar(a) {
    const { ruta, metodo, url, cuerpo, json, route, cors } = a;
    let m;
    if ((m = ruta.match(/^\/checador\/dispositivos\/(\d+)\/detalle$/))) {
      const r = RELOJES[m[1]];
      return json({
        reloj: { ...r, marca: "zkteco" },
        conexion: { ultimo_evento: m[1] === "5" ? ahoraMx() : null, ultimo_resultado: m[1] === "5" ? "ok" : null, ultimo_detalle: null, hoy: m[1] === "5" ? 3 : 0, ultimos_7_dias: m[1] === "5" ? 12 : 0 },
        eventos: [], personas: { dias: 90, total: 0, en_reloj: 0, con_checadas: 0, lista: [] }, limite_eventos: 30,
      });
    }
    if ((m = ruta.match(/^\/checador\/dispositivos\/(\d+)\/usuarios-reloj$/)) && metodo === "GET") {
      const r = RELOJES[m[1]];
      if (!migracion) return json({ migracion: false, reloj: r, senal: { ultima: null, segundos: null, conectado: false, vigente_min: 10 }, lectura: { estado: "sin_leer", terminado: true }, resumen: resumen([]), personas: [] });
      if (m[1] === "6") return json({ migracion: true, reloj: r, senal: { ultima: null, segundos: null, conectado: false, vigente_min: 10 }, lectura: { estado: "sin_leer", terminado: true }, resumen: resumen([]), personas: [] });
      if (S.estado === "esperando") S.sondeos += 1;
      const lec = lectura();
      const l = lista();
      return json({ migracion: true, reloj: r, senal: { ultima: ahoraMx(), segundos: 20, conectado: true, vigente_min: 10 }, lectura: lec, resumen: resumen(l), personas: l });
    }
    if ((m = ruta.match(/^\/checador\/dispositivos\/(\d+)\/usuarios-reloj\/leer$/)) && metodo === "POST") {
      S.leer.push(Number(m[1]));
      S.lecturas += 1;
      S.estado = "esperando";
      S.sondeos = 0;
      return json({ lectura: lectura(), nueva: true }, 201);
    }
    if ((m = ruta.match(/^\/checador\/dispositivos\/(\d+)\/usuarios-reloj\/crear$/)) && metodo === "POST") {
      S.crear.push(cuerpo);
      const usados = cuerpo.pins.filter((p) => p === "1006").length;
      return json({ creados: cuerpo.pins.length - usados, ids: [101, 102, 103, 104].slice(0, cuerpo.pins.length - usados), saltados: { ya_usados: usados, no_en_reloj: 0, sin_nombre: 0 }, pedidos: cuerpo.pins.length, id_empresa: 7, facturacion: null });
    }
    if (ruta === "/checador/empleados/por-completar") {
      S.porCompletar.push(url.search);
      return json({ total: POR_COMPLETAR.length, empleados: POR_COMPLETAR });
    }
    if (ruta === "/checador/empleados/importar/actualizar/plantilla") {
      S.plantillas.push(url.search);
      await route.fulfill({ status: 200, contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", headers: cors, body: Buffer.from("PK-simulado") });
      return true; // ya respondida (no es JSON)
    }
    return empleados.manejar(a);
  }
  return { S, manejar };
}

async function recorrido(browser, base, firmar, { ancho, alto, sufijo }) {
  const movil = ancho < 1024;
  const srv = servidor();
  const { ctx, page } = await contexto(browser, { base, ancho, alto, cookie: firmar("Recruiter", { id_usuario: 1 }), usuario: () => RH, manejar: srv.manejar });
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  const vista = page.locator("[data-vista=detalle-reloj]");

  // ——— 1. Reloj que nunca se ha comunicado ———
  await page.goto(base + "/panel/integraciones/relojes/zkteco-6", { waitUntil: "domcontentloaded" });
  const gris = vista.locator("[data-traer-reloj]");
  await gris.waitFor({ timeout: 30000 });
  await vista.locator("[data-aviso-traer=sin_senal]").waitFor({ timeout: 15000 });
  assert.equal(await gris.getAttribute("data-traer-reloj"), "sin_senal");
  assert.equal(await gris.isDisabled(), true, "botón gris");
  assert.equal((await gris.innerText()).trim(), "Conecta el reloj primero");
  assert.equal(await vista.locator("[data-aviso-traer=sin_senal] a", { hasText: "Ver la guía" }).getAttribute("href"), "/ayuda/reloj-checador/checadores-fisicos");
  await revisarDiseno(page, movil, `ficha sin señal ${sufijo}`, "[data-vista=detalle-reloj]", { estandar: true });
  await captura(page, `01-ficha-conecta-primero-${sufijo}`, true);
  assert.deepEqual(srv.S.leer, [], "no se pide nada sin señal");

  // ——— 2. Reloj conectado: traer la lista ———
  await page.goto(base + "/panel/integraciones/relojes/zkteco-5", { waitUntil: "domcontentloaded" });
  const boton = vista.locator("[data-traer-reloj]");
  await vista.locator("[data-traer-reloj=listo]").waitFor({ timeout: 30000 });
  assert.equal((await boton.innerText()).trim(), "Traer personas del reloj");
  assert.match(await vista.locator("[data-dato=leidas]").innerText(), /Personas leídas del reloj[\s\S]*Sin leer todavía/);
  await captura(page, `02-ficha-traer-${sufijo}`, true);
  await boton.click();
  await vista.locator("[data-lectura=esperando]").waitFor({ timeout: 15000 });
  assert.match(await vista.locator("[data-lectura=esperando]").innerText(), /Pidiendo la lista al reloj…[\s\S]*siguiente conexión/);
  assert.match(await vista.locator("[data-dato=leidas]").innerText(), /Leyendo…/);
  assert.deepEqual(srv.S.leer, [5]);
  assert.equal(await boton.isDisabled(), true, "mientras espera no se vuelve a pedir");
  await revisarDiseno(page, movil, `ficha esperando ${sufijo}`, "[data-vista=detalle-reloj]", { estandar: true });
  await captura(page, `03-ficha-pidiendo-${sufijo}`, true);
  await vista.locator("[data-lectura=lista]").waitFor({ timeout: 30000 });
  assert.ok(srv.S.sondeos >= 2, `volvió a preguntar sola (${srv.S.sondeos})`);
  assert.match(await vista.locator("[data-lectura=lista]").innerText(), /Llegó la lista: 7 personas en el reloj/);
  await page.getByText("Llegó la lista: 7 personas en el reloj", { exact: true }).first().waitFor();
  assert.match(await vista.locator("[data-dato=leidas]").innerText(), /7/);
  assert.equal((await boton.innerText()).trim(), "Volver a leer");
  await captura(page, `04-ficha-llego-${sufijo}`, true);
  const sondeos = srv.S.sondeos;
  await dormir(5000);
  assert.equal(srv.S.sondeos, sondeos, "ya no sondea al terminar");

  // ——— 3. Personas del reloj ———
  await vista.getByRole("link", { name: "Ver personas del reloj" }).click();
  const pv = page.locator("[data-vista=personas-reloj]");
  await pv.locator("[data-resumen-franja]").waitFor({ timeout: 30000 });
  assert.equal(new URL(page.url()).pathname, "/panel/integraciones/relojes/zkteco-5/personas");
  assert.match(await pv.locator("nav[aria-label=Ruta]").innerText(), /Relojes checadores[\s\S]*Acceso Personal[\s\S]*Personas del reloj/);
  const franja = await pv.locator("[data-resumen-franja]").innerText();
  assert.match(franja, /7[\s\S]*en el[\s\S]*reloj[\s\S]*Nuevas\s*4[\s\S]*Ya están en ADAMIA\s*1[\s\S]*Revisar\s*2/);
  const fila = (pin) => pv.locator(movil ? `[data-renglon='${pin}']` : `tr[data-fila='${pin}']`);
  const casilla = (pin) => fila(pin).locator("input[type=checkbox]");
  const tiene = async (pin, partes) => {
    const t = await fila(pin).innerText();
    for (const x of partes) assert.ok(t.includes(x), `renglón ${pin}: falta «${x}» en «${t}»`);
  };
  await tiene("1001", ["MARIA LOPEZ", "Rostro · Huella", "Nueva", "Se crea: Maria Lopez"]);
  await tiene("1004", ["Ya está", "Luis Ángel García · código 1004"]);
  await tiene("1005", ["JOSE ADMIN", "Admin"]);
  await tiene("1006", ["Revisar", "El código 1006 es de Frida Serrano: nombre distinto"]);
  await tiene("1007", ["(sin nombre)", "Revisar", "El reloj no trae nombre: escríbelo al crear"]);
  assert.equal(await casilla("1004").isDisabled(), true, "«Ya está» no se elige");
  assert.equal(await pv.locator("[data-crear]").isDisabled(), true, "sin elegir no se crea");
  assert.equal((await pv.locator("[data-crear]").innerText()).trim(), "Crear empleados");
  await revisarListaEstandar(page, "[data-vista=personas-reloj]", { nombre: `personas del reloj ${sufijo}` });
  await captura(page, `05-personas-del-reloj-${sufijo}`, true);

  // Buscador y filtro.
  await pv.locator("[data-buscar]").fill("garcia");
  await fila("1004").waitFor();
  assert.equal(await pv.locator(movil ? "[data-renglon]" : "tr[data-fila]").count(), 1, "busca también por el empleado, sin acentos");
  await pv.locator("[data-buscar]").fill("");
  await pv.locator("[data-filtro-situacion]").selectOption("revisar");
  await fila("1007").waitFor();
  assert.equal(await pv.locator(movil ? "[data-renglon]" : "tr[data-fila]").count(), 2);
  await captura(page, `06-filtro-revisar-${sufijo}`, true);
  await pv.locator("[data-filtro-situacion]").selectOption("todas");

  // Selección: las 4 nuevas + la que no trae nombre (con nombre escrito) + la del código usado.
  await pv.locator("[data-seleccionar-nuevas]").check();
  assert.match(await pv.locator("[data-barra-tabla]").innerText(), /Seleccionar las 4 nuevas/);
  await casilla("1007").check();
  await casilla("1006").check();
  await fila("1007").locator("[data-nombre-pin='1007']").fill("Pedro Ramírez");
  assert.match(await fila("1007").innerText(), /Revisar/);
  await pv.locator("[data-departamento]").selectOption("Ventas");
  assert.equal((await pv.locator("[data-crear]").innerText()).trim(), "Crear 6 empleados");
  await captura(page, `07-seleccion-${sufijo}`, true);
  await pv.locator("[data-crear]").click();
  const dialogo = page.getByRole("alertdialog");
  await dialogo.waitFor();
  const texto = await dialogo.innerText();
  assert.match(texto, /¿Crear 6 empleados\?/);
  assert.match(texto, /Empresa: Comercializadora Demo[\s\S]*Departamento: Ventas[\s\S]*Horario: sin horario[\s\S]*No se manda correo ni WhatsApp a nadie/);
  assert.match(texto, /1 elegida tiene un código que ya es de otro empleado: se saltará/);
  await dormir(300);
  await captura(page, `08-confirmar-crear-${sufijo}`);
  assert.deepEqual(srv.S.crear, [], "sin confirmar no se crea");
  await dialogo.getByRole("button", { name: "Crear 6 empleados" }).click();
  await pv.locator("[data-resultado-crear]").waitFor({ timeout: 15000 });
  assert.deepEqual(srv.S.crear, [{ pins: ["1001", "1002", "1003", "1005", "1006", "1007"], nombres: { 1007: "Pedro Ramírez" }, departamento: "Ventas" }]);
  assert.match(await pv.locator("[data-resultado-crear]").innerText(), /5 empleados creados\. 1 se saltó \(código ya usado\)\.[\s\S]*Ahora completa su información/);
  await captura(page, `09-creados-${sufijo}`, true);

  // ——— 4. Completar información ———
  await pv.getByRole("button", { name: "Completar información" }).click();
  const pc = page.locator("[data-vista=por-completar]");
  await pc.waitFor({ timeout: 30000 });
  assert.equal(new URL(page.url()).searchParams.get("vista"), "por-completar");
  await pc.locator(movil ? "[data-renglon='101']" : "tr[data-fila='101']").waitFor({ timeout: 15000 });
  assert.ok(srv.S.porCompletar.some((q) => q === "?empresa=7"), "pide los de la empresa 7");
  const filaPc = pc.locator(movil ? "[data-renglon='101']" : "tr[data-fila='101']");
  assert.match(await filaPc.innerText(), /Maria Lopez[\s\S]*1001[\s\S]*Puesto · CURP · NSS · Sueldo · Correo/);
  assert.equal(await filaPc.getByRole("link", { name: "Completar" }).getAttribute("href"), "/panel/empleados/101/editar");
  if (!movil) {
    assert.match(await page.locator("[data-vista-empleados]").inputValue(), /por-completar/);
    assert.match(await page.locator("[data-vista-empleados] option[value=por-completar]").innerText(), /Por completar \(3\)/);
  }
  const descarga = page.waitForEvent("download");
  await pc.locator("[data-descargar-completar]").click();
  assert.equal((await descarga).suggestedFilename(), "empleados_por_completar_adamia.xlsx");
  assert.ok(srv.S.plantillas.some((q) => /id_empresa=7/.test(q) && /por_completar=1/.test(q)), `plantilla de «Actualizar» con por_completar: ${srv.S.plantillas}`);
  await revisarListaEstandar(page, "[data-vista=por-completar]", { nombre: `por completar ${sufijo}` });
  await captura(page, `10-por-completar-${sufijo}`, true);

  assert.deepEqual(errores, [], `errores de la página: ${errores.join(" | ")}`);
  await ctx.close();
}

async function sinMigracion(browser, base, firmar) {
  const srv = servidor({ migracion: false });
  const { ctx, page } = await contexto(browser, { base, ancho: 1440, alto: 900, cookie: firmar("Recruiter", { id_usuario: 1 }), usuario: () => RH, manejar: srv.manejar });
  await page.goto(base + "/panel/integraciones/relojes/zkteco-5", { waitUntil: "domcontentloaded" });
  const boton = page.locator("[data-traer-reloj]");
  await page.locator("[data-traer-reloj=sin_migracion]").waitFor({ timeout: 30000 });
  assert.equal(await boton.isDisabled(), true);
  assert.match(await boton.getAttribute("title"), /todavía no está activa/);
  assert.equal(await page.locator("[data-dato=leidas]").count(), 0, "sin la migración no hay dato de personas leídas");
  await page.locator("[data-seccion=checadas]").waitFor();
  assert.deepEqual(srv.S.leer, []);
  await captura(page, "11-sin-migracion-1440");
  await ctx.close();
}

const { base, firmar, cerrar } = await levantarNext();
let browser;
try {
  browser = await chromium.launch({ args: ["--lang=es-MX"] });
  await recorrido(browser, base, firmar, { ancho: 1440, alto: 900, sufijo: "1440" });
  console.log("✔ escritorio 1440");
  await recorrido(browser, base, firmar, { ancho: 390, alto: 844, sufijo: "390" });
  console.log("✔ teléfono 390");
  await sinMigracion(browser, base, firmar);
  console.log("✔ sin la migración del servidor");
  console.log("Traer personas del reloj: todo bien.");
} finally {
  await browser?.close();
  cerrar();
}
