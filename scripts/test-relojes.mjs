// Relojes checadores de la empresa (01/12/2026): reglas de src/lib/relojes/relojes.mjs y la ruta del panel.
// Uso: node --test scripts/test-relojes.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  CAUSAS_SIN_CHECADA, CONFIRMAR_SINCRONIZAR, ESTADO_EN_RELOJ, FILTROS_PERSONAS, MARCAS, PASOS, PRUEBA, REFRESCO_DETALLE_MS, destinoServidor,
  estadoConexion, estadoEnReloj, filtrarPersonas, leerClave, resultadoEvento, resumenSincronizacion, errorNombre, errorSerie, horaDe, huboChecadaNueva, normalizarSerie, resultadoUltimo,
  unirRelojes, valoresConfiguracion, MODOS_HORA, datoHoraReloj, avisoHoraReloj,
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

test("pantallas: la contraseña de Hikvision no se guarda en el navegador; eliminar, regenerar y enviar empleados piden confirmación", () => {
  const fuentes = ["src/components/relojes/RelojesEmpresa.jsx", "src/components/relojes/AsistenteReloj.jsx", "src/components/relojes/Piezas.jsx", "src/components/relojes/DetalleReloj.jsx"]
    .map((f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8")).join("\n");
  assert.doesNotMatch(fuentes, /localStorage|sessionStorage|Cookies\.set|console\.log/);
  assert.match(fuentes, /navigator\.clipboard\.writeText/);
  assert.equal((fuentes.match(/<AlertDialog /g) ?? []).length, 3);
  assert.match(fuentes, /sincronizar-empresa\/\$\{id\}/);
});

// ─── Detalle del reloj (02/12/2026) ───
test("detalle: la clave trae la marca; el estado sale del último evento (< 24 h recibiendo)", () => {
  assert.deepEqual(leerClave("zkteco-5"), { marca: "zkteco", id: 5 });
  assert.deepEqual(leerClave("hikvision-12"), { marca: "hikvision", id: 12 });
  assert.equal(leerClave("nuevo"), null);
  assert.equal(leerClave("otra-3"), null);
  const ahora = new Date(2026, 11, 2, 10, 0, 0);
  assert.equal(estadoConexion(null, ahora).clave, "nunca");
  assert.equal(estadoConexion(null, ahora).texto, "Nunca ha mandado");
  assert.equal(estadoConexion("2026-12-02 08:01:00", ahora).texto, "Recibiendo checadas");
  assert.equal(estadoConexion("2026-12-01 10:30:00", ahora).clave, "recibiendo");
  assert.equal(estadoConexion("2026-12-01 09:59:00", ahora).texto, "Sin checadas recientes");
  assert.equal(REFRESCO_DETALLE_MS, 15000);
});

test("detalle: resultado de cada checada recibida, igual que el último evento", () => {
  assert.equal(resultadoEvento({ hora: "2026-12-02 08:01:00", resultado: "ok", detalle: "Entrada registrada (ZKTeco)" }, "zkteco").texto, "Registrada");
  assert.equal(resultadoEvento({ hora: "x", resultado: "ok", detalle: "Checada repetida ignorada: 30 s (ZKTeco)" }, "zkteco").texto, "Checada repetida (se ignoró)");
  assert.equal(resultadoEvento({ hora: "x", resultado: "empleado_no_encontrado" }, "zkteco").texto, "Código de empleado no encontrado");
  assert.equal(resultadoEvento({ hora: null, resultado: "error" }, "zkteco").tono, "error", "sin hora no dice «nunca llegó»");
  assert.equal(resultadoEvento({ hora: "x", procesado: 1 }, "hikvision").texto, "Registrada");
  assert.equal(resultadoEvento({ hora: "x", procesado: 0 }, "hikvision").texto, "Recibida, en proceso");
  assert.equal(resultadoEvento({ hora: "x", procesado: 2, detalle: "Empleado no encontrado en empresa 7 con NIP 9" }, "hikvision").tono, "error");
});

test("detalle: personas — estado en el reloj, filtros y resultado de enviar empleados", () => {
  assert.equal(estadoEnReloj("enviado").texto, "Enviado ✓");
  assert.equal(estadoEnReloj("pendiente").texto, "Pendiente");
  assert.equal(estadoEnReloj("error").tono, "error");
  assert.equal(estadoEnReloj("no_enviado").texto, "No enviado");
  assert.equal(estadoEnReloj("otra cosa").texto, "No enviado");
  assert.match(ESTADO_EN_RELOJ.no_aplica.ayuda, /no puede leer/);
  assert.deepEqual(FILTROS_PERSONAS.map((f) => f.texto), ["Todas", "Nunca han checado aquí", "Con error"]);
  const lista = [
    { id_empleado: 1, estado_reloj: "enviado", ultima_checada: "2026-12-02 08:00:00" },
    { id_empleado: 2, estado_reloj: "error", ultima_checada: null },
    { id_empleado: 3, estado_reloj: "no_enviado", ultima_checada: null },
  ];
  assert.deepEqual(filtrarPersonas(lista, "todas").map((p) => p.id_empleado), [1, 2, 3]);
  assert.deepEqual(filtrarPersonas(lista, "sin_checar").map((p) => p.id_empleado), [2, 3]);
  assert.deepEqual(filtrarPersonas(lista, "con_error").map((p) => p.id_empleado), [2]);
  assert.equal(resumenSincronizacion({ checadores: 0 }), "La empresa no tiene relojes ZKTeco activos.");
  assert.equal(resumenSincronizacion({ checadores: 2, empleadosConComandos: 12, comandosOmitidos: 3, empleadosSinNip: 1, asistenciaAutomatica: 0, errores: [] }),
    "12 personas enviadas a 2 relojes. 3 ya estaban en camino. 1 sin código de empleado (no se mandan).");
  assert.match(CONFIRMAR_SINCRONIZAR, /TODOS los relojes ZKTeco activos[\s\S]*código de empleado[\s\S]*Asistencia Automática[\s\S]*1 a 2 minutos[\s\S]*rostro y la huella no se envían/);
});

test("detalle: ruta de la empresa es de Asistencias como la lista", () => {
  assert.deepEqual(areaDeRuta("/panel/integraciones/relojes/zkteco-5"), ["asistencias"]);
});

// (10/12/2026) «Hora del reloj» (ZKTeco).
test("hora del reloj: dato de la franja", () => {
  assert.deepEqual(datoHoraReloj({ modo: "LOCAL", zona: "America/Hermosillo", zona_nombre: "Sonora", estado: "correcta" }),
    { valor: "Local · Sonora", ayuda: "Cuadra con las checadas que llegan." });
  assert.equal(datoHoraReloj({ modo: "UTC8", estado: "sin_checadas" }).valor, "China (UTC+8)");
  assert.equal(datoHoraReloj({ modo: "UTC8", estado: "sin_checadas" }).ayuda, "Se detecta con la primera checada.");
  assert.equal(datoHoraReloj(null), null);
  assert.deepEqual(Object.keys(MODOS_HORA), ["LOCAL", "UTC8"]);
});

test("hora del reloj: avisos", () => {
  assert.equal(avisoHoraReloj({ estado: "correcta" }), null);
  assert.equal(avisoHoraReloj({ estado: "sin_checadas" }), null);
  const distinto = avisoHoraReloj({ modo: "UTC8", estado: "modo_distinto", modo_sugerido: "LOCAL", hora_reloj: "2026-12-10 15:54:00", hora_real: "2026-12-10 15:54:00", zona_nombre: "CDMX" });
  assert.equal(distinto.modo_sugerido, "LOCAL");
  assert.match(distinto.texto, /hora del lugar \(15:54\).*«China \(UTC\+8\)».*Cámbialo a «Local»/);
  const otra = avisoHoraReloj({ modo: "LOCAL", estado: "otra_zona", zona_nombre: "CDMX", zona_parecida_nombre: "Baja California", hora_reloj: "2026-12-10 13:54:00", hora_real: "2026-12-10 15:54:00" });
  assert.match(otra.texto, /hora de Baja California \(13:54\).*empresa está en CDMX \(15:54\).*Mi cuenta › Empresa/);
  const rara = avisoHoraReloj({ modo: "LOCAL", estado: "rara", zona_nombre: "Sonora", hora_reloj: "2026-12-10 10:12:00", hora_real: "2026-12-10 14:54:00" });
  assert.equal(rara.tono, "error");
  assert.match(rara.texto, /marca 10:12 y en Sonora son 14:54.*Menú › Sistema › Fecha y hora/);
});
