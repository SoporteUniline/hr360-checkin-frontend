"use client";

// Tabla de departamentos: la tabla de catálogo estándar (../TablaCatalogo.jsx, docs/estandar-listas.md), que comparte
// con Puestos y Estado civil. Mismas props de antes (onCreate ya no se usa aquí: «Nuevo departamento» va en el encabezado).
import TablaCatalogo from "../TablaCatalogo";

export default function DepartamentosTable({ id_empresa, swrKey, onEdit, onDelete, onTotalChange, onLoad }) {
  return (
    <TablaCatalogo
      id_empresa={id_empresa}
      swrKey={swrKey}
      campoLista="departamentos"
      campoNombre="nombre"
      campoId="id_departamento"
      etiqueta="Departamento"
      plural="departamentos"
      onEdit={onEdit}
      onDelete={onDelete}
      onTotalChange={onTotalChange}
      onLoad={onLoad}
    />
  );
}
