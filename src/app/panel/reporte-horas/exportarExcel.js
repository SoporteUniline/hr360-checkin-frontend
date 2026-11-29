// Exportar el Reporte de horas a Excel (29/11/2026: MOVIDO tal cual de page.jsx al rediseñar la pantalla; no se
// reescribió). Lo que exporta lo compara scripts/verify-reporte-horas.mjs contra scripts/fixtures/reporte-horas-excel-antes.xls.
// La sangría del cuerpo es la original (4 espacios): el HTML del Excel sale byte a byte igual que antes.
import { textoComida, resumenComida } from "@/lib/reporte/comida.mjs";
import { lineasHorasExtra, totalDelDia } from "@/lib/asistencia/horasExtraReporte.mjs";
import { humanDate, nombreArchivoReporte } from "@/lib/reporte-horas/reporte.mjs";

/** Descarga el .xls (HTML) de los reportes con el nombre de nombreArchivoReporte. */
export async function exportarExcel({ reportes, fechaInicio, fechaFin, enqueueSnackbar, setExporting }) {
    if (!reportes || reportes.length === 0) return;
    try {
      setExporting("excel");
      const baseCSS = `
        *{box-sizing:border-box}
        body{font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,Helvetica Neue;color:#111827;font-size:14px;margin:0;background:#ffffff}
        .card{border:1px solid #e5e7eb;border-radius:10px;margin:18px 0;overflow:hidden}
        .topbar{display:block;padding:14px 18px;text-align:right}
        .topbar .title{font-weight:700;font-size:16px;color:#0f172a}
        .topbar .subtitle{font-size:12px;color:#64748b;margin-top:2px}
        .sep{height:2px;background:#1f2937;margin:8px 0 14px 0}
        .meta-card{border:1px solid #e5e7eb;border-radius:8px;background:#f8fafc;margin:0 14px 14px 14px;overflow:hidden}
        .meta-card .head{background:#eef2f7;color:#111827;font-weight:700;font-size:12px;padding:10px 12px;border-bottom:1px solid #e5e7eb}
        .meta-table{width:100%;border-collapse:collapse}
        .meta-table td{padding:10px 12px;vertical-align:top}
        .meta-table .k{font-size:12px;color:#6b7280;font-weight:600;padding-right:6px;white-space:nowrap}
        .meta-table .v{font-size:14px;font-weight:600}
        table{width:100%;border-collapse:collapse}
        thead th{background:#1f2937;color:#ffffff;font-weight:700;border:1px solid #1f2937;padding:10px;text-align:center}
        tbody td{border:1px solid #e5e7eb;padding:10px;font-size:13px}
        tbody tr:nth-child(odd){background:#fafafa}
        .details{font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,Liberation Mono,monospace;color:#4b5563;font-size:12px;white-space:pre-wrap}
        .summary-card{border:1px solid #e5e7eb;border-radius:8px;background:#f8fafc;margin:12px 14px 0 14px}
        .summary-table{width:100%;border-collapse:collapse}
        .summary-table td{text-align:center;padding:14px}
        .summary-table .h{font-size:12px;color:#6b7280}
        .summary-table .v{font-size:22px;font-weight:700;color:#0f172a}
        .summary-table .s{font-size:12px;color:#6b7280}
        .badge{display:inline-block;padding:3px 10px;border-radius:9999px;font-weight:700;font-size:11px;border:1px solid transparent}
        .badge-success{background:#DCFCE7;color:#166534;border-color:#86EFAC}
        .badge-danger{background:#FEE2E2;color:#991B1B;border-color:#FCA5A5}
        .badge-warning{background:#FEF9C3;color:#92400E;border-color:#FDE68A}
        .badge-info{background:#DBEAFE;color:#1E3A8A;border-color:#93C5FD}
        .pb{page-break-after:always}
      `;
      const renderReport = (r) => {
        const rows = r.dias
          .map((d) => {
            // Calcular primera entrada y última salida cuando hay múltiples movimientos
            let primeraEntrada = d.entrada;
            let ultimaSalida = d.salida;
            let totalHorasTrabajadas = d.horasHM;

            if (Array.isArray(d.movimientos) && d.movimientos.length > 0) {
              // Obtener primera entrada de todos los movimientos
              const entradasValidas = d.movimientos
                .map((m) => m.entrada)
                .filter(Boolean)
                .map((e) => new Date(e))
                .sort((a, b) => a - b);
              if (entradasValidas.length > 0) {
                primeraEntrada = entradasValidas[0].toISOString();
              }

              // Obtener última salida de todos los movimientos
              const salidasValidas = d.movimientos
                .map((m) => m.salida)
                .filter(Boolean)
                .map((s) => new Date(s))
                .sort((a, b) => b - a);
              if (salidasValidas.length > 0) {
                ultimaSalida = salidasValidas[0].toISOString();
              }

              // Sumar todas las horas trabajadas de cada movimiento
              const totalMinutos = d.movimientos.reduce((acc, m) => {
                if (m.horasHM) {
                  const [horas, minutos] = m.horasHM.split(":").map(Number);
                  return acc + horas * 60 + minutos;
                }
                return acc;
              }, 0);
              const horas = Math.floor(totalMinutos / 60);
              const minutos = totalMinutos % 60;
              totalHorasTrabajadas = `${horas}:${String(minutos).padStart(
                2,
                "0",
              )}`;
            }

            const e = primeraEntrada
              ? new Date(primeraEntrada).toLocaleTimeString("es-MX", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "-";
            const s = ultimaSalida
              ? new Date(ultimaSalida).toLocaleTimeString("es-MX", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "-";
            const estado = (d.estado || "").toLowerCase();
            let badge = "badge-info";
            if (estado === "presente") badge = "badge-success";
            else if (estado === "ausente") badge = "badge-danger";
            else if (estado === "tarde") badge = "badge-warning";
            return `
            <tr>
              <td>${humanDate(d.fecha)}</td>
              <td style="text-align:center">${e}</td>
              <td style="text-align:center">${s}</td>
              <td style="text-align:center">${totalDelDia(d, totalHorasTrabajadas)}</td>
              <td style="text-align:center${d.comida?.excedente > 0 ? ';color:#dc2626' : ''}">${textoComida(d.comida)}</td>
              <td style="text-align:center"><span class="badge ${badge}">${
                d.estado || ""
              }</span></td>
              <td>${d.motivo || ""}</td>
              <td>${d.notas || ""}</td>
            </tr>
            ${
              Array.isArray(d.movimientos) && d.movimientos.length > 1
                ? `
              <tr>
                <td colspan="8" class="details">
                  ${d.movimientos
                    .filter((m) => m.entrada && m.salida)
                    .map((m) => {
                      const ee = m.entrada
                        ? new Date(m.entrada).toLocaleTimeString("es-MX", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "-";
                      const ss = m.salida
                        ? new Date(m.salida).toLocaleTimeString("es-MX", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "-";
                      const horas = m.horasHM || "0:00";
                      return `Entrada: ${ee}  |  Salida: ${ss}  |  Horas: ${horas}`;
                    })
                    .join("\n")}
                </td>
              </tr>
            `
                : ""
            }
            ${lineasHorasExtra(d).length ? `<tr><td colspan="8" class="details">${lineasHorasExtra(d).join("\n")}</td></tr>` : ""}
          `;
          })
          .join("");
        return `
          <div class="card">
            <div class="topbar">
              <div class="title">Reporte de Horas Trabajadas</div>
              <div class="subtitle">Generado el ${new Date().toLocaleDateString(
                "es-MX",
                { day: "numeric", month: "long", year: "numeric" },
              )}</div>
            </div>
            <div class="sep"></div>
            <div class="meta-card">
              <div class="head">Información del Empleado</div>
              <table class="meta-table">
                <tr>
                  <td><span class="k">Empleado:</span> <span class="v">${
                    r.empleado?.nombre_empleado || ""
                  }</span></td>
                  <td><span class="k">Empresa:</span> <span class="v">${
                    r.empleado?.nombre_empresa || ""
                  }</span></td>
                  <td><span class="k">Periodo:</span> <span class="v">${humanDate(
                    r.periodo.inicio,
                  )} al ${humanDate(r.periodo.fin)}</span></td>
                  <td><span class="k">Días trabajados:</span> <span class="v">${
                    r.resumen.diasTrabajados
                  }</span></td>
                </tr>
              </table>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Entrada</th>
                  <th>Salida</th>
                  <th>Horas</th>
                  <th>Comida</th>
                  <th>Estado</th>
                  <th>Motivo</th>
                  <th>Notas</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
            <div class="summary-card">
              <table class="summary-table">
                <tr>
                  <td><div class="h">Total Horas</div><div class="v">${
                    r.resumen.totalHoras
                  }</div><div class="s">en el periodo</div></td>
                  <td><div class="h">Días Trabajados</div><div class="v">${
                    r.resumen.diasTrabajados
                  }</div><div class="s">días únicos</div></td>
                  <td><div class="h">Promedio Diario</div><div class="v">${
                    r.resumen.promedioHoras
                  }</div><div class="s">horas/día</div></td>
                  <td><div class="h">Horas Extra</div><div class="v">${
                    r.resumen.horasExtrasLaboradas || "0:00"
                  }</div><div class="s">autorizadas</div></td>
                  <td><div class="h">Comida</div><div class="v">${
                    resumenComida(r.resumen.comida).valor
                  }</div><div class="s">${resumenComida(r.resumen.comida).detalle}</div></td>
                </tr>
              </table>
            </div>
          </div>`;
      };
      const body = reportes
        .map(
          (r, i) =>
            `${renderReport(r)}${
              i < reportes.length - 1 ? '<div class="pb"></div>' : ""
            }`,
        )
        .join("");
      const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${baseCSS}</style></head><body>${body}</body></html>`;
      const blob = new Blob([html], {
        type: "application/vnd.ms-excel;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const xlsName = nombreArchivoReporte(reportes, fechaInicio, fechaFin, "xls");
      a.download = xlsName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      enqueueSnackbar("Excel exportado", { variant: "success" });
    } catch (err) {
      enqueueSnackbar("No se pudo exportar a Excel", { variant: "error" });
    } finally {
      setExporting(null);
    }
  }
