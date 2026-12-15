"use client";

// Exportar a Excel la lista de Permisos (28/11/2026: sale de page.jsx tal cual; la usa el botón «Exportar» del estilo
// ADAMIA). Exporta lo que se ve con los filtros puestos. Mismo archivo .xls (HTML) de siempre: columnas y cuentas iguales.
import dayjs from "dayjs";

export function exportarPermisos({ registros = [], filtrosTexto = [], desde = "", hasta = "", festivosSet = new Set() }) {
  if (!registros || registros.length === 0) return;
  const fmt = (d) => (d ? dayjs(d).format("YYYY-MM-DD") : "");
  const fileDate = (d) =>
    d ? dayjs(d).format("YYYYMMDD") : dayjs().format("YYYYMMDD");
  const isVacaciones = (nombre) =>
    String(nombre || "")
      .toLowerCase()
      .includes("vacacion");
  const countDiasLaborales = (desdeIso, hastaIso) => {
    // Cuenta días hábiles: excluye domingos (0) y fechas contenidas en festivosSet
    if (!desdeIso) return 0;
    const start = dayjs(desdeIso);
    const end = hastaIso ? dayjs(hastaIso) : start;
    let c = 0;
    for (
      let d = start.startOf("day");
      d.isBefore(end.endOf("day")) || d.isSame(end, "day");
      d = d.add(1, "day")
    ) {
      const esDomingo = d.day() === 0;
      const esFestivo = festivosSet?.has(d.format("YYYY-MM-DD"));
      if (!esDomingo && !esFestivo) c++;
    }
    return Math.max(1, c);
  };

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
  `;

  const filtros = [...filtrosTexto, ["Generado", dayjs().format("YYYY-MM-DD HH:mm")]];

  const meta = `
    <div class="meta-card">
      <div class="head">Filtros de exportación</div>
      <table class="meta-table">
        ${filtros
          .map(
            (p) =>
              `<tr><td class="k">${p[0]}</td><td class="v">${String(p[1])
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")}</td></tr>`,
          )
          .join("")}
      </table>
    </div>
  `;

  const headers = [
    "Folio",
    "Empleado",
    "Tipo",
    "Fecha inicio",
    "Fecha fin",
    "Días",
    "Días totales",
    "Días hábiles",
    "Estado",
    "Solicitado",
    "Actualizado por",
    "Fecha actualización",
    "Motivo",
    "Notas",
  ];

  const head = `<thead><tr>${headers
    .map((h) => `<th>${h}</th>`)
    .join("")}</tr></thead>`;

  const body = registros
    .map((r) => {
      const di = dayjs(r.fecha_inicio);
      const df = r.fecha_fin ? dayjs(r.fecha_fin) : di;
      const diasNaturales = Math.max(1, df.diff(di, "day") + 1);
      const diasHabiles = isVacaciones(r.tipo_permiso_nombre)
        ? countDiasLaborales(r.fecha_inicio, r.fecha_fin)
        : diasNaturales; // para permisos no-vacaciones, se conserva el valor histórico en "Días"
      const diasTotales = diasNaturales;
      const dias = diasHabiles;
      const cols = [
        String(r.id).padStart(3, "0"),
        r.empleado_nombre || "",
        r.tipo_permiso_nombre || "",
        fmt(r.fecha_inicio),
        fmt(r.fecha_fin),
        String(dias),
        String(diasTotales),
        String(diasHabiles),
        r.estado || "",
        fmt(r.marca_tiempo),
        r.actualizado_por_nombre ||
          (r.actualizado_por ? `ID ${r.actualizado_por}` : ""),
        fmt(r.fecha_actualizacion),
        r.motivo ? String(r.motivo).replace(/\n/g, " ").slice(0, 500) : "",
        r.notas ? String(r.notas).replace(/\n/g, " ").slice(0, 500) : "",
      ];
      return `<tr>${cols
        .map(
          (c) =>
            `<td>${String(c)
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;")}</td>`,
        )
        .join("")}</tr>`;
    })
    .join("");

  const table = `<table>${head}<tbody>${body}</tbody></table>`;

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${baseCSS}</style></head><body>
    <div class="card">
      <div class="topbar">
        <div class="title">Reporte de Permisos</div>
        <div class="subtitle">Exportado ${dayjs().format(
          "YYYY-MM-DD HH:mm",
        )}</div>
      </div>
      <div class="sep"></div>
      ${meta}
      <div style="margin:0 14px 14px 14px">${table}</div>
    </div>
  </body></html>`;

  const blob = new Blob([html], {
    type: "application/vnd.ms-excel;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const baseName =
    desde && hasta
      ? `permisos_${fileDate(desde)}_al_${fileDate(hasta)}`
      : `permisos_${dayjs().format("YYYYMMDD_HHmm")}`;
  a.download = `${baseName}.xls`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
