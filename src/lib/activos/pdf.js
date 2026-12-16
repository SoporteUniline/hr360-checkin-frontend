// Descarga del resguardo en PDF. El dibujo vive en ./pdfResguardo.mjs (puro, con pruebas).
import { dibujarResguardo, nombreArchivoResguardo } from "./pdfResguardo.mjs";
// (16/12/2026, INC descargas cortadas) Código pesado con reintentos y mensaje claro si no llega (lib/cargaSegura.mjs).
import { cargarCodigo } from "../cargaSegura.mjs";

export async function downloadReceipt(delivery, company) {
  const { jsPDF } = await cargarCodigo(() => import("jspdf"), { que: "el PDF" });
  const { default: autoTable } = await cargarCodigo(() => import("jspdf-autotable"), { que: "el PDF" });
  const { prepararMarcaAdamia } = await import("@/lib/pdfAdamiaTheme");
  const doc = new jsPDF({ unit: "mm", format: "letter" });
  const { font, logo } = await prepararMarcaAdamia(doc);
  let logoEmpresa = null;
  if (company.logo) {
    const { fetchImageAsDataUrl } = await import("@/lib/pdfCompanyLogo");
    logoEmpresa = await fetchImageAsDataUrl(company.logo);
  }
  dibujarResguardo(doc, autoTable, delivery, company, { font, logo, logoEmpresa });
  doc.save(nombreArchivoResguardo(delivery));
}
