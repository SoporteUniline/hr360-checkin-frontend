// Candado automático del SISTEMA DE DISEÑO (28/11/2026, mockup aprobado; docs/sistema-diseno.md). Revisa src/ (sin la
// página pública: components/landing, app/home, app/(public), app/(landing)) y FALLA si aparece algo nuevo de esto:
//   degradado          bg-gradient-*, linear-gradient(, radial-gradient(  → sin degradados, nunca.
//   peso-800           font-extrabold, font-black, font-weight 800/900     → títulos en 700.
//   boton-no-azul      un <Button> con fondo de otro color en className (bg-green-600, bg-[#2563EB]…) o la variante
//                      «reactivate»                                       → usa variant="default" (azul) u otra variante.
//   primario-propio    --primary: en un .module.css                        → el color sale de globals.css.
//   fondo-decorativo   bg-<color>-50/100/200 (rosa, verde, morado…) en los archivos YA MIGRADOS (lista MIGRADOS y
//                      todo src/components/formulario)                     → el color solo dice estado.
//   (16/12/2026, «Decisiones definitivas», docs/sistema-diseno.md §10)
//   boton-color-propio     un <button> propio pintado de verde o rojo (bg-green/emerald/red/rose-500…700)
//                          → el color por intención sale de BotonTexto (variante «exito» / «peligro…»).
//   intencion-color        <BotonTexto accion="aprobar|reactivar|restaurar"> sin variante="exito" (regla 7: verde),
//                          o accion="eliminar|rechazar" con variante primario/exito/azul (regla 7: rojo).
//   alta-fuera-encabezado  un «Nuevo…»/BotonAlta/accion="crear" dentro de <BarraTabla …> o de <FilaFiltros>…</FilaFiltros>
//                          → el alta va arriba a la derecha del encabezado (regla 5: EncabezadoPagina `alta` / AltaEncabezado).
//   (17/12/2026, homologación fase 1, mockup aprobado por el dueño)
//   alta-en-acciones       el botón de crear (<BotonAlta>, accion="crear" o un botón con «+» / Icono={Plus}) dentro de
//                          `acciones` de <EncabezadoPagina>: ahí baja debajo del título en celular → va en `alta`.
//   filtro-propio          buscador (type="search") sin la caja estándar BUSCADOR_CAMPO, o <select>/<input> propio dentro
//                          de <FilaFiltros> sin SELECT_FILTRO_NATIVO → usa tabla/estandar/Filtros.jsx (regla 3).
//
// ¿Y lo que ya existía? Está en scripts/candado-diseno.excepciones.json: cuántas veces aparece cada regla en cada
// archivo HOY. El candado es un TRINQUETE: si un archivo tiene MÁS de lo anotado (o aparece un archivo nuevo), falla;
// si tiene menos, avisa para bajar el número. Así es estricto con lo nuevo sin romper CI hoy.
//
// Uso:
//   node scripts/candado-diseno.mjs               revisa (sale con 1 si hay algo nuevo)
//   node scripts/candado-diseno.mjs --actualizar  baja los números de la lista a lo que hay hoy (NUNCA los sube)
// Pruebas de las reglas: node --test scripts/test-candado-diseno.mjs
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(REPO, "src");
const ARCHIVO_EXCEPCIONES = path.join(REPO, "scripts/candado-diseno.excepciones.json");

/** Carpetas de la página pública (tienen su propio estilo aprobado): no se revisan. */
export const PUBLICAS = ["src/components/landing/", "src/app/home/", "src/app/(public)/", "src/app/(landing)/"];

