// Verificación en navegador del COBRO DOMICILIADO opcional (19/01/2027, maqueta aprobada «Cobranza», pestaña 4) con el
// backend y Stripe SIMULADOS (nada sale a la red: Stripe.js se sirve falso desde js.stripe.com), a 1440 y 390 px:
//   1. Mi suscripción sin tarjeta: invitación «Activa el pago automático» (se cobra sola el día 1, sin enlaces ni
//      transferencias) con el botón «Activar pago automático».
//   2. Activar: elemento de tarjeta de Stripe, «Guardar tarjeta y activar» apagado hasta marcar la autorización,
//      SetupIntent → confirmCardSetup → /confirmar con autorizo:true y el id del SetupIntent; queda «VISA •••• 4242 ·
//      vence 08/29» y «Listo…».
//   3. «Cambiar tarjeta» con una tarjeta rechazada: se ve el error y NO se llama a /confirmar.
//   4. «Pasar a enlace o transferencia» con confirmación → /desactivar → vuelve la invitación.
//   5. Sin permiso (el servidor responde 403: usuario con acceso, empleado) o sin la migración: la sección no aparece.
//   6. Super Admin › Empresas › Facturas: «Domiciliado · VISA •••• 4242», «Último cargo falló» y «Reintentar cargo».
// En todas: sin errores de la página ni desborde horizontal.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta/capturas PLAYWRIGHT_MODULE_PATH=… node scripts/verify-domiciliacion.mjs
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";

const OUT = process.env.CAPTURAS || null;
if (OUT) mkdirSync(OUT, { recursive: true });
const captura = async (page, nombre, completa = true) => { if (OUT) await page.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: completa }); };

const DUENO = { id_usuario: 2, tipo_usuario: "Recruiter", nombre: "Ana Dueña", empresas: [7], empresas_detalle: [{ id_empresa: 7, nombre: "Logística Norte" }] };
const ADMIN = { id_usuario: 1, tipo_usuario: "Admin", nombre: "Diego León", empresas: [], empresas_detalle: [] };
const TARJETA = { marca: "visa", ultimos4: "4242", vence_mes: 8, vence_anio: 2029, vencida: false, por_vencer: false };
const AUTORIZACION = { version: "2027-01-19", texto: "Autorizo a ADAMIA a cobrar mi mensualidad el día 1 de cada mes a esta tarjeta. Puedo cancelarlo cuando quiera." };

// Stripe.js FALSO: el elemento de tarjeta es un campo simple; 4000 0000 0000 0002 se rechaza como en el modo de prueba.
const STRIPE_JS = `
window.Stripe = function (pk) {
  window.__stripe = { pk: pk, confirmaciones: [] };
  var numero = function () { var i = document.querySelector('[data-tarjeta-simulada]'); return i ? i.value.replace(/\\D/g, '') : ''; };
  return {
    elements: function () {
      return { create: function () {
        var manejadores = {}; var campo = null;
        return {
          mount: function (el) {
            campo = document.createElement('input');
            campo.setAttribute('data-tarjeta-simulada', '');
            campo.setAttribute('aria-label', 'Número de tarjeta');
            campo.placeholder = 'Número de tarjeta   MM/AA   CVC';
            campo.style.cssText = 'width:100%;border:0;outline:0;font:15px sans-serif;color:#0f172a;background:transparent';
            campo.addEventListener('input', function () {
              var v = numero();
              (manejadores.change || []).forEach(function (h) { h({ complete: v.length >= 16, error: undefined }); });
            });
            el.appendChild(campo);
          },
          on: function (evento, h) { (manejadores[evento] = manejadores[evento] || []).push(h); },
          destroy: function () { if (campo) campo.remove(); },
        };
      } };
    },
    confirmCardSetup: function (secreto, datos) {
      var v = numero();
      window.__stripe.confirmaciones.push({ secreto: secreto, tarjeta: !!(datos && datos.payment_method && datos.payment_method.card) });
      if (v.indexOf('4000000000000002') === 0) return Promise.resolve({ error: { message: 'Tu tarjeta fue rechazada.' } });
      return Promise.resolve({ setupIntent: { id: secreto.split('_secret')[0], status: 'succeeded' } });
    },
  };
};`;

