// Super Admin ordenado (14/01/2027): reglas puras del autenticador en el login (src/lib/autenticador/modelo.mjs) y el menú
// del Super Admin en 7 grupos con rutas que existen. Uso: node --test scripts/test-autenticador.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import * as A from "../src/lib/autenticador/modelo.mjs";
import { esSesionCerrada } from "../src/lib/passkeys/modelo.mjs";

test("respuesta del login: solo pide el autenticador con requiere_autenticador y reto", () => {
  assert.equal(A.pideAutenticador({ requiere_autenticador: true, configurar: true, reto: "a.b.c" }), true);
  assert.equal(A.pideAutenticador({ token: "x", tipo_usuario: "Recruiter" }), false, "RH entra como siempre");
  assert.equal(A.pideAutenticador({ requiere_autenticador: true }), false);
  assert.equal(A.pideAutenticador(null), false);
});

test("formato de los códigos", () => {
  assert.equal(A.soloDigitos("12 34-56789"), "123456");
  assert.equal(A.formatoRespaldo("7kq2mx9p"), "7KQ2-MX9P");
  assert.equal(A.formatoRespaldo("7kq"), "7KQ");
  assert.equal(A.formatoRespaldo("7KQ2-MX9P-ZZ"), "7KQ2-MX9P");
  assert.equal(A.respaldoCompleto("7kq2 mx9p"), true);
  assert.equal(A.respaldoCompleto("7kq2"), false);
});

test("errores del servidor: intentos restantes, bloqueo y reto vencido", () => {
  const e = (status, data) => ({ response: { status, data } });
  assert.deepEqual(A.leerFalla(e(400, { code: "CODIGO_INCORRECTO", error: "El código no coincide. Te quedan 4 intentos; después se bloquea 15 minutos.", intentos_restantes: 4 })),
    { tipo: "codigo", texto: "El código no coincide. Te quedan 4 intentos; después se bloquea 15 minutos.", intentosRestantes: 4, minutos: null });
  const b = A.leerFalla(e(429, { code: "AUTENTICADOR_BLOQUEADO", segundos_restantes: 900 }));
  assert.equal(b.tipo, "bloqueado");
  assert.equal(b.minutos, 15);
  assert.match(b.texto, /15 minutos/);
  assert.match(A.leerFalla(e(429, { code: "AUTENTICADOR_BLOQUEADO", segundos_restantes: 30 })).texto, /1 minuto\./);
  assert.equal(A.leerFalla(e(401, { code: "RETO_INVALIDO" })).tipo, "reto");
  assert.equal(A.leerFalla(e(400, { code: "RESPALDO_INCORRECTO", error: "x", intentos_restantes: 2 })).intentosRestantes, 2);
  assert.equal(A.leerFalla({}).tipo, "otro");
  assert.equal(A.leerFalla(e(500, { error: "Falló" })).texto, "Falló");
});

test("archivo .txt de los códigos de respaldo", () => {
  const fecha = new Date("2027-01-14T18:00:00Z");
  const t = A.textoCodigos(["7KQ2-MX9P", "R4TD-8WZL"], { cuenta: "diego@adamia.com.mx", fecha });
  assert.match(t, /^ADAMIA · Códigos de respaldo del autenticador\nCuenta: diego@adamia\.com\.mx\nGenerados el 14\/01\/2027\n/);
  assert.match(t, / 1\. 7KQ2-MX9P\n 2\. R4TD-8WZL\n$/);
  assert.equal(A.nombreArchivoCodigos(fecha), "adamia-codigos-respaldo-2027-01-14.txt");
  assert.equal(A.fechaCorta("2026-12-05 09:30:00"), "05/12/2026");
  assert.equal(A.fechaCorta(null), "");
});

test("sesión de Super Admin de antes del autenticador: vuelve al login (como una sesión cerrada)", () => {
  assert.equal(esSesionCerrada(401, { code: "AUTENTICADOR_REQUERIDO" }), true);
  assert.equal(esSesionCerrada(400, { code: "CODIGO_INCORRECTO" }), false, "un código malo no saca a nadie");
});

test("menú del Super Admin: 7 grupos en orden, rutas que existen y las mismas de antes", () => {
  const fuente = readFileSync(new URL("../src/components/Sidebar/menuSuperAdmin.js", import.meta.url), "utf8");
  const grupos = [...fuente.matchAll(/group: "([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(grupos, ["Resumen", "Clientes", "Ventas", "Cobranza", "Marketing", "WhatsApp", "Sistema"]);
  const rutas = [...fuente.matchAll(/itemAdmin\("([^"]+)", "([^"]+)"/g)].map((m) => [m[1], m[2]]);
  assert.equal(rutas.length, 25); // (09/12/2026) Redes sociales salió del menú (lo lleva el Gestor de RS AI); (18/01/2027) entra Cobranza › Por cobrar; (15/12/2026) entra Ventas › Correos y reuniones
  for (const [, url] of rutas) {
    const pagina = new URL(`../src/app${url}/page.jsx`, import.meta.url);
    assert.ok(existsSync(pagina), `${url} existe`);
  }
  // Las 18 entradas que tenía el menú plano siguen ahí (mismas rutas).
  const antes = ["empresas", "usuarios", "checadores", "facturacion", "precios", "cupones", "popups", "blog", "mensajes-sistema", "cotizaciones",
    "cuentas-bancarias", "whatsapp", "plantillas-whatsapp", "creditos-ia", "timbres", "modulos", "prospectos", "partners"];
  for (const r of antes) assert.ok(rutas.some(([, u]) => u === `/dashboard/${r}`), r);
  for (const r of ["newsletter", "tablas-fiscales", "seguridad", "cuenta"]) assert.ok(rutas.some(([, u]) => u === `/dashboard/${r}`), r);
  // La paleta (Ctrl+K) usa las mismas secciones.
  const paleta = readFileSync(new URL("../src/components/CommandPalette.jsx", import.meta.url), "utf8");
  const secciones = new Set([...paleta.matchAll(/rol: "Admin", section: "([^"]+)"/g)].map((m) => m[1]));
  assert.deepEqual([...secciones].sort(), [...grupos].sort());
});
