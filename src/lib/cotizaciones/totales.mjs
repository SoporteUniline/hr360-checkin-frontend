// (12/12/2026) Totales de la cotización en el navegador (para el preview). El backend los RECALCULA al enviar.
const n2 = (v) => Math.round((Number(v) || 0) * 100) / 100;

export function calcularTotales(conceptos, { ivaTasa = 0.16, conIva = true, descuentoGeneral = 0 } = {}) {
  const items = (Array.isArray(conceptos) ? conceptos : []).map((c) => {
    const cantidad = Math.max(0, Number(c?.cantidad) || 0);
    const precio = Math.max(0, Number(c?.precio) || 0);
    const bruto = n2(cantidad * precio);
    // (21/12/2026, INC-COTIZACION-001) Igual que el servidor: el descuento de la línea no pasa de su importe.
    const descuento = Math.min(n2(Math.max(0, Number(c?.descuento) || 0)), bruto);
    return { ...c, cantidad, precio, descuento, importe: n2(bruto - descuento) };
  });
  const subtotal = n2(items.reduce((t, c) => t + c.cantidad * c.precio, 0));
  const descLineas = n2(items.reduce((t, c) => t + c.descuento, 0));
  const dGen = Math.min(Math.max(0, Number(descuentoGeneral) || 0), Math.max(0, n2(subtotal - descLineas)));
  const descuento = n2(descLineas + dGen);
  const base = n2(subtotal - descuento);
  const iva = conIva ? n2(base * ivaTasa) : 0;
  return { items, subtotal, descuento, descuentoLineas: descLineas, descuentoGeneral: dGen, iva, conIva, total: n2(base + iva) };
}

export const dinero = (n) => `$${Number(n || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const ESTILOS_CORREO = [
  { id: "moderna", nombre: "Moderna", desc: "Barra azul, limpia" },
  { id: "ejecutiva", nombre: "Ejecutiva", desc: "Encabezado sólido" },
  { id: "minimal", nombre: "Minimal", desc: "Blanco, línea fina" },
  { id: "oscura", nombre: "Oscura", desc: "Header negro" },
  { id: "clasica", nombre: "Clásica", desc: "Formal, enmarcada" },
];
