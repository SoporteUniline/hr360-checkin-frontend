// Plantillas de Excel de /blog/recursos (05/12/2026, docs/marketing-rh.md), con exceljs (ya instalado). Cada libro trae:
//   - Hoja «Instrucciones» primero: para qué sirve, pasos, leyenda de colores y la nota de ADAMIA.
//   - Celdas de captura en amarillo claro, fórmulas en gris (bloqueadas a la vista, no con contraseña) y filas de EJEMPLO
//     marcadas en la columna «Ejemplo» y en cursiva: se borran o se sobrescriben.
//   - Listas desplegables (validación de datos), formato condicional, encabezados fijos y listo para imprimir
//     (horizontal, ajustado a 1 página de ancho, títulos repetidos y pie «ADAMIA · Recursos RH»).
// NO compiten con los módulos de ADAMIA (sin asistencia, nómina, vacaciones, aguinaldo, finiquito, permisos, clima ni
// inducción): la prueba scripts/test-recursos.mjs lo revisa.
// Las fórmulas usan solo funciones de Excel 2010+ (IF, IFERROR, SUM, SUMIFS, COUNTIF(S), AVERAGEIFS, INDEX/MATCH, RANK,
// SUMPRODUCT) y se protegen de celdas vacías para no mostrar errores.

export const AZUL = "FF2C56E8";
const TINTA = "FF0B1033";
const CAPTURA = "FFFFF8DB";
const FORMULA = "FFF1F5F9";
const EJEMPLO = "FFEEF2FF";
const BORDE = { style: "thin", color: { argb: "FFD5DBE7" } };
const BORDES = { top: BORDE, left: BORDE, bottom: BORDE, right: BORDE };
const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
export const NOTA_ADAMIA = "Plantilla gratuita de ADAMIA (adamia.com.mx/blog/recursos). Revísala y adáptala a tu empresa.";

const col = (n) => { let s = ""; for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s; return s; };
const lista = (valores) => ({ type: "list", allowBlank: true, formulae: [`"${valores.join(",")}"`], showErrorMessage: true, errorStyle: "warning", errorTitle: "Valor fuera de la lista", error: `Elige: ${valores.join(", ")}` });
const listaRango = (rango) => ({ type: "list", allowBlank: true, formulae: [rango], showErrorMessage: true, errorStyle: "warning", error: "Elige un valor de la lista." });
const entero = (min, max) => ({ type: "whole", operator: "between", allowBlank: true, formulae: [min, max], showErrorMessage: true, errorTitle: "Número fuera de rango", error: `Escribe un número entero de ${min} a ${max}.` });
const decimal = (min, max) => ({ type: "decimal", operator: "between", allowBlank: true, formulae: [min, max], showErrorMessage: true, error: `Escribe un número de ${min} a ${max}.` });

/** Libro con propiedades y cálculo completo al abrir (Excel recalcula las fórmulas). */
async function libroNuevo(titulo) {
  const { default: ExcelJS } = await import("exceljs");
  const wb = new ExcelJS.Workbook();
  wb.creator = "ADAMIA";
  wb.title = titulo;
  wb.company = "ADAMIA";
  wb.created = new Date("2026-12-05T12:00:00Z");
  wb.modified = wb.created;
  wb.calcProperties = { fullCalcOnLoad: true };
  return wb;
}

function hoja(wb, nombre, { horizontal = true, filasTitulo = null, color = AZUL } = {}) {
  const h = wb.addWorksheet(nombre, {
    properties: { tabColor: { argb: color }, defaultRowHeight: 18 },
    pageSetup: { paperSize: 1, orientation: horizontal ? "landscape" : "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.4, right: 0.4, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 }, ...(filasTitulo ? { printTitlesRow: filasTitulo } : {}) },
    headerFooter: { oddFooter: `&L&8ADAMIA · Recursos RH&C&8${nombre}&R&8Página &P de &N` },
    views: [{ showGridLines: false }],
  });
  return h;
}

/** Banda de título de una hoja (filas 1 y 2). */
function titulo(h, texto, subtitulo, ancho) {
  h.mergeCells(1, 1, 1, ancho);
  h.mergeCells(2, 1, 2, ancho);
  const t = h.getCell(1, 1);
  t.value = texto;
  t.font = { name: "Calibri", size: 16, bold: true, color: { argb: "FFFFFFFF" } };
  t.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AZUL } };
  t.alignment = { vertical: "middle", indent: 1 };
  h.getRow(1).height = 30;
  const s = h.getCell(2, 1);
  s.value = subtitulo;
  s.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF4B5563" } };
  s.alignment = { vertical: "middle", indent: 1, wrapText: true };
  h.getRow(2).height = 30;
}

/** Encabezados de tabla en la fila `fila`. columnas: [{ t, w }] */
function encabezados(h, fila, columnas, { desde = 1 } = {}) {
  columnas.forEach((c, i) => {
    const celda = h.getCell(fila, desde + i);
    celda.value = c.t;
    celda.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
    celda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: TINTA } };
    celda.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    celda.border = BORDES;
    if (c.w) h.getColumn(desde + i).width = c.w;
  });
  h.getRow(fila).height = 32;
}

function estilo(celda, tipo, { formato, ejemplo = false } = {}) {
  celda.border = BORDES;
  celda.fill = { type: "pattern", pattern: "solid", fgColor: { argb: tipo === "formula" ? FORMULA : ejemplo ? EJEMPLO : CAPTURA } };
  celda.alignment = { vertical: "middle", wrapText: tipo !== "formula" };
  if (formato) celda.numFmt = formato;
  if (tipo === "formula") celda.font = { color: { argb: "FF1F2937" }, bold: false };
  if (ejemplo && tipo !== "formula") celda.font = { italic: true, color: { argb: "FF3B4A7A" } };
}

const PESOS = '"$"#,##0.00';
const PORC = "0.0%";

/** Hoja «Instrucciones» (siempre la primera). pasos: [texto]; extra: [[título, texto]] */
function instrucciones(wb, { nombre, para, pasos, formulas = [], extra = [] }) {
  const h = hoja(wb, "Instrucciones", { horizontal: false });
  h.getColumn(1).width = 4;
  h.getColumn(2).width = 28;
  h.getColumn(3).width = 80;
  titulo(h, nombre, para, 3);
  let f = 4;
  const seccion = (t) => { const c = h.getCell(f, 2); c.value = t; c.font = { bold: true, size: 12, color: { argb: AZUL } }; f++; };
  seccion("Cómo usarla");
  pasos.forEach((p, i) => { h.getCell(f, 2).value = `Paso ${i + 1}`; h.getCell(f, 2).font = { bold: true }; const c = h.getCell(f, 3); c.value = p; c.alignment = { wrapText: true, vertical: "top" }; h.getRow(f).height = Math.max(18, Math.ceil(p.length / 95) * 15); f++; });
  f++;
  seccion("Colores");
  for (const [color, texto] of [[CAPTURA, "Amarillo: tú lo capturas."], [FORMULA, "Gris: fórmula. No la borres; se calcula sola."], [EJEMPLO, "Azul claro y en cursiva: fila de EJEMPLO. Sobrescríbela o bórrala."]]) {
    const m = h.getCell(f, 2); m.fill = { type: "pattern", pattern: "solid", fgColor: { argb: color } }; m.border = BORDES;
    h.getCell(f, 3).value = texto; f++;
  }
  if (formulas.length) {
    f++;
    seccion("Fórmulas explicadas");
    for (const [n, t] of formulas) { h.getCell(f, 2).value = n; h.getCell(f, 2).font = { bold: true }; const c = h.getCell(f, 3); c.value = t; c.alignment = { wrapText: true, vertical: "top" }; h.getRow(f).height = Math.max(18, Math.ceil(t.length / 95) * 15); f++; }
  }
  for (const [t, texto] of extra) {
    f++;
    seccion(t);
    const c = h.getCell(f, 3); c.value = texto; c.alignment = { wrapText: true, vertical: "top" }; h.getRow(f).height = Math.max(18, Math.ceil(texto.length / 95) * 15); f++;
  }
  f++;
  const n = h.getCell(f, 2);
  n.value = NOTA_ADAMIA;
  n.font = { size: 9, italic: true, color: { argb: "FF6B7280" } };
  h.mergeCells(f, 2, f, 3);
  h.state = "visible";
  return h;
}

/** Hoja oculta de listas (para validaciones por rango). → nombre definido por lista */
function listas(wb, mapa) {
  const h = wb.addWorksheet("Listas", { state: "hidden" });
  const nombres = {};
  Object.entries(mapa).forEach(([clave, valores], i) => {
    const c = i + 1;
    h.getCell(1, c).value = clave;
    valores.forEach((v, j) => { h.getCell(j + 2, c).value = v; });
    nombres[clave] = `Listas!$${col(c)}$2:$${col(c)}$${valores.length + 1}`;
  });
  return nombres;
}

