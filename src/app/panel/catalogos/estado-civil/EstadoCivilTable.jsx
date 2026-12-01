"use client";

// Tabla de estados civiles: la tabla de catálogo estándar (../TablaCatalogo.jsx, docs/estandar-listas.md), que comparte
// con Departamentos y Puestos. Mismas props de antes (onCreate ya no se usa aquí: «Nuevo estado civil» va en el encabezado).
import TablaCatalogo from "../TablaCatalogo";

export default function EstadoCivilTable({ id_empresa, swrKey, onEdit, onDelete, onTotalChange, onLoad }) {
  return (
    <TablaCatalogo
      id_empresa={id_empresa}
      swrKey={swrKey}
      campoLista="estados_civiles"
      campoNombre="nombre"
      campoId="id_estado_civil"
      etiqueta="Estado civil"
      plural="estados civiles"
      onEdit={onEdit}
      onDelete={onDelete}
      onTotalChange={onTotalChange}
      onLoad={onLoad}
    />
  );
}
