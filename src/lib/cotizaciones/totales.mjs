// (12/12/2026) Totales de la cotización en el navegador (para el preview). El backend los RECALCULA al enviar.
const n2 = (v) => Math.round((Number(v) || 0) * 100) / 100;

export function calcularTotales(conceptos, { ivaTasa = 0.16 } = {}) {
  const items = (Array.isArray(conceptos) ? conceptos : []).map((c) => {
    const cantidad = Math.max(0, Number(c?.cantidad) || 0);
    const precio = Math.max(0, Number(c?.precio) || 0);
    const descuento = Math.max(0, Number(c?.descuento) || 0);
    return { ...c, cantidad, precio, descuento, importe: n2(n2(cantidad * precio) - descuento) };
  });
  const subtotal = n2(items.reduce((t, c) => t + c.cantidad * c.precio, 0));
  const descuento = n2(items.reduce((t, c) => t + c.descuento, 0));
  const base = n2(subtotal - descuento);
  const iva = n2(base * ivaTasa);
  return { items, subtotal, descuento, iva, total: n2(base + iva) };
}

export const dinero = (n) => `$${Number(n || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const ESTILOS_CORREO = [
  { id: "moderna", nombre: "Moderna", desc: "Barra azul, limpia" },
  { id: "ejecutiva", nombre: "Ejecutiva", desc: "Encabezado sólido" },
  { id: "minimal", nombre: "Minimal", desc: "Blanco, línea fina" },
  { id: "oscura", nombre: "Oscura", desc: "Header negro" },
  { id: "clasica", nombre: "Clásica", desc: "Formal, enmarcada" },
];
