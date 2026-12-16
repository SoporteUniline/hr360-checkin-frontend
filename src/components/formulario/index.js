// Piezas compartidas de páginas y formularios. (01/12/2026) ESTÁNDAR DE EDITAR / CREAR a página completa:
// docs/estandar-editar.md (mismas medidas que la ficha, docs/estandar-fichas.md, y que las listas):
//   PaginaFormulario + EncabezadoFormulario («← Módulo / Nombre», título «Editar …») + SeccionFormulario (secciones planas,
//   título 15 px, grilla de 1 / 2–3 columnas) + CampoFormulario (etiqueta 13 px slate-500 y campo de 36 px) +
//   BarraAccionesFormulario (barra blanca fija abajo: «Cancelar» y «Guardar» de 36 px, BotonTexto).
//   Con pestañas: PestanasFicha de src/components/ficha/estandar/Ficha.jsx (o PestanasPasos si son pasos con avance).
//   Formulario largo en una sola hoja: IndiceSecciones (índice a la izquierda) + ResumenFormulario (a la derecha).
//   Lista de un catálogo o de más de 7 opciones: ListaConBuscador (con «+ Crear» en ventana chica si es catálogo).
//   Ventana (hasta 6 campos, una sola idea): VentanaChica + CampoFormulario.
// Las clases y los tokens del estándar viven en ./estandar.js.
export { default as EncabezadoPagina } from "./EncabezadoPagina";
export { ProveedorRanuraAlta, AltaEncabezado } from "./RanuraAlta";
export { default as EncabezadoFormulario } from "./EncabezadoFormulario";
export { default as TarjetaAdamia, EncabezadoSeccion, CajaBlanca } from "./TarjetaAdamia";
export { default as PaginaFormulario } from "./PaginaFormulario";
export { default as SeccionFormulario, CAMPO_ANCHO, RENGLON_COMPLETO } from "./SeccionFormulario";
export {
  default as CampoFormulario, CLASE_CONTROL, CLASE_CONTROL_ERROR, CLASE_CONTROL_LINEA, CLASE_CONTROL_LINEA_ERROR, CLASE_CONTROL_AVISO, CLASE_CONTROL_LINEA_AVISO, CLASE_TEXTO_LARGO,
  CLASE_TEXTO_LARGO_LINEA, claseControl, EstiloCampos, useVarianteCampo,
} from "./CampoFormulario";
export { default as ListaConBuscador } from "./ListaConBuscador";
export { default as IndiceSecciones, anclaSeccion, irASeccion } from "./IndiceSecciones";
export { default as BarraAccionesFormulario } from "./BarraAccionesFormulario";
export { default as PasosGuiados, AvancePasosMovil } from "./PasosGuiados";
export { default as PestanasPasos } from "./PestanasPasos";
export { default as ResumenFormulario } from "./ResumenFormulario";
export { default as EtiquetaEstado } from "./EtiquetaEstado";
export { default as VentanaChica } from "./VentanaChica";
export { Lista, Dato, Nota } from "./PiezasFormulario";
export * as estandarFormulario from "./estandar";
