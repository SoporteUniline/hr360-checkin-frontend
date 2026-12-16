// Exportar el Reporte de horas a PDF para firmar (29/11/2026: MOVIDO tal cual de page.jsx al rediseñar la pantalla; no
// se reescribió). Con un solo reporte es «PDF de su hoja para firmar» (el nombre lleva su número de empleado).
// Lo que exporta lo compara scripts/verify-reporte-horas.mjs contra scripts/fixtures/reporte-horas-pdf-antes.json.
import { fetchImageAsDataUrl } from "@/lib/pdfCompanyLogo";
import { loadAdamiaMarca, dibujarPieAdamia } from "@/lib/pdfAdamiaTheme";
import { textoComida, resumenComida } from "@/lib/reporte/comida.mjs";
import { lineasHorasExtra, totalDelDia } from "@/lib/asistencia/horasExtraReporte.mjs";
import { humanDate, nombreArchivoReporte } from "@/lib/reporte-horas/reporte.mjs";
// (16/12/2026, INC descargas cortadas) Código pesado con reintentos y mensaje claro si no llega (lib/cargaSegura.mjs).
import { cargarCodigo, mensajeDeAccion } from "@/lib/cargaSegura.mjs";

/** Genera y descarga el PDF (una hoja por persona, con firmas). */
export async function exportarPdf({ reportes, fechaInicio, fechaFin, enqueueSnackbar, setExporting }) {
  if (!reportes || reportes.length === 0) return;

  try {
    setExporting("pdf");
    // PDF nativo (texto + vectores) con jsPDF y jspdf-autotable.
    // Diseño corporativo Adamia: sin rellenos de color, solo líneas de acento
    // con el degradado azul → morado de la marca, logotipo real y tipografía
    // Poppins (public/fonts). Si logo o fuentes no cargan, hay fallback.
    const { jsPDF } = await cargarCodigo(() => import("jspdf"), { que: "el PDF" });
    const autoTableModule = await cargarCodigo(() => import("jspdf-autotable"), { que: "el PDF" });
    const autoTable = autoTableModule.autoTable || autoTableModule.default;

    // Colorimetría oficial ADAMIA (ver variables --adamia-* en globals.css)
    const BLUE = [37, 99, 235]; // --adamia-blue #2563eb
    const PURPLE = [124, 58, 237]; // --adamia-purple #7c3aed
    const TEXT = [31, 41, 55]; // --adamia-text-primary #1f2937
    const TEXT2 = [75, 85, 99]; // --adamia-text-secondary #4b5563
    const MUTED = [107, 114, 128]; // #6b7280
    const HAIRLINE = [229, 231, 235]; // #e5e7eb

    const lerp = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

    const pdf = new jsPDF({ orientation: "p", unit: "pt", format: "a4" });

    // Tipografía Poppins embebida (misma familia del landing). Se descarga
    // de /public/fonts en el mismo origen; si falla se usa Helvetica.
    const loadFontB64 = async (url) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const blob = await res.blob();
        return await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const s = String(reader.result || "");
            const i = s.indexOf(",");
            resolve(i >= 0 ? s.slice(i + 1) : null);
          };
          reader.readAsDataURL(blob);
        });
      } catch {
        return null;
      }
    };
    const [fontReg, fontSemi] = await Promise.all([
      loadFontB64("/fonts/Poppins-Regular.ttf"),
      loadFontB64("/fonts/Poppins-SemiBold.ttf"),
    ]);
    let FONT = "helvetica";
    if (fontReg && fontSemi) {
      pdf.addFileToVFS("Poppins-Regular.ttf", fontReg);
      pdf.addFont("Poppins-Regular.ttf", "Poppins", "normal");
      pdf.addFileToVFS("Poppins-SemiBold.ttf", fontSemi);
      pdf.addFont("Poppins-SemiBold.ttf", "Poppins", "bold");
      FONT = "Poppins";
    }

    // Logotipo oficial (mismo asset del sitio); proporción 2160x1000.
    const logoDataUrl = await fetchImageAsDataUrl("/assets/adamia.png");
    const marcaAdamia = await loadAdamiaMarca(); // logotipo del pie homologado
    const LOGO_RATIO = 2160 / 1000;

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const marginX = 48;
    const marginTop = 46;
    const footerReserved = 46;
    const contentBottom = pageHeight - footerReserved;
    const contentW = pageWidth - marginX * 2;

    const fechaGeneracion = new Date().toLocaleDateString("es-MX", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const stripEmojis = (value) =>
      String(value || "")
        .replace(/[\u{1F300}-\u{1F9FF}]/gu, "")
        .replace(/[\u{2600}-\u{26FF}]/gu, "")
        .replace(/[\u{2700}-\u{27BF}]/gu, "")
        .trim();

    const fmtHora = (iso) =>
      iso
        ? new Date(iso).toLocaleTimeString("es-MX", {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "-";

    // Línea degradada azul → morado (identidad Adamia), por segmentos.
    const gradientLine = (x1, x2, y, width) => {
      const steps = 48;
      const seg = (x2 - x1) / steps;
      pdf.setLineWidth(width);
      for (let i = 0; i < steps; i++) {
        pdf.setDrawColor(...lerp(BLUE, PURPLE, i / (steps - 1)));
        pdf.line(x1 + i * seg, y, x1 + (i + 1) * seg + 0.4, y);
      }
    };

    // Encabezado: logotipo + título y fecha, bajo una línea degradada.
    const drawHeader = () => {
      if (logoDataUrl) {
        const logoH = 40;
        pdf.addImage(
          logoDataUrl,
          "PNG",
          marginX - 8,
          marginTop - 13,
          logoH * LOGO_RATIO,
          logoH,
        );
      } else {
        pdf.setFont(FONT, "bold");
        pdf.setFontSize(18);
        pdf.setTextColor(...BLUE);
        pdf.text("Adamia", marginX, marginTop + 8);
      }

      pdf.setFont(FONT, "bold");
      pdf.setFontSize(11);
      pdf.setTextColor(...TEXT);
      pdf.text(
        "Reporte de Horas Trabajadas",
        pageWidth - marginX,
        marginTop + 2,
        { align: "right" },
      );
      pdf.setFont(FONT, "normal");
      pdf.setFontSize(7.5);
      pdf.setTextColor(...MUTED);
      pdf.text(
        `Generado el ${fechaGeneracion}`,
        pageWidth - marginX,
        marginTop + 14,
        { align: "right" },
      );

      gradientLine(marginX, pageWidth - marginX, marginTop + 28, 1.6);
      return marginTop + 50;
    };

    // Información del empleado: columnas con barra de acento vertical que
    // transita del azul al morado. Sin cajas ni rellenos.
    const drawMeta = (r, y) => {
      const cols = [
        {
          label: "Empleado",
          value: r.empleado?.nombre_empleado || "—",
          w: 0.3,
        },
        {
          label: "Empresa",
          value: r.empleado?.nombre_empresa || "—",
          w: 0.28,
        },
        {
          label: "Periodo",
          value: `${humanDate(r.periodo.inicio)} al ${humanDate(
            r.periodo.fin,
          )}`,
          w: 0.27,
        },
        {
          label: "Días laborados",
          value: String(r.resumen?.diasTrabajados ?? 0),
          w: 0.15,
        },
      ];
      let x = marginX;
      cols.forEach((c, i) => {
        const w = contentW * c.w;
        const accent = lerp(BLUE, PURPLE, i / (cols.length - 1));
        pdf.setDrawColor(...accent);
        pdf.setLineWidth(1.6);
        pdf.line(x + 0.8, y, x + 0.8, y + 34);

        pdf.setFont(FONT, "normal");
        pdf.setFontSize(6.3);
        pdf.setTextColor(...MUTED);
        pdf.text(c.label.toUpperCase(), x + 9, y + 8, { charSpace: 0.6 });
        pdf.setFont(FONT, "bold");
        pdf.setFontSize(9);
        pdf.setTextColor(...TEXT);
        const lines = pdf
          .splitTextToSize(String(c.value), w - 14)
          .slice(0, 2);
        pdf.text(lines.length ? lines : ["—"], x + 9, y + 21, {
          lineHeightFactor: 1.25,
        });
        x += w;
      });
      return y + 56;
    };

    // Resumen del periodo: cifras en color entre dos líneas finas.
    const drawSummary = (r, y) => {
      const items = [
        {
          label: "Total Horas",
          value: r.resumen?.totalHoras || "0:00",
          sub: "en el periodo",
        },
        {
          label: "Días Trabajados",
          value: String(r.resumen?.diasTrabajados ?? 0),
          sub: "días únicos",
        },
        {
          label: "Promedio Diario",
          value: r.resumen?.promedioHoras || "0:00",
          sub: "horas / día",
        },
        {
          label: "Horas Extra",
          value: r.resumen?.horasExtrasLaboradas || "0:00",
          sub: "autorizadas",
        },
        {
          label: "Comida",
          value: resumenComida(r.resumen?.comida).valor,
          sub: resumenComida(r.resumen?.comida).detalle,
        },
      ];
      const boxH = 52;
      const boxW = contentW / items.length;
      pdf.setDrawColor(...HAIRLINE);
      pdf.setLineWidth(0.6);
      pdf.line(marginX, y, pageWidth - marginX, y);
      pdf.line(marginX, y + boxH, pageWidth - marginX, y + boxH);

      items.forEach((it, i) => {
        const x = marginX + i * boxW;
        if (i > 0) {
          pdf.setDrawColor(...HAIRLINE);
          pdf.setLineWidth(0.6);
          pdf.line(x, y + 9, x, y + boxH - 9);
        }
        const cx = x + boxW / 2;
        const accent = lerp(BLUE, PURPLE, i / (items.length - 1));
        pdf.setFont(FONT, "normal");
        pdf.setFontSize(6.3);
        pdf.setTextColor(...MUTED);
        pdf.text(it.label.toUpperCase(), cx, y + 14, {
          align: "center",
          charSpace: 0.6,
        });
        pdf.setFont(FONT, "bold");
        pdf.setFontSize(15);
        pdf.setTextColor(...accent);
        pdf.text(String(it.value), cx, y + 33, { align: "center" });
        pdf.setFont(FONT, "normal");
        pdf.setFontSize(6.3);
        pdf.setTextColor(...TEXT2);
        pdf.text(it.sub, cx, y + 44, { align: "center" });
      });
      return y + boxH + 20;
    };

    // Filas de la tabla: una por día, más una fila de detalle cuando el día
    // tiene múltiples movimientos (misma consolidación que la vista previa).
    const buildRows = (r) => {
      const rows = [];
      r.dias.forEach((d) => {
        let primeraEntrada = d.entrada;
        let ultimaSalida = d.salida;
        let totalHorasTrabajadas = d.horasHM;

        if (Array.isArray(d.movimientos) && d.movimientos.length > 0) {
          const entradasValidas = d.movimientos
            .map((m) => m.entrada)
            .filter(Boolean)
            .map((e) => new Date(e))
            .sort((a, b) => a - b);
          if (entradasValidas.length > 0) {
            primeraEntrada = entradasValidas[0].toISOString();
          }

          const salidasValidas = d.movimientos
            .map((m) => m.salida)
            .filter(Boolean)
            .map((s) => new Date(s))
            .sort((a, b) => b - a);
          if (salidasValidas.length > 0) {
            ultimaSalida = salidasValidas[0].toISOString();
          }

          const totalMinutos = d.movimientos.reduce((acc, m) => {
            if (m.horasHM) {
              const [horas, minutos] = m.horasHM.split(":").map(Number);
              return acc + horas * 60 + minutos;
            }
            return acc;
          }, 0);
          const horas = Math.floor(totalMinutos / 60);
          const minutos = totalMinutos % 60;
          totalHorasTrabajadas = `${horas}:${String(minutos).padStart(2, "0")}`;
        }

        const estadoRaw = String(d.estado || "").trim();
        const estado =
          estadoRaw.toLowerCase() === "cerrado"
            ? "Completo"
            : estadoRaw || "—";

        rows.push([
          humanDate(d.fecha),
          fmtHora(primeraEntrada),
          fmtHora(ultimaSalida),
          totalDelDia(d, totalHorasTrabajadas) || "0:00",
          textoComida(d.comida) || "—",
          estado,
          stripEmojis(d.motivo) || "—",
          String(d.notas || "—"),
        ]);

        if (Array.isArray(d.movimientos) && d.movimientos.length > 1) {
          const detalle = d.movimientos
            .filter((m) => m.entrada && m.salida)
            .map(
              (m) =>
                `Entrada ${fmtHora(m.entrada)}    Salida ${fmtHora(
                  m.salida,
                )}    ${m.horasHM || "0:00"} hrs`,
            )
            .join("\n");
          if (detalle) {
            rows.push([
              {
                content: detalle,
                colSpan: 8,
                styles: {
                  font: FONT,
                  fontStyle: "normal",
                  fontSize: 6.8,
                  textColor: MUTED,
                  cellPadding: { top: 4, bottom: 5, left: 16, right: 6 },
                  lineWidth: { bottom: 0.6 },
                  lineColor: HAIRLINE,
                },
              },
            ]);
          }
        }
        // Horas extra registradas con su horario: la ley pide a qué hora se trabajaron.
        if (lineasHorasExtra(d).length) {
          rows.push([{ content: lineasHorasExtra(d).join("\n"), colSpan: 8,
            styles: { font: FONT, fontStyle: "normal", fontSize: 6.8, textColor: MUTED, cellPadding: { top: 4, bottom: 5, left: 16, right: 6 },
              lineWidth: { bottom: 0.6 }, lineColor: HAIRLINE } }]);
        }
      });
      return rows;
    };

    const drawSignatures = (y) => {
      const slotW = contentW / 2;
      const lineW = 170;
      const centers = [marginX + slotW / 2, marginX + slotW + slotW / 2];
      const labels = ["Firma del empleado", "Firma de autorización"];
      centers.forEach((cx, i) => {
        pdf.setDrawColor(...TEXT2);
        pdf.setLineWidth(0.8);
        pdf.line(cx - lineW / 2, y, cx + lineW / 2, y);
        pdf.setFont(FONT, "normal");
        pdf.setFontSize(7);
        pdf.setTextColor(...MUTED);
        pdf.text(labels[i].toUpperCase(), cx, y + 12, {
          align: "center",
          charSpace: 0.6,
        });
      });
    };

    reportes.forEach((r, idx) => {
      if (idx > 0) pdf.addPage();
      let y = drawHeader();
      y = drawMeta(r, y);
      y = drawSummary(r, y);

      autoTable(pdf, {
        startY: y,
        margin: {
          left: marginX,
          right: marginX,
          top: marginTop,
          bottom: footerReserved + 8,
        },
        head: [
          [
            "Fecha",
            "Entrada",
            "Salida",
            "Horas",
            "Comida",
            "Estado",
            "Motivo",
            "Notas",
          ],
        ],
        body: buildRows(r),
        theme: "plain",
        styles: {
          font: FONT,
          fontStyle: "normal",
          fontSize: 7.5,
          textColor: TEXT,
          cellPadding: { top: 6, bottom: 6, left: 6, right: 6 },
          lineColor: HAIRLINE,
          lineWidth: { bottom: 0.6 },
          valign: "middle",
        },
        headStyles: {
          font: FONT,
          fontStyle: "bold",
          fontSize: 6.8,
          textColor: TEXT,
          halign: "center",
          lineColor: BLUE,
          lineWidth: { bottom: 1.4 },
          cellPadding: { top: 5, bottom: 7, left: 6, right: 6 },
        },
        columnStyles: {
          0: { cellWidth: 62 },
          1: { cellWidth: 60, halign: "center" },
          2: { cellWidth: 60, halign: "center" },
          3: { cellWidth: 38, halign: "center" },
          4: { cellWidth: 70, halign: "center", fontSize: 6.6 },
          5: { cellWidth: 50, halign: "center" },
          6: { cellWidth: 66 },
        },
        didParseCell: (data) => {
          if (data.section === "head") {
            data.cell.text = data.cell.text.map((t) => t.toUpperCase());
          }
        },
      });

      let afterY = pdf.lastAutoTable?.finalY || y;
      // Firmas al final del reporte del empleado; si no caben, pasan a otra página.
      if (afterY + 92 > contentBottom) {
        pdf.addPage();
        afterY = marginTop;
      }
      drawSignatures(afterY + 56);
    });

    // Pie homologado ADAMIA en cada hoja (logotipo, fecha, Página X de Y).
    dibujarPieAdamia(pdf, {
      font: FONT,
      logo: marcaAdamia,
      documento: "Reporte de horas trabajadas",
      margenMm: (marginX * 25.4) / 72,
    });

    const filename = nombreArchivoReporte(reportes, fechaInicio, fechaFin, "pdf");
    pdf.save(filename);
    enqueueSnackbar("PDF guardado", { variant: "success" });
  } catch (err) {
    console.error("PDF error:", err);
    enqueueSnackbar(mensajeDeAccion(err, "No se pudo generar el PDF"), { variant: "error" });
  } finally {
    setExporting(null);
  }
}
