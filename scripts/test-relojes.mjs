// Relojes checadores de la empresa (01/12/2026): reglas de src/lib/relojes/relojes.mjs y la ruta del panel.
// Uso: node --test scripts/test-relojes.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CAUSAS_SIN_CHECADA, MARCAS, PASOS, PRUEBA, destinoServidor, errorNombre, errorSerie, horaDe, huboChecadaNueva, normalizarSerie, resultadoUltimo,
  unirRelojes, valoresConfiguracion,
} from "../src/lib/relojes/relojes.mjs";
import { areaDeRuta, DUENO, nivelEnRuta } from "../src/lib/permisos/permisos.mjs";

test("número de serie: se guarda en mayúsculas y sin espacios; letras, números y guiones", () => {
  assert.equal(normalizarSerie("  ayk8261700627 "), "AYK8261700627");
  assert.equal(errorSerie(""), "Escribe el número de serie del reloj.");
  assert.match(errorSerie("ab1"), /de 5 a 64/);
  assert.match(errorSerie("AB 12345"), /Solo letras/);
  assert.equal(errorSerie("DS-K1T341AMF2022"), null);
  assert.equal(errorNombre("x".repeat(81)), "Usa un nombre de hasta 80 caracteres.");
  assert.equal(errorNombre(""), null, "el nombre es opcional");
});

test("servidor: sale de NEXT_PUBLIC_RUTA_BACKEND; Hikvision usa /api/hikvision/events y el puerto de la URL", () => {
  assert.deepEqual(destinoServidor("https://adamia.com.mx/api"), { servidor: "adamia.com.mx", protocolo: "HTTPS", puerto: "443", urlEventos: "/api/hikvision/events" });
  assert.deepEqual(destinoServidor("http://3.18.166.181:8080/api/"), { servidor: "3.18.166.181", protocolo: "HTTP", puerto: "8080", urlEventos: "/api/hikvision/events" });
  assert.equal(destinoServidor("no es url").servidor, "adamia.com.mx");
});

test("valores del reloj: ZKTeco no inventa el puerto ADMS; Hikvision pide usuario y contraseña generados", () => {
  const d = destinoServidor("https://adamia.com.mx/api");
  const zk = valoresConfiguracion("zkteco", d);
  assert.equal(zk.find((v) => v.clave === "servidor").valor, "adamia.com.mx");
  const puerto = zk.find((v) => v.clave === "puerto");
  assert.equal(puerto.copiable, false);
  assert.match(puerto.valor, /soporte/);
  assert.equal(zk.find((v) => v.clave === "dominio").valor, "Sí (activado)");
  assert.equal(valoresConfiguracion("zkteco", destinoServidor("http://3.18.166.181:8080/api")).find((v) => v.clave === "dominio").valor, "No (es una dirección IP)");
  const sin = valoresConfiguracion("hikvision", d);
  assert.equal(sin.find((v) => v.clave === "usuario").valor, null);
  const con = valoresConfiguracion("hikvision", d, { username: "hik_3_ab12cd34", password: "0123456789abcdef" });
  assert.deepEqual(con.map((v) => [v.clave, v.valor]), [
    ["protocolo", "HTTPS"], ["servidor", "adamia.com.mx"], ["puerto", "443"], ["url", "/api/hikvision/events"],
    ["usuario", "hik_3_ab12cd34"], ["contrasena", "0123456789abcdef"],
  ]);
});

test("último evento: avisa si nunca llegó o si la última checada no se registró (código no encontrado)", () => {
  assert.equal(resultadoUltimo({ marca: "zkteco", ultimo_evento: null }).texto, "Nunca ha llegado una checada");
  assert.equal(resultadoUltimo({ marca: "zkteco", ultimo_evento: "2026-12-01 10:32:00", ultimo_resultado: "ok" }).tono, "exito");
  assert.equal(resultadoUltimo({ marca: "zkteco", ultimo_evento: "2026-12-01 10:32:00", ultimo_resultado: "empleado_no_encontrado" }).texto, "Código de empleado no encontrado");
  assert.equal(resultadoUltimo({ marca: "zkteco", ultimo_evento: "x", ultimo_resultado: "error" }).tono, "error");
  const hik = (procesado, detalle) => resultadoUltimo({ marca: "hikvision", ultimo_evento: "2026-12-01T16:32:00.000Z", ultimo_procesado: procesado, ultimo_detalle: detalle });
  assert.equal(hik(1, "Entrada registrada (Hikvision)").tono, "exito");
  assert.equal(hik(0, null).texto, "Recibida, en proceso");
  assert.equal(hik(2, "Empleado no encontrado en empresa 7 con NIP 15").texto, "Código de empleado no encontrado");
  assert.equal(hik(2, "enviar_asistencia_automatica desactivado").texto, "Asistencia Automática encendida");
  assert.equal(hik(2, "Duplicado dentro de 60 segundos").tono, "neutro");
});

