"use client";

// PDF del permiso (A4) e impresión directa. (28/11/2026) Sale tal cual de PermisoViewDialog.jsx para que lo usen la
// ventana de antes y la vista de detalle nueva (/panel/permisos/[id], DetallePermiso.jsx): el documento no cambió.
// - Relación (patrón ya usado en el proyecto): `src/app/panel/mapa-de-rutas/page.jsx` -> función `exportarAPDF`.
import { useEffect, useState } from "react";
import useSWR from "swr";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { cargarCodigo } from "@/lib/cargaSegura.mjs";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import { fetchImageAsDataUrl, tryAddCompanyMarkToPdf } from "@/lib/pdfCompanyLogo";
import { ADAMIA, gradientLine, applyAdamiaFont, loadAdamiaMarca, dibujarPieAdamia } from "@/lib/pdfAdamiaTheme";
import { nombreArchivoPdf } from "@/lib/nombreArchivo.mjs";
import { calcDiasTotalesYHabiles } from "@/lib/permisosDias";

// (16/12/2026, INC descargas cortadas) jsPDF se descarga al pedir el PDF, no al abrir la pantalla; si no llega, ErrorCarga
// con «No se pudo preparar el PDF…» (lo muestra la acción o, si no lo atrapa, components/carga/AvisoCargaFallida).
const cargarJsPDF = () => cargarCodigo(() => import("jspdf"), { que: "el PDF" }).then((m) => m.jsPDF);
dayjs.extend(utc);
dayjs.extend(timezone);

/**
 * Empresa del permiso (nombre + url_imagen) y su logo como DataURL para `jsPDF.addImage`.
 * - El PDF debe usar la empresa del permiso, no la empresa global de la sesión (multiempresa).
 * - Relación: el logo se sube/edita en `src/app/panel/cuenta/Empresa/ImagenEmpresa.jsx`.
 * - Si no hay imagen o falla, se usa el logo de ADAMIA y, si tampoco, las iniciales (`tryAddCompanyMarkToPdf`).
 */
export function useMarcaPermiso(item, dataUser) {
  const idEmpresaPermiso = Number(item?.id_empresa) || Number(dataUser?.id_empresa) || null;
  const { data: empresaData } = useSWR(idEmpresaPermiso ? `/empresas/${idEmpresaPermiso}` : null, fetcherWithToken, swr_config);
  const [logoDataUrl, setLogoDataUrl] = useState(null);
  useEffect(() => {
    let alive = true;
    const run = async () => {
      let companyDataUrl = null;
      const companyUrl = empresaData?.url_imagen;
      if (companyUrl) {
        try {
          // Añadimos ?t=timestamp para evitar el caché del navegador
          companyDataUrl = await fetchImageAsDataUrl(`${companyUrl}${companyUrl.includes("?") ? "&" : "?"}t=${Date.now()}`);
        } catch (error) {
          console.warn("Error cargando logo:", error);
          companyDataUrl = null;
        }
      }
      const fallbackDataUrl = companyDataUrl ? null : await fetchImageAsDataUrl("/assets/logo.png");
      if (alive) setLogoDataUrl(companyDataUrl || fallbackDataUrl || null);
    };
    run();
    return () => { alive = false; };
  }, [empresaData?.url_imagen]);
  return { empresaData, logoDataUrl };
}

/**
 * Abre el PDF en un iframe oculto y dispara `print()` (mejor UX: "Imprimir" directo).
 * - Nota: si el navegador bloquea el print o el iframe, hacemos fallback a descarga.
 * - Relación: el PDF se genera con `jsPDF` (mismo enfoque que Mapa de Rutas).
 */
