// Verificación en navegador de Contratos (27/11/2026) con el backend SIMULADO y datos de demostración. 1440, 390 y 360:
//   1. Lista → acciones por fila del estándar (docs/estandar-fichas.md: Ver, Editar y Eliminar de 32 px a la vista;
//      Cambiar estatus y Renovar en «⋯»; columna fija a la derecha) y la fila abre la ficha (/panel/contratos/[id]);
//      ?id= redirige a la ficha.
//   2. Ficha (01/12/2026, estándar de fichas): EncabezadoFicha (título en Outfit, estado calculado, a la vista Terminar
//      y Editar de 36 px, lo demás en «⋯»), FranjaDatos, avisos (vencido → «Renovar contrato») y pestañas Contrato ·
//      Documento · Firmas · Convenios de sueldo · Historial; etiquetas y valores de 13 px.
//   3. Firmar como empresa → «Mandar a firmar» genera el PDF en el navegador y pide el enlace al flujo de firma digital
//      (tipo CONTRATO) → la tarjeta de la persona pasa a «enviado».
//   4. Cambiar sueldo con convenio: el servidor recibe el sueldo, la fecha y el motivo; la tarjeta y el historial cambian.
//   5. «Revisar sueldos»: la diferencia ficha ≠ contrato y su solución; la «periodicidad por confirmar» (hoy / como dice
//      y la decisión); la nómina muestra el aviso (con los dos motivos) y no deja autorizar.
//   2b. Editar en página EN UNA SOLA HOJA (28/11/2026): solo manda lo que cambió; sueldo de solo lectura; aviso al
//       salir con cambios; índice con ✓; grilla según el ancho de la tarjeta; resumen con el sueldo del servidor y «Ver
//       documento». Puesto, departamento y lugar se eligen del CATÁLOGO con buscador (filtra sin acentos); un valor viejo
//       que no está en el catálogo («Ventas») se ve y se conserva; «+ Crear» da de alta un puesto en ventana chica y lo
//       deja elegido.
//   2c. Ventanas: no se cierran con clic o toque afuera; sí con Esc y la X. «Más acciones» (menú) sí.
//   2d. Alta en página: Guardar con faltantes marca TODOS los campos, avisa arriba con un enlace por sección, el índice
//       lleva «Falta N», la pantalla baja a la primera sección con errores y el foco va a su campo (sin quitárselo a
//       quien ya escribe en otro: regresión INC-012); duplicar copia condiciones y encadena la renovación.
//   6. Editor de plantillas (categoría Contrato): «Se usa para», «Datos que se llenan solos» insertan {{contrato.*}} y la
//      vista previa con un empleado la llena el servidor.
//   En la lista y la ficha: las medidas del estándar (revisarFicha). En el formulario y las ventanas: letra ≥ 16 px (≥ 17 px en celular, salvo pastillas `data-chico`; en escritorio las etiquetas de
//   campo y los botones, 15), títulos en 700, botones ≥ 38 px en escritorio y ≥ 48 en celular (mockup v3,
//   scripts/lib/reglasDiseno.mjs), sin desborde horizontal y sin fondos degradados.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=/opt/node22/lib/node_modules/playwright node scripts/verify-contratos.mjs
import assert from "node:assert/strict";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";
import { minimos } from "./lib/reglasDiseno.mjs";
import { createRequire } from "node:module";
// (28/11/2026) El backend simulado calcula las vacaciones de ley y el salario mínimo con la COPIA verificada del motor del
// servidor (scripts/lib/calculos-lft-servidor.cjs). Antes respondía SIEMPRE «14 días, año 2» para cualquier persona: por
// eso las capturas decían «año 2» para alguien que entró en abril de 2026.
const L = createRequire(import.meta.url)(new URL("./lib/calculos-lft-servidor.cjs", import.meta.url).pathname);

