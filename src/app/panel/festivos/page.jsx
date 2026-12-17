"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/Combobox";
import { RotateCcw } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import FestivosTable from "./FestivosTable";
import FestivoFormDialog from "./FestivoFormDialog";
import FestivoDeleteDialog from "./FestivoDeleteDialog";
import AccesosRapidos from "@/components/AccesosRapidos";
import { EncabezadoPagina } from "@/components/formulario";
import { BotonAlta } from "@/components/tabla/estandar/Acciones";
import { BOTON_LIMPIAR, FILA_FILTROS } from "@/components/tabla/estandar/estilos";

// Días festivos, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina con «Nuevo festivo»,
// fila de filtros sin tarjeta (Unidad de negocio y Limpiar) y la tabla (FestivosTable) con BarraTabla arriba.
const COMBO_FILTRO = "min-w-[250px] [&_button]:h-9 [&_button]:w-full [&_button]:rounded-xl [&_button]:border-gray-200 [&_button]:font-semibold [&_button]:text-gray-700";

export default function Festivos() {
  const [festivos, setFestivos] = useState([]);
  const [editFestivo, setEditFestivo] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [openFormModal, setOpenFormModal] = useState(false);

  const { dataUser } = useAuth();
  const [unidadActiva, setUnidadActiva] = useState("all");
  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();
  const id_empresa =
    unidadActiva === "all"
      ? "all"
      : String(unidadById[unidadActiva]?.id_empresa || "all");

  useEffect(() => {
    if (dataUser?.empresas?.length > 0 && !unidadActiva) {
      setUnidadActiva("all");
    }
  }, [dataUser, unidadActiva]);

  const key = id_empresa ? `/checador/holidays/${id_empresa}` : null;

  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Días festivos"
        descripcion="Catálogo por empresa (crear, editar y eliminar)."
        alta={(
          <BotonAlta
            corto="Nuevo"
            data-accion="nuevo"
            onClick={() => {
              setEditFestivo(null);
              setOpenFormModal(true);
            }}
          >
            Nuevo festivo
          </BotonAlta>
        )}
      />

      {/* Fila de filtros (sin tarjeta). */}
      <div role="search" aria-label="Filtros de días festivos" className={FILA_FILTROS}>
        <div className={COMBO_FILTRO} role="group" aria-label="Unidad de negocio">
          <Combobox
            options={[
              { value: "all", label: "Todas las unidades de negocio" },
              ...unidadOptions,
            ]}
            value={unidadActiva}
            onChange={(value) => setUnidadActiva(value || "all")}
            placeholder="Seleccionar unidad de negocio"
            emptyText="No hay unidades disponibles."
          />
        </div>
        <Button variant="ghost" className={BOTON_LIMPIAR} disabled={unidadActiva === "all"} onClick={() => setUnidadActiva("all")}>
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>

      <FestivosTable
        id_empresa={id_empresa}
        swrKey={key}
        onEdit={(festivo, lista) => {
          setEditFestivo(festivo);
          setFestivos(lista);
          setOpenFormModal(true);
        }}
        onDelete={(id) => {
          setDeleteId(id);
          setOpenDeleteModal(true);
        }}
        onLoad={(lista) => {
          setFestivos((prev) => {
            const prevStr = JSON.stringify(prev);
            const newStr = JSON.stringify(lista);
            return prevStr === newStr ? prev : lista;
          });
        }}
      />

      <FestivoFormDialog
        open={openFormModal}
        setOpen={setOpenFormModal}
        editFestivo={editFestivo}
        id_empresa={id_empresa}
        festivos={festivos}
        mutateKey={key}
        empresas={dataUser?.empresas_detalle || []}
      />

      <FestivoDeleteDialog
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