function servidor({ migrada = true, sinPermiso = false } = {}) {
  const S = { activo: false, tarjeta: null, setup: 0, confirmar: [], desactivar: 0, reintentos: [], ultimo: null };
  const estado = () => ({ migrada, activo: S.activo, tarjeta: S.activo ? S.tarjeta : null, activado_en: S.activo ? "2027-01-19 10:00:00" : null,
    ultimo_cargo_estado: S.ultimo, ultimo_error: null, autorizacion: AUTORIZACION, publishable_key: "pk_test_simulada" });
  const miSuscripcion = {
    suscripcion: { id: 11, contrato_id: "C-11", empresa: 7, nombre_empresa: "Logística Norte", estado_empresa: "Activo", estado_contrato: "Activo",
      mensualidad_actual: 5400, empleados_activos: 90, empleados_archivados: 0, precio_empleado_activo: 60, precio_empleado_archivado: 15, origen: "Stripe" },
    resumen: { saldo_pendiente: 0, facturas_pendientes: 0, total_pagado: 10800, estatus_financiero: "Al corriente" },
    facturas: [{ id: 55, periodo_inicio: "2026-12-01", periodo_fin: "2026-12-31", concepto: "Factura mensual ADAMIA", estado: "Pagada Stripe", total: 5400, fecha_vencimiento: "2026-12-08" }],
    pagos: [],
  };
  async function manejar({ ruta, metodo, cuerpo, json, url }) {
    if (ruta === "/stripe/mi-suscripcion") return json(miSuscripcion);
    if (ruta === "/stripe/domiciliacion" && metodo === "GET") return sinPermiso ? json({ error: "Solo el dueño de la cuenta puede cambiar la forma de pago." }, 403) : json(estado());
    if (ruta === "/stripe/domiciliacion/setup-intent" && metodo === "POST") { S.setup += 1; return json({ client_secret: `seti_${S.setup}_secret_simulado`, setup_intent_id: `seti_${S.setup}` }); }
    if (ruta === "/stripe/domiciliacion/confirmar" && metodo === "POST") {
      S.confirmar.push(cuerpo);
      if (cuerpo?.autorizo !== true) return json({ error: "Marca la casilla de autorización." }, 400);
      S.activo = true;
      S.tarjeta = TARJETA;
      return json(estado());
    }
    if (ruta === "/stripe/domiciliacion/desactivar" && metodo === "POST") { S.desactivar += 1; S.activo = false; return json(estado()); }
    // Super Admin
    if (ruta === "/stripe/domiciliacion/admin" && metodo === "GET") {
      assert.equal(url.searchParams.get("empresa_id"), "7");
      return json({ migrada: true, domiciliados: [{ empresa_id: 7, nombre_empresa: "Logística Norte", activo: true, tarjeta: TARJETA,
        ultimo_cargo: { estado: S.reintentos.length ? "ok" : "fallo", error: "insufficient_funds" },
        cargos_fallidos: S.reintentos.length ? [] : [{ stripe_invoice_id: "in_77", factura_id: 77, numero_factura: "ADM-0077", total: 5400, intentos: ["dia3"] }] }] });
    }
    if (ruta === "/stripe/domiciliacion/admin/facturas/77/reintentar" && metodo === "POST") { S.reintentos.push(77); return json({ ok: true, pagada: true, estado: "paid", intento: "admin-2" }); }
    if (ruta === "/empresas" && metodo === "GET") return json({ data: [{ id_empresa: 7, nombre_empresa: "Logística Norte", estado: "Activo", giro: "Logística", createdAt: "2026-01-10" }], total: 1, page: 1, limit: 100 });
    if (ruta === "/empresas/7/facturas") return json({ data: [{ id: 77, numero_factura: "ADM-0077", periodo_inicio: "2027-01-01", periodo_fin: "2027-01-31", total: 5400, estado: "Pendiente", fecha_vencimiento: "2027-01-08", concepto: "Factura mensual ADAMIA" }] });
    if (ruta === "/empresas/7/suscripcion") return json({ data: { contratacion_id: 11, contrato_id: "C-11", mensualidad_actual: 5400 } });
    return undefined;
  }
  return { S, manejar };
}

async function sinDesborde(page, donde) {
  const r = await page.evaluate(() => ({ ancho: document.documentElement.scrollWidth, ventana: window.innerWidth }));
  assert.ok(r.ancho <= r.ventana + 1, `${donde}: desborde horizontal (${r.ancho} > ${r.ventana})`);
}

async function abrir(browser, base, firmar, { ancho, alto, usuario, srv }) {
  const { ctx, page } = await contexto(browser, { base, ancho, alto, cookie: firmar(usuario.tipo_usuario, { id_usuario: usuario.id_usuario }), usuario: () => usuario, manejar: srv.manejar });
  // Registrada después del arnés: tiene prioridad sobre su «abort» de orígenes externos.
  await ctx.route("https://js.stripe.com/**", (route) => route.fulfill({ status: 200, contentType: "application/javascript", body: STRIPE_JS }));
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  return { ctx, page, errores };
}

