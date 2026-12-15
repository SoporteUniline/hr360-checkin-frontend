// Rutas del servidor del catálogo de tipos de acta administrativa (modules/attendance/routes/tiposActasRoutes.js).
// GET ?id_empresa= (lista con `usadas` = cuántas actas usan cada tipo), POST /create, PUT y DELETE /:id_tipo_acta.
export const RUTA_TIPOS_ACTA = "/checador/tipos-actas";
export const ACTAS = "/panel/actas-administrativas";
export const CLASIFICACIONES = [
  { value: "falta", label: "Falta" },
  { value: "sancion", label: "Sanción" },
];
export const GRAVEDADES = [
  { value: "leve", label: "Leve" },
  { value: "grave", label: "Grave" },
];
export const textoActas = (n) => `${n} ${n === 1 ? "acta" : "actas"}`;
// El servidor responde { message } (y { error } desde 03/12/2026).
export const mensajeServidor = (err, porDefecto) => err?.response?.data?.error || err?.response?.data?.message || porDefecto;
