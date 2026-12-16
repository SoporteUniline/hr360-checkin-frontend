// (16/12/2026, INC descargas cortadas) ExcelJS (~930 KB) se descarga al pulsar Exportar, no al abrir la pantalla: antes
// esta importación estática lo metía en la carga de Checklists, Prenómina y Entradas y salidas, y si ese archivo llegaba
// cortado la pantalla entera se caía. Si no llega, lanza ErrorCarga («No se pudo preparar el Excel…») para mostrarlo en
// el lugar de la acción.
import { saveAs } from "file-saver";
import { cargarCodigo } from "@/lib/cargaSegura.mjs";

export const exportToExcel = async (
  data = [],
  columns = [],
  baseFilename = "Reporte",
  options = {}
) => {
  if (!data.length) {
    console.warn("No hay datos para exportar");
    return;
  }

  const { default: ExcelJS } = await cargarCodigo(() => import("exceljs"), { que: "el Excel" });
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(options.sheetName || "Hoja1");

  worksheet.columns = columns.map((col) => ({
    ...col,
    width: col.width || 20,
  }));

  worksheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: options.headerColor || "FF1E40AF" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
  });

  data.forEach((item) => worksheet.addRow(item));

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber !== 1) {
      row.eachCell((cell) => {
        cell.alignment = { horizontal: "center" };
      });
    }
  });

  const now = new Date();
  const formattedDate = now
    .toLocaleString("sv-SE")
    .replace(" ", "_")
    .replace(/:/g, "-");

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/octet-stream" });
  saveAs(blob, `${baseFilename}_${formattedDate}.xlsx`);
};
