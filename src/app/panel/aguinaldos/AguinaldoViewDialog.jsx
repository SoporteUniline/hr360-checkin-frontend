"use client";

/**
 * Componente Dialog para ver el detalle completo de un cálculo de aguinaldo
 * - Relación: usado en `src/app/panel/aguinaldos/page.jsx`
 * - API: `src/lib/aguinaldosApi.js`
 */

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { aguinaldosApi } from "@/lib/aguinaldosApi";
import dayjs from "dayjs";
import { NOTA_BRUTO, formulaAguinaldo } from "@/lib/calculos/calculosLft.mjs";
import { cargarCodigo } from "@/lib/cargaSegura.mjs";
import { useAuth } from "@/context/AuthContext";
import useSWR from "swr";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import { fetchImageAsDataUrl } from "@/lib/pdfCompanyLogo";
import {
  ADAMIA,
  gradientLine,
  applyAdamiaFont,
  loadAdamiaMarca,
  dibujarPieAdamia,
} from "@/lib/pdfAdamiaTheme";
import { nombreArchivoPdf } from "@/lib/nombreArchivo.mjs";
import { ArrowLeft, Download } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

// (16/12/2026, INC descargas cortadas) jsPDF se descarga al pedir el PDF, no al abrir la pantalla; si no llega, ErrorCarga
// con «No se pudo preparar el PDF…» (lo muestra la acción o, si no lo atrapa, components/carga/AvisoCargaFallida).
const cargarJsPDF = () => cargarCodigo(() => import("jspdf"), { que: "el PDF" }).then((m) => m.jsPDF);

