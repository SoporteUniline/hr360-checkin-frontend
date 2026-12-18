// Documentos del candidato (18/12/2026): Reclutamiento le pide sus documentos con la liga de Inducción antes de contratarlo
// (backend: modules/induccion/services/candidatos.js). Aquí, lo que se muestra y cuándo se atenúa «Contratar».

const ABIERTOS = ["invitado", "en_proceso", "por_revisar"];
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** proceso: lo que devuelve GET /checador/induccion/candidatos/:id (o null si aún no se le piden). */
export function estadoDocumentos(proceso) {
  if (!proceso) return { tipo: "sin_pedir", bloqueaContratar: false };
  if (proceso.fase !== "documentos") return { tipo: "en_ingreso", bloqueaContratar: false };
  if (!ABIERTOS.includes(proceso.estado)) return { tipo: "cerrado", bloqueaContratar: false };
  const { aprobados = 0, total = 0 } = proceso.obligatorios ?? {};
  const porRevisar = Number(proceso.por_revisar ?? 0);
  const resumen = `${aprobados} de ${total} obligatorios aprobados${porRevisar ? ` · ${porRevisar} por revisar` : ""}`;
  const faltan = Math.max(0, total - aprobados);
  const bloquea = !proceso.obligatorios_aprobados;
  return {
    tipo: "pidiendo",
    resumen,
    bloqueaContratar: bloquea,
    textoBloqueo: bloquea ? `${faltan === 1 ? "Falta 1 documento obligatorio por aprobar" : `Faltan ${plural(faltan, "documento obligatorio", "documentos obligatorios")} por aprobar`}. Revísalos en la pestaña Documentos.` : "",
  };
}

/** wa.me desde el WhatsApp de RH con la liga (sin plantillas de Meta: RH lo manda). null sin número válido. */
export function urlWhatsappDocumentos({ telefono, nombre = "", vacante = "", empresa = "", liga }) {
  const d = String(telefono ?? "").replace(/\D/g, "");
  const numero = d.length === 10 ? `52${d}` : d.length >= 11 && d.length <= 15 ? d : "";
  if (!numero || !liga) return null;
  const pila = String(nombre ?? "").trim().split(/\s+/)[0] || "";
  const texto = `Hola${pila ? ` ${pila}` : ""}, para seguir con tu proceso${vacante ? ` de ${vacante}` : ""}${empresa ? ` en ${empresa}` : ""} sube tus documentos aquí (te toma 5 minutos): ${liga}`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