async function recorrido(browser, base, firmar, { ancho, alto, sufijo }) {
  const srv = servidor();
  const { ctx, page, errores } = await abrir(browser, base, firmar, { ancho, alto, usuario: DUENO, srv });
  const seccion = page.locator("[data-forma-pago]");

  // 1. Invitación sin tarjeta.
  await page.goto(base + "/panel/mi-suscripcion", { waitUntil: "domcontentloaded" });
  // (16/12/2026) Desde 62238481 (12/12/2026) Mi suscripción tiene 3 pestañas y «Forma de pago» vive en la tercera
  // (montada pero oculta al entrar). El dueño llega a ella con el aviso «Ver forma de pago →» de «Estado de cuenta»:
  // la prueba sigue ese camino real y comprueba que la invitación queda VISIBLE (no solo en el DOM).
  const irAPago = page.locator("[data-invitacion-domiciliado]");
  await irAPago.waitFor({ timeout: 30000 });
  assert.equal(await page.getByRole("tab", { name: "Estado de cuenta" }).getAttribute("aria-selected"), "true", "al entrar abre «Estado de cuenta»");
  await irAPago.click();
  assert.equal(await page.getByRole("tab", { name: "Forma de pago" }).getAttribute("aria-selected"), "true", "«Ver forma de pago →» cambia de pestaña");
  const invitacion = page.locator("[data-invitacion-domiciliar]");
  await invitacion.waitFor({ timeout: 30000 });
  assert.equal(await seccion.getAttribute("data-estado"), "sin_tarjeta");
  const textoInv = await invitacion.innerText();
  assert.match(textoInv, /Activa el pago automático/);
  assert.match(textoInv, /Tu mensualidad se cobra sola el día 1, sin enlaces ni transferencias/);
  const activar = page.locator("[data-activar-pago]");
  assert.equal((await activar.innerText()).trim(), "Activar pago automático");
  await sinDesborde(page, `invitación ${sufijo}`);
  await invitacion.scrollIntoViewIfNeeded();
  await captura(page, `01-invitacion-${sufijo}`);

  // 2. Activar con autorización obligatoria.
  await activar.click();
  const form = page.locator("[data-formulario-tarjeta]");
  await page.locator("[data-tarjeta-simulada]").waitFor({ timeout: 15000 });
  assert.equal(await page.evaluate(() => window.__stripe.pk), "pk_test_simulada");
  const guardar = page.locator("[data-guardar-tarjeta]");
  await page.locator("[data-tarjeta-simulada]").fill("4242 4242 4242 4242  08/29  123");
  assert.equal(await guardar.isDisabled(), true, "sin la autorización no se puede guardar");
  assert.match(await form.innerText(), /Autorizo a ADAMIA a cobrar mi mensualidad el día 1/);
  await page.locator("[data-autorizo]").check();
  assert.equal(await guardar.isDisabled(), false);
  await sinDesborde(page, `formulario ${sufijo}`);
  await captura(page, `02-formulario-tarjeta-${sufijo}`);
  await guardar.click();
  await page.locator("[data-forma-pago][data-estado=activo]").waitFor({ timeout: 15000 });
  assert.equal(srv.S.setup, 1);
  assert.deepEqual(srv.S.confirmar, [{ setup_intent_id: "seti_1", autorizo: true, version: "2027-01-19" }]);
  assert.deepEqual(await page.evaluate(() => window.__stripe.confirmaciones), [{ secreto: "seti_1_secret_simulado", tarjeta: true }]);
  assert.match(await page.locator("[data-aviso-forma-pago]").innerText(), /se cobrará sola el día 1 a VISA •••• 4242/);
  assert.match(await page.locator("[data-tarjeta-guardada]").innerText(), /VISA\s*•••• 4242\s*· vence 08\/29/);
  assert.equal(await page.locator("[data-opcion=automatico]").getAttribute("data-activa"), "1");
  await sinDesborde(page, `activo ${sufijo}`);
  await seccion.scrollIntoViewIfNeeded();
  await captura(page, `03-domiciliado-${sufijo}`);

  // 3. Cambiar tarjeta: rechazada → error y sin /confirmar.
  await page.locator("[data-cambiar-tarjeta]").click();
  await page.locator("[data-tarjeta-simulada]").waitFor();
  assert.match(await form.innerText(), /Cambiar tarjeta/);
  await page.locator("[data-tarjeta-simulada]").fill("4000 0000 0000 0002  12/30  123");
  await page.locator("[data-autorizo]").check();
  await page.locator("[data-guardar-tarjeta]").click();
  await page.locator("[data-error-tarjeta]").waitFor();
  assert.match(await page.locator("[data-error-tarjeta]").innerText(), /Tu tarjeta fue rechazada/);
  assert.equal(srv.S.confirmar.length, 1, "una tarjeta rechazada no se confirma");
  await sinDesborde(page, `rechazada ${sufijo}`);
  await captura(page, `04-tarjeta-rechazada-${sufijo}`);
  await page.locator("[data-cancelar-tarjeta]").click();
  await form.waitFor({ state: "detached" });

  // 4. Pasar a enlace o transferencia (con confirmación).
  await page.locator("[data-opcion=enlace] input[type=radio]").check();
  await page.locator("[data-confirmar-enlace]").waitFor();
  assert.equal(srv.S.desactivar, 0, "no se desactiva sin confirmar");
  await captura(page, `05-confirmar-enlace-${sufijo}`);
  await page.locator("[data-pasar-enlace]").click();
  await page.locator("[data-invitacion-domiciliar]").waitFor({ timeout: 15000 });
  assert.equal(srv.S.desactivar, 1);
  assert.match(await page.locator("[data-aviso-forma-pago]").innerText(), /factura con enlace de pago o para transferencia/);
  await sinDesborde(page, `enlace ${sufijo}`);
  await captura(page, `06-de-vuelta-a-enlace-${sufijo}`);

  assert.deepEqual(errores, [], `errores de la página: ${errores.join(" | ")}`);
  await ctx.close();
}