/** Marca las filas de ejemplo (todas las celdas de captura en azul claro e itálica) y la columna «Ejemplo» = «EJEMPLO». */
function filaEjemplo(h, fila, columnas, colEjemplo) {
  for (const c of columnas) estilo(h.getCell(fila, c), "captura", { formato: h.getCell(fila, c).numFmt, ejemplo: true });
  const e = h.getCell(fila, colEjemplo);
  e.value = "EJEMPLO";
  e.font = { bold: true, size: 9, color: { argb: "FF1E40C4" } };
}

// ── 1. Organigrama y plantilla de personal ─────────────────────────────────────────────────────────────────────────
async function organigrama() {
  const wb = await libroNuevo("Organigrama y plantilla de personal");
  instrucciones(wb, {
    nombre: "Organigrama y plantilla de personal",
    para: "Lleva en una sola hoja todos los puestos de tu empresa, quién los ocupa, cuáles están vacantes y cuánto cuesta cada área al mes.",
    pasos: [
      "En «Plantilla de personal» escribe un renglón por PUESTO (si hay 3 cajeras, son 3 renglones). Dale a cada puesto un ID corto (por ejemplo D01, V01).",
      "Elige el estatus en la lista: Ocupado, Vacante o En reclutamiento. Si está vacante, deja el nombre vacío.",
      "Captura el sueldo mensual bruto y, si quieres, el % de cargas y prestaciones que te dé tu contador (déjalo en 0 si no lo sabes). El costo mensual estimado se calcula solo.",
      "En «Resumen por área» escribe tus áreas (una por renglón): puestos, ocupados, vacantes y costo se calculan con fórmulas.",
      "En «Organigrama» escribe en cada caja amarilla el ID del puesto: el puesto y el nombre aparecen solos. Imprímelo en horizontal.",
    ],
    formulas: [["Costo mensual estimado", "Sueldo mensual bruto × (1 + % de cargas y prestaciones). Es una estimación para planear, no un cálculo de nómina."], ["Vacantes por área", "Cuenta los puestos del área con estatus «Vacante» o «En reclutamiento»."]],
  });
  const L = listas(wb, { estatus: ["Ocupado", "Vacante", "En reclutamiento"], contrato: ["Planta", "Temporal", "Por obra determinada"] });
  const h = hoja(wb, "Plantilla de personal", { filasTitulo: "4:4" });
  const C = [{ t: "Ejemplo", w: 10 }, { t: "ID del puesto", w: 11 }, { t: "Área", w: 18 }, { t: "Puesto", w: 24 }, { t: "Reporta a (ID)", w: 12 }, { t: "Nombre de quien lo ocupa", w: 26 }, { t: "Estatus", w: 16 }, { t: "Tipo de contrato", w: 18 }, { t: "Sueldo mensual bruto", w: 16 }, { t: "% cargas y prestaciones", w: 14 }, { t: "Costo mensual estimado", w: 18 }];
  titulo(h, "Plantilla de personal", "Un renglón por puesto. Amarillo = captura · Gris = fórmula · Azul claro = ejemplo (sobrescríbelo).", C.length);
  encabezados(h, 4, C);
  const ejemplos = [
    ["D01", "Dirección", "Director general", "", "Laura Méndez", "Ocupado", "Planta", 60000, 0],
    ["V01", "Ventas", "Gerente de ventas", "D01", "Carlos Ruiz", "Ocupado", "Planta", 35000, 0],
    ["V02", "Ventas", "Vendedor de mostrador", "V01", "", "Vacante", "Planta", 12000, 0],
    ["A01", "Administración", "Auxiliar administrativo", "D01", "Ana Torres", "Ocupado", "Temporal", 14000, 0],
  ];
  const FILAS = 150;
  for (let r = 5; r < 5 + FILAS; r++) {
    for (let c = 2; c <= 10; c++) estilo(h.getCell(r, c), "captura", { formato: c === 9 ? PESOS : c === 10 ? PORC : undefined });
    const k = h.getCell(r, 11);
    k.value = { formula: `IF(I${r}="","",I${r}*(1+N(J${r})))` };
    estilo(k, "formula", { formato: PESOS });
    h.getCell(r, 7).dataValidation = listaRango(L.estatus);
    h.getCell(r, 8).dataValidation = listaRango(L.contrato);
    h.getCell(r, 9).dataValidation = decimal(0, 10000000);
    h.getCell(r, 10).dataValidation = decimal(0, 2);
  }
  ejemplos.forEach((e, i) => { e.forEach((v, j) => { h.getCell(5 + i, 2 + j).value = v === "" ? null : v; }); filaEjemplo(h, 5 + i, [2, 3, 4, 5, 6, 7, 8, 9, 10], 1); });
  const ultima = 4 + FILAS;
  h.addConditionalFormatting({ ref: `G5:G${ultima}`, rules: [
    { type: "containsText", operator: "containsText", text: "Vacante", priority: 1, style: { font: { color: { argb: "FFB91C1C" }, bold: true } } },
    { type: "containsText", operator: "containsText", text: "En reclutamiento", priority: 2, style: { font: { color: { argb: "FFB45309" }, bold: true } } },
  ] });
  h.views = [{ state: "frozen", ySplit: 4, xSplit: 0, showGridLines: false }];
  h.autoFilter = `A4:K${ultima}`;

  const R = hoja(wb, "Resumen por área", { filasTitulo: "4:4" });
  const CR = [{ t: "Área", w: 24 }, { t: "Puestos", w: 12 }, { t: "Ocupados", w: 12 }, { t: "Vacantes", w: 12 }, { t: "% vacantes", w: 12 }, { t: "Costo mensual estimado", w: 22 }];
  titulo(R, "Resumen por área", "Escribe tus áreas en amarillo (igual que en la plantilla). Todo lo demás se calcula.", CR.length);
  encabezados(R, 4, CR);
  const P = `'Plantilla de personal'!`;
  ["Dirección", "Ventas", "Administración", ...Array(12).fill("")].forEach((area, i) => {
    const r = 5 + i;
    const a = R.getCell(r, 1); a.value = area || null; estilo(a, "captura", { ejemplo: Boolean(area) });
    const f = (c, formula, formato) => { const x = R.getCell(r, c); x.value = { formula }; estilo(x, "formula", { formato }); };
    f(2, `IF(A${r}="","",COUNTIFS(${P}$C$5:$C$${ultima},A${r},${P}$D$5:$D$${ultima},"<>"))`);
    f(3, `IF(A${r}="","",COUNTIFS(${P}$C$5:$C$${ultima},A${r},${P}$G$5:$G$${ultima},"Ocupado"))`);
    f(4, `IF(A${r}="","",COUNTIFS(${P}$C$5:$C$${ultima},A${r},${P}$G$5:$G$${ultima},"Vacante")+COUNTIFS(${P}$C$5:$C$${ultima},A${r},${P}$G$5:$G$${ultima},"En reclutamiento"))`);
    f(5, `IF(OR(A${r}="",N(B${r})=0),"",D${r}/B${r})`, PORC);
    f(6, `IF(A${r}="","",SUMIFS(${P}$K$5:$K$${ultima},${P}$C$5:$C$${ultima},A${r}))`, PESOS);
  });
  const t = 20;
  R.getCell(t, 1).value = "Total de la empresa"; R.getCell(t, 1).font = { bold: true };
  [[2, `COUNTIF(${P}$D$5:$D$${ultima},"?*")`], [3, `COUNTIF(${P}$G$5:$G$${ultima},"Ocupado")`], [4, `COUNTIF(${P}$G$5:$G$${ultima},"Vacante")+COUNTIF(${P}$G$5:$G$${ultima},"En reclutamiento")`], [5, `IF(N(B${t})=0,"",D${t}/B${t})`], [6, `SUM(${P}$K$5:$K$${ultima})`]].forEach(([c, formula]) => {
    const x = R.getCell(t, c); x.value = { formula }; estilo(x, "formula", { formato: c === 5 ? PORC : c === 6 ? PESOS : undefined }); x.font = { bold: true };
  });
  R.addConditionalFormatting({ ref: "E5:E19", rules: [{ type: "dataBar", priority: 1, cfvo: [{ type: "num", value: 0 }, { type: "num", value: 1 }], color: { argb: "FFF59E0B" } }] });

  // Organigrama: cajas con el ID del puesto (amarillo) que muestran puesto y nombre.
  const O = hoja(wb, "Organigrama");
  for (let c = 1; c <= 18; c++) O.getColumn(c).width = 7.5;
  titulo(O, "Organigrama", "Escribe el ID del puesto en cada caja amarilla; el puesto y el nombre salen de la plantilla. Deja vacías las cajas que no uses.", 18);
  const caja = (fila, c0, id) => {
    O.mergeCells(fila, c0, fila, c0 + 2);
    O.mergeCells(fila + 1, c0, fila + 2, c0 + 2);
    const i = O.getCell(fila, c0); i.value = id || null; estilo(i, "captura", { ejemplo: Boolean(id) }); i.alignment = { horizontal: "center" };
    const t2 = O.getCell(fila + 1, c0);
    t2.value = { formula: `IF(${col(c0)}${fila}="","",IFERROR(INDEX(${P}$D$5:$D$${ultima},MATCH(${col(c0)}${fila},${P}$B$5:$B$${ultima},0))&CHAR(10)&IF(INDEX(${P}$F$5:$F$${ultima},MATCH(${col(c0)}${fila},${P}$B$5:$B$${ultima},0))="","(vacante)",INDEX(${P}$F$5:$F$${ultima},MATCH(${col(c0)}${fila},${P}$B$5:$B$${ultima},0))),"ID no encontrado"))` };
    t2.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    t2.font = { bold: true, size: 9, color: { argb: TINTA } };
    t2.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEAEFFF" } };
    t2.border = { top: { style: "medium", color: { argb: AZUL } }, left: { style: "medium", color: { argb: AZUL } }, bottom: { style: "medium", color: { argb: AZUL } }, right: { style: "medium", color: { argb: AZUL } } };
  };
  caja(5, 8, "D01");
  [[2, "V01"], [8, "A01"], [14, ""]].forEach(([c, id]) => caja(10, c, id));
  [[1, "V02"], [4, ""], [7, ""], [10, ""], [13, ""], [16, ""]].forEach(([c, id]) => caja(15, c, id));
  for (let r = 6; r <= 9; r++) O.getRow(r).height = r === 6 || r === 7 ? 22 : 12;
  O.getRow(11).height = 22; O.getRow(12).height = 22; O.getRow(16).height = 22; O.getRow(17).height = 22;
  return wb;
}

