"use client";

// Lista de Unidades de negocio, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina con
// «Nueva unidad de negocio» (antes un botón suelto sin título), fila de filtros sin tarjeta (buscador, Empresa y
// Limpiar; antes una tarjeta con etiquetas) y la tabla (SucursalesTable) con BarraTabla arriba. Ventanas igual.

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RotateCcw, Search } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import SucursalesTable from "./SucursalesTable";
import SucursalFormDialog from "./SucursalFormDialog";
import SucursalDeleteDialog from "./SucursalDeleteDialog";
import AccesosRapidos from "@/components/AccesosRapidos";
import { EncabezadoPagina } from "@/components/formulario";
import { BotonAlta } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, FILA_FILTROS,
} from "@/components/tabla/estandar/estilos";
import { Combobox } from "@/components/Combobox";
import useDebounce from "@/hooks/useDebounce";

// Combobox de la fila de filtros con la forma de SELECT_FILTRO (36 px, radio 12, seminegrita).
const COMBO_FILTRO = "min-w-[220px] [&_button]:h-9 [&_button]:w-full [&_button]:rounded-xl [&_button]:border-gray-200 [&_button]:font-semibold [&_button]:text-gray-700";

export default function Sucursales() {
  const searchParams = useSearchParams();
  const [filter, setFilter] = useState(searchParams.get("nombre") || "");
  const debouncedFilter = useDebounce(filter, 500);
  const [sucursales, setSucursales] = useState([]);
  const [editSuc, setEditSuc] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [openFormModal, setOpenFormModal] = useState(false);

  const [empresaActiva, setEmpresaActiva] = useState("all");
  const { dataUser } = useAuth();
  const key = `/checador/sucursales?id_empresa=${empresaActiva}&nombre=${debouncedFilter}`;

  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Unidades de negocio"
        descripcion="Catálogo de unidades de negocio por empresa."
        alta={(
          <BotonAlta
            corto="Nueva"
            data-accion="nuevo"
            onClick={() => {
              setEditSuc(null);
              setOpenFormModal(true);
            }}
          >
            Nueva unidad de negocio
          </BotonAlta>
        )}
      />

      <div role="search" aria-label="Filtros de unidades de negocio" className={FILA_FILTROS}>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar por nombre de unidad de negocio</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input
            type="search"
            placeholder="Buscar unidad de negocio…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className={BUSCADOR_CAMPO}
          />
        </label>
        <div className={COMBO_FILTRO} role="group" aria-label="Empresa">
          <Combobox
            options={[
              { value: "all", label: "Todas las empresas" },
              ...(dataUser?.empresas_detalle?.map((e) => ({
                value: e.id_empresa,
                label: e.nombre,
              })) || []),
            ]}
            value={empresaActiva}
            onChange={(val) =>
              setEmpresaActiva(val === "all" ? "all" : Number(val))
            }
          />
        </div>
        <Button
          variant="ghost"
          className={BOTON_LIMPIAR}
          disabled={!filter && empresaActiva === "all"}
          onClick={() => { setFilter(""); setEmpresaActiva("all"); }}
        >
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>

      <SucursalesTable
        id_empresa={empresaActiva}
        filter={debouncedFilter}
        swrKey={key}
        onEdit={(suc, lista) => {
          setEditSuc(suc);
          setSucursales(lista);
          setOpenFormModal(true);
        }}
        onDelete={(id) => {
          setDeleteId(id);
          setOpenDeleteModal(true);
        }}
        onLoad={(lista) => {
          setSucursales((prev) => {
            const prevStr = JSON.stringify(prev);
            const newStr = JSON.stringify(lista);
            return prevStr === newStr ? prev : lista;
          });
        }}
      />

      <SucursalFormDialog
        open={openFormModal}
        setOpen={setOpenFormModal}
        editSuc={editSuc}
        empresas={dataUser?.empresas_detalle}
        id_empresa_defecto={empresaActiva}
        sucursales={sucursales}
        mutateKey={key}
      />

      <SucursalDeleteDialog
        open={openDeleteModal}
        setOpen={setOpenDeleteModal}
        deleteId={deleteId}
        mutateKey={key}
      />

      <AccesosRapidos />
    </div>
  );
}