test("prueba: llega una checada nueva cuando cambia el último evento (o sube el conteo) desde que se abrió el paso", () => {
  assert.equal(huboChecadaNueva({ ultimo_evento: null }, { ultimo_evento: null }), false);
  assert.equal(huboChecadaNueva({ ultimo_evento: null }, { ultimo_evento: "2026-12-01 10:32:00" }), true);
  assert.equal(huboChecadaNueva({ ultimo_evento: "2026-12-01 10:30:00" }, { ultimo_evento: "2026-12-01 10:30:00" }), false);
  assert.equal(huboChecadaNueva({ ultimo_evento: "2026-12-01 10:30:00" }, { ultimo_evento: "2026-12-01 10:32:00" }), true);
  assert.equal(huboChecadaNueva({ ultimo_evento: "a", eventos: 4 }, { ultimo_evento: "a", eventos: 5 }), true, "Hikvision: misma hora, otro evento");
  assert.deepEqual(PRUEBA, { cadaMs: 5000, maximoMs: 180000 });
  assert.equal(horaDe("2026-12-01 10:32:05"), "10:32");
  assert.ok(CAUSAS_SIN_CHECADA.zkteco.length >= 3 && CAUSAS_SIN_CHECADA.hikvision.some((c) => /Notify Surveillance Center/.test(c)));
});

test("lista: las dos marcas en una, ordenadas por nombre, con su clave", () => {
  const lista = unirRelojes(
    [{ id: 1, sn: "ZK1", id_empresa: 7, nombre: "Patio", activo: 1, ultimo_evento: null }],
    [{ id: 1, device_serial: "HIK1", id_empresa: 7, nombre: "Entrada", activo: 0, eventos: "3" }],
  );
  assert.deepEqual(lista.map((r) => [r.clave, r.serie, r.activo, r.eventos]), [["hikvision-1", "HIK1", false, 3], ["zkteco-1", "ZK1", true, null]]);
  assert.equal(MARCAS.zkteco.api, "/checador/dispositivos");
  assert.equal(MARCAS.hikvision.api, "/hikvision/dispositivos");
  assert.deepEqual(PASOS.map((p) => p.clave), ["marca", "datos", "configurar", "personas", "probar"]);
});

test("ruta: Relojes checadores es de Asistencias (RH con permiso); el resto de Integraciones sigue solo del dueño", () => {
  assert.deepEqual(areaDeRuta("/panel/integraciones/relojes/nuevo"), ["asistencias"]);
  assert.equal(nivelEnRuta("/panel/integraciones/relojes", { modulos: { asistencias: "editar" } }), "editar");
  assert.equal(nivelEnRuta("/panel/integraciones/relojes", { modulos: { asistencias: "sin_acceso" } }), "sin_acceso");
  assert.equal(areaDeRuta("/panel/integraciones"), DUENO);
});

test("pantallas: la contraseña de Hikvision no se guarda en el navegador; eliminar y regenerar piden confirmación", () => {
  const fuentes = ["src/components/relojes/RelojesEmpresa.jsx", "src/components/relojes/AsistenteReloj.jsx", "src/components/relojes/Piezas.jsx"]
    .map((f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8")).join("\n");
  assert.doesNotMatch(fuentes, /localStorage|sessionStorage|Cookies\.set|console\.log/);
  assert.match(fuentes, /navigator\.clipboard\.writeText/);
  assert.equal((fuentes.match(/<AlertDialog /g) ?? []).length, 2);
});