async function oculto(browser, base, firmar, { usuario, srv, nombre }) {
  const { ctx, page, errores } = await abrir(browser, base, firmar, { ancho: 1440, alto: 900, usuario, srv });
  await page.goto(base + "/panel/mi-suscripcion", { waitUntil: "domcontentloaded" });
  await page.locator("[data-vista=mi-suscripcion]").waitFor({ timeout: 30000 });
  await dormir(800);
  assert.equal(await page.locator("[data-forma-pago]").count(), 0, `${nombre}: sin «Forma de pago»`);
  assert.deepEqual(errores, []);
  await ctx.close();
}

async function admin(browser, base, firmar, { ancho, alto, sufijo }) {
  const srv = servidor();
  const { ctx, page, errores } = await abrir(browser, base, firmar, { ancho, alto, usuario: ADMIN, srv });
  await page.goto(base + "/dashboard/empresas", { waitUntil: "domcontentloaded" });
  await page.getByText("Logística Norte").first().click({ timeout: 30000 });
  await page.getByRole("tab", { name: /Facturas/ }).click();
  const etiqueta = page.locator("[data-domiciliado-etiqueta]");
  await etiqueta.waitFor({ timeout: 15000 });
  assert.match(await page.locator("[data-domiciliado]").innerText(), /Domiciliado · VISA •••• 4242/);
  assert.match(await etiqueta.innerText(), /Último cargo falló/);
  await captura(page, `07-admin-facturas-domiciliado-${sufijo}`);
  await page.locator("[data-reintentar-cargo='77']").click();
  await etiqueta.getByText("Cargo aprobado.").waitFor();
  assert.deepEqual(srv.S.reintentos, [77]);
  await sinDesborde(page, `admin ${sufijo}`);
  assert.deepEqual(errores, [], `errores de la página: ${errores.join(" | ")}`);
  await ctx.close();
}

const { base, firmar, cerrar } = await levantarNext();
let browser;
try {
  browser = await chromium.launch({ args: ["--lang=es-MX"] });
  await recorrido(browser, base, firmar, { ancho: 1440, alto: 900, sufijo: "1440" });
  console.log("✔ Mi suscripción 1440");
  await recorrido(browser, base, firmar, { ancho: 390, alto: 844, sufijo: "390" });
  console.log("✔ Mi suscripción 390");
  await oculto(browser, base, firmar, { usuario: DUENO, srv: servidor({ sinPermiso: true }), nombre: "sin permiso (403)" });
  await oculto(browser, base, firmar, { usuario: DUENO, srv: servidor({ migrada: false }), nombre: "sin migración" });
  console.log("✔ oculto sin permiso y sin migración");
  await admin(browser, base, firmar, { ancho: 1440, alto: 900, sufijo: "1440" });
  await admin(browser, base, firmar, { ancho: 390, alto: 844, sufijo: "390" });
  console.log("✔ Super Admin › Facturas 1440 y 390");
  console.log("Cobro domiciliado: todo bien.");
} finally {
  await browser?.close();
  cerrar();
}
