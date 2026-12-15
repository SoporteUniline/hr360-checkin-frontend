"use client";

// Tabla de puestos: la tabla de catálogo estándar (../TablaCatalogo.jsx, docs/estandar-listas.md), que comparte con
// Departamentos y Estado civil. Mismas props de antes (onCreate ya no se usa aquí: «Nuevo puesto» va en el encabezado).
import TablaCatalogo from "../TablaCatalogo";

export default function PositionsTable({ id_empresa, swrKey, onEdit, onDelete, onTotalChange, onLoad }) {
  return (
    <TablaCatalogo
      id_empresa={id_empresa}
      swrKey={swrKey}
      campoLista="puestos"
      campoNombre="nombre_puesto"
      campoId="id_puesto"
      etiqueta="Puesto"
      plural="puestos"
      onEdit={onEdit}
      onDelete={onDelete}
      onTotalChange={onTotalChange}
      onLoad={onLoad}
    />
  );
}