/** Archivos ya migrados al sistema de diseño: aquí además se prohíben los fondos de color decorativos. */
export const MIGRADOS = [
  "src/app/panel/contratos/formulario/FormularioContrato.jsx",
  "src/app/panel/contratos/formulario/campos.jsx",
  "src/app/panel/empleados/FormularioEmpleado.jsx",
  "src/app/panel/empleados/EncabezadoFicha.jsx",
  "src/app/panel/empleados/tabs/TabJornada.jsx",
  "src/app/panel/empleados/tabs/TabContactosEmergencia.jsx",
  "src/app/panel/catalogos/puestos/PositionFormDialog.jsx",
  "src/components/nomina/RegistrarPrestamo.jsx",
  "src/components/NewActaModal.jsx",
  "src/app/panel/permisos/PermisoDialog.jsx",
  // (28/11/2026) Permiso y acta en página propia (las dos ventanas de arriba quedaron sin uso).
  "src/app/panel/permisos/formulario/FormularioPermiso.jsx",
  "src/app/panel/permisos/formulario/PaginaPermiso.jsx",
  "src/app/panel/actas-administrativas/formulario/FormularioActa.jsx",
  "src/app/panel/actas-administrativas/formulario/PaginaActa.jsx",
  // (28/11/2026, estilo ADAMIA) Todo Permisos: lista, tabla, detalle y las piezas del formulario.
  "src/app/panel/permisos/page.jsx",
  "src/app/panel/permisos/PermisosTable.jsx",
  "src/app/panel/permisos/IconoTipo.jsx",
  "src/app/panel/permisos/CamposQuePaso.jsx",
  "src/app/panel/permisos/[id]/DetallePermiso.jsx",
  "src/components/lista/TarjetasFiltro.jsx",
  "src/components/lista/SelectorSuave.jsx",
  // (29/11/2026, estilo ADAMIA) Empleados: alta y edición en página por pestañas, detalle y las piezas de la ficha.
  "src/app/panel/empleados/tabs/TabPersonales.jsx",
  "src/app/panel/empleados/tabs/TabLaborales.jsx",
  "src/app/panel/empleados/tabs/TabNomina.jsx",
  "src/app/panel/empleados/tabs/TabCuentasBancarias.jsx",
  "src/app/panel/empleados/tabs/TabReconocimiento.jsx",
  "src/app/panel/empleados/tabs/PagoNominaEmpleado.jsx",
  "src/app/panel/empleados/formulario/CampoLista.jsx",
  "src/app/panel/empleados/formulario/PestanasFicha.jsx",
  "src/app/panel/empleados/formulario/SeccionFicha.jsx",
  "src/app/panel/empleados/formulario/VentanaAltaCatalogoEmpleado.jsx",
  "src/app/panel/empleados/[id]/DetalleEmpleado.jsx",
  "src/app/panel/empleados/[id]/editar/EditarEmpleado.jsx",
  "src/app/panel/empleados/nuevo/NuevoEmpleadoPagina.jsx",
  // (29/11/2026, estilo ADAMIA) Reporte de horas: encabezado, filtros en línea, tarjetas, resumen por persona y día por día.
  "src/app/panel/reporte-horas/page.jsx",
  "src/app/panel/reporte-horas/ResumenLey.jsx",
  "src/app/panel/reporte-horas/FiltrosReporte.jsx",
  "src/app/panel/reporte-horas/TarjetasTotales.jsx",
  "src/app/panel/reporte-horas/TablaResumen.jsx",
  "src/app/panel/reporte-horas/HojaDiaPorDia.jsx",
  "src/app/panel/reporte-horas/SelectorPersonas.jsx",
  // (05/12/2026, estándar del panel) Ventas: prospectos (lista, tablero, Hoy, ficha, alta, importar) y partners.
  "src/app/dashboard/prospectos/page.jsx",
  "src/app/dashboard/prospectos/piezas.jsx",
  "src/app/dashboard/prospectos/Tablero.jsx",
  "src/app/dashboard/prospectos/AvisosWhatsapp.jsx",
  "src/app/dashboard/prospectos/[id]/page.jsx",
  "src/app/dashboard/prospectos/nuevo/page.jsx",
  "src/app/dashboard/prospectos/importar/page.jsx",
  "src/app/dashboard/partners/page.jsx",
  "src/app/dashboard/partners/FormularioPartner.jsx",
  "src/app/dashboard/partners/[id]/page.jsx",
  "src/app/dashboard/partners/nuevo/page.jsx",
  "src/app/dashboard/partners/[id]/editar/page.jsx",
  // (15/12/2026, maqueta «Correos y reuniones») Invitaciones y correos con documentos del Super Admin.
  "src/app/dashboard/correos-reuniones/page.jsx",
  "src/app/dashboard/correos-reuniones/Destinatarios.jsx",
  "src/app/dashboard/correos-reuniones/Adjuntos.jsx",
  "src/app/dashboard/correos-reuniones/VistaPrevia.jsx",
  "src/app/dashboard/correos-reuniones/Enviados.jsx",
  // (15/12/2026, maqueta «Propuesta ADAMIA») Selector de Cotizaciones y la propuesta después de la reunión.
  "src/app/panel/cotizaciones/SelectorTipo.jsx",
  "src/app/panel/cotizaciones/propuesta/page.jsx",
  "src/app/panel/cotizaciones/propuesta/ParaQuien.jsx",
  "src/app/panel/cotizaciones/propuesta/Empleados.jsx",
];
const esMigrado = (ruta) => MIGRADOS.includes(ruta) || ruta.startsWith("src/components/formulario/");