export default function AguinaldoViewDialog({
  open,
  setOpen,
  id,
  onEstadoActualizado,
}) {
  const { dataUser } = useAuth();
  const usuarioActual = () => dataUser?.nombre || dataUser?.correo || "";
  // (19/12/2026) Ventana «Regresar aguinaldo pagado»: { ag, estado }, motivo y casilla.
  const [regresar, setRegresar] = useState(null); // { ag, estado }
  const [motivoRegreso, setMotivoRegreso] = useState("");
  const [confirmaRegreso, setConfirmaRegreso] = useState(false);
  const [errorRegreso, setErrorRegreso] = useState("");
  const [errorEstado, setErrorEstado] = useState("");

  const idEmpresa = dataUser?.id_empresa;

  /**
   * Datos de empresa para logo/marca en el PDF (misma ruta usada en otros módulos).
   * - Relación: el logo se gestiona en `src/app/panel/cuenta/Empresa/ImagenEmpresa.jsx`.
   */
  const { data: empresaData } = useSWR(
    idEmpresa ? `/empresas/${idEmpresa}` : null,
    fetcherWithToken,
    swr_config,
  );

  /**
   * Logo precargado como DataURL para `jsPDF.addImage` dentro del layout unificado.
   * - Fallback garantizado al logo local `/assets/logo.png`.
   */
  const [logoDataUrl, setLogoDataUrl] = useState(null);
  useEffect(() => {
    let alive = true;
    const run = async () => {
      const companyUrl = empresaData?.url_imagen;
      const companyDataUrl = companyUrl
        ? await fetchImageAsDataUrl(companyUrl)
        : null;
      const fallbackDataUrl = companyDataUrl
        ? null
        : await fetchImageAsDataUrl("/assets/logo.png");
      if (alive) setLogoDataUrl(companyDataUrl || fallbackDataUrl || null);
    };
    run();
    return () => {
      alive = false;
    };
  }, [empresaData?.url_imagen]);

  const [detalle, setDetalle] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actualizandoEstados, setActualizandoEstados] = useState({}); // { id_aguinaldo: true }

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!open || !id) return;
      setLoading(true);
      try {
        const data = await aguinaldosApi.detalle(id);
        if (active) setDetalle(data);
      } catch (error) {
        console.error("Error al cargar detalle:", error);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [open, id]);

  if (!detalle) return null;

  const maestro = detalle.maestro;
  const aguinaldos = detalle.aguinaldos || [];

  let completos = 0;
  let proporcionales = 0;

  aguinaldos.forEach((ag) => {
    if (ag.es_proporcional) {
      proporcionales++;
    } else {
      completos++;
    }
  });

  /**
   * PDF unificado (formato nuevo) - Nómina de Aguinaldos (masivo).
   * - Relación:
   *   - Reemplaza visualmente el estilo anterior con el mismo formato de Permisos/Mapa de Rutas.
   *   - Se dispara desde el botón del footer de este diálogo ("Descargar PDF").
   * - Nota: NO se elimina `generarPDF` anterior; se mantiene como referencia.
   */
  const generarPDFFormatoNuevo = async () => {
    if (!detalle) return;

    const jsPDF = await cargarJsPDF();
    const doc = new jsPDF("p", "mm", "a4");
    const FONT = await applyAdamiaFont(doc);
    const marcaAdamia = await loadAdamiaMarca();
    const pageWidth = 210;
    const pageHeight = 297;
    const marginLeft = 20;
    const marginRight = 20;
    const contentWidth = pageWidth - marginLeft - marginRight;
    let y = marginLeft;
    const safe = (value) =>
      String(value || "")
        .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, "")
        .replace(/\s+/g, " ")
        .trim();
    const money = (value) =>
      `$${Number(value || 0).toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    const hRule = (yPos, width = contentWidth, lineWidth = 0.2) => {
      doc.setDrawColor(...ADAMIA.hairline);
      doc.setLineWidth(lineWidth);
      doc.line(marginLeft, yPos, marginLeft + width, yPos);
    };
    const sectionTitle = (text) => {
      doc.setFont(FONT, "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(...ADAMIA.muted);
      doc.text(String(text || "").toUpperCase(), marginLeft, y + 5, {
        charSpace: 0.5,
      });
      hRule(y + 7);
      y += 12;
    };

    const companyName =
      safe(empresaData?.nombre_empresa || dataUser?.empresa?.nombre_empresa) ||
      "ADAMIA Human Resources";
    const totalGeneral = money(maestro.total_general);
    const anioFiscal = safe(maestro.año_fiscal || "—");
    const fechaCorte = maestro.fecha_corte
      ? dayjs(maestro.fecha_corte).format("DD/MM/YYYY")
      : "—";

    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, "PNG", marginLeft, y, 28, 10);
      } catch {}
    }
    doc.setFont(FONT, "bold");
    doc.setFontSize(13);
    doc.setTextColor(...ADAMIA.text);
    doc.text("AGUINALDOS", pageWidth - marginRight, y + 7, { align: "right" });
    doc.setFont(FONT, "normal");
    doc.setFontSize(8);
    doc.setTextColor(...ADAMIA.muted);
    doc.text(`Anio fiscal ${anioFiscal}`, pageWidth - marginRight, y + 13, {
      align: "right",
    });

    y += 20;
    gradientLine(doc, marginLeft, pageWidth - marginRight, y, 0.55);
    y += 6;

    const col = (contentWidth - 32) / 3;
    doc.setFont(FONT, "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...ADAMIA.muted);
    doc.text("EMPLEADOS", marginLeft, y + 3, { charSpace: 0.5 });
    doc.text("FECHA CORTE", marginLeft + col, y + 3, { charSpace: 0.5 });
    doc.text("PROPORCIONALES", marginLeft + col * 2, y + 3, { charSpace: 0.5 });
    doc.setFont(FONT, "bold");
    doc.setFontSize(10);
    doc.setTextColor(...ADAMIA.text);
    doc.text(String(maestro.total_empleados ?? aguinaldos.length), marginLeft, y + 9);
    doc.text(fechaCorte, marginLeft + col, y + 9);
    doc.text(String(proporcionales), marginLeft + col * 2, y + 9);

    doc.setFont(FONT, "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...ADAMIA.muted);
    doc.text("TOTAL", pageWidth - marginRight, y + 3, {
      align: "right",
      charSpace: 0.5,
    });
    doc.setFont(FONT, "bold");
    doc.setFontSize(12);
    doc.setTextColor(...ADAMIA.blue);
    doc.text(totalGeneral, pageWidth - marginRight, y + 10, { align: "right" });

    y += 18;
    hRule(y);
    y += 8;

    sectionTitle("Resumen");
    doc.setFont(FONT, "normal");
    doc.setFontSize(10);
    doc.setTextColor(...ADAMIA.text);
    doc.text(`Completos: ${completos}`, marginLeft, y);
    doc.text(`Proporcionales: ${proporcionales}`, marginLeft + 55, y);
    doc.text(`Total: ${maestro.total_empleados ?? aguinaldos.length}`, marginLeft + 110, y);
    y += 10;
    hRule(y);
    y += 8;

    sectionTitle("Detalle por empleado");
    const cols = [
      { key: "nombre", title: "Empleado", w: 58 },
      { key: "puesto", title: "Puesto", w: 32 },
      { key: "ingreso", title: "Ingreso", w: 22 },
      { key: "dias", title: "Dias", w: 14 },
      { key: "tipo", title: "Tipo", w: 18 },
      { key: "monto", title: "Monto", w: 26 },
    ];
    const totalW = cols.reduce((a, c) => a + c.w, 0);
    if (totalW !== contentWidth) cols[0].w += contentWidth - totalW;
    const headerH = 8;
    const rowH = 7;
    const drawTableHeader = () => {
      doc.setFont(FONT, "bold");
      doc.setFontSize(7);
      doc.setTextColor(...ADAMIA.text2);
      let x = marginLeft;
      cols.forEach((c) => {
        if (c.key === "monto") {
          doc.text(c.title.toUpperCase(), x + c.w - 2, y + 5.5, {
            align: "right",
            charSpace: 0.5,
          });
        } else {
          doc.text(c.title.toUpperCase(), x + 2, y + 5.5, { charSpace: 0.5 });
        }
        x += c.w;
      });
      doc.setDrawColor(...ADAMIA.blue);
      doc.setLineWidth(0.5);
      doc.line(marginLeft, y + headerH, marginLeft + contentWidth, y + headerH);
      y += headerH;
    };
    const drawRow = (r) => {
      doc.setFont(FONT, "normal");
      doc.setFontSize(8);
      doc.setTextColor(...ADAMIA.text);
      let x = marginLeft;
      const v = {
        nombre: safe(r.nombre_completo || "—").slice(0, 38),
        puesto: safe(r.puesto || "N/A").slice(0, 20),
        ingreso: r.fecha_ingreso ? dayjs(r.fecha_ingreso).format("DD/MM/YYYY") : "—",
        dias: Number(r.dias_aguinaldo_calculado || 0).toFixed(2),
        tipo: r.es_proporcional ? "Prop." : "Comp.",
        monto: money(r.monto_aguinaldo),
      };
      cols.forEach((c) => {
        if (c.key === "monto") {
          doc.setFont(FONT, "bold");
          doc.setTextColor(...ADAMIA.blue);
          doc.text(v[c.key], x + c.w - 2, y + 5, { align: "right" });
          doc.setFont(FONT, "normal");
          doc.setTextColor(...ADAMIA.text);
        } else {
          doc.text(v[c.key], x + 2, y + 5);
        }
        x += c.w;
      });
      hRule(y + rowH);
      y += rowH;
    };

    drawTableHeader();
    (aguinaldos || []).forEach((r) => {
      if (y + rowH > pageHeight - 65) {
        doc.addPage();
        y = marginLeft;
        drawTableHeader();
      }
      drawRow(r);
    });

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
        doc.text("RESPONSABLE DE NOMINA", marginLeft + 40, yFirmas + 5, {
          align: "center",
          charSpace: 0.5,
        });
        doc.line(
          pageWidth - marginRight - 75,
          yFirmas,
          pageWidth - marginRight - 5,
          yFirmas,
        );
        doc.text(
          "REPRESENTANTE DE LA EMPRESA",
          pageWidth - marginRight - 40,
          yFirmas + 5,
          { align: "center", charSpace: 0.5 },
        );
        doc.setFontSize(7.5);
        doc.setTextColor(...ADAMIA.text2);
        doc.text(companyName.slice(0, 40), pageWidth - marginRight - 40, yFirmas + 10, {
          align: "center",
        });
      }
    }

    // Pie homologado ADAMIA en cada página (logotipo, fecha, Página X de Y).
    dibujarPieAdamia(doc, {
      font: FONT,
      logo: marcaAdamia,
      documento: "Nómina de aguinaldos",
      detalle: `Año fiscal ${maestro.año_fiscal || "—"}`,
      margenMm: marginLeft,
    });

    doc.save(
      nombreArchivoPdf({
        documento: `Nomina aguinaldos ${maestro.año_fiscal || ""}`,
        folio: maestro.id_calculo,
      }),
    );
  };

  /**
   * PDF unificado (formato nuevo) - Recibo individual.
   * - Relación: se usa desde la tabla (botón por empleado) dentro de este diálogo.
   */
  const generarPDFIndividualFormatoNuevo = async (ag) => {
    if (!ag || !detalle) return;

    const jsPDF = await cargarJsPDF();
    const doc = new jsPDF("p", "mm", "a4");
    const FONT = await applyAdamiaFont(doc);
    const marcaAdamia = await loadAdamiaMarca();
    const pageWidth = 210;
    const pageHeight = 297;
    const marginLeft = 20;
    const marginRight = 20;
    const contentWidth = pageWidth - marginLeft - marginRight;
    let y = marginLeft;

    const safe = (value) =>
      String(value || "")
        .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, "")
        .replace(/\s+/g, " ")
        .trim();
    const money = (value) =>
      `$${Number(value || 0).toLocaleString("es-MX", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    const needSpace = (height) => {
      if (y + height > pageHeight - 65) {
        doc.addPage();
        y = marginLeft;
      }
    };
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
      hRule(y + 7);
      y += 12;
    };
    const fieldPair = (label, value, x, yPos, width = contentWidth / 2 - 4) => {
      doc.setFont(FONT, "normal");
      doc.setFontSize(6.5);
      doc.setTextColor(...ADAMIA.muted);
      doc.text(String(label || "").toUpperCase(), x, yPos, { charSpace: 0.5 });
      doc.setFont(FONT, "normal");
      doc.setFontSize(10);
      doc.setTextColor(...ADAMIA.text);
      doc.text(safe(value), x, yPos + 5);
      doc.setDrawColor(...ADAMIA.hairline);
      doc.setLineWidth(0.2);
      doc.line(x, yPos + 7, x + width, yPos + 7);
    };
    const drawWrappedSectionText = ({ sectionName, textValue, emptyFallback }) => {
      sectionTitle(sectionName);
      const textInsetLeft = 2;
      const textInsetRight = 8;
      const lineHeight = 6;
      const maxTextWidth = contentWidth - textInsetLeft - textInsetRight;
      const sourceText = String(textValue || emptyFallback)
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/\u00A0/g, " ");
      const safeLines = [];
      const paragraphs = sourceText.split("\n");
      doc.setFont(FONT, "normal");
      doc.setFontSize(10);
      doc.setTextColor(...(textValue ? ADAMIA.text : ADAMIA.muted));
      for (const paragraph of paragraphs) {
        const cleanedParagraph = paragraph.trim();
        if (!cleanedParagraph) {
          safeLines.push("");
          continue;
        }
        const breakableParagraph = cleanedParagraph.replace(
          /(\S{24})(?=\S)/g,
          "$1 ",
        );
        safeLines.push(...doc.splitTextToSize(breakableParagraph, maxTextWidth));
      }
      for (const line of safeLines) {
        needSpace(lineHeight + 2);
        doc.text(String(line || " "), marginLeft + textInsetLeft, y);
        y += lineHeight;
      }
      hRule(y + 1, contentWidth, 0.2);
      y += 10;
    };
    const drawAmountRows = (title, rows) => {
      sectionTitle(title);
      doc.setFont(FONT, "normal");
      doc.setFontSize(10);
      rows.forEach(([label, amount]) => {
        needSpace(8);
        doc.setTextColor(...ADAMIA.text2);
        doc.text(safe(label), marginLeft, y);
        const esMonto = /^monto/i.test(String(label || "").trim());
        doc.setTextColor(...(esMonto ? ADAMIA.blue : ADAMIA.text));
        doc.setFont(FONT, "bold");
        doc.text(safe(amount), pageWidth - marginRight, y, { align: "right" });
        doc.setFont(FONT, "normal");
        doc.setDrawColor(...ADAMIA.hairline);
        doc.setLineWidth(0.2);
        doc.line(marginLeft, y + 2, pageWidth - marginRight, y + 2);
        y += 7;
      });
      y += 4;
    };

    const companyName =
      safe(empresaData?.nombre_empresa || dataUser?.empresa?.nombre_empresa) ||
      "ADAMIA Human Resources";
    const empleado = safe(ag.nombre_completo || "Empleado");
    const total = money(ag.monto_aguinaldo);
    const anioFiscal = safe(maestro.año_fiscal || "—");
    const fechaCorte = maestro.fecha_corte
      ? dayjs(maestro.fecha_corte).format("DD/MM/YYYY")
      : "—";

    if (logoDataUrl) {
      try {
        doc.addImage(logoDataUrl, "PNG", marginLeft, y, 28, 10);
      } catch {}
    }
    doc.setFont(FONT, "bold");
    doc.setFontSize(13);
    doc.setTextColor(...ADAMIA.text);
    doc.text("AGUINALDO", pageWidth - marginRight, y + 7, { align: "right" });
    doc.setFont(FONT, "normal");
    doc.setFontSize(8);
    doc.setTextColor(...ADAMIA.muted);
    doc.text(`Anio fiscal ${anioFiscal}`, pageWidth - marginRight, y + 13, {
      align: "right",
    });

    y += 20;
    gradientLine(doc, marginLeft, pageWidth - marginRight, y, 0.55);
    y += 6;

    const col = (contentWidth - 32) / 3;
    doc.setFont(FONT, "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...ADAMIA.muted);
    doc.text("TIPO", marginLeft, y + 3, { charSpace: 0.5 });
    doc.text("EMPLEADO", marginLeft + col, y + 3, { charSpace: 0.5 });
    doc.text("FECHA CORTE", marginLeft + col * 2, y + 3, { charSpace: 0.5 });
    doc.setFont(FONT, "bold");
    doc.setFontSize(10);
    doc.setTextColor(...ADAMIA.text);
    doc.text(ag.es_proporcional ? "PROPORCIONAL" : "COMPLETO", marginLeft, y + 9);
    doc.text(empleado, marginLeft + col, y + 9, { maxWidth: col - 6 });
    doc.text(fechaCorte, marginLeft + col * 2, y + 9, { maxWidth: col - 6 });

    doc.setFont(FONT, "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(...ADAMIA.muted);
    doc.text("TOTAL", pageWidth - marginRight, y + 3, {
      align: "right",
      charSpace: 0.5,
    });
    doc.setFont(FONT, "bold");
    doc.setFontSize(12);
    doc.setTextColor(...ADAMIA.blue);
    doc.text(total, pageWidth - marginRight, y + 10, { align: "right" });

    y += 18;
    hRule(y);
    y += 8;

    sectionTitle("Datos del empleado");
    needSpace(20);
    fieldPair("Nombre completo", empleado, marginLeft, y);
    fieldPair("Puesto", ag.puesto || "N/A", marginLeft + contentWidth / 2 + 4, y);
    y += 16;
    fieldPair("Departamento", ag.departamento || "N/A", marginLeft, y);
    fieldPair(
      "Fecha ingreso",
      ag.fecha_ingreso ? dayjs(ag.fecha_ingreso).format("DD/MM/YYYY") : "—",
      marginLeft + contentWidth / 2 + 4,
      y,
    );
    y += 16;
    fieldPair(
      "Anios trabajados",
      Number(ag.años_trabajados || 0).toFixed(2),
      marginLeft,
      y,
    );
    fieldPair(
      "Dias trabajados",
      Number(ag.dias_trabajados || 0).toFixed(2),
      marginLeft + contentWidth / 2 + 4,
      y,
    );
    y += 18;

    drawAmountRows("Detalle del calculo", [
      ["Salario diario", money(ag.salario_diario)],
      ["Dias aguinaldo (ley)", Number(ag.dias_aguinaldo_ley || 0).toFixed(2)],
      ["Dias aguinaldo calculado", Number(ag.dias_aguinaldo_calculado || 0).toFixed(2)],
      ["Tipo", ag.es_proporcional ? "Proporcional" : "Completo"],
      ["Monto aguinaldo (bruto)", money(ag.monto_aguinaldo)],
    ]);

    // (27/11/2026) Fórmula del servidor (motor LFT), la misma de la pantalla y de la calculadora pública.
    drawWrappedSectionText({
      sectionName: "Formula",
      textValue: [formulaAguinaldo(ag), ag.explicacion || null, NOTA_BRUTO].filter(Boolean).join("\n"),
      emptyFallback: NOTA_BRUTO,
    });

    drawWrappedSectionText({
      sectionName: "Observaciones",
      textValue: maestro.observaciones || "",
      emptyFallback: "—",
    });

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
        doc.setFontSize(7);
        doc.setTextColor(...ADAMIA.muted);
        doc.text(
          "REPRESENTANTE DE LA EMPRESA",
          pageWidth - marginRight - 40,
          yFirmas + 5,
          { align: "center", charSpace: 0.5 },
        );
        doc.setFontSize(7.5);
        doc.setTextColor(...ADAMIA.text2);
        doc.text(companyName.slice(0, 40), pageWidth - marginRight - 40, yFirmas + 10, {
          align: "center",
        });
      }
    }

    // Pie homologado ADAMIA en cada página (logotipo, fecha, Página X de Y).
    dibujarPieAdamia(doc, {
      font: FONT,
      logo: marcaAdamia,
      documento: "Recibo de aguinaldo",
      detalle: `Año fiscal ${maestro.año_fiscal || "—"}`,
      margenMm: marginLeft,
    });

    // Nombre sin datos personales: documento, número de empleado y fecha.
    doc.save(
      nombreArchivoPdf({
        documento: `Aguinaldo ${maestro.año_fiscal || ""}`,
        empleado: ag,
      }),
    );
  };

  const generarPDF = async () => {
    if (!detalle) return;

    const jsPDF = await cargarJsPDF();
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "letter",
    });
    const margenIzq = 15;
    const margenDer = 195;
    let y = 10;

    // Header
    doc.setFillColor(55, 73, 94);
    doc.rect(0, 0, 220, 35, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.setFont("helvetica", "bold");
    doc.text("Adamia", margenIzq, 20);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Sistema de Gestión de Capital Humano", margenIzq, 26);
    doc.setFontSize(9);
    doc.text(
      "Fecha: " + new Date().toLocaleDateString("es-MX"),
      margenDer,
      20,
      { align: "right" },
    );

    y = 45;
    doc.setTextColor(55, 73, 94);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("NÓMINA DE AGUINALDOS " + maestro.año_fiscal, 105, y, {
      align: "center",
    });

    y += 10;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(
      "Fecha de Corte: " + dayjs(maestro.fecha_corte).format("DD/MM/YYYY"),
      margenIzq,
      y,
    );
    doc.text("Total Empleados: " + maestro.total_empleados, margenDer, y, {
      align: "right",
    });

    y += 8;
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(1);
    doc.rect(margenIzq, y, margenDer - margenIzq, 10);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("TOTAL GENERAL A PAGAR:", margenIzq + 2, y + 6.5);
    doc.setFontSize(14);
    doc.text(
      "$" +
        parseFloat(maestro.total_general).toLocaleString("es-MX", {
          minimumFractionDigits: 2,
        }) +
        " MXN",
      margenDer - 2,
      y + 6.5,
      { align: "right" },
    );

    y += 14;

    // Tabla de empleados (mejorado, sin línea innecesaria)
    y += 12;
    doc.setTextColor(55, 73, 94);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("DETALLE POR EMPLEADO", margenIzq, y);

    y += 8;
    // Encabezado de tabla con fondo azul
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.setFillColor(55, 73, 94);
    doc.rect(margenIzq, y - 4, margenDer - margenIzq, 6, "F");

    // Encabezados de tabla
    doc.text("#", margenIzq + 2, y);
    doc.text("Empleado", margenIzq + 8, y);
    doc.text("Puesto", margenIzq + 50, y);
    doc.text("F. Ingreso", margenIzq + 75, y);
    doc.text("Años", margenIzq + 95, y);
    doc.text("Salario", margenIzq + 105, y);
    doc.text("Días", margenIzq + 125, y);
    doc.text("Tipo", margenIzq + 135, y);
    doc.text("Monto", margenDer - 2, y, { align: "right" });

    y += 4;
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.line(margenIzq, y, margenDer, y);
    y += 3;

    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);

    aguinaldos.forEach((emp, idx) => {
      if (y > 270) {
        // Nueva página si es necesario
        doc.addPage();
        y = 20;
      }

      doc.text((idx + 1).toString(), margenIzq + 2, y);
      doc.text(emp.nombre_completo.substring(0, 25), margenIzq + 8, y);
      doc.text((emp.puesto || "N/A").substring(0, 15), margenIzq + 50, y);
      doc.text(
        dayjs(emp.fecha_ingreso).format("DD/MM/YYYY"),
        margenIzq + 75,
        y,
      );
      doc.text(parseFloat(emp.años_trabajados).toFixed(2), margenIzq + 95, y);
      doc.text(
        "$" +
          parseFloat(emp.salario_diario).toLocaleString("es-MX", {
            minimumFractionDigits: 2,
          }),
        margenIzq + 105,
        y,
      );
      doc.text(
        parseFloat(emp.dias_aguinaldo_calculado).toFixed(2),
        margenIzq + 125,
        y,
      );
      doc.text(emp.es_proporcional ? "Prop." : "Comp.", margenIzq + 135, y);
      doc.setFont("helvetica", "bold");
      doc.text(
        "$" +
          parseFloat(emp.monto_aguinaldo).toLocaleString("es-MX", {
            minimumFractionDigits: 2,
          }),
        margenDer - 2,
        y,
        { align: "right" },
      );
      doc.setFont("helvetica", "normal");

      y += 5;
      // Línea separadora más sutil entre filas
      if (idx < aguinaldos.length - 1) {
        doc.setDrawColor(230, 230, 230);
        doc.setLineWidth(0.3);
        doc.line(margenIzq, y, margenDer, y);
        y += 2;
      }
    });

    const nombreArchivo =
      "Nomina_Aguinaldos_" +
      maestro.año_fiscal +
      "_" +
      maestro.id_calculo +
      ".pdf";
    doc.save(nombreArchivo);
  };

  // Función para generar PDF individual de un empleado
  // - Relación: genera un PDF solo con la información del empleado específico
  // - Importante: cada empleado recibe solo su información, no la de otros
  const generarPDFIndividual = async (ag) => {
    if (!ag || !detalle) return;

    const jsPDF = await cargarJsPDF();
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "letter",
    });
    const margenIzq = 15;
    const margenDer = 195;
    let y = 10;

    // Header
    doc.setFillColor(55, 73, 94);
    doc.rect(0, 0, 220, 35, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(28);
    doc.setFont("helvetica", "bold");
    doc.text("Adamia", margenIzq, 20);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Sistema de Gestión de Capital Humano", margenIzq, 26);
    doc.setFontSize(9);
    doc.text(
      "Fecha: " + new Date().toLocaleDateString("es-MX"),
      margenDer,
      20,
      { align: "right" },
    );

    y = 45;
    doc.setTextColor(55, 73, 94);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("RECIBO DE AGUINALDO " + maestro.año_fiscal, 105, y, {
      align: "center",
    });

    y += 10;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.text(
      "Fecha de Corte: " + dayjs(maestro.fecha_corte).format("DD/MM/YYYY"),
      margenIzq,
      y,
    );

    y += 10;
    // Sección: INFORMACIÓN DEL EMPLEADO
    // Dibujar rectángulo con fondo para el título de la sección
    doc.setFillColor(55, 73, 94);
    doc.rect(margenIzq, y, margenDer - margenIzq, 7, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("INFORMACIÓN DEL EMPLEADO", margenIzq + 2, y + 5);
    y += 12; // Espacio después del rectángulo (aumentado para mejor separación)

    // Información del empleado
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.text("Nombre: " + ag.nombre_completo, margenIzq, y);
    y += 6;
    doc.text("Puesto: " + (ag.puesto || "N/A"), margenIzq, y);
    y += 6;
    doc.text("Departamento: " + (ag.departamento || "N/A"), margenIzq, y);
    y += 6;
    doc.text(
      "Fecha de Ingreso: " + dayjs(ag.fecha_ingreso).format("DD/MM/YYYY"),
      margenIzq,
      y,
    );
    y += 6;
    doc.text(
      "Años Trabajados: " + parseFloat(ag.años_trabajados).toFixed(2) + " años",
      margenIzq,
      y,
    );
    y += 10; // Espacio antes de la siguiente sección

    // Sección: DETALLE DEL CÁLCULO
    // Dibujar rectángulo con fondo para el título de la sección
    doc.setFillColor(55, 73, 94);
    doc.rect(margenIzq, y, margenDer - margenIzq, 7, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("DETALLE DEL CÁLCULO", margenIzq + 2, y + 5);
    y += 12; // Espacio después del rectángulo (aumentado para mejor separación)

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.text(
      "Salario Diario: $" +
        parseFloat(ag.salario_diario).toLocaleString("es-MX", {
          minimumFractionDigits: 2,
        }),
      margenIzq,
      y,
    );
    y += 6;
    doc.text(
      "Días Aguinaldo (Ley): " +
        parseFloat(ag.dias_aguinaldo_ley).toFixed(2) +
        " días",
      margenIzq,
      y,
    );
    y += 6;
    doc.text(
      "Días Aguinaldo Calculado: " +
        parseFloat(ag.dias_aguinaldo_calculado).toFixed(2) +
        " días",
      margenIzq,
      y,
    );
    y += 6;
    doc.text(
      "Tipo: " + (ag.es_proporcional ? "Proporcional" : "Completo"),
      margenIzq,
      y,
    );
    y += 6;
    if (parseFloat(ag.dias_no_trabajados) > 0) {
      doc.text(
        "Días No Trabajados: " +
          parseFloat(ag.dias_no_trabajados).toFixed(2) +
          " días",
        margenIzq,
        y,
      );
      y += 6;
    }
    doc.text(
      "Días Trabajados: " + parseFloat(ag.dias_trabajados).toFixed(2) + " días",
      margenIzq,
      y,
    );
    y += 10; // Espacio antes del total

    // Total
    doc.setFillColor(55, 73, 94);
    doc.rect(margenIzq, y, margenDer - margenIzq, 12, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("TOTAL A PAGAR", margenIzq + 2, y + 7);
    doc.setFontSize(16);
    doc.text(
      "$" +
        parseFloat(ag.monto_aguinaldo).toLocaleString("es-MX", {
          minimumFractionDigits: 2,
        }) +
        " MXN",
      margenDer - 2,
      y + 7,
      { align: "right" },
    );

    const nombreArchivo =
      "Aguinaldo_" +
      maestro.año_fiscal +
      "_" +
      (ag.nombre_completo || "Empleado").replace(/\s+/g, "_") +
      ".pdf";
    doc.save(nombreArchivo);
  };

  // Función para actualizar el estado individual de un aguinaldo
  // - Relación: actualiza el estado de un empleado específico sin afectar a los demás
  // (19/12/2026, OT aprobada) Regresar uno PAGADO (a Pendiente o Cancelado) pide motivo y confirmación: abre la ventana.

  const pedirCambioEstado = (ag, nuevoEstado) => {
    if ((ag.estado || "Pendiente") === nuevoEstado) return;
    if (ag.estado === "Pagado") {
      setMotivoRegreso("");
      setConfirmaRegreso(false);
      setErrorRegreso("");
      setRegresar({ ag, estado: nuevoEstado });
      return;
    }
    actualizarEstadoIndividual(ag.id_aguinaldo, nuevoEstado);
  };

  const actualizarEstadoIndividual = async (idAguinaldo, nuevoEstado, extra = null) => {
    if (!idAguinaldo || !nuevoEstado) return false;

    setErrorEstado("");
    setActualizandoEstados((prev) => ({ ...prev, [idAguinaldo]: true }));
    try {
      await aguinaldosApi.actualizarEstadoIndividual(idAguinaldo, nuevoEstado, extra ?? {});

      // Actualizar el estado en el detalle local
      setDetalle((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          aguinaldos: prev.aguinaldos.map((ag) =>
            ag.id_aguinaldo === idAguinaldo
              ? {
                ...ag,
                estado: nuevoEstado,
                ...(extra ? { motivo_cambio: extra.motivo, cambiado_por: usuarioActual(), cambiado_en: new Date().toISOString() } : {}),
              }
              : ag,
          ),
        };
      });

      // (19/12/2026, regla de trazabilidad) El historial lo escribe el servidor: se vuelve a leer sin bloquear.
      aguinaldosApi.detalle(id).then((d) => d && setDetalle(d)).catch(() => {});

      // Notificar al componente padre si hay callback
      if (onEstadoActualizado) {
        onEstadoActualizado();
      }
      return true;
    } catch (error) {
      console.error("Error al actualizar estado individual:", error);
      const texto = error?.response?.data?.error || "No se pudo actualizar el estado. Intenta de nuevo.";
      if (extra) setErrorRegreso(texto);
      else setErrorEstado(texto);
      return false;
    } finally {
      setActualizandoEstados((prev) => {
        const nuevo = { ...prev };
        delete nuevo[idAguinaldo];
        return nuevo;
      });
    }
  };

  // Vista de detalle EN LÍNEA (dentro del área de contenido, con el menú
  // visible), estilo ADAMIA como Permisos. «Volver» regresa al listado.
  return (
    <div className="space-y-5" data-vista="aguinaldo-detalle" data-estilo="adamia">
      <Dialog open={!!regresar} onOpenChange={(o) => !o && setRegresar(null)}>
        <DialogContent className="sm:max-w-md" data-regresar-pagado>
          <DialogHeader>
            <DialogTitle>Regresar aguinaldo pagado</DialogTitle>
            <DialogDescription>
              {regresar
                ? `${regresar.ag.nombre_completo} está como Pagado. Pasará a ${regresar.estado} y se borrará su fecha de pago. Quedan registrados el motivo, quién y cuándo.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <label htmlFor="motivo-regreso" className="text-sm font-semibold text-slate-700">Motivo</label>
          <Textarea id="motivo-regreso" rows={3} maxLength={300} value={motivoRegreso} onChange={(e) => setMotivoRegreso(e.target.value)}
            placeholder="Ej. Se marcó como pagado por error" />
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" className="mt-0.5 size-4 accent-red-600" checked={confirmaRegreso} onChange={(e) => setConfirmaRegreso(e.target.checked)} data-confirmar-regreso />
            Confirmo que este aguinaldo no se pagó o se marcó por error.
          </label>
          {errorRegreso ? <p role="alert" className="m-0 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{errorRegreso}</p> : null}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setRegresar(null)}>Cancelar</Button>
            <Button variant="destructive" disabled={!motivoRegreso.trim() || !confirmaRegreso || !!actualizandoEstados[regresar?.ag.id_aguinaldo]}
              onClick={async () => {
                const ok = await actualizarEstadoIndividual(regresar.ag.id_aguinaldo, regresar.estado, { motivo: motivoRegreso.trim(), confirmar: true });
                if (ok) setRegresar(null);
              }}>
              {regresar ? `Regresar a ${regresar.estado}` : "Regresar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Encabezado estilo ADAMIA */}
      <div className="flex min-w-0 flex-col gap-1.5">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="-my-3 inline-flex min-h-12 items-center gap-1.5 self-start text-[15px] font-semibold text-brand no-underline hover:text-brand-hover"
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Aguinaldos
        </button>
        <h1 className="font-titulo text-titulo-pagina font-bold text-slate-900">
          Nómina de aguinaldos #
          {String(maestro.id_calculo || "").padStart(3, "0")}
        </h1>
        <p className="text-texto-apagado">
          Año fiscal: {maestro.año_fiscal} · Fecha corte:{" "}
          {dayjs(maestro.fecha_corte).format("DD/MM/YYYY")}
        </p>
      </div>

        <div>
          {loading ? (
            <div className="py-6 text-sm text-muted-foreground">
              Cargando...
            </div>
          ) : detalle ? (
            <div className="space-y-4 text-sm">
              {/* Estadísticas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 sm:gap-3">
                <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 sm:p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)]">
                  <div className="text-[10px] sm:text-xs text-[#6b7280] font-semibold uppercase tracking-wider">
                    Total Empleados
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-[#37495E] mt-1">
                    {maestro.total_empleados}
                  </div>
                </div>
                <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 sm:p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)]">
                  <div className="text-[10px] sm:text-xs text-[#6b7280] font-semibold uppercase tracking-wider">
                    Aguinaldos Completos
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-[#065f46] mt-1">
                    {completos}
                  </div>
                </div>
                <div className="bg-white border border-[#e5e7eb] rounded-lg p-3 sm:p-4 shadow-[0_2px_10px_rgba(17,24,39,0.04)] sm:col-span-2 md:col-span-1">
                  <div className="text-[10px] sm:text-xs text-[#6b7280] font-semibold uppercase tracking-wider">
                    Aguinaldos Proporcionales
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-[#92400e] mt-1">
                    {proporcionales}
                  </div>
                </div>
              </div>

              {/* Total General */}
              <div className="bg-brand text-white p-4 sm:p-6 rounded-xl text-center shadow-sm">
                <div className="text-xs sm:text-sm uppercase tracking-wider mb-2 opacity-90 font-bold">
                  Total general a pagar
                </div>
                <div className="text-2xl sm:text-3xl md:text-4xl font-extrabold break-words">
                  $
                  {parseFloat(maestro.total_general).toLocaleString("es-MX", {
                    minimumFractionDigits: 2,
                  })}{" "}
                  MXN
                </div>
              </div>

              {/* Información del cálculo */}
              <div className="bg-[#f8fafc] p-3 sm:p-4 rounded-lg border border-[#e5e7eb]">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3 text-xs sm:text-sm">
                  <div>
                    <span className="font-semibold">Año Fiscal:</span>{" "}
                    {maestro.año_fiscal}
                  </div>
                  <div>
                    <span className="font-semibold">Fecha de Corte:</span>{" "}
                    {dayjs(maestro.fecha_corte).format("DD/MM/YYYY")}
                  </div>
                  <div>
                    <span className="font-semibold">Fecha de Cálculo:</span>{" "}
                    {dayjs(maestro.fecha_calculo).format("DD/MM/YYYY HH:mm")}
                  </div>
                  <div>
                    <span className="font-semibold">Estado:</span>{" "}
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-bold uppercase ${
                        maestro.estado === "Pagado"
                          ? "bg-[#d1fae5] text-[#065f46]"
                          : maestro.estado === "Cancelado"
                          ? "bg-[#fee2e2] text-[#991b1b]"
                          : "bg-[#fef3c7] text-[#92400e]"
                      }`}
                    >
                      {maestro.estado}
                    </span>
                  </div>
                  {maestro.observaciones && (
                    <div className="md:col-span-2">
                      <span className="font-semibold">Observaciones:</span>{" "}
                      {maestro.observaciones}
                    </div>
                  )}
                  <div className="md:col-span-2">
                    <span className="font-semibold">Calculado por:</span>{" "}
                    {maestro.calculado_por?.split("@")[0] || "N/A"}
                  </div>
                </div>
              </div>

              {/* Tabla de aguinaldos */}
              <div>
                <h4 className="text-sm font-bold text-gray-900 mb-2">
                  Detalle por empleado
                </h4>
                <div className="overflow-x-auto rounded-md border border-gray-200">
                  <div className="min-w-full inline-block">
                    <table className="w-full text-[10px] sm:text-xs md:text-sm min-w-[800px]">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left p-1.5 sm:p-2 whitespace-nowrap">
                            Empleado
                          </th>
                          <th className="text-left p-1.5 sm:p-2 whitespace-nowrap">
                            Puesto
                          </th>
                          <th className="text-left p-1.5 sm:p-2 whitespace-nowrap">
                            F. Ingreso
                          </th>
                          <th className="text-left p-1.5 sm:p-2 whitespace-nowrap">
                            Años
                          </th>
                          <th className="text-left p-1.5 sm:p-2 whitespace-nowrap">
                            Salario
                          </th>
                          <th className="text-left p-1.5 sm:p-2 whitespace-nowrap">
                            Días
                          </th>
                          <th className="text-left p-1.5 sm:p-2 whitespace-nowrap">
                            Tipo
                          </th>
                          <th className="text-left p-1.5 sm:p-2 whitespace-nowrap">
                            Monto
                          </th>
                          <th className="text-left p-1.5 sm:p-2 whitespace-nowrap">
                            Estado
                          </th>
                          <th className="text-left p-1.5 sm:p-2 whitespace-nowrap">
                            Acciones
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {aguinaldos.map((ag) => (
                          <tr key={ag.id_aguinaldo} className="border-t">
                            <td className="p-1.5 sm:p-2">
                              <strong className="break-words">
                                {ag.nombre_completo}
                              </strong>
                            </td>
                            <td className="p-1.5 sm:p-2 whitespace-nowrap">
                              {ag.puesto || "Sin puesto"}
                            </td>
                            <td className="p-1.5 sm:p-2 whitespace-nowrap">
                              {dayjs(ag.fecha_ingreso).format("DD/MM/YYYY")}
                            </td>
                            <td className="p-1.5 sm:p-2 whitespace-nowrap">
                              {parseFloat(ag.años_trabajados).toFixed(2)} años
                            </td>
                            <td className="p-1.5 sm:p-2 whitespace-nowrap">
                              $
                              {parseFloat(ag.salario_diario).toLocaleString(
                                "es-MX",
                                { minimumFractionDigits: 2 },
                              )}
                            </td>
                            <td className="p-1.5 sm:p-2 whitespace-nowrap">
                              {parseFloat(ag.dias_aguinaldo_calculado).toFixed(
                                2,
                              )}
                            </td>
                            <td className="p-1.5 sm:p-2 whitespace-nowrap">
                              {ag.es_proporcional ? (
                                <span className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-xs font-bold uppercase bg-[#fef3c7] text-[#92400e]">
                                  Prop.
                                </span>
                              ) : (
                                <span className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-xs font-bold uppercase bg-[#d1fae5] text-[#065f46]">
                                  Comp.
                                </span>
                              )}
                            </td>
                            <td className="p-1.5 sm:p-2 font-bold">
                              <span className="whitespace-nowrap">
                                $
                                {parseFloat(ag.monto_aguinaldo).toLocaleString(
                                  "es-MX",
                                  { minimumFractionDigits: 2 },
                                )}
                              </span>
                              <span className="block text-[10px] sm:text-[11px] font-normal text-gray-500 min-w-[180px]">
                                {formulaAguinaldo(ag)}
                              </span>
                              {ag.calculado_version_anterior && (
                                <span className="block text-[10px] font-normal text-amber-700">
                                  Versión anterior: se muestra como se guardó
                                </span>
                              )}
                            </td>
                            <td className="p-1.5 sm:p-2 whitespace-nowrap">
                              <Select
                                value={ag.estado || "Pendiente"}
                                onValueChange={(nuevoEstado) => pedirCambioEstado(ag, nuevoEstado)}
                                disabled={actualizandoEstados[ag.id_aguinaldo]}
                              >
                                <SelectTrigger className="h-7 sm:h-8 text-[9px] sm:text-xs w-20 sm:w-24">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Pendiente">
                                    Pendiente
                                  </SelectItem>
                                  <SelectItem value="Pagado">Pagado</SelectItem>
                                  <SelectItem value="Cancelado">
                                    Cancelado
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                              {ag.motivo_cambio ? (
                                <span data-motivo-cambio className="mt-1 block max-w-[220px] whitespace-normal text-[10px] sm:text-[11px] text-gray-600">
                                  Regresado de Pagado{ag.cambiado_por ? ` por ${ag.cambiado_por}` : ""}: {ag.motivo_cambio}
                                </span>
                              ) : null}
                              {/* (19/12/2026, regla de trazabilidad) Todos los cambios de estado, sin sobrescribir. */}
                              {Array.isArray(ag.historial) && ag.historial.length > 0 && (
                                <details data-historial-aguinaldo className="mt-1 max-w-[260px] whitespace-normal text-[11px] text-gray-600">
                                  <summary className="min-h-[32px] cursor-pointer py-1 font-medium text-gray-700">
                                    Historial ({ag.historial.length})
                                  </summary>
                                  <ol className="space-y-1.5 pb-1">
                                    {ag.historial.map((h) => (
                                      <li key={h.id}>
                                        <span className="block text-gray-800">
                                          {h.estado_antes ? `${h.estado_antes} → ` : ""}{h.estado_despues}
                                          {" · "}
                                          {dayjs(h.registrado_en).format("DD/MM/YYYY HH:mm")}
                                        </span>
                                        <span className="block">{h.registrado_por || "—"}</span>
                                        {h.motivo ? <span className="block">Motivo: {h.motivo}</span> : null}
                                      </li>
                                    ))}
                                  </ol>
                                </details>
                              )}
                            </td>
                            <td className="p-1.5 sm:p-2 whitespace-nowrap">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  generarPDFIndividualFormatoNuevo(ag)
                                }
                                className="text-[9px] sm:text-xs h-7 sm:h-8 px-2 border-gray-300"
                                title="Generar PDF individual para este empleado"
                              >
                                <Download className="h-4 w-4 mr-2" />
                                PDF
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {errorEstado ? (
                    <p role="alert" data-error-estado className="mt-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-800">{errorEstado}</p>
                  ) : null}
                  <p className="mt-2 text-[11px] text-gray-500">{NOTA_BRUTO}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-6 text-sm text-muted-foreground">
              Sin información.
            </div>
          )}
        </div>

        {/* Footer con botones - Responsivo */}
        <div className="flex flex-shrink-0 flex-col-reverse justify-end gap-2 border-t border-gray-200 bg-gray-50 p-4 sm:flex-row">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            className="w-full sm:w-auto border-gray-300"
          >
            Volver
          </Button>
          <Button
            onClick={generarPDFFormatoNuevo}
            disabled={!detalle}
            className="w-full sm:w-auto bg-[#2563EB] hover:bg-[#1d4ed8] text-white shadow-sm disabled:opacity-50"
          >
            <Download className="h-4 w-4 mr-2" />
            Descargar PDF
          </Button>
        </div>
    </div>
  );
}
