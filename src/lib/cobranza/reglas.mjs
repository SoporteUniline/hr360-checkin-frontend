// Cobranza de ADAMIA · reglas puras del navegador (18/01/2027, maqueta aprobada «cobranza»; backend docs/cobranza.md).
// Sin React ni red: las prueba scripts/test-cobranza.mjs.

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

export const dinero = (n, { centavos = true } = {}) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: centavos ? 2 : 0, maximumFractionDigits: centavos ? 2 : 0 }).format(Number(n || 0));
/** «$2,340» si no tiene centavos; «$2,340.50» si sí. */
export const dineroCorto = (n) => dinero(n, { centavos: Math.round(Number(n || 0) * 100) % 100 !== 0 });

const partes = (f) => {
  const t = String(f ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return null;
  const [y, m, d] = t.split("-").map(Number);
  return { y, m, d, dia: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
};
/** «martes 8 de diciembre» / «8 de diciembre de 2026» */
export function fechaLarga(f, { dia = false, anio = !dia } = {}) {
  const p = partes(f);
  if (!p) return "";
  const base = `${p.d} de ${MESES[p.m - 1]}`;
  return `${dia ? `${DIAS[p.dia]} ` : ""}${base}${anio ? ` de ${p.y}` : ""}`;
}
/** «1/ene» (columna «Situación» de Por cobrar) */
export function fechaMini(f) {
  const p = partes(f);
  return p ? `${p.d}/${MESES[p.m - 1].slice(0, 3)}` : "";
}
export function fechaCorta(f) {
  const p = partes(f);
  return p ? `${String(p.d).padStart(2, "0")}/${String(p.m).padStart(2, "0")}/${p.y}` : "—";
}
/** «noviembre» del periodo de una factura. */
export const mesDe = (factura) => {
  const p = partes(factura?.periodo_inicio) || partes(factura?.periodo_fin);
  return p ? MESES[p.m - 1] : "";
};

/** «AAAA-MM-DD» de hoy en la CDMX (la franja se cierra «por hoy» en ese día). */
export function hoyCDMX(ahora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit" }).format(ahora);
}

// ── Franja del panel ──────────────────────────────────────────────────────────────────────────────────────────────
export const CLAVE_CERRADA = "adamia-franja-cobro-cerrada";

/**
 * ¿Quién ve la franja? Solo el DUEÑO de la cuenta (tipo Recruiter, no usuario con acceso ni empleado). Facturación es
 * solo del dueño en ADAMIA (permisosAcceso: /stripe y /cobranza = «dueno»); un acceso no tiene permiso de facturación.
 */
export const veFranja = (usuario) => Boolean(usuario) && usuario.tipo_usuario === "Recruiter" && !usuario.esAcceso && !usuario.esEmpleado;

/**
 * Qué muestra la franja a partir de GET /cobranza/cliente/estado. → null (nada) o
 * { tono: "ambar" | "roja" | "info", titulo, detalle, montoPagar, enlacePago, comprobante }
 */
export function franja(estado) {
  if (!estado) return null;
  const comprobante = estado.comprobante_en_revision ?? null;
  if (estado.nivel === "ninguno" || estado.nivel === "suspendida" || !estado.saldo) {
    return comprobante ? { tono: "info", titulo: "Recibimos tu comprobante, lo estamos confirmando", detalle: "Te avisamos por correo cuando lo veamos en el banco.", montoPagar: 0, enlacePago: null, comprobante } : null;
  }
  const varias = estado.facturas_pendientes > 1;
  const base = { montoPagar: estado.saldo, enlacePago: estado.enlace_pago || null, comprobante, varias };
  if (estado.nivel === "vencida") {
    const vieja = estado.factura_mas_vieja;
    const titulo = estado.facturas_vencidas > 1
      ? `Tienes ${estado.facturas_vencidas} facturas vencidas · ${dineroCorto(estado.saldo_vencido)}`
      : `Tu factura de ${String(vieja?.periodo ?? "").split(" ")[0].toLowerCase() || "ADAMIA"} está vencida · ${dineroCorto(estado.saldo_vencido)}`;
    const suspension = estado.suspension_estimada
      ? (estado.meses_con_saldo >= 2
        ? `Si no se paga, la cuenta se suspende el ${fechaLarga(estado.suspension_estimada, { anio: false })}.`
        : `Si se junta con la siguiente mensualidad sin pagar, la cuenta se suspende el ${fechaLarga(estado.suspension_estimada, { anio: false })}.`)
      : "";
    return { ...base, tono: "roja", titulo, detalle: `${suspension} Paga con tarjeta, SPEI u OXXO, o manda tu comprobante de transferencia.`.trim() };
  }
  const titulo = varias ? `Tienes ${estado.facturas_pendientes} facturas por pagar · ${dineroCorto(estado.saldo)}` : `Tienes una factura de ${dineroCorto(estado.saldo)} por pagar`;
  const vence = estado.proximo_vencimiento ? `vence el ${fechaLarga(estado.proximo_vencimiento, { dia: true, anio: false })}` : "";
  const periodo = estado.factura_mas_vieja?.periodo ?? "";
  return { ...base, tono: "ambar", titulo, detalle: [periodo, vence].filter(Boolean).join(" · ") };
}

/** Lee si la franja se cerró hoy (localStorage puede fallar: entonces se muestra). */
export function cerradaHoy(almacen, hoy = hoyCDMX()) {
  try {
    return almacen?.getItem(CLAVE_CERRADA) === hoy;
  } catch {
    return false;
  }
}
export function cerrarPorHoy(almacen, hoy = hoyCDMX()) {
  try {
    almacen?.setItem(CLAVE_CERRADA, hoy);
  } catch {
    /* sin almacenamiento: se cierra solo en esta vista */
  }
}

// ── Comprobantes ──────────────────────────────────────────────────────────────────────────────────────────────────
export const TIPOS_COMPROBANTE = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const MAX_COMPROBANTE = 8 * 1024 * 1024;
/** Revisión rápida en el navegador (el servidor la repite por bytes). → mensaje de error o null */
export function revisarArchivo(archivo) {
  if (!archivo) return "Adjunta la foto o el PDF del comprobante.";
  if (!TIPOS_COMPROBANTE.includes(String(archivo.type).toLowerCase())) return "Sube una foto (JPG, PNG o WebP) o un PDF.";
  if (archivo.size > MAX_COMPROBANTE) return "El archivo pesa más de 8 MB.";
  if (!archivo.size) return "El archivo está vacío.";
  return null;
}
/** Estados que ve el cliente. */
export const ESTADO_COMPROBANTE = {
  en_revision: { texto: "En revisión", tono: "aviso" },
  validado_ia: { texto: "Validado por IA", tono: "info" },
  confirmado: { texto: "Confirmado", tono: "exito" },
  rechazado: { texto: "Rechazado", tono: "error" },
};

// ── Por cobrar (Super Admin) ──────────────────────────────────────────────────────────────────────────────────────
export const SITUACIONES = [
  { id: "por_vencer", texto: "Por vencer", color: "var(--adamia-blue, #2563eb)" },
  { id: "vencida", texto: "Vencidas", color: "#b45309" },
  { id: "por_suspender", texto: "Por suspender", color: "#dc2626" },
  { id: "suspendida", texto: "Suspendidas", color: "#64748b" },
  { id: "comprobante", texto: "Comprobantes por revisar", color: "#15803d" },
];
/** Etiqueta de la columna «Situación». */
export function situacionFila(f) {
  if (f.situacion === "comprobante") return { texto: "Comprobante por revisar", tono: "exito" };
  if (f.situacion_base === "suspendida") return { texto: "Suspendida", tono: "neutro" };
  if (f.situacion_base === "por_suspender") return { texto: `Se suspende el ${fechaMini(f.suspension_estimada)}`, tono: "error" };
  if (f.situacion_base === "vencida") return { texto: "Vencida", tono: "aviso" };
  if (f.situacion_base === "por_vencer") return { texto: f.proximo_vencimiento ? `Vence el ${fechaMini(f.proximo_vencimiento)}` : "Por vencer", tono: "info" };
  return { texto: "Al corriente", tono: "neutro" };
}
export const FORMAS_PAGO = { enlace: "Enlace", transferencia: "Transferencia", domiciliado: "Domiciliado" };
export function textoPago(f) {
  if (f.domiciliacion?.activa) return `Domiciliado${f.domiciliacion.ultimo_cargo_fallo ? " · cargo falló" : ""}`;
  return FORMAS_PAGO[f.forma_pago] ?? "Enlace";
}
const TIPO_AVISO = {
  vence_3: "Correo «vence en 3 días»", vence_hoy: "Correo «vence hoy»", vencida: "Correo al vencer", aviso_suspension: "Aviso de suspensión",
  suspendida: "Aviso de suspensión", pago_recibido: "Correo de pago recibido", reenvio_enlace: "Enlace reenviado", comprobante_rechazado: "Comprobante rechazado",
};
/** «Correo al vencer · hace 2 días» */
export function textoUltimoAviso(aviso, hoy = hoyCDMX()) {
  if (!aviso) return "—";
  const tipo = TIPO_AVISO[aviso.tipo] ?? "Aviso";
  const canal = aviso.canal === "whatsapp" ? " (WhatsApp)" : "";
  const dia = String(aviso.creado_en ?? "").slice(0, 10);
  const p = partes(dia);
  const h = partes(hoy);
  if (!p || !h) return `${tipo}${canal}`;
  const dif = Math.round((Date.UTC(h.y, h.m - 1, h.d) - Date.UTC(p.y, p.m - 1, p.d)) / 86400000);
  const cuando = dif <= 0 ? "hoy" : dif === 1 ? "ayer" : `hace ${dif} días`;
  return `${tipo}${canal} ${cuando}`;
}
export const enlaceWhatsapp = (telefono, texto) => `https://wa.me/${String(telefono ?? "").replace(/\D/g, "")}?text=${encodeURIComponent(texto ?? "")}`;

/** CSV de la cartera (Exportar). Escapa comillas y evita fórmulas de Excel. */
export function csvCartera(filas) {
  const celda = (v) => {
    let t = String(v ?? "");
    if (/^[=+\-@]/.test(t)) t = `'${t}`;
    return /[",\n;]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  const cab = ["Empresa", "Situación", "Atraso (días)", "Saldo", "Facturas", "Pago", "Último aviso"];
  const lineas = filas.map((f) => [f.empresa, situacionFila(f).texto, f.atraso_dias, Number(f.saldo || 0).toFixed(2), f.facturas.map((x) => x.mes).join(" "), textoPago(f), textoUltimoAviso(f.ultimo_aviso)].map(celda).join(","));
  return [cab.join(","), ...lineas].join("\n");
}