const COLORES_DECORATIVOS = "pink|rose|green|emerald|teal|purple|violet|fuchsia|indigo|cyan|sky|lime|amber|orange|yellow|blue";
// Fondos que no son «otro color» en un botón (blanco, transparente, los grises del sistema o el azul de marca).
const FONDOS_PERMITIDOS_BOTON = /^bg-(brand|white|transparent|franja|fondo-pagina|borde|peligro-suave)\b/;

const contar = (texto, re) => (texto.match(re) ?? []).length;

/** Las etiquetas de apertura <Button …> completas (respeta llaves y comillas: `onClick={() => x}` no la corta). */
export function etiquetasBoton(texto) {
  const etiquetas = [];
  let i = texto.indexOf("<Button");
  while (i !== -1) {
    const siguiente = texto[i + 7];
    if (/[\s>/]/.test(siguiente ?? "")) {
      let llaves = 0;
      let comilla = null;
      let j = i + 7;
      for (; j < texto.length; j++) {
        const c = texto[j];
        if (comilla) { if (c === comilla && texto[j - 1] !== "\\") comilla = null; continue; }
        if (c === '"' || c === "'" || c === "`") comilla = c;
        else if (c === "{") llaves++;
        else if (c === "}") llaves--;
        else if (c === ">" && llaves === 0) break;
      }
      etiquetas.push(texto.slice(i, j + 1));
    }
    i = texto.indexOf("<Button", i + 7);
  }
  return etiquetas;
}

/** Las etiquetas de apertura de un componente o elemento (<BotonTexto …>, <button …>), completas como etiquetasBoton. */
export function etiquetas(texto, nombre) {
  const salida = [];
  const abre = `<${nombre}`;
  let i = texto.indexOf(abre);
  while (i !== -1) {
    if (/[\s>/]/.test(texto[i + abre.length] ?? "")) {
      let llaves = 0;
      let comilla = null;
      let j = i + abre.length;
      for (; j < texto.length; j++) {
        const c = texto[j];
        if (comilla) { if (c === comilla && texto[j - 1] !== "\\") comilla = null; continue; }
        if (llaves === 0 && (c === '"' || c === "'")) comilla = c;
        else if (c === "{") llaves++;
        else if (c === "}") llaves--;
        else if (c === ">" && llaves === 0) break;
      }
      salida.push(texto.slice(i, j + 1));
    }
    i = texto.indexOf(abre, i + abre.length);
  }
  return salida;
}

