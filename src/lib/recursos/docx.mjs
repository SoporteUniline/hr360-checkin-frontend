// Documento de Word (.docx) sin dependencias nuevas (05/12/2026, docs/marketing-rh.md): arma el OOXML a mano y lo comprime
// con jszip (ya instalado). Lo usan scripts/generar-recursos.mjs (plantillas de /blog/recursos) y la descarga del borrador de
// «Hazlo con IA» en el navegador. El backend tiene la misma pieza (modules/recursos/services/docx.js) para el adjunto del correo.
//
// documento = { titulo, subtitulo?, bloques: [ { tipo: "h1" | "h2" | "p" | "lista" | "numerada" | "nota" | "tabla" | "campo", … } ] }
//   h1/h2/p/nota { texto } · lista/numerada { items: [texto] } · tabla { columnas: [texto], filas: [[texto]] }
//   campo { etiqueta, lineas? }  (renglón para llenar: «Nombre del puesto: ________»)
// En los textos se admite **negritas**. Todo se escapa para XML.

const AZUL = "1D4ED8";
const TINTA = "0F172A";
const GRIS = "475569";

export const xml = (t) => String(t ?? "").replace(/[^\P{Cc}\t\n\r]/gu, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Texto con **negritas** → runs <w:r>. */
export function runs(texto, { tam = 22, color = TINTA, negrita = false } = {}) {
  const partes = String(texto ?? "").split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return partes.map((p) => {
    const b = negrita || /^\*\*[^*]+\*\*$/.test(p);
    const t = p.replace(/^\*\*|\*\*$/g, "");
    return `<w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>${b ? "<w:b/>" : ""}<w:color w:val="${color}"/><w:sz w:val="${tam}"/></w:rPr><w:t xml:space="preserve">${xml(t)}</w:t></w:r>`;
  }).join("");
}

const parrafo = (contenido, { estilo, espacioDespues = 120, sangria, numero } = {}) =>
  `<w:p><w:pPr>${estilo ? `<w:pStyle w:val="${estilo}"/>` : ""}${numero ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${numero}"/></w:numPr>` : ""}<w:spacing w:after="${espacioDespues}"/>${sangria ? `<w:ind w:left="${sangria}"/>` : ""}</w:pPr>${contenido}</w:p>`;

function tabla({ columnas = [], filas = [] }) {
  const ancho = Math.floor(9360 / Math.max(columnas.length, 1));
  const celda = (t, cab) => `<w:tc><w:tcPr><w:tcW w:w="${ancho}" w:type="dxa"/>${cab ? `<w:shd w:val="clear" w:color="auto" w:fill="DBEAFE"/>` : ""}</w:tcPr>${parrafo(runs(t, { negrita: cab, tam: 20 }), { espacioDespues: 40 })}</w:tc>`;
  const borde = `<w:top w:val="single" w:sz="4" w:color="CBD5E1"/><w:left w:val="single" w:sz="4" w:color="CBD5E1"/><w:bottom w:val="single" w:sz="4" w:color="CBD5E1"/><w:right w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideH w:val="single" w:sz="4" w:color="CBD5E1"/><w:insideV w:val="single" w:sz="4" w:color="CBD5E1"/>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="9360" w:type="dxa"/><w:tblBorders>${borde}</w:tblBorders><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr>`
    + `<w:tblGrid>${columnas.map(() => `<w:gridCol w:w="${ancho}"/>`).join("")}</w:tblGrid>`
    + `<w:tr><w:trPr><w:tblHeader/></w:trPr>${columnas.map((c) => celda(c, true)).join("")}</w:tr>`
    + filas.map((f) => `<w:tr>${columnas.map((_, i) => celda(f[i] ?? "", false)).join("")}</w:tr>`).join("")
    + `</w:tbl>${parrafo("", { espacioDespues: 120 })}`;
}

function bloqueXml(b) {
  switch (b?.tipo) {
    case "h1": return parrafo(runs(b.texto, { tam: 30, color: AZUL, negrita: true }), { estilo: "Heading1", espacioDespues: 120 });
    case "h2": return parrafo(runs(b.texto, { tam: 26, color: TINTA, negrita: true }), { estilo: "Heading2", espacioDespues: 80 });
    case "lista": return (b.items ?? []).map((i) => parrafo(runs(i), { numero: 1, espacioDespues: 60 })).join("");
    case "numerada": return (b.items ?? []).map((i) => parrafo(runs(i), { numero: 2, espacioDespues: 60 })).join("");
    case "nota": return parrafo(runs(b.texto, { tam: 20, color: GRIS }), { espacioDespues: 160 });
    case "tabla": return tabla(b);
    case "campo": return parrafo(runs(`**${b.etiqueta}:** ${"_".repeat(Math.max(10, 60 - String(b.etiqueta ?? "").length))}`), { espacioDespues: 160 })
      + Array.from({ length: Math.max(0, (b.lineas ?? 1) - 1) }, () => parrafo(runs("_".repeat(70)), { espacioDespues: 160 })).join("");
    default: return parrafo(runs(b?.texto ?? ""));
  }
}

const NUMERACION = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>
<w:abstractNum w:abstractNumId="1"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1."/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>
<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num>
</w:numbering>`;

const ESTILOS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="es-MX"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="${TINTA}"/><w:sz w:val="40"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="240"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="${AZUL}"/><w:sz w:val="30"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="160"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:color w:val="${TINTA}"/><w:sz w:val="26"/></w:rPr></w:style>
</w:styles>`;

/** documento → { "ruta/en/el/zip": "xml" } (puro; se prueba sin comprimir). */
export function partesDocx({ titulo, subtitulo = "", bloques = [], pie = "Hecho con ADAMIA · adamia.com.mx" }) {
  const cuerpo = [
    parrafo(runs("ADAMIA · Recursos RH", { tam: 18, color: AZUL, negrita: true }), { espacioDespues: 40 }),
    parrafo(runs(titulo, { tam: 40, negrita: true }), { estilo: "Title", espacioDespues: 80 }),
    subtitulo ? parrafo(runs(subtitulo, { tam: 22, color: GRIS }), { espacioDespues: 240 }) : "",
    ...bloques.map(bloqueXml),
  ].join("");
  const piePagina = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">${parrafo(runs(pie, { tam: 16, color: GRIS }), { espacioDespues: 0 })}</w:ftr>`;
  return {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    "docProps/core.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(titulo)}</dc:title><dc:creator>ADAMIA</dc:creator><dc:language>es-MX</dc:language></cp:coreProperties>`,
    "word/_rels/document.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>`,
    "word/styles.xml": ESTILOS,
    "word/numbering.xml": NUMERACION,
    "word/footer1.xml": piePagina,
    "word/document.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${cuerpo}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1300" w:right="1440" w:bottom="1300" w:left="1440" w:header="708" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  };
}

export const MIME_DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** documento → .docx. tipo: "nodebuffer" (script) o "blob" (navegador). */
export async function documentoDocx(documento, { tipo = "nodebuffer" } = {}) {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const [ruta, contenido] of Object.entries(partesDocx(documento))) zip.file(ruta, contenido);
  return zip.generateAsync({ type: tipo, compression: "DEFLATE", mimeType: MIME_DOCX });
}
