"use client";

// Lista del catálogo, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina con el alta,
// y la tabla de catálogo estándar (../TablaCatalogo.jsx: filtros, BarraTabla arriba y acciones por fila). Ventanas igual.

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import DepartamentosTable from "./DepartamentosTable";
import DepartamentoFormDialog from "./DepartamentoFormDialog";
import DepartamentoDeleteDialog from "./DepartamentoDeleteDialog";
import AccesosRapidos from "@/components/AccesosRapidos";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EncabezadoPagina } from "@/components/formulario";

export default function Departamentos() {
  const [departamentos, setDepartamentos] = useState([]);
  const [editDep, setEditDep] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [openFormModal, setOpenFormModal] = useState(false);

  const searchParams = useSearchParams();
  const { dataUser } = useAuth();

  useEffect(() => {
    const id = searchParams.get("id");
    const nombre = searchParams.get("nombre");
    if (!id) return;
    setEditDep({ id_departamento: Number(id), nombre: nombre || "" });
    setOpenFormModal(true);
  }, [searchParams]);

  const id_empresa = "all";
  const idEmpresaForm = null;

  const key = id_empresa
    ? `/checador/departamentos?id_empresa=${id_empresa}`
    : null;

  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Departamentos"
        descripcion="Catálogo de departamentos por unidad de negocio"
        acciones={(
          <Button className="rounded-xl" data-accion="nuevo" onClick={() => { setEditDep(null); setOpenFormModal(true); }}>
            <Plus aria-hidden="true" /> Nuevo departamento
          </Button>
        )}
      />

      <DepartamentosTable
        id_empresa={id_empresa}
        swrKey={key}
        onEdit={(dep, lista) => {
          setEditDep(dep);
          setDepartamentos(lista);
          setOpenFormModal(true);
        }}
        onDelete={(id) => {
          setDeleteId(id);
          setOpenDeleteModal(true);
        }}
        onLoad={(lista) => {
          setDepartamentos((prev) => {
            const prevStr = JSON.stringify(prev);
            const newStr = JSON.stringify(lista);
            return prevStr === newStr ? prev : lista;
          });
        }}
      />

      <DepartamentoFormDialog
        open={openFormModal}
        setOpen={setOpenFormModal}
        editDep={editDep}
        id_empresa={idEmpresaForm}
        departamentos={departamentos}
        mutateKey={key}
        empresas={dataUser?.empresas_detalle || []}
      />

      <DepartamentoDeleteDialog
        open={openDeleteModal}
        setOpen={setOpenDeleteModal}
        deleteId={deleteId}
        mutateKey={key}
      />

      {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
      <AccesosRapidos />
    </div>
  );
}