/** Bloques <FilaFiltros …>…</FilaFiltros> completos. */
const bloquesFiltros = (texto) => texto.match(/<FilaFiltros[\s>][\s\S]*?<\/FilaFiltros>/g) ?? [];
const VERDE_ROJO = /(^|[\s"'`{])bg-(green|emerald|red|rose)-(500|600|700)\b/;
const ES_ALTA = /\bNuev[oa]s?\b|<BotonAlta\b|accion=["']crear["']/;
/** Las piezas que DEFINEN el color por intención y los filtros: no se cuentan a sí mismas. */
const PIEZAS_ESTANDAR = ["src/components/tabla/estandar/", "src/components/ui/"];

/** El valor de la prop `acciones={…}` de una etiqueta de apertura (o "" si no la tiene). */
export function propAcciones(etiqueta) {
  const i = etiqueta.search(/\bacciones=\{/);
  if (i < 0) return "";
  let llaves = 0;
  for (let j = etiqueta.indexOf("{", i); j < etiqueta.length; j++) {
    if (etiqueta[j] === "{") llaves++;
    else if (etiqueta[j] === "}" && --llaves === 0) return etiqueta.slice(i, j + 1);
  }
  return etiqueta.slice(i);
}
/** `acciones={botones}` → también el `const botones = …;` del archivo (el alta puede venir en una variable). */
function conVariable(texto, valor) {
  const id = valor.match(/^acciones=\{\s*([A-Za-z_$][\w$]*)\s*\}$/)?.[1];
  if (!id) return valor;
  const def = texto.match(new RegExp(`\\bconst\\s+${id}\\s*=([\\s\\S]*?);\\s*\\n`));
  return def ? `${valor} ${def[1]}` : valor;
}
const ALTA_EN_ACCIONES = /<BotonAlta\b|accion=["']crear["']|Icono=\{Plus\}|<Plus\b/g;

/** Cuenta las reglas de intención (16/12/2026) y la del alta en acciones (17/12/2026) en un archivo .jsx/.js. */
export function reglasIntencion(texto, ruta) {
  if (!/\.(jsx?|mjs)$/.test(ruta) || PIEZAS_ESTANDAR.some((p) => ruta.startsWith(p))) return {};
  const botonesTexto = etiquetas(texto, "BotonTexto");
  const verdeSin = botonesTexto.filter((e) => /accion=["'](aprobar|reactivar|restaurar)["']/.test(e) && !/variante=["']exito["']/.test(e)).length;
  const rojoCon = botonesTexto.filter((e) => /accion=["'](eliminar|rechazar)["']/.test(e) && /variante=["'](primario|exito|azul)["']/.test(e)).length;
  const filtros = bloquesFiltros(texto);
  const altaEnBarra = etiquetas(texto, "BarraTabla").filter((e) => ES_ALTA.test(e)).length + filtros.filter((b) => ES_ALTA.test(b)).length;
  const buscadorSinCaja = [...etiquetas(texto, "Input"), ...etiquetas(texto, "input")].filter((e) => /type=["']search["']/.test(e) && !/BUSCADOR_CAMPO/.test(e)).length;
  const controlPropio = filtros.reduce((n, b) => n + [...etiquetas(b, "select"), ...etiquetas(b, "input")].filter((e) => !/SELECT_FILTRO_NATIVO|type=["'](checkbox|radio)["']/.test(e)).length, 0);
  return {
    "boton-color-propio": etiquetas(texto, "button").filter((e) => VERDE_ROJO.test(e)).length,
    "intencion-color": verdeSin + rojoCon,
    "alta-fuera-encabezado": altaEnBarra,
    "alta-en-acciones": etiquetas(texto, "EncabezadoPagina").reduce((n, e) => n + contar(conVariable(texto, propAcciones(e)), ALTA_EN_ACCIONES), 0),
    "filtro-propio": buscadorSinCaja + controlPropio,
  };
}

/** ¿Este <Button …> pinta un fondo de otro color o usa la variante quitada? */
export function botonNoAzul(etiqueta) {
  if (/variant=["']reactivate["']/.test(etiqueta)) return true;
  const clases = (etiqueta.match(/className=(?:"([^"]*)"|\{`([^`]*)`\}|\{"([^"]*)"\})/) ?? []).slice(1).find(Boolean) ?? "";
  return clases.split(/\s+/).some((c) => c.startsWith("bg-") && !FONDOS_PERMITIDOS_BOTON.test(c));
}

/** Cuenta cada regla en el texto de un archivo. ruta: relativa al repo, con «/». */
export function contarReglas(texto, ruta) {
  const r = {
    degradado: contar(texto, /bg-gradient-|linear-gradient\(|radial-gradient\(/g),
    "peso-800": contar(texto, /\bfont-(extrabold|black)\b|font-weight:\s*(800|900)\b|fontWeight:\s*["']?(800|900)\b|font-\[(800|900)\]/g),
    "boton-no-azul": /\.(jsx?|mjs)$/.test(ruta) ? etiquetasBoton(texto).filter(botonNoAzul).length : 0,
    "primario-propio": ruta.endsWith(".module.css") ? contar(texto, /--primary\s*:/g) : 0,
    "fondo-decorativo": esMigrado(ruta) ? contar(texto, new RegExp(`\\bbg-(${COLORES_DECORATIVOS})-(50|100|200)\\b`, "g")) : 0,
    ...reglasIntencion(texto, ruta),
  };
  return Object.fromEntries(Object.entries(r).filter(([, n]) => n > 0));
}

/** Compara lo contado con las excepciones. → { nuevos: [texto], bajaron: [texto] } */
export function compararConExcepciones(conteos, excepciones) {
  const nuevos = [];
  const bajaron = [];
  for (const [ruta, reglas] of Object.entries(conteos)) {
    for (const [regla, n] of Object.entries(reglas)) {
      const permitido = excepciones[regla]?.[ruta] ?? 0;
      if (n > permitido) nuevos.push(`${regla}: ${ruta} tiene ${n} (permitido ${permitido})`);
    }
  }
  for (const [regla, archivos] of Object.entries(excepciones)) {
    if (regla.startsWith("_")) continue;
    for (const [ruta, permitido] of Object.entries(archivos)) {
      const n = conteos[ruta]?.[regla] ?? 0;
      if (n < permitido) bajaron.push(`${regla}: ${ruta} ahora tiene ${n} (la lista dice ${permitido})`);
    }
  }
  return { nuevos, bajaron };
}

function archivos(dir) {
  const salida = [];
  for (const nombre of readdirSync(dir)) {
    const completo = path.join(dir, nombre);
    if (statSync(completo).isDirectory()) salida.push(...archivos(completo));
    else if (/\.(jsx?|mjs|css)$/.test(nombre)) salida.push(completo);
  }
  return salida;
}

/** Cuenta todo src/ (sin lo público). → { ruta: { regla: n } } */
export function contarSrc() {
  const conteos = {};
  for (const completo of archivos(SRC)) {
    const ruta = path.relative(REPO, completo).split(path.sep).join("/");
    if (PUBLICAS.some((p) => ruta.startsWith(p))) continue;
    const r = contarReglas(readFileSync(completo, "utf8"), ruta);
    if (Object.keys(r).length) conteos[ruta] = r;
  }
  return conteos;
}

const leerExcepciones = () => JSON.parse(readFileSync(ARCHIVO_EXCEPCIONES, "utf8"));

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const conteos = contarSrc();
  const excepciones = leerExcepciones();
  const { nuevos, bajaron } = compararConExcepciones(conteos, excepciones);
  if (process.argv.includes("--actualizar")) {
    if (nuevos.length) {
      console.error("✖ No se actualiza: hay casos NUEVOS. Corrígelos (la lista solo puede bajar):\n  " + nuevos.join("\n  "));
      process.exit(1);
    }
    for (const [regla, lista] of Object.entries(excepciones)) {
      if (regla.startsWith("_")) continue;
      for (const ruta of Object.keys(lista)) {
        const n = conteos[ruta]?.[regla] ?? 0;
        if (n) lista[ruta] = n; else delete lista[ruta];
      }
    }
    writeFileSync(ARCHIVO_EXCEPCIONES, JSON.stringify(excepciones, null, 2) + "\n");
    console.log(`✔ Lista de excepciones al día (${bajaron.length} renglones bajaron).`);
    process.exit(0);
  }
  if (bajaron.length) console.log("ℹ Ya hay menos casos que en la lista; bájala con «node scripts/candado-diseno.mjs --actualizar»:\n  " + bajaron.join("\n  "));
  if (nuevos.length) {
    console.error("✖ Candado del sistema de diseño (docs/sistema-diseno.md): casos nuevos.\n  " + nuevos.join("\n  "));
    process.exit(1);
  }
  const total = Object.entries(excepciones).filter(([k]) => !k.startsWith("_")).reduce((a, [, l]) => a + Object.values(l).reduce((x, y) => x + y, 0), 0);
  console.log(`✔ Candado del sistema de diseño: nada nuevo (${total} casos viejos en la lista de excepciones, por migrar).`);
}