// ── 2. Matriz de competencias ──────────────────────────────────────────────────────────────────────────────────────
async function competencias() {
  const wb = await libroNuevo("Matriz de competencias por puesto");
  const N = 8;
  instrucciones(wb, {
    nombre: "Matriz de competencias por puesto",
    para: "Define qué nivel de cada competencia pide cada puesto, evalúa a cada persona y ve las brechas en colores para decidir a quién capacitar y en qué.",
    pasos: [
      `En «Catálogo» escribe hasta ${N} competencias (técnicas o conductuales) y qué significa cada una.`,
      "En «Nivel requerido» escribe tus puestos y el nivel que pide cada uno (1 a 4). Las competencias salen solas del catálogo.",
      "En «Evaluación» escribe a cada persona, elige su puesto de la lista y califica su nivel actual (1 a 4).",
      "Las brechas se calculan solas: rojo = le falta, verde = cumple, azul = lo supera. El % de cumplimiento te dice quién está listo.",
      "Usa las brechas rojas como entrada de la Detección de Necesidades de Capacitación (plantilla DNC de ADAMIA).",
    ],
    formulas: [["Brecha", "Nivel actual − nivel requerido para su puesto. Negativa = le falta; 0 = cumple; positiva = lo supera."], ["% de cumplimiento", "Competencias con brecha ≥ 0 ÷ competencias evaluadas."]],
    extra: [["Niveles", "1 = conoce lo básico con ayuda · 2 = lo hace solo en situaciones normales · 3 = lo domina y resuelve problemas · 4 = lo enseña a otros y mejora el proceso."]],
  });
  const L = listas(wb, { tipo: ["Técnica", "Conductual"] });
  const Ca = hoja(wb, "Catálogo", { horizontal: false });
  titulo(Ca, "Catálogo de competencias", "Una competencia por renglón (máximo 8).", 4);
  encabezados(Ca, 4, [{ t: "Ejemplo", w: 10 }, { t: "Competencia", w: 28 }, { t: "Tipo", w: 14 }, { t: "Qué significa en tu empresa", w: 60 }]);
  const ej = [["Servicio al cliente", "Conductual", "Atiende con amabilidad y resuelve a la primera."], ["Manejo de caja", "Técnica", "Cobra, da cambio y cierra la caja sin diferencias."], ["Trabajo en equipo", "Conductual", "Apoya a sus compañeros y comparte información."], ["Conocimiento del producto", "Técnica", "Explica usos y diferencias de lo que vende."]];
  for (let i = 0; i < N; i++) {
    const r = 5 + i;
    [2, 3, 4].forEach((c) => estilo(Ca.getCell(r, c), "captura"));
    Ca.getCell(r, 3).dataValidation = listaRango(L.tipo);
    if (ej[i]) { ej[i].forEach((v, j) => { Ca.getCell(r, 2 + j).value = v; }); filaEjemplo(Ca, r, [2, 3, 4], 1); }
  }
  const nombreComp = (i) => `IF(Catálogo!$B$${5 + i}="","Competencia ${i + 1}",Catálogo!$B$${5 + i})`;

  const Rq = hoja(wb, "Nivel requerido", { filasTitulo: "4:4" });
  titulo(Rq, "Nivel requerido por puesto", "Un puesto por renglón; nivel de 1 a 4 en cada competencia (vacío = no aplica).", N + 2);
  encabezados(Rq, 4, [{ t: "Ejemplo", w: 10 }, { t: "Puesto", w: 26 }, ...Array.from({ length: N }, () => ({ t: "", w: 14 }))]);
  for (let i = 0; i < N; i++) { const c = Rq.getCell(4, 3 + i); c.value = { formula: nombreComp(i) }; }
  const PUESTOS = 30;
  const ejR = [["Cajero", 3, 3, 2, 2], ["Vendedor de piso", 3, 1, 2, 3]];
  for (let r = 5; r < 5 + PUESTOS; r++) {
    estilo(Rq.getCell(r, 2), "captura");
    for (let i = 0; i < N; i++) { const c = Rq.getCell(r, 3 + i); estilo(c, "captura"); c.dataValidation = entero(1, 4); c.alignment = { horizontal: "center" }; }
  }
  ejR.forEach((e, k) => { e.forEach((v, j) => { Rq.getCell(5 + k, 2 + j).value = v; }); filaEjemplo(Rq, 5 + k, [2, ...Array.from({ length: N }, (_, i) => 3 + i)], 1); });
  const ultP = 4 + PUESTOS;

  const Ev = hoja(wb, "Evaluación", { filasTitulo: "4:5" });
  const ancho = 3 + N * 2 + 1;
  titulo(Ev, "Evaluación y brechas", "Califica el nivel actual (1 a 4). Brecha: rojo = le falta · verde = cumple · azul = lo supera.", ancho);
  Ev.mergeCells(4, 4, 4, 3 + N); Ev.mergeCells(4, 4 + N, 4, 3 + 2 * N);
  Ev.getCell(4, 4).value = "Nivel actual (captura 1 a 4)"; Ev.getCell(4, 4 + N).value = "Brecha (actual − requerido)";
  [Ev.getCell(4, 4), Ev.getCell(4, 4 + N)].forEach((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: AZUL } }; c.alignment = { horizontal: "center" }; });
  encabezados(Ev, 5, [{ t: "Ejemplo", w: 10 }, { t: "Nombre", w: 24 }, { t: "Puesto", w: 20 }, ...Array.from({ length: N * 2 }, () => ({ t: "", w: 11 })), { t: "% de cumplimiento", w: 14 }]);
  for (let i = 0; i < N; i++) { Ev.getCell(5, 4 + i).value = { formula: nombreComp(i) }; Ev.getCell(5, 4 + N + i).value = { formula: nombreComp(i) }; }
  const PERS = 100;
  const ultE = 5 + PERS;
  for (let r = 6; r <= ultE; r++) {
    estilo(Ev.getCell(r, 2), "captura"); estilo(Ev.getCell(r, 3), "captura");
    Ev.getCell(r, 3).dataValidation = listaRango(`'Nivel requerido'!$B$5:$B$${ultP}`);
    for (let i = 0; i < N; i++) {
      const a = Ev.getCell(r, 4 + i); estilo(a, "captura"); a.dataValidation = entero(1, 4); a.alignment = { horizontal: "center" };
      const ca = col(4 + i);
      const rq = `INDEX('Nivel requerido'!${col(3 + i)}$5:${col(3 + i)}$${ultP},MATCH($C${r},'Nivel requerido'!$B$5:$B$${ultP},0))`;
      const b = Ev.getCell(r, 4 + N + i);
      b.value = { formula: `IF(OR(${ca}${r}="",$C${r}=""),"",IFERROR(IF(${rq}="","",${ca}${r}-${rq}),""))` };
      estilo(b, "formula"); b.alignment = { horizontal: "center" };
    }
    const br = `${col(4 + N)}${r}:${col(3 + 2 * N)}${r}`;
    const p = Ev.getCell(r, 4 + 2 * N);
    p.value = { formula: `IF(COUNT(${br})=0,"",COUNTIF(${br},">=0")/COUNT(${br}))` };
    estilo(p, "formula", { formato: "0%" });
  }
  [["Ana Torres", "Cajero", 3, 2, 2, 3], ["Luis Gómez", "Vendedor de piso", 2, 1, 3, 3]].forEach((e, k) => { e.forEach((v, j) => { Ev.getCell(6 + k, 2 + j).value = v; }); filaEjemplo(Ev, 6 + k, [2, 3, ...Array.from({ length: N }, (_, i) => 4 + i)], 1); });
  const rangoBrecha = `${col(4 + N)}6:${col(3 + 2 * N)}${ultE}`;
  Ev.addConditionalFormatting({ ref: rangoBrecha, rules: [
    { type: "cellIs", operator: "lessThan", formulae: ["0"], priority: 1, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFEE2E2" } }, font: { color: { argb: "FF991B1B" }, bold: true } } },
    { type: "cellIs", operator: "equal", formulae: ["0"], priority: 2, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFDCFCE7" } }, font: { color: { argb: "FF166534" } } } },
    { type: "cellIs", operator: "greaterThan", formulae: ["0"], priority: 3, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFDBEAFE" } }, font: { color: { argb: "FF1E3A8A" } } } },
  ] });
  Ev.addConditionalFormatting({ ref: `${col(4 + 2 * N)}6:${col(4 + 2 * N)}${ultE}`, rules: [{ type: "dataBar", priority: 4, cfvo: [{ type: "num", value: 0 }, { type: "num", value: 1 }], color: { argb: "FF22C55E" } }] });
  Ev.views = [{ state: "frozen", ySplit: 5, xSplit: 3, showGridLines: false }];
  return wb;
}

// ── 3. DNC y plan anual de capacitación ────────────────────────────────────────────────────────────────────────────
async function capacitacion() {
  const wb = await libroNuevo("Detección de necesidades y plan anual de capacitación");
  instrucciones(wb, {
    nombre: "Detección de necesidades (DNC) y plan anual de capacitación",
    para: "Detecta qué necesita aprender cada área, conviértelo en un plan con calendario, horas y costo, y ten a la mano los datos de la constancia DC-3.",
    pasos: [
      "En «DNC» escribe cada necesidad: área, puesto, quién la necesita, de dónde salió (evaluación, matriz de competencias, solicitud del jefe…) y su prioridad.",
      "Propón el curso, la modalidad, las horas, cuántas personas y el costo por persona; el costo total se calcula solo. Elige el mes en que se dará.",
      "«Plan anual» toma los cursos de la DNC y los acomoda por mes: horas y costo del mes, y totales del año.",
      "En «Datos para DC-3» registra a cada participante al terminar el curso: son los datos que pide la constancia de competencias o de habilidades laborales (formato DC-3 de la STPS).",
      "Revisa el formato DC-3 vigente en el sitio de la STPS (gob.mx/stps) antes de llenarlo.",
    ],
    formulas: [["Costo total", "Participantes × costo por participante."], ["Horas y costo del mes", "Suma de los cursos programados en ese mes (SUMIF por mes)."]],
    extra: [["Sobre la DC-3", "La constancia de competencias o de habilidades laborales es el documento con el que la persona acredita haber llevado y aprobado un curso de capacitación (art. 153-V LFT). La hoja «Datos para DC-3» junta lo que necesitas para llenarla: datos de la persona (nombre, CURP, ocupación y puesto), de la empresa y del curso (nombre, horas, periodo, área temática y agente capacitador)."]],
  });
  const L = listas(wb, {
    fuente: ["Evaluación del desempeño", "Matriz de competencias", "Solicitud del jefe", "Puesto nuevo o cambio de puesto", "Cambio de proceso o equipo", "Requisito de cliente o norma", "Queja o error recurrente"],
    prioridad: ["Alta", "Media", "Baja"], modalidad: ["Presencial", "En línea", "Mixta"], mes: MESES, estado: ["Por programar", "Programado", "Impartido", "Cancelado"],
  });
  const D = hoja(wb, "DNC", { filasTitulo: "4:4" });
  const CD = [{ t: "Ejemplo", w: 10 }, { t: "Área", w: 16 }, { t: "Puesto", w: 18 }, { t: "Persona o grupo", w: 18 }, { t: "Necesidad detectada", w: 30 }, { t: "Fuente", w: 22 }, { t: "Prioridad", w: 11 }, { t: "Curso propuesto", w: 26 }, { t: "Modalidad", w: 12 }, { t: "Horas", w: 8 }, { t: "Participantes", w: 12 }, { t: "Costo por participante", w: 14 }, { t: "Costo total", w: 14 }, { t: "Mes", w: 8 }, { t: "Responsable", w: 18 }, { t: "Agente capacitador", w: 20 }, { t: "Estado", w: 14 }];
  titulo(D, "Detección de necesidades de capacitación (DNC)", "Una necesidad por renglón. Amarillo = captura · Gris = fórmula.", CD.length);
  encabezados(D, 4, CD);
  const F = 120;
  const ult = 4 + F;
  for (let r = 5; r <= ult; r++) {
    for (let c = 2; c <= 17; c++) if (c !== 13) estilo(D.getCell(r, c), "captura", { formato: c === 12 ? PESOS : undefined });
    D.getCell(r, 6).dataValidation = listaRango(L.fuente);
    D.getCell(r, 7).dataValidation = listaRango(L.prioridad);
    D.getCell(r, 9).dataValidation = listaRango(L.modalidad);
    D.getCell(r, 10).dataValidation = decimal(0, 1000);
    D.getCell(r, 11).dataValidation = entero(0, 10000);
    D.getCell(r, 12).dataValidation = decimal(0, 10000000);
    D.getCell(r, 14).dataValidation = listaRango(L.mes);
    D.getCell(r, 17).dataValidation = listaRango(L.estado);
    const t = D.getCell(r, 13); t.value = { formula: `IF(OR(K${r}="",L${r}=""),"",K${r}*L${r})` }; estilo(t, "formula", { formato: PESOS });
  }
  [["Ventas", "Vendedor de piso", "Equipo de mostrador", "Explicar diferencias entre productos", "Matriz de competencias", "Alta", "Conocimiento del producto", "Presencial", 8, 6, 450, "Feb", "Gerente de ventas", "Proveedor de la marca", "Programado"],
    ["Administración", "Auxiliar administrativo", "Ana Torres", "Uso de hojas de cálculo", "Solicitud del jefe", "Media", "Excel intermedio", "En línea", 12, 1, 1200, "Abr", "RH", "Instructor externo", "Por programar"]]
    .forEach((e, k) => { e.forEach((v, j) => { D.getCell(5 + k, 2 + j + (j >= 11 ? 1 : 0)).value = v; }); filaEjemplo(D, 5 + k, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17], 1); });
  D.addConditionalFormatting({ ref: `G5:G${ult}`, rules: [{ type: "containsText", operator: "containsText", text: "Alta", priority: 1, style: { font: { color: { argb: "FFB91C1C" }, bold: true } } }] });
  D.views = [{ state: "frozen", ySplit: 4, xSplit: 0, showGridLines: false }];
  D.autoFilter = `A4:Q${ult}`;

  const P = hoja(wb, "Plan anual", { filasTitulo: "4:4" });
  const CP = [{ t: "Curso", w: 26 }, { t: "Área", w: 14 }, { t: "Responsable", w: 16 }, { t: "Horas", w: 8 }, { t: "Costo", w: 13 }, ...MESES.map((m) => ({ t: m, w: 5.5 }))];
  titulo(P, "Plan anual de capacitación", "Se llena solo con la DNC (no captures aquí). ● = mes programado.", CP.length);
  encabezados(P, 4, CP);
  for (let i = 0; i < F; i++) {
    const r = 5 + i; const d = 5 + i;
    const f = (c, formula, formato) => { const x = P.getCell(r, c); x.value = { formula }; estilo(x, "formula", { formato }); };
    f(1, `IF(DNC!H${d}="","",DNC!H${d})`); f(2, `IF(DNC!H${d}="","",DNC!B${d})`); f(3, `IF(DNC!H${d}="","",DNC!O${d})`); f(4, `IF(DNC!H${d}="","",DNC!J${d})`); f(5, `IF(DNC!H${d}="","",DNC!M${d})`, PESOS);
    MESES.forEach((m, k) => { f(6 + k, `IF(DNC!N${d}="${m}","●","")`); P.getCell(r, 6 + k).alignment = { horizontal: "center" }; });
  }
  const tot = 5 + F;
  P.getCell(tot, 1).value = "Horas del mes"; P.getCell(tot + 1, 1).value = "Costo del mes";
  [P.getCell(tot, 1), P.getCell(tot + 1, 1)].forEach((c) => { c.font = { bold: true }; });
  MESES.forEach((m, k) => {
    const h1 = P.getCell(tot, 6 + k); h1.value = { formula: `SUMIF(DNC!$N$5:$N$${ult},"${m}",DNC!$J$5:$J$${ult})` }; estilo(h1, "formula");
    const c1 = P.getCell(tot + 1, 6 + k); c1.value = { formula: `SUMIF(DNC!$N$5:$N$${ult},"${m}",DNC!$M$5:$M$${ult})` }; estilo(c1, "formula", { formato: '"$"#,##0' });
  });
  const th = P.getCell(tot, 4); th.value = { formula: `SUM(DNC!$J$5:$J$${ult})` }; estilo(th, "formula");
  const tc = P.getCell(tot + 1, 5); tc.value = { formula: `SUM(DNC!$M$5:$M$${ult})` }; estilo(tc, "formula", { formato: PESOS });
  P.addConditionalFormatting({ ref: `F5:Q${4 + F}`, rules: [{ type: "containsText", operator: "containsText", text: "●", priority: 1, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFDBEAFE" } }, font: { color: { argb: AZUL }, bold: true } } }] });
  P.views = [{ state: "frozen", ySplit: 4, xSplit: 1, showGridLines: false }];

  const K = hoja(wb, "Datos para DC-3", { filasTitulo: "4:4" });
  const CK = [{ t: "Ejemplo", w: 10 }, { t: "Nombre (apellidos y nombre)", w: 26 }, { t: "CURP", w: 22 }, { t: "Ocupación específica", w: 20 }, { t: "Puesto", w: 18 }, { t: "Nombre del curso", w: 26 }, { t: "Duración (horas)", w: 11 }, { t: "Inicio", w: 12 }, { t: "Fin", w: 12 }, { t: "Área temática del curso", w: 20 }, { t: "Agente capacitador", w: 22 }, { t: "¿Aprobó?", w: 10 }];
  titulo(K, "Datos para la constancia DC-3", "Un renglón por participante y curso. La duración y el agente salen de la DNC al elegir el curso.", CK.length);
  encabezados(K, 4, CK);
  for (let r = 5; r < 5 + 200; r++) {
    [2, 3, 4, 5, 6, 8, 9, 10, 12].forEach((c) => estilo(K.getCell(r, c), "captura", { formato: c === 8 || c === 9 ? "dd/mm/yyyy" : undefined }));
    K.getCell(r, 3).dataValidation = { type: "textLength", operator: "equal", allowBlank: true, formulae: [18], showErrorMessage: true, error: "La CURP tiene 18 caracteres." };
    K.getCell(r, 6).dataValidation = listaRango(`DNC!$H$5:$H$${ult}`);
    K.getCell(r, 8).dataValidation = { type: "date", operator: "greaterThan", allowBlank: true, formulae: [new Date("2000-01-01")], showErrorMessage: true, error: "Escribe una fecha." };
    K.getCell(r, 9).dataValidation = { type: "date", operator: "greaterThan", allowBlank: true, formulae: [new Date("2000-01-01")], showErrorMessage: true, error: "Escribe una fecha." };
    K.getCell(r, 12).dataValidation = lista(["Sí", "No"]);
    const g = K.getCell(r, 7); g.value = { formula: `IF(F${r}="","",IFERROR(INDEX(DNC!$J$5:$J$${ult},MATCH(F${r},DNC!$H$5:$H$${ult},0)),""))` }; estilo(g, "formula");
    const a = K.getCell(r, 11); a.value = { formula: `IF(F${r}="","",IFERROR(INDEX(DNC!$P$5:$P$${ult},MATCH(F${r},DNC!$H$5:$H$${ult},0)),""))` }; estilo(a, "formula");
  }
  ["Torres Ruiz Ana", "XXXX000000XXXXXX00", "Auxiliar administrativa", "Auxiliar administrativo", "Excel intermedio"].forEach((v, j) => { K.getCell(5, 2 + j).value = v; });
  K.getCell(5, 8).value = new Date("2027-04-12T12:00:00Z"); K.getCell(5, 9).value = new Date("2027-04-16T12:00:00Z"); K.getCell(5, 10).value = "Informática"; K.getCell(5, 12).value = "Sí";
  filaEjemplo(K, 5, [2, 3, 4, 5, 6, 8, 9, 10, 12], 1);
  K.views = [{ state: "frozen", ySplit: 4, xSplit: 0, showGridLines: false }];
  return wb;
}

// ── 4. Scorecard de entrevista ─────────────────────────────────────────────────────────────────────────────────────
async function scorecard() {
  const wb = await libroNuevo("Scorecard de entrevista");
  instrucciones(wb, {
    nombre: "Scorecard de entrevista",
    para: "Compara candidatos con los mismos criterios y pesos, para decidir con datos y no solo con la impresión del momento.",
    pasos: [
      "En «Scorecard» escribe el puesto y los criterios (por ejemplo: experiencia, conocimientos, comunicación). Dales un peso: deben sumar 100 %.",
      "Escribe los nombres de hasta 5 candidatos y califica cada criterio de 1 a 5 justo al terminar cada entrevista.",
      "El puntaje (0 a 100) y la recomendación se calculan solos. Puedes cambiar los umbrales «Avanzar» y «Considerar».",
      "Usa siempre los mismos criterios para todos los candidatos del puesto. No califiques edad, sexo, estado civil ni otros criterios discriminatorios (art. 133, fr. I LFT).",
    ],
    formulas: [["Puntaje (0 a 100)", "Suma de (calificación × peso) ÷ 5 × 100. Un candidato con 5 en todo saca 100."], ["Recomendación", "Avanzar si el puntaje es mayor o igual al umbral «Avanzar»; Considerar si llega al umbral «Considerar»; si no, No avanzar."]],
  });
  const h = hoja(wb, "Scorecard", { horizontal: true });
  const NC = 5;
  titulo(h, "Scorecard de entrevista", "Califica de 1 (no cumple) a 5 (supera lo esperado). Los pesos deben sumar 100 %.", 4 + NC);
  [["Puesto", "Vendedor de piso"], ["Fecha", null], ["Entrevistador", null]].forEach(([e, v], i) => {
    h.getCell(4 + i, 2).value = e; h.getCell(4 + i, 2).font = { bold: true };
    const c = h.getCell(4 + i, 3); c.value = v; estilo(c, "captura", { ejemplo: Boolean(v), formato: e === "Fecha" ? "dd/mm/yyyy" : undefined });
  });
  h.getCell(4, 6).value = "Umbral «Avanzar»"; h.getCell(5, 6).value = "Umbral «Considerar»";
  const u1 = h.getCell(4, 7); u1.value = 80; estilo(u1, "captura"); u1.dataValidation = entero(0, 100);
  const u2 = h.getCell(5, 7); u2.value = 60; estilo(u2, "captura"); u2.dataValidation = entero(0, 100);
  const hdr = 8;
  encabezados(h, hdr, [{ t: "Ejemplo", w: 10 }, { t: "Criterio", w: 28 }, { t: "Qué buscar", w: 34 }, { t: "Peso", w: 9 }, ...Array.from({ length: NC }, () => ({ t: "", w: 14 }))]);
  for (let k = 0; k < NC; k++) { const c = h.getCell(hdr, 5 + k); c.value = k < 2 ? ["Candidato A", "Candidato B"][k] : `Candidato ${k + 1}`; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A8A" } }; }
  const crit = [["Experiencia en el puesto", "Ha hecho este trabajo o uno parecido", 0.3], ["Conocimientos técnicos", "Responde bien las preguntas del oficio", 0.25], ["Comunicación", "Se expresa claro y escucha", 0.2], ["Servicio al cliente", "Ejemplos reales de cómo atendió a un cliente", 0.15], ["Disponibilidad", "Horario, turnos y fecha de inicio", 0.1]];
  const NCR = 10;
  const r0 = hdr + 1;
  const rU = r0 + NCR - 1;
  for (let i = 0; i < NCR; i++) {
    const r = r0 + i;
    [2, 3, 4].forEach((c) => estilo(h.getCell(r, c), "captura", { formato: c === 4 ? "0%" : undefined }));
    h.getCell(r, 4).dataValidation = decimal(0, 1);
    for (let k = 0; k < NC; k++) { const c = h.getCell(r, 5 + k); estilo(c, "captura"); c.dataValidation = entero(1, 5); c.alignment = { horizontal: "center" }; }
    if (crit[i]) { crit[i].forEach((v, j) => { h.getCell(r, 2 + j).value = v; }); [[4, 5], [3, 4]].forEach((cal, k) => { h.getCell(r, 5 + k).value = cal[i % 2]; }); filaEjemplo(h, r, [2, 3, 4, 5, 6], 1); }
  }
  const rs = rU + 1;
  h.getCell(rs, 3).value = "Suma de pesos (debe ser 100 %)"; h.getCell(rs, 3).font = { bold: true };
  const sp = h.getCell(rs, 4); sp.value = { formula: `SUM(D${r0}:D${rU})` }; estilo(sp, "formula", { formato: "0%" });
  h.addConditionalFormatting({ ref: `D${rs}`, rules: [{ type: "expression", formulae: [`ROUND(D${rs},4)<>1`], priority: 1, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFEE2E2" } }, font: { color: { argb: "FF991B1B" }, bold: true } } }] });
  const filas = [["Puntaje (0 a 100)", (c) => `IF(COUNT(${c}${r0}:${c}${rU})=0,"",SUMPRODUCT($D$${r0}:$D$${rU},${c}${r0}:${c}${rU})/5*100)`, "0.0"],
    ["Recomendación", (c) => `IF(${c}${rs + 1}="","",IF(${c}${rs + 1}>=$G$4,"Avanzar",IF(${c}${rs + 1}>=$G$5,"Considerar","No avanzar")))`],
    ["Lugar", (c) => `IF(${c}${rs + 1}="","",RANK(${c}${rs + 1},$E$${rs + 1}:$${col(4 + NC)}$${rs + 1}))`]];
  filas.forEach(([e, fn, formato], i) => {
    const r = rs + 1 + i;
    h.getCell(r, 3).value = e; h.getCell(r, 3).font = { bold: true };
    for (let k = 0; k < NC; k++) { const c = h.getCell(r, 5 + k); c.value = { formula: fn(col(5 + k)) }; estilo(c, "formula", { formato }); c.alignment = { horizontal: "center" }; c.font = { bold: true }; }
  });
  const rec = `E${rs + 2}:${col(4 + NC)}${rs + 2}`;
  h.addConditionalFormatting({ ref: rec, rules: [
    { type: "containsText", operator: "containsText", text: "No avanzar", priority: 2, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFEE2E2" } }, font: { color: { argb: "FF991B1B" } } } },
    { type: "containsText", operator: "containsText", text: "Considerar", priority: 3, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFEF3C7" } }, font: { color: { argb: "FF92400E" } } } },
    { type: "containsText", operator: "containsText", text: "Avanzar", priority: 4, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFDCFCE7" } }, font: { color: { argb: "FF166534" } } } },
  ] });
  const no = rs + 5;
  h.getCell(no, 2).value = "Notas de la entrevista"; h.getCell(no, 2).font = { bold: true };
  for (let k = 0; k < NC; k++) { h.mergeCells(no, 5 + k, no + 4, 5 + k); const c = h.getCell(no, 5 + k); estilo(c, "captura"); c.alignment = { vertical: "top", wrapText: true }; }
  return wb;
}

// ── 5. Presupuesto anual de RH ─────────────────────────────────────────────────────────────────────────────────────
const RUBROS = ["Reclutamiento y selección", "Capacitación", "Bienestar y eventos", "Uniformes y equipo de protección", "Exámenes médicos de ingreso", "Consultoría y asesoría", "Software y herramientas de RH", "Comunicación interna", "Otros"];
async function presupuesto() {
  const wb = await libroNuevo("Presupuesto anual de RH");
  instrucciones(wb, {
    nombre: "Presupuesto anual de Recursos Humanos",
    para: "Planea cuánto gastará RH cada mes, registra lo real y ve en colores dónde te estás pasando.",
    pasos: [
      "En «Presupuesto» escribe lo que planeas gastar por rubro y mes. Puedes cambiar los nombres de los rubros (se copian solos a las otras hojas).",
      "Cada mes, en «Real», captura lo que realmente se gastó.",
      "«Variación» compara presupuesto contra real por rubro y por mes: en rojo lo que se pasó, en verde lo que quedó debajo.",
      "Este presupuesto es para los gastos del área de RH; los sueldos y prestaciones del personal se llevan en tu nómina.",
    ],
    formulas: [["Variación $", "Real − Presupuesto. Positiva = gastaste de más."], ["Variación %", "(Real − Presupuesto) ÷ Presupuesto."]],
  });
  const tabla = (nombre, sub, captura) => {
    const h = hoja(wb, nombre, { filasTitulo: "4:4" });
    titulo(h, nombre === "Presupuesto" ? "Presupuesto por rubro y mes" : "Gasto real por rubro y mes", sub, 15);
    encabezados(h, 4, [{ t: "Ejemplo", w: 10 }, { t: "Rubro", w: 30 }, ...MESES.map((m) => ({ t: m, w: 11 })), { t: "Total", w: 14 }]);
    RUBROS.forEach((rb, i) => {
      const r = 5 + i;
      const a = h.getCell(r, 2);
      if (captura) { a.value = rb; estilo(a, "captura"); } else { a.value = { formula: `Presupuesto!B${r}` }; estilo(a, "formula"); }
      for (let m = 0; m < 12; m++) { const c = h.getCell(r, 3 + m); estilo(c, "captura", { formato: '"$"#,##0' }); c.dataValidation = decimal(0, 100000000); }
      const t = h.getCell(r, 15); t.value = { formula: `SUM(C${r}:N${r})` }; estilo(t, "formula", { formato: '"$"#,##0' });
    });
    const rt = 5 + RUBROS.length;
    h.getCell(rt, 2).value = "Total"; h.getCell(rt, 2).font = { bold: true };
    for (let m = 0; m <= 12; m++) { const c = h.getCell(rt, 3 + m); c.value = { formula: `SUM(${col(3 + m)}5:${col(3 + m)}${rt - 1})` }; estilo(c, "formula", { formato: '"$"#,##0' }); c.font = { bold: true }; }
    h.views = [{ state: "frozen", ySplit: 4, xSplit: 2, showGridLines: false }];
    return h;
  };
  const p = tabla("Presupuesto", "Lo que planeas gastar. Amarillo = captura.", true);
  const re = tabla("Real", "Lo que realmente se gastó cada mes.", false);
  [[1500, 8000, 3000, 6000, 1200, 0, 2500, 500, 0], [1500, 0, 1000, 0, 1200, 4000, 2500, 500, 0]].forEach((fila, m) => fila.forEach((v, i) => { p.getCell(5 + i, 3 + m).value = v; }));
  [[1800, 9200, 2500, 6000, 1500, 0, 2500, 0, 300]].forEach((fila, m) => fila.forEach((v, i) => { re.getCell(5 + i, 3 + m).value = v; }));
  for (let i = 0; i < RUBROS.length; i++) { filaEjemplo(p, 5 + i, [3, 4], 1); filaEjemplo(re, 5 + i, [3], 1); }
  const v = hoja(wb, "Variación", { filasTitulo: "4:4" });
  titulo(v, "Presupuesto contra real", "Se calcula solo. Rojo = te pasaste del presupuesto; verde = quedó debajo.", 6 + 12);
  encabezados(v, 4, [{ t: "Rubro", w: 30 }, { t: "Presupuesto del año", w: 15 }, { t: "Real del año", w: 15 }, { t: "Variación $", w: 14 }, { t: "Variación %", w: 12 }, { t: "Avance del gasto", w: 14 }, ...MESES.map((m) => ({ t: `${m} $`, w: 10 }))]);
  const filasV = RUBROS.length + 1;
  for (let i = 0; i < filasV; i++) {
    const r = 5 + i;
    const f = (c, formula, formato) => { const x = v.getCell(r, c); x.value = { formula }; estilo(x, "formula", { formato }); if (i === filasV - 1) x.font = { bold: true }; };
    f(1, i === filasV - 1 ? `"Total"` : `Presupuesto!B${r}`);
    f(2, `Presupuesto!O${r}`, '"$"#,##0'); f(3, `Real!O${r}`, '"$"#,##0'); f(4, `C${r}-B${r}`, '"$"#,##0;[Red]-"$"#,##0'); f(5, `IF(N(B${r})=0,"",(C${r}-B${r})/B${r})`, PORC); f(6, `IF(N(B${r})=0,"",C${r}/B${r})`, "0%");
    for (let m = 0; m < 12; m++) f(7 + m, `Real!${col(3 + m)}${r}-Presupuesto!${col(3 + m)}${r}`, '"$"#,##0');
  }
  const ultV = 4 + filasV;
  const rojo = { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFEE2E2" } }, font: { color: { argb: "FF991B1B" }, bold: true } };
  const verde = { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFDCFCE7" } }, font: { color: { argb: "FF166534" } } };
  v.addConditionalFormatting({ ref: `D5:E${ultV} G5:R${ultV}`, rules: [{ type: "cellIs", operator: "greaterThan", formulae: ["0"], priority: 1, style: rojo }, { type: "cellIs", operator: "lessThan", formulae: ["0"], priority: 2, style: verde }] });
  v.addConditionalFormatting({ ref: `F5:F${ultV}`, rules: [{ type: "dataBar", priority: 3, cfvo: [{ type: "num", value: 0 }, { type: "num", value: 1 }], color: { argb: "FF2C56E8" } }] });
  v.views = [{ state: "frozen", ySplit: 4, xSplit: 1, showGridLines: false }];
  return wb;
}

// ── 6. Encuesta y análisis de salida ───────────────────────────────────────────────────────────────────────────────
const MOTIVOS = ["Mejor sueldo en otra empresa", "Crecimiento profesional", "Relación con el jefe", "Carga de trabajo u horario", "Ambiente de trabajo", "Distancia o traslado", "Motivos personales o familiares", "Estudios", "Otro"];
const ANTIGUEDAD = ["Menos de 3 meses", "3 a 12 meses", "1 a 3 años", "Más de 3 años"];
async function salida() {
  const wb = await libroNuevo("Encuesta y análisis de salida");
  instrucciones(wb, {
    nombre: "Encuesta y análisis de salida",
    para: "Pregunta a quien se va por qué se va, captura sus respuestas y descubre los motivos que más se repiten por área y antigüedad.",
    pasos: [
      "Imprime o comparte la hoja «Cuestionario» con la persona que se va (de preferencia, que la conteste alguien distinto a su jefe directo).",
      "Captura cada encuesta en «Respuestas» usando las listas desplegables.",
      "«Análisis» cuenta y saca el % por motivo, por área y por antigüedad, la satisfacción promedio y cuántos recomendarían la empresa.",
      "Escribe tus áreas en «Análisis» (columna amarilla) para ver el conteo por área.",
    ],
    formulas: [["% por motivo", "Respuestas con ese motivo ÷ total de respuestas."], ["Satisfacción promedio", "Promedio de la calificación de 1 a 5."]],
  });
  const L = listas(wb, { motivo: MOTIVOS, antiguedad: ANTIGUEDAD, tipo: ["Renuncia voluntaria", "Terminación por la empresa", "Fin de contrato"], recomienda: ["Sí", "No", "Tal vez"], volveria: ["Sí", "No", "Tal vez"] });
  const Q = hoja(wb, "Cuestionario", { horizontal: false });
  Q.getColumn(1).width = 4; Q.getColumn(2).width = 90;
  titulo(Q, "Encuesta de salida", "Gracias por tu tiempo. Tus respuestas nos ayudan a mejorar. Son confidenciales.", 2);
  ["Área y puesto:", "¿Cuánto tiempo trabajaste con nosotros? (menos de 3 meses / 3 a 12 meses / 1 a 3 años / más de 3 años)", `¿Cuál es el motivo PRINCIPAL de tu salida? (${MOTIVOS.join(" / ")})`, "¿Hubo otro motivo importante? ¿Cuál?", "Del 1 al 5, ¿qué tan satisfecho estuviste trabajando aquí? (1 = nada, 5 = mucho)", "¿Recomendarías esta empresa a un amigo para trabajar? (Sí / No / Tal vez)", "¿Volverías a trabajar con nosotros? (Sí / No / Tal vez)", "¿Qué fue lo que más te gustó?", "¿Qué deberíamos cambiar?", "¿Algo más que quieras decirnos?"]
    .forEach((p, i) => { const r = 4 + i * 3; const c = Q.getCell(r, 2); c.value = `${i + 1}. ${p}`; c.font = { bold: true }; c.alignment = { wrapText: true }; Q.getRow(r).height = 32; const e = Q.getCell(r + 1, 2); e.border = { bottom: BORDE }; Q.getRow(r + 1).height = 26; });
  const R = hoja(wb, "Respuestas", { filasTitulo: "4:4" });
  const CR = [{ t: "Ejemplo", w: 10 }, { t: "Fecha de salida", w: 13 }, { t: "Área", w: 16 }, { t: "Puesto", w: 18 }, { t: "Antigüedad", w: 16 }, { t: "Tipo de salida", w: 20 }, { t: "Motivo principal", w: 26 }, { t: "Satisfacción (1-5)", w: 12 }, { t: "¿Recomendaría?", w: 13 }, { t: "¿Volvería?", w: 11 }, { t: "Lo que más le gustó", w: 26 }, { t: "Qué cambiar", w: 26 }];
  titulo(R, "Respuestas", "Una encuesta por renglón. Usa las listas para que el análisis cuente bien.", CR.length);
  encabezados(R, 4, CR);
  const F = 300;
  const ult = 4 + F;
  for (let r = 5; r <= ult; r++) {
    for (let c = 2; c <= 12; c++) estilo(R.getCell(r, c), "captura", { formato: c === 2 ? "dd/mm/yyyy" : undefined });
    R.getCell(r, 5).dataValidation = listaRango(L.antiguedad); R.getCell(r, 6).dataValidation = listaRango(L.tipo); R.getCell(r, 7).dataValidation = listaRango(L.motivo);
    R.getCell(r, 8).dataValidation = entero(1, 5); R.getCell(r, 9).dataValidation = listaRango(L.recomienda); R.getCell(r, 10).dataValidation = listaRango(L.volveria);
  }
  [[new Date("2026-11-14T12:00:00Z"), "Ventas", "Vendedor de piso", "3 a 12 meses", "Renuncia voluntaria", "Mejor sueldo en otra empresa", 3, "Tal vez", "Sí", "Mis compañeros", "Más capacitación"],
    [new Date("2026-11-28T12:00:00Z"), "Almacén", "Auxiliar de almacén", "Menos de 3 meses", "Renuncia voluntaria", "Carga de trabajo u horario", 2, "No", "No", "El horario de comida", "Rolar turnos de forma justa"]]
    .forEach((e, k) => { e.forEach((v, j) => { R.getCell(5 + k, 2 + j).value = v; }); filaEjemplo(R, 5 + k, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 1); });
  R.views = [{ state: "frozen", ySplit: 4, xSplit: 0, showGridLines: false }];
  R.autoFilter = `A4:L${ult}`;
  const A = hoja(wb, "Análisis", { horizontal: false });
  [32, 12, 12, 4, 26, 12, 12].forEach((w, i) => { A.getColumn(i + 1).width = w; });
  titulo(A, "Análisis de salidas", "Se calcula solo con las respuestas.", 7);
  const Rs = "Respuestas!";
  const kpi = [["Encuestas capturadas", `COUNTA(${Rs}$G$5:$G$${ult})`], ["Satisfacción promedio (1 a 5)", `IFERROR(AVERAGE(${Rs}$H$5:$H$${ult}),"")`, "0.0"], ["% que recomendaría la empresa", `IF(B4=0,"",COUNTIF(${Rs}$I$5:$I$${ult},"Sí")/B4)`, "0%"], ["% que volvería", `IF(B4=0,"",COUNTIF(${Rs}$J$5:$J$${ult},"Sí")/B4)`, "0%"], ["% de renuncias voluntarias", `IF(B4=0,"",COUNTIF(${Rs}$F$5:$F$${ult},"Renuncia voluntaria")/B4)`, "0%"]];
  kpi.forEach(([e, formula, formato], i) => { const r = 4 + i; A.getCell(r, 1).value = e; A.getCell(r, 1).font = { bold: true }; const c = A.getCell(r, 2); c.value = { formula }; estilo(c, "formula", { formato }); c.font = { bold: true, size: 12 }; });
  const tablaConteo = (fila, c0, tituloT, valores, rango, editable = false) => {
    encabezados(A, fila, [{ t: tituloT }, { t: "Salidas" }, { t: "%" }], { desde: c0 });
    valores.forEach((v, i) => {
      const r = fila + 1 + i;
      const a = A.getCell(r, c0); a.value = v || null; estilo(a, editable ? "captura" : "formula", { ejemplo: editable && Boolean(v) });
      const n = A.getCell(r, c0 + 1); n.value = { formula: `IF(${col(c0)}${r}="","",COUNTIF(${rango},${col(c0)}${r}))` }; estilo(n, "formula");
      const p = A.getCell(r, c0 + 2); p.value = { formula: `IF(OR(${col(c0)}${r}="",$B$4=0),"",${col(c0 + 1)}${r}/$B$4)` }; estilo(p, "formula", { formato: "0%" });
    });
    A.addConditionalFormatting({ ref: `${col(c0 + 2)}${fila + 1}:${col(c0 + 2)}${fila + valores.length}`, rules: [{ type: "dataBar", priority: 1, cfvo: [{ type: "num", value: 0 }, { type: "num", value: 1 }], color: { argb: "FF2C56E8" } }] });
  };
  tablaConteo(11, 1, "Motivo principal", MOTIVOS, `${Rs}$G$5:$G$${ult}`);
  tablaConteo(11, 5, "Antigüedad", ANTIGUEDAD, `${Rs}$E$5:$E$${ult}`);
  tablaConteo(18, 5, "Área (escríbela)", ["Ventas", "Almacén", "", "", "", "", "", ""], `${Rs}$C$5:$C$${ult}`, true);
  return wb;
}

// ── 7. Indicadores de RH ───────────────────────────────────────────────────────────────────────────────────────────
async function indicadores() {
  const wb = await libroNuevo("Indicadores de RH");
  instrucciones(wb, {
    nombre: "Indicadores de Recursos Humanos",
    para: "Calcula cada mes rotación, ausentismo, tiempo y costo de contratación con tus propios datos, y compáralos contra tu meta.",
    pasos: [
      "En «Datos del mes» captura, para cada mes: personas al inicio y al final, bajas (y cuántas fueron voluntarias), días laborables, días-persona perdidos por ausencias no programadas, vacantes cubiertas, días que tardaste en cubrirlas y lo que gastaste en reclutar.",
      "«Indicadores» calcula todo solo, mes por mes y el acumulado del año.",
      "Escribe tus metas en la fila amarilla de «Indicadores»: en rojo se marca el mes que se sale de la meta.",
      "ADAMIA calcula el ausentismo y la rotación solo, con el registro de asistencia de tu equipo: sin capturar nada.",
    ],
    formulas: [
      ["Plantilla promedio", "(Personas al inicio + personas al final) ÷ 2."],
      ["Rotación %", "Bajas del mes ÷ plantilla promedio. Rotación voluntaria: solo las renuncias."],
      ["Ausentismo %", "Días-persona perdidos por ausencias no programadas ÷ (plantilla promedio × días laborables del mes)."],
      ["Tiempo promedio de contratación", "Suma de días que tardó cada vacante en cubrirse ÷ vacantes cubiertas."],
      ["Costo por contratación", "Gasto en reclutamiento del mes (anuncios, agencias, exámenes, horas del equipo) ÷ vacantes cubiertas."],
      ["Rotación del año", "Bajas del año ÷ promedio de las plantillas promedio de los meses capturados."],
    ],
  });
  const D = hoja(wb, "Datos del mes", { filasTitulo: "4:4" });
  const CD = [{ t: "Mes", w: 8 }, { t: "Personas al inicio", w: 12 }, { t: "Personas al final", w: 12 }, { t: "Bajas totales", w: 10 }, { t: "Bajas voluntarias", w: 11 }, { t: "Días laborables", w: 11 }, { t: "Días-persona perdidos por ausencia", w: 16 }, { t: "Vacantes cubiertas", w: 11 }, { t: "Días para cubrirlas (suma)", w: 14 }, { t: "Gasto en reclutamiento", w: 14 }, { t: "Ejemplo", w: 10 }];
  titulo(D, "Datos del mes", "Captura tus números. Amarillo = captura · Azul claro = ejemplo (sobrescríbelo).", CD.length);
  encabezados(D, 4, CD);
  MESES.forEach((m, i) => {
    const r = 5 + i;
    const a = D.getCell(r, 1); a.value = m; a.font = { bold: true };
    for (let c = 2; c <= 10; c++) { const x = D.getCell(r, c); estilo(x, "captura", { formato: c === 10 ? '"$"#,##0' : undefined }); x.dataValidation = c === 10 ? decimal(0, 100000000) : entero(0, 1000000); }
  });
  [[40, 42, 2, 2, 22, 18, 3, 54, 6000], [42, 41, 3, 1, 20, 25, 2, 40, 4500]].forEach((fila, i) => { fila.forEach((v, j) => { D.getCell(5 + i, 2 + j).value = v; }); filaEjemplo(D, 5 + i, [2, 3, 4, 5, 6, 7, 8, 9, 10], 11); });
  D.views = [{ state: "frozen", ySplit: 4, xSplit: 1, showGridLines: false }];
  const I = hoja(wb, "Indicadores", { filasTitulo: "4:4" });
  const CI = [{ t: "Mes", w: 8 }, { t: "Plantilla promedio", w: 12 }, { t: "Rotación %", w: 11 }, { t: "Rotación voluntaria %", w: 12 }, { t: "Ausentismo %", w: 12 }, { t: "Tiempo de contratación (días)", w: 14 }, { t: "Costo por contratación", w: 14 }];
  titulo(I, "Indicadores de RH", "Se calcula solo con «Datos del mes». Rojo = fuera de tu meta.", CI.length);
  encabezados(I, 4, CI);
  const Dm = "'Datos del mes'!";
  MESES.forEach((m, i) => {
    const r = 5 + i;
    const f = (c, formula, formato) => { const x = I.getCell(r, c); x.value = { formula }; estilo(x, "formula", { formato }); };
    I.getCell(r, 1).value = m; I.getCell(r, 1).font = { bold: true };
    f(2, `IF(OR(${Dm}B${r}="",${Dm}C${r}=""),"",(${Dm}B${r}+${Dm}C${r})/2)`, "0.0");
    f(3, `IF(OR(B${r}="",N(B${r})=0,${Dm}D${r}=""),"",${Dm}D${r}/B${r})`, PORC);
    f(4, `IF(OR(B${r}="",N(B${r})=0,${Dm}E${r}=""),"",${Dm}E${r}/B${r})`, PORC);
    f(5, `IF(OR(B${r}="",N(B${r})=0,N(${Dm}F${r})=0,${Dm}G${r}=""),"",${Dm}G${r}/(B${r}*${Dm}F${r}))`, "0.00%");
    f(6, `IF(N(${Dm}H${r})=0,"",${Dm}I${r}/${Dm}H${r})`, "0.0");
    f(7, `IF(N(${Dm}H${r})=0,"",${Dm}J${r}/${Dm}H${r})`, '"$"#,##0');
  });
  const ra = 17;
  I.getCell(ra, 1).value = "Año"; I.getCell(ra, 1).font = { bold: true };
  [[2, `IFERROR(AVERAGE(B5:B16),"")`, "0.0"], [3, `IF(OR(B${ra}="",N(B${ra})=0),"",SUM(${Dm}D5:D16)/B${ra})`, PORC], [4, `IF(OR(B${ra}="",N(B${ra})=0),"",SUM(${Dm}E5:E16)/B${ra})`, PORC],
    [5, `IF(SUMPRODUCT(B5:B16,${Dm}F5:F16)=0,"",SUM(${Dm}G5:G16)/SUMPRODUCT(B5:B16,${Dm}F5:F16))`, "0.00%"], [6, `IF(SUM(${Dm}H5:H16)=0,"",SUM(${Dm}I5:I16)/SUM(${Dm}H5:H16))`, "0.0"], [7, `IF(SUM(${Dm}H5:H16)=0,"",SUM(${Dm}J5:J16)/SUM(${Dm}H5:H16))`, '"$"#,##0']]
    .forEach(([c, formula, formato]) => { const x = I.getCell(ra, c); x.value = { formula }; estilo(x, "formula", { formato }); x.font = { bold: true }; });
  const rm = 19;
  I.getCell(rm, 1).value = "Meta"; I.getCell(rm, 1).font = { bold: true };
  I.getCell(rm + 1, 1).value = "Escribe tus metas en amarillo (máximo aceptable). Ejemplo: rotación mensual 3 %.";
  I.getCell(rm + 1, 1).font = { italic: true, size: 9, color: { argb: "FF6B7280" } };
  [[3, 0.03, PORC], [4, null, PORC], [5, null, "0.00%"], [6, null, "0.0"], [7, null, '"$"#,##0']].forEach(([c, v, formato]) => { const x = I.getCell(rm, c); x.value = v; estilo(x, "captura", { formato, ejemplo: v != null }); });
  for (const c of ["C", "D", "E", "F", "G"]) {
    I.addConditionalFormatting({ ref: `${c}5:${c}16`, rules: [{ type: "expression", formulae: [`AND(${c}5<>"",$${c}$${rm}<>"",${c}5>$${c}$${rm})`], priority: 1, style: { fill: { type: "pattern", pattern: "solid", bgColor: { argb: "FFFEE2E2" } }, font: { color: { argb: "FF991B1B" }, bold: true } } }] });
  }
  const nota = I.getCell(23, 1);
  nota.value = "¿Te cansa capturarlo? ADAMIA los calcula solo con tu asistencia: rotación y ausentismo al día, sin hojas de cálculo. adamia.com.mx";
  nota.font = { bold: true, color: { argb: AZUL } };
  I.mergeCells(23, 1, 23, 7);
  I.views = [{ state: "frozen", ySplit: 4, xSplit: 1, showGridLines: false }];
  return wb;
}

export const LIBROS = Object.freeze({
  "excel-organigrama-plantilla-de-personal": organigrama,
  "excel-matriz-de-competencias": competencias,
  "excel-dnc-plan-de-capacitacion": capacitacion,
  "excel-scorecard-de-entrevista": scorecard,
  "excel-presupuesto-anual-de-rh": presupuesto,
  "excel-encuesta-de-salida": salida,
  "excel-indicadores-de-rh": indicadores,
});

/** slug → Buffer del .xlsx */
export async function libroXlsx(slug) {
  const armar = LIBROS[slug];
  if (!armar) throw new Error(`No hay plantilla de Excel «${slug}».`);
  const wb = await armar();
  return Buffer.from(await wb.xlsx.writeBuffer());
}
export const _col = col;
