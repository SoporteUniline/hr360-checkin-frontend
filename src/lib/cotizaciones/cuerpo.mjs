// Cuerpo que recibe el servidor para guardar, previsualizar o enviar una cotización. Uno solo para los tres: antes
// «Guardar borrador» armaba el suyo sin «Con IVA» ni el descuento general y el borrador quedaba con otros totales
// (INC-016). El servidor recalcula los totales con estos datos; nunca recibe totales del navegador.
export function cuerpoCotizacion({ cliente, items, estilo, asunto, mensaje, boton, vence, moneda, asesor, adjuntos, conIva, descuentoGeneral }) {
  return {
    cliente, conceptos: items, estilo_correo: estilo, asunto, mensaje, boton, vence: vence || null,
    moneda, asesor: asesor || "", adjuntos, con_iva: conIva !== false, descuento_general: Number(descuentoGeneral) || 0,
  };
}