const OUT = process.env.CAPTURAS || null;
const captura = async (page, nombre, completa = false) => { if (OUT) await page.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: completa }); };
const ZONA = "America/Mexico_City";
const EMPRESA = [{ id_empresa: 7, nombre: "Comercializadora Demo", zona_horaria: ZONA }];
const RH = { id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Laura", apellido_paterno: "Ríos", correo: "laura.rios@demo.mx", id_empresa: 7, empresas: [7], empresas_detalle: EMPRESA, zona_horaria: ZONA };
const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date());
const enDias = (n) => { const d = new Date(`${hoy}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

const DOCUMENTO = `<h1 style="text-align:center">CONTRATO INDIVIDUAL DE TRABAJO POR TIEMPO INDETERMINADO</h1>
<p>Que celebran, por una parte, <strong>Comercializadora Demo, S.A. de C.V.</strong>, representada por Laura Ríos Méndez, y por la otra <strong>Ana Torres Ruiz</strong>, al tenor de las siguientes cláusulas:</p>
<p><strong>PRIMERA. Puesto y servicios.</strong> La persona trabajadora prestará sus servicios como <strong>Cajera</strong> en <strong>Sucursal Centro</strong> (arts. 20 y 25 de la Ley).</p>
<p><strong>SEXTA. Salario.</strong> La empresa pagará un salario de <strong>$5,250.00 (CINCO MIL DOSCIENTOS CINCUENTA PESOS 00/100 M.N.)</strong> por cada periodo de pago quincenal.</p>
<table style="width:100%"><tr><td>Laura Ríos Méndez<br/>Por LA EMPRESA</td><td>Ana Torres Ruiz<br/>LA PERSONA TRABAJADORA</td></tr></table>`;

function estadoInicial() {
  return {
    contrato: {
      id: 142, id_contrato: 142, folio: "CT-2026-0142", folio_contrato: "CT-2026-0142", id_empresa: 7, id_empleado: 15, nombre_empleado: "Ana Torres Ruiz", empresa: "Comercializadora Demo",
      puesto: "Cajera", departamento: "Ventas", sucursal: "Sucursal Centro", lugar_trabajo: "Sucursal Centro", tipo_contrato: "indefinido", estatus: "activo",
      fecha_inicio: "2025-01-10", fecha_fin: null, salario_base: 5250, periodicidad_pago: "Quincenal", tipo_jornada: "Diurna", horas_semanales: 48,
      horario: "Entrada: 08:00 | Salida: 16:00 | Comida: 12:00 - 12:30", horario_texto: "de 08:00 a 16:00 horas, con descanso para tomar alimentos de 12:00 a 12:30 horas",
      descanso: "domingo", modalidad_trabajo: "Presencial", jefe_inmediato_id: null, moneda: "MXN", dias_vacaciones: 12, aguinaldo_dias: 15, prima_vacacional: 25, prestaciones_superiores: "Vales de despensa, Uniforme",
      notas: null, congelado: false, tiene_pdf: false, fecha_ingreso: "2024-03-01",
    },
    firma: { empleado: { firmado: false, fecha: null }, empresa: { firmado: false, fecha: null, nombre: null }, solicitud: null },
    eventos: [{ id: 1, tipo: "creado", titulo: "Contrato creado · renovación de CT-2024-0098", fecha: "2025-01-10 09:00", nombre_usuario: "Laura Ríos" }],
    convenios: [],
    diferencias: [{ id_empleado: 17, nombre: "Carla Paz Medina", id_contrato: 77, folio: "CT-2025-0077", sueldo_ficha: 6000, periodo_ficha: "Quincenal", salario_contrato: 13000, periodicidad_contrato: "Mensual", contrato_en_periodo_ficha: 6500, diferencia: 500 }],
    // (27/11/2026, opción C) Un contrato con «quincenal» en minúsculas: hoy se paga como mensual.
    periodicidades: [{ motivo: "periodicidad_por_confirmar", id_empleado: 18, nombre: "Dora Gil Mora", id_contrato: 7, folio: "CT-2026-0007", salario_contrato: 5000,
      periodicidad_guardada: "quincenal", periodicidad_como_dice: "Quincenal", hoy: { periodicidad: "Quincenal", mensual: 5000, monto: 2500 },
      como_dice: { periodicidad: "Quincenal", mensual: 10000, monto: 5000 } }],
    pedidos: { periodicidad: [], convenio: [], solicitud: 0, preparar: 0, resolver: [], vistaPrevia: [], editar: [], crear: [], altaPuesto: [] },
    // Catálogos de la empresa 7. «Ventas» (el departamento del contrato) NO está: es un valor viejo que debe conservarse.
    puestos: ["Cajera", "Almacenista", "Jefa de Almacén"], departamentos: ["Almacén", "Administración"], sucursales: ["Sucursal Centro", "Sucursal Norte"],
  };
}
// Ficha de cada persona (GET /checador/empleados/:id): horario semanal (horarios_empleado) y turno vigente.
const SEMANA = (entrada, salida, comida, regreso) => ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"].map((dia) => ({ dia, entrada, salida_comida: comida, regreso_comida: regreso, salida }));
const FICHAS = {
  15: { id_empleado: 15, fecha_ingreso: "2024-03-01", turno: { id_turno: 3, turno_nombre: "Matutino" }, horarios: SEMANA("09:00:00", "18:00:00", "14:00:00", "15:00:00") },
  16: { id_empleado: 16, fecha_ingreso: "2026-04-15", turno: null, horarios: SEMANA("08:00:00", "17:00:00", "13:00:00", "14:00:00") },
};
// Un contrato VENCIDO con todo lo que pide atención (capturas del detalle): prueba que terminó el 30/04/2026, sin firmar,
// $1,000 al mes (menos del mínimo) y 6 días de vacaciones (la ley pide 12).
const VENCIDO = () => ({
  contrato: {
    id: 143, id_contrato: 143, folio: "CT-2026-0005", folio_contrato: "CT-2026-0005", id_empresa: 7, id_empleado: 16, nombre_empleado: "Persona Uno Demo", empresa: "Comercializadora Demo",
    puesto: "Desarrollador", departamento: "Sistemas", sucursal: "Sucursal Centro", lugar_trabajo: "Sucursal Centro", tipo_contrato: "prueba", estatus: "activo",
    fecha_inicio: "2026-04-01", fecha_fin: "2026-04-30", salario_base: 1000, periodicidad_pago: "Mensual", tipo_jornada: "Diurna", horas_semanales: 40,
    horario: "Entrada: 09:00 | Salida: 18:00 | Comida: 14:00 - 15:00", descanso: "sábado y domingo", modalidad_trabajo: "Presencial", jefe_inmediato_id: null, nombre_jefe: "",
    moneda: "MXN", dias_vacaciones: 6, aguinaldo_dias: 15, prima_vacacional: 25, prestaciones_superiores: null, notas: null, congelado: false, tiene_pdf: false, fecha_ingreso: "2026-04-15",
  },
  vigencia: { dias_para_vencer: -212 },
  sueldo: { salario_base: 1000, periodicidad_pago: "Mensual", salario_diario: 33.33, salario_mensual: 1000, es_el_vigente: true, diferencia_ficha: null, pago: { periodicidad: "Mensual", monto: 1000 } },
  vacaciones_ley: L.diasVacacionesALaFecha("2026-04-15", hoy),
  firma: { empleado: { firmado: false, fecha: null }, empresa: { firmado: false, fecha: null, nombre: null }, solicitud: null },
  otros_vigentes: [], cadena: { anterior: null, siguiente: null }, convenios: [], migracion: true,
  eventos: [{ id: 2, tipo: "creado", titulo: "Contrato creado por RH Demo", fecha: "2026-04-01 09:00", nombre_usuario: "RH Demo" }],
});
let E = estadoInicial();
const sd = () => Math.round((E.contrato.salario_base / 15) * 100) / 100;
const detalle = () => ({
  contrato: E.contrato,
  vigencia: { dias_para_vencer: null },
  sueldo: { salario_base: E.contrato.salario_base, periodicidad_pago: E.contrato.periodicidad_pago, salario_diario: sd(), salario_mensual: Math.round(E.contrato.salario_base * 2 * 100) / 100, es_el_vigente: true, diferencia_ficha: null,
    vigente: { origen: "contrato", salario: E.contrato.salario_base, periodicidad: "Quincenal" },
    pago: { periodicidad: "Quincenal", monto: E.contrato.salario_base } },
  vacaciones_ley: L.diasVacacionesALaFecha(E.contrato.fecha_ingreso, hoy),
  firma: E.firma, otros_vigentes: [], cadena: { anterior: { id: 98, folio: "CT-2024-0098" }, siguiente: null },
  eventos: [...E.eventos].reverse(), convenios: E.convenios, migracion: true,
});
const LISTA = () => [
  { id: 142, folio: "CT-2026-0142", nombre_empleado: "Ana Torres Ruiz", empresa: "Comercializadora Demo", puesto: "Cajera", tipo_contrato: "indefinido", fecha_inicio: "2025-01-10", fecha_fin: null, estatus: "activo", salario_base: E.contrato.salario_base, id_empresa: 7, id_empleado: 15 },
  { id: 98, folio: "CT-2026-0098", nombre_empleado: "Beto Ríos Lara", empresa: "Comercializadora Demo", puesto: "Almacenista", tipo_contrato: "temporal", fecha_inicio: "2026-06-01", fecha_fin: enDias(12), estatus: "activo", salario_base: 4800, id_empresa: 7, id_empleado: 16 },
];
const BASES = [
  { clave: "indeterminado", tipo_contrato: "indefinido", nombre: "Contrato por tiempo indeterminado (base ADAMIA)", descripcion: "Base sugerida por ADAMIA con cláusulas estándar de la Ley Federal del Trabajo. Revísala con tu abogado antes de usarla.", contenido_html: "<p>{{empleado.nombre_completo}} · {{contrato.sueldo_letra}}</p>" },
  { clave: "determinado", tipo_contrato: "temporal", nombre: "Contrato por tiempo determinado (base ADAMIA)", descripcion: "Base sugerida por ADAMIA con cláusulas estándar de la Ley Federal del Trabajo. Revísala con tu abogado antes de usarla.", contenido_html: "<p>{{contrato.causa}}</p>" },
];
const evento = (tipo, titulo) => E.eventos.push({ id: E.eventos.length + 1, tipo, titulo, fecha: `${hoy} 10:42`, nombre_usuario: "Laura Ríos" });
const NOMINA = () => ({ ok: true, puede_autorizar: true, sueldos_por_revisar: [...E.diferencias.map((d) => ({ motivo: "diferencia", ...d })), ...E.periodicidades],
  periodo: { id: 5, id_empresa: 7, periodicidad: "Quincenal", fecha_inicio: "2026-11-16", fecha_fin: "2026-11-30", estado: "por_autorizar", version: 3, total_neto: 0, total_transferencia: 0, total_efectivo: 0, creado_por_nombre: "Laura Ríos" },
  recibos: [] });

function manejar({ ruta, metodo, cuerpo, json, url }) {
  const r = ruta.replace(/^\/checador/, "");
  if (r === "/contratos" && metodo === "GET") return json({ data: LISTA(), total: 2, estadisticas: { total: 2, activos: 2, porVencer: 1, vencidos: 0 } });
  if (r === "/contratos/142/detalle") return json(detalle());
  if (r === "/contratos/143/detalle") return json(VENCIDO());
  if (r === "/contratos/143/documento") return json({ congelado: false, html: DOCUMENTO, faltantes: [], plantilla: { id_plantilla: null, nombre: "Periodo de prueba (base ADAMIA)", origen: "base" } });
  if (/^\/empleados\/\d+$/.test(r) && FICHAS[r.split("/")[2]]) return json(FICHAS[r.split("/")[2]]);
  if (r.startsWith("/calculos-lft/publico/salarios-minimos")) return json({ data: L.SALARIOS_MINIMOS, zonas: L.ZONAS });
  if (r.startsWith("/nomina/fiscal/configuracion")) return json({ ok: true, configuracion: { zona_salario_minimo: "general" } });
  if (r === "/contratos/142/documento") return json({ congelado: E.contrato.congelado, html: DOCUMENTO, faltantes: [], plantilla: { id_plantilla: null, nombre: "Contrato por tiempo indeterminado (base ADAMIA)", origen: "base" } });
  if (r === "/contratos/142/firmar-empresa" && metodo === "POST") {
    E.firma.empresa = { firmado: true, fecha: hoy, nombre: "Laura Ríos" };
    E.contrato.congelado = true;
    evento("firma_empresa", "Firmó la empresa: Laura Ríos");
    return json({ ok: true, firmado_empresa: true, completo: false });
  }
  if (r === "/contratos/142/preparar-firma" && metodo === "POST") { E.pedidos.preparar += 1; return json({ html: DOCUMENTO, hash: "a".repeat(64), folio: "CT-2026-0142" }); }
  if (r === "/firma-digital/solicitudes" && metodo === "POST") {
    E.pedidos.solicitud += 1;
    E.firma.solicitud = { id: 31, estatus: "pendiente", creada: `${hoy} 10:45`, vence: `${enDias(3)} 10:45`, firmada: null };
    evento("enviado_a_firma", "Se mandó a firmar a la persona");
    return json({ success: true, id_solicitud: 31, token: "tok-demo-123", url_firma: "/firmar/tok-demo-123" }, 201);
  }
  if (r === "/firma-digital/solicitudes/documento") return json({ success: true, solicitud: E.firma.solicitud ? { ...E.firma.solicitud, url_firma: "/firmar/tok-demo-123" } : null });
  if (r === "/contratos/142/convenio" && metodo === "POST") {
    E.pedidos.convenio.push(cuerpo);
    const antes = E.contrato.salario_base;
    E.contrato.salario_base = Number(cuerpo.salario_nuevo);
    E.convenios.unshift({ id: 1, salario_anterior: antes, salario_nuevo: E.contrato.salario_base, fecha_efectiva: cuerpo.fecha_efectiva, nombre_usuario: "Laura Ríos" });
    evento("convenio", `Convenio: sueldo $${antes.toLocaleString("es-MX", { minimumFractionDigits: 2 })} → $${E.contrato.salario_base.toLocaleString("es-MX", { minimumFractionDigits: 2 })}`);
    return json({ id_convenio: 1, salario_anterior: antes, salario_nuevo: E.contrato.salario_base, periodicidad: "Quincenal" }, 201);
  }
  // Editar en página (INC-CONTRATO-EDITAR-001) y alta / duplicar.
  if (r === "/contratos/142" && metodo === "PUT") {
    E.pedidos.editar.push(cuerpo);
    Object.assign(E.contrato, cuerpo);
    evento("editado", "Datos del contrato editados");
    return json({ ok: true, cerrados: [] });
  }
  if (r === "/contratos" && metodo === "POST") { E.pedidos.crear.push(cuerpo); return json({ id: 142, folio: "CT-2026-0143", cerrados: ["CT-2026-0142"] }, 201); }
  if (r.startsWith("/empleados/activos")) {
    return json({ data: [{ id_empleado: 15, nombre: "Ana", apellido_paterno: "Torres", apellido_materno: "Ruiz", puesto: "Cajera", departamento: "Ventas", fecha_ingreso: "2024-03-01" },
      { id_empleado: 16, nombre: "Beto", apellido_paterno: "Ríos", apellido_materno: "Lara", puesto: "Almacenista", departamento: "Almacén", fecha_ingreso: "2026-04-15" }] });
  }
  if (r.startsWith("/empleados/puestos")) return json([{ id: 1, nombre: "Cajera" }, { id: 2, nombre: "Almacenista" }]);
  if (r === "/puestos" && metodo === "POST") {
    E.pedidos.altaPuesto.push(cuerpo);
    E.puestos.push(cuerpo.nombre);
    return json({ id: 90 + E.puestos.length, nombre: cuerpo.nombre, id_empresa: cuerpo.id_empresa }, 201);
  }
  if (r.startsWith("/puestos")) return json({ puestos: E.puestos.map((n, i) => ({ id_puesto: i + 1, nombre_puesto: n, id_empresa: 7 })), total: E.puestos.length });
  if (r.startsWith("/departamentos")) return json({ departamentos: E.departamentos.map((n, i) => ({ id_departamento: i + 1, nombre: n, id_empresa: 7 })), total: E.departamentos.length });
  if (r.startsWith("/sucursales")) return json({ sucursales: E.sucursales.map((n, i) => ({ id_sucursal: i + 1, nombre: n, id_empresa: 7 })), total: E.sucursales.length });
  if (r.startsWith("/calculos-lft/publico/vacaciones-ley")) {
    const q = url.searchParams;
    const a = L.antiguedad(q.get("fecha_ingreso"), q.get("fecha") || hoy);
    return json({ anio_servicio: a.anio_en_curso, dias: L.diasVacacionesLey(a.anio_en_curso) });
  }
  if (r === "/contratos/revisar-sueldos") return json({ diferencias: E.diferencias, periodicidades: E.periodicidades, duplicados: [], migracion: true });
  if (r === "/contratos/periodicidad/resolver" && metodo === "POST") {
    E.pedidos.periodicidad.push(cuerpo);
    E.periodicidades = E.periodicidades.filter((x) => x.id_contrato !== cuerpo.id_contrato);
    return json({ ok: true, antes: "quincenal", despues: cuerpo.decision === "mensual" ? "Mensual" : "Quincenal", salario_base: 5000 });
  }
  if (r === "/contratos/revisar-sueldos/resolver" && metodo === "POST") {
    E.pedidos.resolver.push(cuerpo);
    E.diferencias = E.diferencias.filter((d) => d.id_empleado !== cuerpo.id_empleado);
    return json({ ok: true, decision: cuerpo.decision });
  }
  if (r === "/contratos/plantillas-base") return json({ bases: BASES, variables: [] });
  if (r === "/contratos/142/vista-previa" && metodo === "POST") {
    E.pedidos.vistaPrevia.push(cuerpo.contenido_html);
    return json({ html: String(cuerpo.contenido_html).replace(/\{\{\s*contrato\.sueldo_letra\s*\}\}/g, "CINCO MIL DOSCIENTOS CINCUENTA PESOS 00/100 M.N."), faltantes: [] });
  }
  if (r === "/nomina/periodos/5") return json(NOMINA());
  if (r.startsWith("/nomina/periodos")) return json({ ok: true, periodos: [], puede_autorizar: true });
  if (r.startsWith("/gestion-documental/plantillas")) return json({ data: [], total: 0 });
  if (/^\/empresas\/\d+$/.test(ruta)) return json({ id_empresa: 7, nombre_empresa: "Comercializadora Demo", url_imagen: null });
  if (metodo === "GET") return json([]);
  return undefined;
}

// ——— Reglas de lectura del dueño ———
// (01/12/2026) Todas las llamadas son del formulario (página y ventana chica): van con las medidas del estándar de editar
// (docs/estandar-editar.md; minimos(movil, { estandar: true }): letra de 12 px o más, botones de 36, título en 700/800,
// pestañas fuera de la cuenta de botones).
async function revisarLectura(page, movil, donde, opciones = { estandar: true }) {
  const r = await page.evaluate((m) => {
    const raiz = document.querySelector("[data-vista]") ?? document.body;
    const visible = (el) => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    const chicos = [];
    const botones = [];
    const titulos = [];
    const degradados = [];
    for (const el of raiz.querySelectorAll("*")) {
      if (!visible(el)) continue;
      const s = getComputedStyle(el);
      if (/gradient/.test(s.backgroundImage)) degradados.push(el.tagName);
      const tieneTexto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      // Etiquetas de campo, botones y pestañas: 15 px en escritorio (mockup v3); en celular, como el texto normal.
      const minimo = el.closest("label, .text-etiqueta, button, [role=tab], [data-accion], [data-slot='button']") ? m.letraControl : m.letra;
      if (tieneTexto && !el.closest("[data-chico]") && parseFloat(s.fontSize) < minimo) chicos.push(`${el.tagName} ${parseFloat(s.fontSize)}px «${el.textContent.trim().slice(0, 40)}»`);
      const minBoton = el.dataset.tamano === "icon" ? m.icono : m.boton;
      const pestana = m.sinPestanas && el.matches("[role=tab]");
      if ((el.tagName === "BUTTON" || el.hasAttribute("data-accion")) && !pestana && el.getBoundingClientRect().height < minBoton - 0.5) botones.push(`«${el.textContent.trim().slice(0, 30)}» ${Math.round(el.getBoundingClientRect().height)}px`);
      if (/^H[1-3]$/.test(el.tagName) && !(m.pesosTitulo ?? [700]).includes(Number(s.fontWeight))) titulos.push(`${el.tagName} ${s.fontWeight}`);
    }
    return { chicos, botones, titulos, degradados, doc: document.documentElement.scrollWidth, ventana: window.innerWidth };
  }, minimos(movil, opciones));
  assert.deepEqual(r.chicos, [], `${donde}: letra chica`);
  assert.deepEqual(r.botones, [], `${donde}: botones de menos de ${minimos(movil, opciones).boton} px`);
  assert.deepEqual(r.titulos, [], `${donde}: títulos que no son 700`);
  assert.deepEqual(r.degradados, [], `${donde}: fondos degradados`);
  assert.ok(r.doc <= r.ventana + 1, `${donde}: scroll horizontal (${r.doc} > ${r.ventana})`);
}
// (01/12/2026) Estándar de fichas y listas (docs/estandar-fichas.md): etiqueta y valor de 13 px, títulos de sección de
// 15 px en 700, botones de ícono de las tablas de 32 px, botones con texto del encabezado de 36 px, título en Outfit,
// sin degradados y sin desborde horizontal.
async function revisarFicha(page, movil, donde) {
  // (16/12/2026, regla 6 de las decisiones definitivas) En celular los botones de ícono y de texto miden 44 px o más;
  // en escritorio, 32 px (ícono de fila) y 36 px (texto).
  const r = await page.evaluate((enCelular) => {
    const raiz = document.querySelector("[data-vista]") ?? document.body;
    const visible = (el) => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    const px = (el) => parseFloat(getComputedStyle(el).fontSize);
    const alto = (el) => Math.round(el.getBoundingClientRect().height);
    const campos = [...raiz.querySelectorAll("dt, dd")].filter(visible).filter((el) => px(el) !== 13).map((el) => `${el.tagName} ${px(el)}px «${el.textContent.trim().slice(0, 30)}»`);
    const secciones = [...raiz.querySelectorAll("section h2")].filter(visible).filter((el) => px(el) !== 15 || Number(getComputedStyle(el).fontWeight) !== 700).map((el) => el.textContent.trim());
    const iconos = [...raiz.querySelectorAll("td button[aria-label], td a[aria-label]")].filter(visible).filter((el) => (enCelular ? alto(el) < 44 : alto(el) !== 32)).map((el) => `${el.getAttribute("aria-label")} ${alto(el)}px`);
    const textos = [...raiz.querySelectorAll("[role=toolbar] [data-accion]")].filter(visible).filter((el) => (enCelular ? alto(el) < 44 : alto(el) !== 36) || px(el) !== 13).map((el) => `${el.textContent.trim()} ${alto(el)}px`);
    const degradados = [...raiz.querySelectorAll("*")].filter(visible).filter((el) => /gradient/.test(getComputedStyle(el).backgroundImage)).map((el) => el.tagName);
    return { campos, secciones, iconos, textos, degradados, doc: document.documentElement.scrollWidth, ventana: window.innerWidth };
  }, Boolean(movil));
  assert.deepEqual(r.campos, [], `${donde}: etiquetas y valores que no son de 13 px`);
  assert.deepEqual(r.secciones, [], `${donde}: títulos de sección que no son de 15 px en 700`);
  assert.deepEqual(r.iconos, [], `${donde}: botones de ícono que no son de 32 px`);
  assert.deepEqual(r.textos, [], `${donde}: botones del encabezado que no son de 36 px y 13 px`);
  assert.deepEqual(r.degradados, [], `${donde}: fondos degradados`);
  assert.ok(r.doc <= r.ventana + 1, `${donde}: scroll horizontal (${r.doc} > ${r.ventana}${movil ? ", celular" : ""})`);
}
// (28/11/2026) El formulario del contrato va en UNA SOLA HOJA: sin pasos. Las listas que vienen de un catálogo son
// ListaConBuscador (un botón con data-valor y un menú con buscador).
const valorLista = (page, id) => page.locator(`#${id}`).getAttribute("data-valor");
async function elegirEnLista(page, id, buscar, opcion) {
  await page.locator(`#${id}`).click();
  const menu = page.locator("[data-lista-buscador-menu]");
  await menu.waitFor();
  if (buscar) await menu.getByRole("searchbox").fill(buscar);
  await menu.locator("[role=option]").filter({ hasText: opcion }).first().click();
  await menu.waitFor({ state: "detached" });
}
async function opcionesConBusqueda(page, id, buscar) {
  await page.locator(`#${id}`).click();
  const menu = page.locator("[data-lista-buscador-menu]");
  await menu.waitFor();
  await menu.getByRole("searchbox").fill(buscar);
  await dormir(100);
  const textos = (await menu.locator("[role=option]").allInnerTexts()).map((t) => t.split("\n")[0].trim());
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "detached" });
  return textos;
}
/** Columnas que debe tener la grilla «auto» según el ancho de su tarjeta (SeccionFormulario: 416, 672 y 960 px). */
const columnasEsperadas = (ancho, max = 4) => Math.min(max, ancho >= 960 ? 4 : ancho >= 672 ? 3 : ancho >= 416 ? 2 : 1);
// (28/11/2026, estilo ADAMIA) La grilla vive dentro de la caja blanca de la sección; las columnas van con el ancho de la caja.
const grillaDe = (page, panel) => page.locator(`[data-panel='${panel}'] [data-caja-blanca] > div`).first().evaluate((el) => ({ columnas: getComputedStyle(el).gridTemplateColumns.split(" ").length, ancho: el.closest("[data-caja-blanca]").getBoundingClientRect().width }));
// Las pestañas de la ficha (PestanasFicha): Contrato, Documento, Firmas, Convenios de sueldo e Historial. El nombre
// accesible puede llevar el conteo («Historial 3»): se busca por el principio.
const PESTANAS = { contrato: "Contrato", documento: "Documento", firmas: "Firmas", convenios: "Convenios de sueldo", historial: "Historial" };
const verPestana = async (page, clave) => {
  await page.getByRole("tablist", { name: "Secciones del contrato" }).getByRole("tab", { name: new RegExp(`^${PESTANAS[clave]}`) }).click();
  await page.getByRole("tabpanel", { name: PESTANAS[clave], exact: true }).waitFor();
};
// Encabezado de la ficha: botones a la vista (role=toolbar) y menú «⋯» («Más acciones»).
const encabezado = (page) => page.locator("[data-vista='detalle-contrato'] header").first();
const barraFicha = (page) => page.getByRole("toolbar", { name: "Acciones del contrato" });
async function menuFicha(page) {
  await encabezado(page).getByRole("button", { name: "Más acciones" }).click();
  const menu = page.getByRole("menu");
  await menu.waitFor();
  const textos = (await menu.getByRole("menuitem").allInnerTexts()).map((t) => t.trim());
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "detached", timeout: 5000 });
  return textos;
}
const ignorar = (m) => /ResizeObserver|Failed to load resource|hydrat/i.test(m);

