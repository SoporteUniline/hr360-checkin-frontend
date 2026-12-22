// Cuerpo que recibe el servidor para guardar, previsualizar o enviar una cotización. Uno solo para los tres: antes
// «Guardar borrador» armaba el suyo sin «Con IVA» ni el descuento general y el borrador quedaba con otros totales
// (INC-016). El servidor recalcula los totales con estos datos; nunca recibe totales del navegador.
// id: el borrador abierto o ya guardado (INC-COTIZACION-002); el servidor lo actualiza en vez de crear otra cotización.
export function cuerpoCotizacion({ id, cliente, items, estilo, asunto, mensaje, boton, vence, moneda, asesor, adjuntos, conIva, descuentoGeneral }) {
  return {
    ...(Number.isInteger(id) && id > 0 ? { id } : {}),
    cliente, conceptos: items, estilo_correo: estilo, asunto, mensaje, boton, vence: vence || null,
    moneda, asesor: asesor || "", adjuntos, con_iva: conIva !== false, descuento_general: Number(descuentoGeneral) || 0,
  };
}