export function imprimirPDF(doc, nombreArchivo) {
  return new Promise((resolve) => {
    try {
      const blob = doc.output("blob");
      const url = URL.createObjectURL(blob);

      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      iframe.src = url;

      let finished = false;
      let fallbackTimer = null;
      let mediaPollTimer = null;
      const MIN_PREPARING_MS = 4000;
      const preparingStartedAt = Date.now();
      let parentBlurred = false;
      let didEnterPrintMode = false;
      const mediaQuery =
        typeof window !== "undefined" && window.matchMedia
          ? window.matchMedia("print")
          : null;

      const finish = () => {
        if (finished) return;
        const elapsed = Date.now() - preparingStartedAt;
        const remaining = Math.max(0, MIN_PREPARING_MS - elapsed);
        setTimeout(() => {
          if (finished) return;
          finished = true;
          try {
            window.removeEventListener("blur", onParentBlur);
            window.removeEventListener("focus", onParentFocus);
            window.removeEventListener("afterprint", onAfterPrint);
            if (mediaQuery?.removeEventListener) {
              mediaQuery.removeEventListener("change", onMediaPrintChange);
            } else if (mediaQuery?.removeListener) {
              mediaQuery.removeListener(onMediaPrintChange);
            }
          } catch {}
          if (fallbackTimer) clearTimeout(fallbackTimer);
          if (mediaPollTimer) clearInterval(mediaPollTimer);
          resolve();
          setTimeout(() => {
            try {
              URL.revokeObjectURL(url);
              iframe.remove();
            } catch {}
          }, 2000);
        }, remaining);
      };

      const onAfterPrint = () => {
        finish();
      };

      const onParentBlur = () => {
        parentBlurred = true;
      };

      const onParentFocus = () => {
        // Cierra el estado cuando el usuario regresa de la ventana de impresión.
        if (parentBlurred) finish();
      };

      const onMediaPrintChange = (event) => {
        const isPrinting = !!event?.matches;
        if (isPrinting) {
          didEnterPrintMode = true;
          return;
        }
        if (didEnterPrintMode) finish();
      };

      iframe.onload = () => {
        try {
          window.addEventListener("afterprint", onAfterPrint);
          window.addEventListener("blur", onParentBlur);
          window.addEventListener("focus", onParentFocus);
          if (mediaQuery?.addEventListener) {
            mediaQuery.addEventListener("change", onMediaPrintChange);
          } else if (mediaQuery?.addListener) {
            mediaQuery.addListener(onMediaPrintChange);
          }
          if (iframe.contentWindow) {
            iframe.contentWindow.onafterprint = () => {
              // Señal principal: se cierra cuando el navegador reporta evento de impresión.
              finish();
            };
          }
          iframe.contentWindow?.focus();
          setTimeout(() => {
            iframe.contentWindow?.print();
          }, 80);

          // Polling defensivo para navegadores que no emiten eventos de print.
          mediaPollTimer = setInterval(() => {
            const hasFocus =
              typeof document !== "undefined" &&
              typeof document.hasFocus === "function"
                ? document.hasFocus()
                : true;

            // Si el diálogo de impresión abrió y cerró, normalmente recuperamos foco aquí
            // aunque el navegador no emita evento `focus`.
            if (parentBlurred && hasFocus) {
              finish();
              return;
            }

            if (!mediaQuery) return;
            if (mediaQuery.matches) {
              didEnterPrintMode = true;
            } else if (didEnterPrintMode) {
              finish();
            }
          }, 400);

          // Respaldo final para no dejar bloqueado el UI indefinidamente.
          fallbackTimer = setTimeout(() => {
            finish();
          }, 25000);
        } catch {
          // Si el browser no permite imprimir desde iframe, descargamos.
          doc.save(nombreArchivo);
          finish();
        }
      };

      document.body.appendChild(iframe);
    } catch (e) {
      console.error(e);
      doc.save(nombreArchivo);
      resolve();
    }
  });
}

/**
 * Genera el PDF del permiso (A4) con un formato claro para impresión.
 * - Incluye: encabezado, datos del permiso, motivo/notas, firmas y footer con paginación.
 * - Relación:
 *   - Se invoca desde este mismo diálogo (botones "Imprimir" y "Descargar PDF").
 *   - Los datos provienen de la misma `item` que ya renderiza el modal (API de permisos).
 */