const { base, firmar, cerrar } = await levantarNext();
const browser = await chromium.launch({ args: ["--lang=es-MX"] });
let ok = false;
try {
  // ANCHOS=1920,1366 para capturas en otros anchos (por omisión 1440, 390 y 360).
  const ANCHOS = process.env.ANCHOS ? process.env.ANCHOS.split(",").map((x) => [Number(x), Number(x) < 1024 ? 844 : 1000, x]) : [[1440, 1000, "1440"], [390, 844, "390"], [360, 780, "360"]];
  for (const [ancho, alto, sufijo] of ANCHOS.filter(([a]) => !process.env.SOLO_ANCHO || String(a) === process.env.SOLO_ANCHO)) {
    E = estadoInicial();
    const movil = ancho < 1024;
    const completo = ancho !== 360;
    const { ctx, page } = await contexto(browser, { base, ancho, alto, cookie: firmar("Recruiter", { id_usuario: 1 }), usuario: () => RH, manejar });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    // Acción del encabezado de la ficha (igual en escritorio y celular): a la vista (Terminar, Editar) o en «⋯».
    const accion = async (texto) => {
      // Radix deja el resto de la página «aria-hidden» mientras cierra un diálogo: se espera a que se vaya.
      await page.locator("[role=dialog]").first().waitFor({ state: "detached", timeout: 15000 }).catch(() => {});
      await dormir(300);
      // Los avisos (snackbar) pueden quedar encima del menú: se espera a que se vayan. El puntero se quita de encima:
      // notistack no los cierra mientras el puntero está sobre ellos.
      await page.mouse.move(200, 10);
      await page.waitForFunction(() => !document.querySelector(".notistack-SnackbarContainer [role=alert]"), null, { timeout: 20000 }).catch(() => {});
      const boton = barraFicha(page).locator("[data-accion]").filter({ hasText: new RegExp(`^${texto.replace(/[()]/g, "\\$&")}$`) });
      if (await boton.count()) return boton.click();
      await encabezado(page).getByRole("button", { name: "Más acciones" }).click();
      return page.getByRole("menu").getByRole("menuitem", { name: texto, exact: true }).click();
    };

    // 1. Lista → acciones por fila del estándar → detalle; ?id= redirige.
    await page.goto(base + "/panel/contratos", { waitUntil: "domcontentloaded" });
    await page.locator("[data-abrir-contrato='142']").waitFor({ timeout: 60000 });
    const fila = page.locator("tr").filter({ has: page.locator("[data-abrir-contrato='142']") });
    const celdaAcciones = fila.locator("td").last();
    assert.deepEqual(await celdaAcciones.locator("[aria-label]").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label"))),
      ["Ver contrato", "Editar datos", "Más acciones", "Eliminar"], "lista: Ver, Editar y Eliminar a la vista; lo demás en «⋯»");
    assert.equal(await celdaAcciones.evaluate((el) => getComputedStyle(el).position), "sticky", "lista: columna de acciones fija a la derecha");
    assert.equal(await celdaAcciones.getByRole("link", { name: "Ver contrato" }).getAttribute("href"), "/panel/contratos/142");
    await celdaAcciones.getByRole("button", { name: "Más acciones" }).click();
    assert.deepEqual((await page.getByRole("menu").getByRole("menuitem").allInnerTexts()).map((t) => t.trim()), ["Cambiar estatus", "Renovar (duplicar)"]);
    await page.keyboard.press("Escape");
    await page.getByRole("menu").waitFor({ state: "detached", timeout: 5000 });
    await revisarFicha(page, movil, `lista ${sufijo}`);
    await page.locator("[data-abrir-contrato='142']").click();
    await page.waitForURL(/\/panel\/contratos\/142$/, { timeout: 30000 });
    await page.getByRole("heading", { level: 1, name: "Ana Torres Ruiz" }).waitFor({ timeout: 30000 });
    await page.goto(base + "/panel/contratos?id=142", { waitUntil: "domcontentloaded" });
    await page.waitForURL(/\/panel\/contratos\/142$/, { timeout: 30000 });
    await page.locator("[data-tarjeta='sueldo']").waitFor({ timeout: 30000 });

    // 2. Ficha (01/12/2026, estándar de fichas): título en Outfit (28 px; 22 en celular), estado calculado, franja de
    //    datos, secciones con etiqueta y valor de 13 px, pestañas y a la vista solo Terminar y Editar (la principal).
    const enc = await page.locator("[data-vista='detalle-contrato']").evaluate((el) => {
      const s = getComputedStyle(el.querySelector("h1"));
      return { letra: s.fontFamily, tam: parseFloat(s.fontSize) };
    });
    assert.match(enc.letra, /Outfit|__outfit|outfit/i, "el título en la letra de títulos (Outfit)");
    assert.equal(enc.tam, movil ? 22 : 28, "título de 28 px (22 en celular)");
    assert.equal(await page.locator("[data-estado-contrato]").innerText(), "Vigente");
    await encabezado(page).getByText("Contrato CT-2026-0142 · Tiempo indeterminado · Cajera").waitFor();
    const franja = page.locator("[data-vista='detalle-contrato'] > dl").first();
    assert.deepEqual(await franja.locator("dt").allInnerTexts(), ["Folio", "Empleado", "Empresa / Unidad", "Tipo", "Inicio", "Fin", "Vigencia", "Sueldo"]);
    assert.deepEqual(await franja.locator("dd").allInnerTexts(),
      ["CT-2026-0142", "Ana Torres Ruiz", "Comercializadora Demo · Sucursal Centro", "Tiempo indeterminado", "10 ene 2025", "Sin fecha", "Sin fecha de término", "$10,500 al mes"]);
    assert.equal(await franja.getByRole("link", { name: /Ana Torres Ruiz/ }).getAttribute("href"), "/panel/empleados?id=15", "el empleado abre su ficha");
    assert.equal((await page.locator("[data-tarjeta='sueldo'] [data-sueldo-destacado]").innerText()).trim(), "$10,500 al mes");
    assert.deepEqual(await page.locator("[data-tarjeta='sueldo'] dd").allInnerTexts(), ["$10,500 al mes", "Quincenal", "$5,250.00", "$350.00", "MXN"]);
    await page.locator("[data-tarjeta='sueldo']").getByText("Lo que usan la nómina, los finiquitos y los aguinaldos").waitFor();
    assert.equal((await page.locator("[data-tarjeta='jornada'] [data-horario]").innerText()).trim(), "08:00 – 16:00");
    await page.locator("[data-tarjeta='jornada']").getByText("Domingo").waitFor();
    // Ana entró el 01/03/2024: hoy está en su 3.er año → la ley pide 16; el contrato dice 12.
    await page.locator("[data-tarjeta='prestaciones'] [data-vacaciones]").getByText("La ley pide 16").waitFor();
    assert.deepEqual(await page.locator("[data-avisos-contrato] [data-pastilla-aviso]").allInnerTexts(), ["Sin firmar", "Vacaciones menores a la ley"]);
    await verPestana(page, "historial");
    await page.locator("[data-tarjeta='historial']").getByText("Contrato creado · renovación de CT-2024-0098").waitFor();
    await verPestana(page, "documento");
    await page.locator("[data-documento]").getByText("CONTRATO INDIVIDUAL DE TRABAJO POR TIEMPO INDETERMINADO").waitFor();
    await verPestana(page, "firmas");
    assert.deepEqual(await page.locator("[data-firma]").evaluateAll((els) => els.map((e) => e.dataset.firma)), ["pendiente", "pendiente"]);
    await verPestana(page, "contrato");
    // A la vista solo Terminar (peligro) y Editar (principal, azul lleno); lo demás en «⋯».
    assert.deepEqual((await barraFicha(page).locator("[data-accion]").allInnerTexts()).map((t) => t.trim()), ["Terminar", "Editar"]);
    const primarios = await barraFicha(page).locator("[data-accion]").evaluateAll((els) => els.filter((e) => getComputedStyle(e).backgroundColor === "rgb(37, 99, 235)").map((e) => e.textContent.trim()));
    assert.deepEqual(primarios, ["Editar"], "una sola principal (azul lleno): Editar");
    assert.deepEqual(await menuFicha(page), ["Ver documento", "Descargar PDF", "Firmar como empresa", "Mandar a firmar", "Cambiar sueldo (convenio)", "Renovar"]);
    await revisarFicha(page, movil, `detalle ${sufijo}`);
    await captura(page, `detalle-vigente-${sufijo}`, true);
    if (!movil) await captura(page, `detalle-${sufijo}-pantalla`);
    // 2a. Detalle de un contrato VENCIDO con todo lo que pide atención: estado «Vencido», franja roja con sus pastillas,
    //     «Menor al mínimo», «La ley pide 12» y el aviso de vencimiento ofrece «Renovar contrato».
    await page.goto(base + "/panel/contratos/143", { waitUntil: "domcontentloaded" });
    await page.locator("[data-tarjeta='sueldo']").waitFor({ timeout: 30000 });
    assert.equal(await page.locator("[data-estado-contrato]").innerText(), "Vencido");
    assert.equal(await page.locator("[data-avisos-contrato]").getAttribute("data-avisos-contrato"), "error");
    assert.deepEqual(await page.locator("[data-avisos-contrato] [data-pastilla-aviso]").allInnerTexts(), ["Prueba vencida el 30/04/2026", "Sueldo menor al mínimo", "Sin firmar", "Vacaciones menores a la ley"]);
    await page.locator("[data-tarjeta='sueldo'] [data-pastilla-dato]").getByText(/Menor al mínimo/).waitFor();
    await page.locator("[data-tarjeta='prestaciones'] [data-vacaciones]").getByText("La ley pide 12").waitFor();
    await page.locator("[data-avisos-contrato]").getByRole("button", { name: "Renovar contrato" }).waitFor();
    assert.ok((await menuFicha(page)).includes("Renovar"), "vencido: «Renovar» también en «⋯»");
    await revisarFicha(page, movil, `detalle vencido ${sufijo}`);
    await captura(page, `detalle-vencido-${sufijo}`, true);
    await page.goto(base + "/panel/contratos/142", { waitUntil: "domcontentloaded" });
    await page.locator("[data-tarjeta='sueldo']").waitFor({ timeout: 30000 });


    // 2b. Editar EN PÁGINA, con pestañas (INC-CONTRATO-EDITAR-001: la ventana vieja mostraba en blanco «Diurna» y
    //     «Presencial» y al guardar mandaba todo). Solo se manda lo que cambió; el sueldo es de solo lectura.
    const abrirEditar = async () => {
      await page.goto(base + "/panel/contratos/142", { waitUntil: "domcontentloaded" });
      await page.locator("[data-tarjeta='sueldo']").waitFor({ timeout: 30000 });
      await barraFicha(page).locator("[data-accion='editar']").click();
      await page.waitForURL(/\/panel\/contratos\/142\/editar$/, { timeout: 30000 });
      await page.locator("[data-vista='formulario-contrato']").waitFor({ timeout: 30000 });
      await page.locator("#ct-puesto").waitFor({ timeout: 30000 });
    };
    await abrirEditar();
    // (01/12/2026, estándar de editar; docs/estandar-editar.md) EncabezadoFormulario «← Contratos / Contrato …», título
    // «Editar contrato», sin franja ni degradado.
    const encE = await page.locator("[data-encabezado-formulario]").evaluate((el) => { const st = getComputedStyle(el); return [st.backgroundImage, st.backgroundColor, el.querySelector("h1")?.textContent.trim()]; });
    assert.deepEqual(encE, ["none", "rgba(0, 0, 0, 0)", "Editar contrato"], "editar: encabezado sin franja gris ni degradado");
    assert.deepEqual(await page.locator("[data-seccion-formulario]").evaluateAll((els) => els.map((e) => e.dataset.panel)), ["persona", "sueldo", "jornada", "prestaciones", "documento"], "editar: las cinco secciones en una sola hoja");
    // (28/11/2026, estilo ADAMIA) Solo el formulario a todo lo ancho: sin índice de secciones ni resumen.
    assert.equal(await page.locator("[data-indice-secciones], [data-indice-compacto], [data-resumen-formulario], [data-resumen-plegable]").count(), 0, "editar: sin índice ni resumen");
    const seccion = await page.locator("[data-panel='persona']").evaluate((el) => { const s = getComputedStyle(el); const h = getComputedStyle(el.querySelector("h2")); return [s.backgroundColor, s.borderTopLeftRadius, !!el.querySelector("[data-icono-seccion]"), h.fontSize, h.fontWeight]; });
    assert.deepEqual(seccion, ["rgba(0, 0, 0, 0)", "0px", false, "15px", "700"], "editar: sección plana (sin fondo ni ícono), título de 15 px");
    // La grilla usa el ancho de la caja (1 a 3 columnas; 01/12/2026, máximo 3 como el estándar). «Ver documento» abre el contrato en otra pestaña.
    const grilla = await grillaDe(page, "persona");
    assert.equal(grilla.columnas, columnasEsperadas(grilla.ancho, 3), `editar: columnas con la caja de ${Math.round(grilla.ancho)} px`);
    if (!movil) assert.ok(grilla.columnas >= 3, "editar: en escritorio, al menos 3 columnas");
    // La jornada del contrato (08:00–16:00) no es la del turno de la ficha (09:00–18:00): aviso ámbar para conciliar,
    // sin cambiar lo guardado.
    assert.equal((await page.locator("#ct-hora_entrada-aviso").innerText()).trim(), "Diferente al turno asignado (09:00–18:00, comida 14:00–15:00).");
    assert.equal(await page.locator("[data-accion='ver-documento']").getAttribute("href"), "/panel/contratos/142#documento");
    assert.equal(await page.locator("[data-accion='ver-documento']").getAttribute("target"), "_blank");
    assert.equal(await valorLista(page, "ct-puesto"), "Cajera", "puesto elegido del catálogo");
    assert.equal(await valorLista(page, "ct-lugar_trabajo"), "Sucursal Centro");
    // Valor viejo fuera del catálogo: se ve («Ventas (no está en el catálogo)») y se conserva (no se borra).
    assert.equal(await valorLista(page, "ct-departamento"), "Ventas", "el departamento viejo se conserva");
    assert.equal((await page.locator("#ct-departamento").innerText()).trim(), "Ventas (no está en el catálogo)");
    assert.equal(await page.locator("#ct-modalidad_trabajo").inputValue(), "presencial", "«Presencial» guardado se ve seleccionado, no en blanco");
    // El buscador filtra sin importar acentos ni mayúsculas.
    assert.deepEqual(await opcionesConBusqueda(page, "ct-puesto", "ALMACEN"), ["Almacenista", "Jefa de Almacén", "Crear «ALMACEN»"], "el buscador filtra (sin acentos ni mayúsculas) y ofrece crear");
    assert.deepEqual(await opcionesConBusqueda(page, "ct-departamento", "ventas"), ["Ventas (no está en el catálogo)", "Crear «ventas»"]);
    await revisarLectura(page, movil, `editar ${sufijo}`);
    await captura(page, `editar-${sufijo}`, true);
    await page.locator("[data-sueldo-solo-lectura]").getByText("Pago quincenal · $5,250.00 a la quincena · $350.00 diarios").waitFor();
    assert.equal(await page.locator("#ct-salario_base").count(), 0, "el sueldo no se edita aquí");
    await page.locator("[data-sueldo-solo-lectura]").getByRole("button", { name: "Cambiar sueldo (convenio)" }).waitFor();
    assert.equal(await page.locator("#ct-tipo_jornada").inputValue(), "diurna", "«Diurna» guardado se ve seleccionado");
    assert.deepEqual([await page.locator("#ct-hora_entrada").inputValue(), await page.locator("#ct-hora_salida").inputValue(), await page.locator("#ct-hora_comida_fin").inputValue()], ["08:00", "16:00", "12:30"]);
    assert.equal(await page.locator("#ct-dias_vacaciones").inputValue(), "12");
    assert.equal(await page.locator("#ct-tipo_contrato").inputValue(), "indefinido");
    const guardarE = page.locator("[data-barra-formulario] [data-accion='guardar']");
    const cancelarE = page.locator("[data-barra-formulario] [data-accion='cancelar']");
    assert.ok(await guardarE.isVisible() && await cancelarE.isVisible(), "Guardar y Cancelar siempre a la vista");
    assert.equal(await page.locator("[data-barra-formulario] [data-accion='atras'], [data-barra-formulario] [data-accion='continuar'], [data-barra-formulario] [data-accion='siguiente']").count(), 0, "sin Atrás ni Continuar");
    // (16/12/2026, regla 6) BotonTexto: 36 px en escritorio, 44 en celular.
    assert.equal(Math.round((await guardarE.boundingBox()).height), movil ? 44 : 36, "Guardar de 36 px (44 en celular; BotonTexto)");
    // Sin cambios, Cancelar regresa sin preguntar.
    await cancelarE.click();
    await page.waitForURL(/\/panel\/contratos\/142$/, { timeout: 30000 });
    // Con cambios: «+ Crear» da de alta un puesto en ventana chica, lo deja elegido y no se pierde nada; Cancelar
    // pregunta; «Seguir editando» se queda; Guardar manda SOLO el puesto (el departamento viejo se conserva).
    await abrirEditar();
    await page.locator("#ct-puesto").click();
    await page.locator("[data-lista-buscador-menu]").getByRole("searchbox").fill("Cajera principal");
    await page.locator("[data-lista-buscador-menu] [data-crear]").click();
    const alta = page.getByRole("dialog");
    await alta.getByRole("heading", { name: "Crear puesto" }).waitFor();
    assert.equal(await alta.getByLabel(/Nombre del puesto/).inputValue(), "Cajera principal", "la ventana trae lo escrito");
    await revisarLectura(page, movil, `crear puesto ${sufijo}`);
    await captura(page, `crear-puesto-${sufijo}`);
    await alta.getByRole("button", { name: "Guardar" }).click();
    await alta.waitFor({ state: "detached", timeout: 15000 });
    assert.deepEqual(E.pedidos.altaPuesto.at(-1), { nombre: "Cajera principal", id_empresa: 7 }, "se da de alta en el catálogo de la empresa");
    assert.equal(await valorLista(page, "ct-puesto"), "Cajera principal", "el puesto nuevo queda elegido");
    assert.equal(await valorLista(page, "ct-departamento"), "Ventas", "lo demás no se pierde");
    await page.waitForFunction(() => document.activeElement?.id === "ct-puesto", null, { timeout: 5000 });
    await cancelarE.click();
    await page.locator("[data-dialogo-cambios]").waitFor({ timeout: 15000 });
    // La ventana compartida «Tienes cambios sin guardar» se lee a los 60 años: letra ≥ 16 px y botones ≥ 48 px.
    const guardia = await page.locator("[data-dialogo-cambios]").evaluate((el) => ({
      letra: Math.min(...[...el.querySelectorAll("p, button")].map((x) => parseFloat(getComputedStyle(x).fontSize))),
      alto: Math.min(...[...el.querySelectorAll("button")].map((x) => x.offsetHeight)), // offsetHeight: sin la animación de entrada (zoom)
    }));
    assert.ok(guardia.letra >= 16 && guardia.alto >= 47.5, `ventana de cambios sin guardar: ${JSON.stringify(guardia)}`);
    await page.locator("[data-dialogo-cambios]").getByRole("button", { name: "Seguir editando" }).click();
    await page.locator("[data-dialogo-cambios]").waitFor({ state: "detached" });
    assert.match(page.url(), /\/142\/editar$/);
    await guardarE.click();
    await page.waitForURL(/\/panel\/contratos\/142$/, { timeout: 30000 });
    assert.deepEqual(E.pedidos.editar.at(-1), { puesto: "Cajera principal" }, "solo se manda lo que cambió (el departamento viejo no se toca)");
    await page.getByText(/Cajera principal/).first().waitFor({ timeout: 15000 });

    // 2c. Ventanas: no se cierran con un clic o toque afuera; sí con Esc y con la X (dialog.jsx, para todas).
    await accion("Cambiar sueldo (convenio)");
    const ventana = page.getByRole("dialog");
    await ventana.getByLabel(/Sueldo nuevo/).fill("5600");
    if (movil) await page.touchscreen.tap(6, 6); else await page.mouse.click(6, 6);
    await dormir(400);
    assert.equal(await ventana.count(), 1, "un clic afuera no cierra la ventana");
    assert.equal(await ventana.getByLabel(/Sueldo nuevo/).inputValue(), "5600", "y no se pierde lo capturado");
    await page.keyboard.press("Escape");
    await ventana.waitFor({ state: "detached", timeout: 5000 });
    await accion("Cambiar sueldo (convenio)");
    await page.getByRole("dialog").getByRole("button", { name: "Cerrar" }).click();
    await page.getByRole("dialog").waitFor({ state: "detached", timeout: 5000 });
    // «Más acciones» es un menú, no una ventana: se cierra al tocar (o hacer clic) afuera.
    await encabezado(page).getByRole("button", { name: "Más acciones" }).click();
    await page.getByRole("menu").waitFor();
    // (02/12/2026) En CI el clic llegaba mientras el menú aún se animaba al abrir y Radix lo ignoraba: se espera a que
    // termine de abrir (data-state=open y sin animación) antes de tocar afuera. La comprobación es la misma.
    await page.waitForFunction(() => { const m = document.querySelector('[role="menu"][data-state="open"]'); return m && m.getAnimations().every((a) => a.playState !== "running"); }, null, { timeout: 5000 });
    if (movil) await page.touchscreen.tap(6, 6); else await page.mouse.click(6, 6);
    await page.getByRole("menu").waitFor({ state: "detached", timeout: 5000 });
    E.contrato.puesto = "Cajera";

    // 2d. Alta en página (una sola hoja): Guardar con faltantes marca todo y baja a la primera sección con errores;
    //     duplicar copia las condiciones y encadena.
    await page.clock.install(); // corre normal hasta que se pausa (regresión INC-012, abajo)
    await page.goto(base + "/panel/contratos/nuevo", { waitUntil: "domcontentloaded" });
    await page.locator("#ct-id_empleado").waitFor({ timeout: 60000 });
    await page.locator("#ct-notas").waitFor();
    // Regresión INC-012: al guardar vacío el foco va a «Persona», pero si la persona ya está escribiendo en otro campo
    // no se le quita (antes llegaba 60 ms después a ciegas). El reloj se pausa para que esa espera ocurra a la mitad de
    // lo que se teclea, siempre.
    await page.clock.pauseAt(Date.now() + 60_000);
    await page.locator("[data-barra-formulario] [data-accion='guardar']").click();
    await page.locator("[data-errores]").waitFor();
    await page.locator("#ct-notas").click();
    await page.keyboard.type("Obra");
    await page.clock.runFor(1000);
    await page.keyboard.type(" de temporada");
    await page.clock.resume();
    assert.equal(await page.evaluate(() => document.activeElement?.id), "ct-notas", "el foco no brinca de campo mientras se escribe");
    assert.equal(await page.locator("#ct-notas").inputValue(), "Obra de temporada", "lo que se escribe tras el error se queda en su campo");
    assert.equal(await valorLista(page, "ct-id_empleado"), "", "y no cae en la lista de personas");
    await page.locator("#ct-notas").fill("");
    // TODOS los campos con error en rojo, el aviso arriba con un enlace por sección y el índice con «Falta N».
    assert.deepEqual((await page.locator("[data-errores] button").allInnerTexts()).map((t) => t.trim()), ["Persona y puesto (2)", "Sueldo y pago (2)", "Documento (2)"]);
    assert.deepEqual(await page.locator("[aria-invalid='true']").evaluateAll((els) => els.map((e) => e.id)),
      ["ct-id_empleado", "ct-puesto", "ct-periodicidad_pago", "ct-salario_base", "ct-tipo_contrato", "ct-fecha_inicio"], "se marcan en rojo todos los que faltan");
    await page.locator("#ct-id_empleado-error").waitFor();
    assert.match(await page.locator("[data-barra-formulario] [data-estado-barra]").innerText(), /Faltan o hay que corregir 6 datos/);
    assert.equal(E.pedidos.crear.length, 0, "no se manda nada con datos faltantes");
    await revisarLectura(page, movil, `nuevo con errores ${sufijo}`);
    await captura(page, `nuevo-errores-${sufijo}`, true);
    // El buscador de personas filtra; con la persona elegida, Guardar baja a la primera sección con errores (Sueldo y
    // pago) y el foco va a su primer campo.
    assert.deepEqual(await opcionesConBusqueda(page, "ct-id_empleado", "TORRES"), ["Ana Torres Ruiz"], "el buscador de personas filtra");
    await elegirEnLista(page, "ct-id_empleado", "ana", "Ana Torres Ruiz");
    assert.equal(await valorLista(page, "ct-id_empleado"), "15");
    assert.equal(await valorLista(page, "ct-puesto"), "Cajera", "al elegir a la persona se sugiere su puesto (del catálogo)");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.locator("[data-barra-formulario] [data-accion='guardar']").click();
    await page.waitForFunction(() => document.activeElement?.id === "ct-salario_base", null, { timeout: 5000 });
    const arriba = await page.locator("[data-panel='sueldo']").evaluate((el) => el.getBoundingClientRect().top);
    assert.ok(arriba >= 0 && arriba < 260, `la pantalla bajó a «Sueldo y pago» (queda a ${Math.round(arriba)} px de arriba)`);
    // Los enlaces del aviso llevan a cada sección (Documento es la última: queda a la vista aunque no llegue hasta arriba).
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.locator("[data-errores] [data-ir-seccion='documento']").click();
    await page.waitForFunction(() => { const t = document.querySelector("[data-panel='documento']").getBoundingClientRect().top; return t >= 0 && t < innerHeight - 200; }, null, { timeout: 5000 });
    // 2e. (28/11/2026) Contrato nuevo: la jornada sale de la ficha (turno «Matutino»), las vacaciones con la antigüedad
    //     real (art. 76, motor del servidor), «Revisar» en ámbar con menos días, rojo con un sueldo menor al mínimo y
    //     «Guardar y ver contrato» lleva al DETALLE del contrato creado.
    await page.goto(base + "/panel/contratos/nuevo", { waitUntil: "domcontentloaded" });
    await page.locator("#ct-id_empleado").waitFor({ timeout: 60000 });
    await captura(page, `nuevo-vacio-${sufijo}`, true);
    await page.locator("#ct-hora_comida_inicio").fill("13:30"); // RH escribe la comida a mano ANTES de elegir a la persona
    await elegirEnLista(page, "ct-id_empleado", "ana", "Ana Torres Ruiz");
    await page.waitForFunction(() => document.querySelector("#ct-hora_salida")?.value === "18:00", null, { timeout: 15000 });
    assert.deepEqual(await Promise.all(["hora_entrada", "hora_salida", "hora_comida_inicio", "hora_comida_fin"].map((c) => page.locator(`#ct-${c}`).inputValue())),
      ["09:00", "18:00", "13:30", "15:00"], "se llena con la jornada del turno sin pisar lo que RH escribió (comida 13:30)");
    assert.match(await page.locator("#ct-hora_entrada-aviso").innerText(), /^Diferente al turno asignado \(09:00–18:00/, "lo escrito difiere del turno: aviso ámbar");
    await page.locator("#ct-hora_comida_inicio").fill("14:00");
    await page.locator("#ct-hora_entrada-nota").getByText("Tomado de su turno «Matutino»").waitFor({ timeout: 5000 });
    assert.equal(await page.locator("#ct-hora_entrada-aviso").count(), 0, "igual al turno: sin aviso");
    await page.locator("#ct-hora_entrada").fill("10:00");
    await page.locator("#ct-hora_entrada-aviso").waitFor();
    // (01/12/2026) El campo en caja del estándar trae transition-colors: se espera a que termine la transición.
    await page.waitForFunction(() => getComputedStyle(document.querySelector("#ct-hora_entrada")).borderBottomColor === "rgb(217, 119, 6)", null, { timeout: 3000 }).catch(() => {});
    const lineaAmbar = await page.locator("#ct-hora_entrada").evaluate((el) => getComputedStyle(el).borderBottomColor);
    assert.equal(lineaAmbar, "rgb(217, 119, 6)", "el borde del horario pasa a ámbar");
    await page.locator("#ct-fecha_inicio").fill(hoy);
    // Ana entró el 01/03/2024 → hoy está en su 3.er año: 16 días (antes el simulado decía 14 / año 2 para todos).
    await page.waitForFunction(() => document.querySelector("#ct-dias_vacaciones")?.value === "16", null, { timeout: 15000 });
    assert.equal((await page.locator("#ct-dias_vacaciones-ayuda").innerText()).trim(), "Por ley le tocan 16 días (año 3 de antigüedad).");
    await page.locator("#ct-dias_vacaciones").fill("10");
    assert.match(await page.locator("#ct-dias_vacaciones-aviso").innerText(), /^Revisar: la ley pide al menos 16 días/);
    await page.locator("#ct-periodicidad_pago").selectOption("Mensual");
    await page.locator("#ct-salario_base").fill("1000");
    // (04/12/2026, decisión del dueño) Menor al mínimo: aviso ámbar (no error) y al guardar pide confirmar Sí/No.
    assert.match(await page.locator("#ct-salario_base-aviso").innerText(), /Menor al salario mínimo general de 2026: \$9,451\.20 al mes/);
    assert.equal(await page.locator("#ct-salario_base-error").count(), 0, "no es error: no se rechaza");
    await page.locator("#ct-tipo_contrato").selectOption("indefinido");
    await revisarLectura(page, movil, `nuevo con avisos ${sufijo}`);
    await captura(page, `nuevo-avisos-${sufijo}`, true);
    {
      const antes = E.pedidos.crear.length;
      await page.locator("[data-barra-formulario] [data-accion='guardar']").click();
      const dialogo = page.getByRole("alertdialog");
      await dialogo.getByText("¿Deseas continuar y guardar el contrato así?").waitFor({ timeout: 10000 });
      await captura(page, `confirmar-minimo-${sufijo}`, false);
      await dialogo.getByRole("button", { name: "No, lo corrijo" }).click();
      await dialogo.waitFor({ state: "hidden" });
      assert.equal(E.pedidos.crear.length, antes, "con «No» no se guarda");
    }
    // Quien entró en abril de 2026 está en su PRIMER año: 12 días.
    await elegirEnLista(page, "ct-id_empleado", "beto", "Beto Ríos Lara");
    await page.locator("#ct-dias_vacaciones-ayuda, #ct-dias_vacaciones-aviso").first().waitFor();
    await page.waitForFunction(() => /año 1 de antigüedad/.test(document.querySelector("[data-campo='ct-dias_vacaciones']")?.innerText ?? ""), null, { timeout: 15000 });
    await page.locator("#ct-salario_base").fill("12000");
    const altasAntes = E.pedidos.crear.length;
    await page.locator("[data-barra-formulario] [data-accion='guardar']").click();
    await page.waitForURL(/\/panel\/contratos\/142$/, { timeout: 30000 });
    await page.locator("[data-vista='detalle-contrato'] [data-tarjeta='sueldo']").waitFor({ timeout: 30000 });
    assert.equal(E.pedidos.crear.length, altasAntes + 1, "se creó el contrato");
    const altaN = E.pedidos.crear.at(-1);
    assert.deepEqual([altaN.id_empleado, altaN.salario_base, altaN.dias_vacaciones], [16, 12000, 10], "lo capturado se manda (10 días: se puede guardar con «Revisar»)");
    // Al cambiar de persona se toma SU jornada (08:00–17:00, comida 13:00–14:00), salvo lo que RH escribió a mano: la
    // entrada (10:00) y el inicio de la comida (14:00).
    assert.equal(altaN.horario, "Entrada: 10:00 | Salida: 17:00 | Comida: 14:00 - 14:00");

    await page.goto(base + "/panel/contratos/nuevo?duplicar=142", { waitUntil: "domcontentloaded" });
    await page.locator("#ct-puesto").waitFor({ timeout: 60000 });
    await page.waitForFunction(() => document.querySelector("#ct-puesto")?.dataset.valor === "Cajera", null, { timeout: 15000 });
    assert.equal(await page.locator("#ct-periodicidad_pago").inputValue(), "Quincenal");
    assert.equal(await page.locator("#ct-salario_base").inputValue(), "5250");
    await captura(page, `duplicar-${sufijo}`, true);
    await page.locator("#ct-tipo_contrato").selectOption("indefinido");
    await page.locator("[data-barra-formulario] [data-accion='guardar']").click();
    await page.waitForURL(/\/panel\/contratos\/142$/, { timeout: 30000 });
    const altaC = E.pedidos.crear.at(-1);
    assert.deepEqual([altaC.id_empleado, altaC.tipo_contrato, altaC.salario_base, altaC.periodicidad_pago, altaC.es_renovacion, altaC.contrato_anterior_id, altaC.horario, altaC.modalidad_trabajo, altaC.puesto, altaC.departamento],
      [15, "indefinido", 5250, "Quincenal", 1, 142, "Entrada: 08:00 | Salida: 16:00 | Comida: 12:00 - 12:30", "presencial", "Cajera", "Ventas"], "duplicar conserva puesto y el departamento viejo");
    E = estadoInicial();
    await page.goto(base + "/panel/contratos/142", { waitUntil: "domcontentloaded" });
    await page.locator("[data-tarjeta='sueldo']").waitFor({ timeout: 30000 });

    if (completo) {
      // 3. Firmas.
      await accion("Firmar como empresa");
      await page.getByRole("dialog").getByRole("button", { name: "Firmar contrato" }).click();
      await verPestana(page, "firmas");
      await page.locator("[data-firma='firmado']").waitFor({ timeout: 15000 });
      await verPestana(page, "historial");
      await page.locator("[data-tarjeta='historial']").getByText("Firmó la empresa: Laura Ríos").waitFor();
      const menuFirmado = await menuFicha(page);
      assert.ok(menuFirmado.includes("Mandar a firmar") && !menuFirmado.includes("Firmar como empresa"), `después de firmar la empresa queda «Mandar a firmar»: ${menuFirmado}`);
      await accion("Mandar a firmar");
      await page.getByRole("dialog").getByRole("button", { name: "Generar enlace de firma" }).click();
      await page.locator("[data-enlace-firma]").waitFor({ timeout: 60000 });
      assert.match(await page.locator("[data-enlace-firma]").innerText(), /\/firmar\/tok-demo-123$/);
      assert.deepEqual([E.pedidos.preparar, E.pedidos.solicitud], [1, 1], "congela el texto y crea la solicitud de firma");
      await revisarFicha(page, movil, `enlace de firma ${sufijo}`);
      await captura(page, `mandar-a-firmar-${sufijo}`);
      await page.getByRole("dialog").getByRole("button", { name: "Listo" }).click();
      await verPestana(page, "firmas");
      await page.locator("[data-firma='enviado']").waitFor({ timeout: 15000 });
      await page.getByText("Esperando la firma de la persona").first().waitFor({ timeout: 15000 }).catch(() => assert.ok(movil, "el encabezado dice que espera la firma"));

      // 4. Convenio.
      await accion("Cambiar sueldo (convenio)");
      const dlg = page.getByRole("dialog");
      await dlg.getByLabel(/Sueldo nuevo/).fill("5500");
      await dlg.getByLabel("Motivo (opcional)").fill("Revisión anual");
      await dlg.locator("[data-sueldo-actual]").getByText("$5,500.00 a la quincena").waitFor();
      await revisarFicha(page, movil, `convenio ${sufijo}`);
      await captura(page, `convenio-${sufijo}`);
      await dlg.getByRole("button", { name: "Guardar convenio" }).click();
      await verPestana(page, "contrato");
      await page.locator("[data-tarjeta='sueldo'] [data-sueldo-destacado]").getByText("$11,000").waitFor({ timeout: 15000 });
      assert.deepEqual([E.pedidos.convenio[0].salario_nuevo, E.pedidos.convenio[0].fecha_efectiva, E.pedidos.convenio[0].motivo], [5500, hoy, "Revisión anual"]);
      await verPestana(page, "historial");
      await page.locator("[data-tarjeta='historial']").getByText("Convenio: sueldo $5,250.00 → $5,500.00").waitFor();
      await verPestana(page, "convenios");
      await page.locator("[data-tarjeta='convenios'] tr").filter({ hasText: "$5,250.00" }).filter({ hasText: "$5,500.00" }).waitFor();
      await verPestana(page, "historial");
      await revisarFicha(page, movil, `detalle después ${sufijo}`);
      await captura(page, `detalle-firmas-convenio-${sufijo}`, true);
    }

    // 5. Revisar sueldos y el aviso de la nómina.
    await page.goto(base + "/panel/nomina/5", { waitUntil: "domcontentloaded" });
    await page.locator("[data-aviso='sueldos-por-revisar']").waitFor({ timeout: 60000 });
    await page.getByText(/Carla Paz Medina/).first().waitFor();
    await page.locator("[data-periodicidad-por-confirmar]").getByText(/Dora Gil Mora: contrato CT-2026-0007 dice «quincenal»/).waitFor();
    assert.equal(await page.getByRole("button", { name: "Autorizar y enviar recibos" }).isDisabled(), true, "no se autoriza con sueldos por revisar");
    await captura(page, `nomina-bloqueada-${sufijo}`);
    await page.locator("[data-aviso='sueldos-por-revisar']").getByRole("link", { name: "Revisar sueldos" }).click();
    // (05/12/2026) Desde la nómina se abre con ?volver= para regresar con «← Volver a la nómina».
    await page.waitForURL(/\/panel\/contratos\/revisar-sueldos\?volver=%2Fpanel%2Fnomina%2F\d+$/, { timeout: 30000 });
    await page.getByRole("link", { name: /Volver a la nómina/ }).or(page.getByRole("button", { name: /Volver a la nómina/ })).first().waitFor({ timeout: 15000 });
    await page.locator("[data-diferencia='17']").waitFor({ timeout: 30000 });
    await page.locator("[data-diferencia='17']").getByText("$6,000.00 a la quincena").waitFor();
    // Periodicidad por confirmar: cómo se paga hoy y cómo quedaría como dice.
    const per = page.locator("[data-periodicidad='7']");
    await per.getByText("$5,000.00 «quincenal»").waitFor();
    await per.getByText("Se paga como mensual: $5,000.00 al mes = $2,500.00 a la quincena").waitFor();
    await per.getByText("Si es por quincena (como dice): $10,000.00 al mes = $5,000.00 a la quincena").waitFor();
    await per.getByRole("button", { name: "Es por quincena (como dice)" }).waitFor();
    await per.getByRole("button", { name: "Era mensual" }).waitFor();
    await page.locator("[data-diferencia='17']").getByText(/\$13,000\.00 al mes \(= \$6,500\.00 a la quincena\)/).waitFor();
    // (01/12/2026) Homologada (docs/homologacion.md): secciones planas y tablas estándar de 13 px.
    await revisarFicha(page, movil, `revisar sueldos ${sufijo}`);
    assert.ok(await page.locator("[data-seccion='periodicidad'] table th").filter({ hasText: "Se paga como" }).count(), "revisar sueldos: periodicidad en tabla");
    await captura(page, `revisar-sueldos-${sufijo}`, true);
    if (completo) {
      await per.getByRole("button", { name: "Es por quincena (como dice)" }).click();
      await page.getByRole("dialog").getByText(/queda en \$5,000\.00 quincenal \(\$10,000\.00 al mes = \$5,000\.00 a la quincena\)\. El monto no cambia/).waitFor();
      await captura(page, `periodicidad-confirmar-${sufijo}`);
      await page.getByRole("dialog").getByRole("button", { name: "Confirmar" }).click();
      await page.locator("[data-seccion='periodicidad']").waitFor({ state: "detached", timeout: 15000 });
      assert.deepEqual(E.pedidos.periodicidad[0], { id_empresa: 7, id_empleado: 18, id_contrato: 7, decision: "como_dice" });
      await page.locator("[data-diferencia='17']").getByRole("button", { name: "Usar el del contrato" }).click();
      await page.getByRole("dialog").getByText(/La ficha queda en \$6,500\.00 a la quincena/).waitFor();
      await page.getByRole("dialog").getByRole("button", { name: "Confirmar" }).click();
      await page.locator("[data-vacio]").waitFor({ timeout: 15000 });
      assert.deepEqual(E.pedidos.resolver[0], { id_empresa: 7, id_empleado: 17, decision: "usar_contrato" });
    }

    // 6. Editor de plantillas de contrato.
    await page.goto(base + "/panel/gestion-documental/plantillas/editor?categoria=Contrato", { waitUntil: "domcontentloaded" });
    await page.locator("[data-panel-contrato]").waitFor({ timeout: 60000 });
    await page.getByLabel("Se usa para").selectOption("indefinido");
    const panel = page.locator("[data-panel-contrato]");
    for (const t of ["Sueldo", "Sueldo con letra", "Periodicidad", "Fecha de inicio", "Horario", "Prestaciones", "Nombre completo", "CURP", "RFC", "Domicilio", "Razón social", "Representante", "Domicilio fiscal"]) {
      await panel.getByRole("button", { name: t, exact: true }).waitFor();
    }
    const alto48 = await panel.locator("[data-variable]").evaluateAll((els) => els.every((e) => e.getBoundingClientRect().height >= 47.5));
    assert.ok(alto48, "botones de datos ≥ 48 px");
    const editor = page.locator("[contenteditable]");
    await editor.click();
    await page.keyboard.type("Salario: ");
    await panel.getByRole("button", { name: "Sueldo con letra", exact: true }).click();
    assert.match(await editor.innerText(), /\{\{contrato\.sueldo_letra\}\}/);
    if (completo) {
      await page.getByRole("button", { name: "Vista previa con un empleado" }).click();
      await page.locator("[data-resultado-vista-previa]").getByText(/CINCO MIL DOSCIENTOS CINCUENTA PESOS 00\/100 M\.N\./).waitFor({ timeout: 15000 });
      assert.match(E.pedidos.vistaPrevia[0], /\{\{contrato\.sueldo_letra\}\}/, "el servidor llena el texto que se está editando");
    }
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(desborde <= 1, `editor ${sufijo}: scroll horizontal`);
    await captura(page, `editor-plantilla-contrato-${sufijo}`, true);

    // Plantillas base (pestaña Contratos).
    await page.goto(base + "/panel/gestion-documental/plantillas?pestana=contratos", { waitUntil: "domcontentloaded" });
    await page.locator("[data-base='indeterminado']").waitFor({ timeout: 60000 });
    await page.locator("[data-base='indeterminado']").getByText(/Revísala con tu abogado/).waitFor();
    await captura(page, `plantillas-base-${sufijo}`, true);

    assert.deepEqual(errores.filter((m) => !ignorar(m)), [], `errores: ${errores.join(" | ")}`);
    await ctx.close();
    console.log(`✔ ${sufijo}: lista → detalle, editar en una sola hoja (catálogos con buscador, crear puesto, valor viejo conservado, solo lo cambiado, aviso al salir), ventanas que no se cierran afuera, alta (guardar con faltantes marca todo y baja a la sección; foco INC-012) y duplicar, ${completo ? "firmas, convenio, " : ""}revisar sueldos, nómina bloqueada, editor de plantillas; letra, botones, sin desborde ni degradados`);
  }
  ok = true;
  console.log("verify-contratos: todo bien");
} finally {
  await browser.close();
  cerrar();
  await dormir(100);
  if (!ok) process.exitCode = 1;
}
