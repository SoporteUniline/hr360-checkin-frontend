"use client";

// Tipos de registro, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina con «Nuevo tipo»
// (antes «Nuevo» dentro de la tarjeta de filtros), fila de filtros sin tarjeta (buscador, Unidad de negocio y Limpiar),
// la tabla (TiposRegistroTable) con BarraTabla arriba, los tipos anteriores plegados y la sección Motivos (sin cambios).

import { useState } from "react";
import axios from "@/lib/axios";
import { mutate } from "swr";
import { enqueueSnackbar } from "notistack";
import { useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RotateCcw, Search } from "lucide-react";
import TiposRegistroTable from "./TiposRegistroTable";
import TipoRegistroFormDialog from "./TipoRegistroFormDialog";
import TipoRegistroDeleteDialog from "./TipoRegistroDeleteDialog";
import MotivosPermiso from "./MotivosPermiso";
import AccesosRapidos from "@/components/AccesosRapidos";
import { useAuth } from "@/context/AuthContext";
import useDebounce from "@/hooks/useDebounce";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import { Combobox } from "@/components/Combobox";
import { EncabezadoPagina } from "@/components/formulario";
import { BotonAlta } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, FILA_FILTROS,
} from "@/components/tabla/estandar/estilos";

// Combobox de la fila de filtros con la forma de SELECT_FILTRO (36 px, radio 12, seminegrita).
const COMBO_FILTRO = "min-w-[250px] [&_button]:h-9 [&_button]:w-full [&_button]:rounded-xl [&_button]:border-gray-200 [&_button]:font-semibold [&_button]:text-gray-700";

export default function TiposRegistro() {
  const { dataUser } = useAuth();
  const searchParams = useSearchParams();
  const [filter, setFilter] = useState(searchParams.get("filter") || "");
  const [unidadActiva, setUnidadActiva] = useState("all");
  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();
  const empresaActiva =
    unidadActiva === "all"
      ? "all"
      : String(unidadById[unidadActiva]?.id_empresa || "all");
  const debouncedFilter = useDebounce(filter, 500);
  const [registros, setRegistros] = useState([]);
  const [editPerm, setEditPerm] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [openForm, setOpenForm] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);

  const [page, setPage] = useState(1);

  const handleEmpresaChange = (val) => {
    setUnidadActiva(val || "all");
    setPage(1);
  };

  const handleFilterChange = (e) => {
    setFilter(e.target.value);
    setPage(1);
  };

  // Los tipos base (del sistema) se configuran por empresa: goce, horas y «se cambia al aplicar» son los de la empresa
  // activa del selector o, con «Todas», los de la empresa de la sesión. El servidor responde con esos valores.
  const empresaConfig = empresaActiva !== "all" ? empresaActiva : String(dataUser?.id_empresa ?? dataUser?.empresas?.[0] ?? "");
  const nombreEmpresaConfig = dataUser?.empresas_detalle?.find((e) => String(e.id_empresa) === empresaConfig)?.nombre ?? "";
  const key = `/checador/tiposPermiso?id_empresa=${empresaActiva}&empresa=${empresaConfig}&clave=${debouncedFilter}`;

  // (18/12/2026) Una copia del tipo en cada una de mis otras empresas (el servidor omite donde ya existe ese nombre).
  const copiarAOtrasEmpresas = async (tipo) => {
    try {
      const { data } = await axios.post(`/checador/tiposPermiso/${tipo.id}/copiar-empresas`);
      enqueueSnackbar(data?.message || "Tipo copiado a tus otras empresas", { variant: "success" });
      await mutate((k) => typeof k === "string" && k.startsWith("/checador/tiposPermiso"));
    } catch (err) {
      enqueueSnackbar(err.response?.data?.error || "No se pudo copiar el tipo", { variant: "error" });
    }
  };

  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Tipos de registro"
        descripcion="Dos campos: Qué pasó (el tipo) y Motivo (por qué). El goce y las horas se configuran en cada motivo; los días con 🔒 los fija la ley."
        alta={(
          <BotonAlta
            corto="Nuevo"
            data-accion="nuevo"
            onClick={() => {
              setEditPerm(null);
              setOpenForm(true);
            }}
          >
            Nuevo tipo
          </BotonAlta>
        )}
      />

      <div role="search" aria-label="Filtros de tipos de registro" className={FILA_FILTROS}>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar tipo de registro</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input
            type="search"
            className={BUSCADOR_CAMPO}
            placeholder="Buscar tipo de registro…"
            value={filter}
            onChange={handleFilterChange}
          />
        </label>
        <div className={COMBO_FILTRO} role="group" aria-label="Unidad de negocio">
          <Combobox
            options={[
              { value: "all", label: "Todas las unidades de negocio" },
              ...unidadOptions,
            ]}
            value={unidadActiva}
            onChange={handleEmpresaChange}
          />
        </div>
        <Button
          variant="ghost"
          className={BOTON_LIMPIAR}
          disabled={!filter && unidadActiva === "all"}
          onClick={() => { setFilter(""); handleEmpresaChange("all"); }}
        >
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>

      <TiposRegistroTable
        page={page}
        setPage={setPage}
        id_empresa={empresaActiva}
        filter={debouncedFilter}
        swrKey={key}
        onEdit={(perm, lista) => {
          setEditPerm(perm);
          setRegistros(lista);
          setOpenForm(true);
        }}
        onDelete={(id) => {
          setDeleteId(id);
          setOpenDelete(true);
        }}
        onCopiar={(dataUser?.empresas_detalle?.length ?? 0) > 1 ? copiarAOtrasEmpresas : null}
        onLoad={(lista) => {
          setRegistros((prev) => {
            const prevStr = JSON.stringify(prev);
            const newStr = JSON.stringify(lista);
            return prevStr === newStr ? prev : lista;
          });
        }}
      />

      <MotivosPermiso empresa={empresaConfig} variasEmpresas={(dataUser?.empresas?.length ?? 0) > 1} />

      <TipoRegistroFormDialog
        open={openForm}
        setOpen={setOpenForm}
        editRegistro={editPerm}
        id_empresa_defecto={empresaActiva}
        empresas={dataUser?.empresas_detalle}
        registros={registros}
        mutateKey={key}
        empresaConfig={empresaConfig}
        nombreEmpresaConfig={nombreEmpresaConfig}
        variasEmpresas={(dataUser?.empresas?.length ?? 0) > 1}
      />

      <TipoRegistroDeleteDialog
        open={openDelete}
        setOpen={setOpenDelete}
        deleteId={deleteId}
        mutateKey={key}
      />

      {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
      <AccesosRapidos />
    </div>
  );
}