export async function construirPdfPermiso({ item, empresaData = null, logoDataUrl = null, dataUser = null, festivosSet = new Set() }) {
  const isVacaciones = String(item?.tipo_permiso_nombre || "").toLowerCase().includes("vacacion");
  const { diasTotales, diasHabiles } = calcDiasTotalesYHabiles({
    fechaInicio: item.fecha_inicio,
    fechaFin: item.fecha_fin,
    festivosSet,
    diasTrabajo: item.dias_trabajo,
  });
  // Valor histórico «Total de días»: para Vacaciones los hábiles; para el resto, los naturales.
  const totalDias = isVacaciones ? diasHabiles : diasTotales;
  const jsPDF = await cargarJsPDF();
  const doc = new jsPDF("p", "mm", "a4");
  // Tipografía corporativa Poppins (fallback: helvetica). Ver pdfAdamiaTheme.
  const FONT = await applyAdamiaFont(doc);
  const marcaAdamia = await loadAdamiaMarca();

  const pageWidth = 210;
  const pageHeight = 297;
  const marginLeft = 20;
  const marginRight = 20;
  const contentWidth = pageWidth - marginLeft - marginRight;
  const systemLabel = "ADAMIA";
  let y = marginLeft;

  const safe = (value) =>
    String(value || "")
      .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, "")
      .replace(/\s+/g, " ")
      .trim();

  const formatDateLong = (isoDate) => {
    if (!isoDate) return "—";
    const d = dayjs(isoDate).tz("America/Mexico_City");
    return d.isValid() ? d.format("DD [de] MMMM [de] YYYY") : String(isoDate);
  };

  const formatDateTime = (value) => {
    if (!value) return "—";
    const d = dayjs(value).tz("America/Mexico_City");
    return d.isValid() ? d.format("DD/MM/YYYY HH:mm") : String(value);
  };

  // Deja espacio para firmas + footer en la última página y hace salto cuando sea necesario.
  const needSpace = (height) => {
    if (y + height > pageHeight - 65) {
      doc.addPage();
      y = marginLeft;
    }
  };

  // Reglas horizontales finas (hairline gris del tema Adamia).
  const hRule = (yPos, width = contentWidth, lineWidth = 0.2) => {
    doc.setDrawColor(...ADAMIA.hairline);
    doc.setLineWidth(lineWidth);
    doc.line(marginLeft, yPos, marginLeft + width, yPos);
  };

  const sectionTitle = (text) => {
    needSpace(12);
    doc.setFont(FONT, "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...ADAMIA.muted);
    doc.text(String(text || "").toUpperCase(), marginLeft, y + 5, {
      charSpace: 0.5,
    });
    hRule(y + 7, contentWidth, 0.2);
    y += 12;
  };

  const fieldPair = (
    label,
    value,
    x,
    yPos,
    width = contentWidth / 2 - 4,
    { accent = false } = {},
  ) => {
    doc.setFont(FONT, "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...ADAMIA.muted);
    doc.text(String(label || "").toUpperCase(), x, yPos);

    // Las cifras clave (días) van en azul Adamia y bold; el resto en texto primario.
    doc.setFont(FONT, accent ? "bold" : "normal");
    doc.setFontSize(10);
    doc.setTextColor(...(accent ? ADAMIA.blue : ADAMIA.text));
    doc.text(safe(value), x, yPos + 5);

    doc.setDrawColor(...ADAMIA.hairline);
    doc.setLineWidth(0.2);
    doc.line(x, yPos + 7, x + width, yPos + 7);
  };

  const folio = `#${String(item.id || "").padStart(3, "0")}`;
  const empleado = safe(
    item.empleado_nombre ||
      (item.id_empleado ? `ID ${item.id_empleado}` : "—"),
  );
  const noEmpleado = safe(item.no_empleado || item.id_empleado || "—");
  const departamento = safe(item.departamento || "—");
  const puesto = safe(item.puesto || "—");
  const tipo = safe(item.tipo_permiso_nombre || "—");
  const estado = safe(item.estado || "—");
  const motivo = safe(item.motivo || "");
  const notas = safe(item.notas || "");
  const actualizadoPor = safe(
    item.actualizado_por_nombre ||
      (item.actualizado_por ? `ID ${item.actualizado_por}` : "—"),
  );

  const fechaInicioISO = item.fecha_inicio
    ? dayjs(item.fecha_inicio).format("YYYY-MM-DD")
    : "";
  const fechaFinISO = item.fecha_fin
    ? dayjs(item.fecha_fin).format("YYYY-MM-DD")
    : "";

  const fechaInicioLarga = formatDateLong(fechaInicioISO);
  const fechaFinLarga = formatDateLong(fechaFinISO || fechaInicioISO);
  const solicitadoLarga = formatDateTime(item.marca_tiempo);
  const actualizadoLarga = formatDateTime(item.fecha_actualizacion);

  const empresaNombre =
    safe(
      empresaData?.nombre_empresa ||
        item.nombre_empresa ||
        item.empresa_nombre ||
        dataUser?.empresa?.nombre_empresa,
    ) || "ADAMIA Human Resources";

  const hasLogo = tryAddCompanyMarkToPdf(
    doc,
    { logoDataUrl, companyName: empresaNombre },
    { x: marginLeft, y, boxW: 28, boxH: 10 },
  );

  if (!hasLogo && logoDataUrl) {
    try {
      doc.addImage(logoDataUrl, "PNG", marginLeft, y, 28, 10);
    } catch {
      // Ignoramos errores de imagen para no bloquear la generación del PDF.
    }
  }

  // Título del documento a la derecha (según el tipo de solicitud).
  const tituloDocumento = isVacaciones
    ? "SOLICITUD DE VACACIONES"
    : "SOLICITUD DE PERMISO";
  doc.setFont(FONT, "bold");
  doc.setFontSize(13);
  doc.setTextColor(...ADAMIA.text);
  doc.text(tituloDocumento, pageWidth - marginRight, y + 6, {
    align: "right",
  });

  doc.setFont(FONT, "normal");
  doc.setFontSize(8);
  doc.setTextColor(...ADAMIA.muted);
  doc.text(`Folio ${folio}`, pageWidth - marginRight, y + 11, {
    align: "right",
  });
  doc.text(
    `Solicitado el ${solicitadoLarga}`,
    pageWidth - marginRight,
    y + 15.5,
    { align: "right" },
  );

  y += 20;

  // Línea de acento degradada azul → morado (identidad Adamia).
  gradientLine(doc, marginLeft, pageWidth - marginRight, y, 0.55);
  y += 6;

  // Reservamos una columna fija para la caja de días para evitar que se monte sobre el periodo.
  const daysBoxWidth = 24;
  const daysBoxGap = 8;
  const metaWidth = contentWidth - daysBoxWidth - daysBoxGap;
  const col = metaWidth / 3;
  doc.setFont(FONT, "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...ADAMIA.muted);
  doc.text("ESTADO", marginLeft, y + 3);
  doc.text("TIPO", marginLeft + col, y + 3);
  doc.text("PERIODO", marginLeft + col * 2, y + 3);

  doc.setFont(FONT, "bold");
  doc.setFontSize(10);
  // Estado como cifra clave en azul Adamia; tipo y periodo en texto primario.
  doc.setTextColor(...ADAMIA.blue);
  doc.text(estado, marginLeft, y + 9);
  doc.setTextColor(...ADAMIA.text);
  doc.text(tipo, marginLeft + col, y + 9);
  doc.text(
    `${fechaInicioLarga} — ${fechaFinLarga}`,
    marginLeft + col * 2,
    y + 9,
    {
      maxWidth: col - 6,
    },
  );

  // KPI de días: sin caja rellena ni borde; solo hairlines (arriba propia,
  // abajo la regla del bloque) con etiqueta muted y cifra azul bold.
  const boxX = marginLeft + metaWidth + daysBoxGap;
  const boxY = y - 1;
  doc.setDrawColor(...ADAMIA.hairline);
  doc.setLineWidth(0.2);
  doc.line(boxX, boxY, boxX + daysBoxWidth, boxY);
  doc.setFont(FONT, "normal");
  doc.setFontSize(7);
  doc.setTextColor(...ADAMIA.muted);
  doc.text("DIAS", boxX + daysBoxWidth / 2, boxY + 5, { align: "center" });
  doc.setFont(FONT, "bold");
  doc.setFontSize(16);
  doc.setTextColor(...ADAMIA.blue);
  doc.text(String(totalDias || 0), boxX + daysBoxWidth / 2, boxY + 13, {
    align: "center",
  });

  y += 18;
  hRule(y, contentWidth, 0.2);
  y += 8;

  sectionTitle("Datos del empleado");
  needSpace(20);
  fieldPair("Nombre completo", empleado, marginLeft, y);
  fieldPair("No. Empleado", noEmpleado, marginLeft + contentWidth / 2 + 4, y);
  y += 16;
  fieldPair("Departamento", departamento, marginLeft, y);
  fieldPair("Puesto", puesto, marginLeft + contentWidth / 2 + 4, y);
  y += 18;

  sectionTitle("Detalle del permiso");
  needSpace(20);
  const c3 = contentWidth / 3;
  fieldPair("Fecha de inicio", fechaInicioLarga, marginLeft, y, c3 - 4);
  fieldPair("Fecha de fin", fechaFinLarga, marginLeft + c3, y, c3 - 4);
  fieldPair("Tipo de permiso", tipo, marginLeft + c3 * 2, y, c3 - 4);
  y += 16;
  fieldPair("Dias totales", String(diasTotales || 0), marginLeft, y, c3 - 4, {
    accent: true,
  });
  fieldPair(
    "Dias habiles",
    String(diasHabiles || 0),
    marginLeft + c3,
    y,
    c3 - 4,
    {
      accent: true,
    },
  );
  fieldPair(
    "Dias naturales",
    String(diasTotales || 0),
    marginLeft + c3 * 2,
    y,
    c3 - 4,
    {
      accent: true,
    },
  );
  y += 18;

  const drawWrappedSectionText = ({
    sectionName,
    textValue,
    emptyFallback,
  }) => {
    sectionTitle(sectionName);

    const textInsetLeft = 2;
    const textInsetRight = 8; // margen derecho mayor para evitar cualquier desborde visual
    const lineHeight = 6;
    const maxTextWidth = contentWidth - textInsetLeft - textInsetRight;
    const sourceText = String(textValue || emptyFallback)
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/\u00A0/g, " "); // normaliza non-breaking spaces

    // Separamos por párrafos para controlar nosotros el wrapping y evitar doble render.
    const safeLines = [];
    const paragraphs = sourceText.split("\n");

    // IMPORTANTE: el wrapping se calcula con la misma fuente/tamaño que se usa al dibujar.
    doc.setFont(FONT, "normal");
    doc.setFontSize(10);
    doc.setTextColor(...(textValue ? ADAMIA.text : ADAMIA.muted));

    for (const paragraph of paragraphs) {
      const cleanedParagraph = paragraph.trim();
      if (!cleanedParagraph) {
        safeLines.push("");
        continue;
      }
      // Si viene una palabra extremadamente larga, forzamos cortes suaves para no romper márgenes.
      const breakableParagraph = cleanedParagraph.replace(
        /(\S{24})(?=\S)/g,
        "$1 ",
      );
      const fragments = doc.splitTextToSize(breakableParagraph, maxTextWidth);
      safeLines.push(...fragments);
    }

    for (const line of safeLines) {
      // Si no cabe una línea más (considerando firma/footer), saltamos de página.
      needSpace(lineHeight + 2);
      doc.text(String(line || " "), marginLeft + textInsetLeft, y);
      y += lineHeight;
    }

    hRule(y + 1, contentWidth, 0.2);
    y += 10;
  };

  drawWrappedSectionText({
    sectionName: "Motivo / Observaciones",
    textValue: motivo,
    emptyFallback: "—",
  });

  drawWrappedSectionText({
    sectionName: "Nota interna",
    textValue: notas,
    emptyFallback: "Sin notas adicionales.",
  });

  sectionTitle("Auditoria");
  needSpace(20);
  fieldPair("Solicitado el", solicitadoLarga, marginLeft, y);
  fieldPair(
    "Ultima actualizacion",
    actualizadoLarga,
    marginLeft + contentWidth / 2 + 4,
    y,
  );
  y += 16;
  fieldPair("Actualizado por", actualizadoPor, marginLeft, y);
  fieldPair("Sistema", systemLabel, marginLeft + contentWidth / 2 + 4, y);
  y += 18;

  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    if (p === totalPages) {
      const yFirmas = pageHeight - 50;
      doc.setDrawColor(...ADAMIA.text2);
      doc.setLineWidth(0.3);
      doc.line(marginLeft + 5, yFirmas, marginLeft + 75, yFirmas);
      doc.setFont(FONT, "normal");
      doc.setFontSize(7);
      doc.setTextColor(...ADAMIA.muted);
      doc.text("FIRMA DEL TRABAJADOR", marginLeft + 40, yFirmas + 5, {
        align: "center",
        charSpace: 0.5,
      });
      doc.setFont(FONT, "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...ADAMIA.text2);
      doc.text(empleado.slice(0, 40), marginLeft + 40, yFirmas + 10, {
        align: "center",
      });

      doc.setDrawColor(...ADAMIA.text2);
      doc.setLineWidth(0.3);
      doc.line(
        pageWidth - marginRight - 75,
        yFirmas,
        pageWidth - marginRight - 5,
        yFirmas,
      );
      doc.setFont(FONT, "normal");
      doc.setFontSize(7);
      doc.setTextColor(...ADAMIA.muted);
      doc.text(
        "REPRESENTANTE DE LA EMPRESA",
        pageWidth - marginRight - 40,
        yFirmas + 5,
        { align: "center", charSpace: 0.5 },
      );
      doc.setFont(FONT, "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(...ADAMIA.text2);
      doc.text(
        empresaNombre.slice(0, 40),
        pageWidth - marginRight - 40,
        yFirmas + 10,
        {
          align: "center",
        },
      );
    }
  }

  // Pie homologado ADAMIA en cada página (logotipo, fecha, Página X de Y).
  dibujarPieAdamia(doc, {
    font: FONT,
    logo: marcaAdamia,
    documento: isVacaciones ? "Solicitud de vacaciones" : "Solicitud de permiso",
    detalle: `Folio ${folio}`,
    margenMm: marginLeft,
  });

  // Nombre sin datos personales: documento, folio, número de empleado y fecha.
  const nombreArchivo = nombreArchivoPdf({
    documento: isVacaciones ? "Solicitud vacaciones" : "Solicitud permiso",
    folio: item.id,
    empleado: item,
  });
  return { doc, nombreArchivo };
}
