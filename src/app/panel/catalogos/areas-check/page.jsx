"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import useSWR from "swr";
import axios from "@/lib/axios";
import { fetcherWithToken } from "@/lib/fetcher";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MapPin,
  Plus,
  Save,
  X,
  Trash2,
  Search,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
} from "lucide-react";
import { useSnackbar } from "notistack";
import AreaCheckMap from "@/components/AreaCheckMap";
import { useAuth } from "@/context/AuthContext";
import debounce from "lodash.debounce";
import ModalArea from "@/components/ModalArea";
import AccesosRapidos from "@/components/AccesosRapidos";
import { Combobox } from "@/components/Combobox";
import { EncabezadoPagina } from "@/components/formulario";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO,
  FILA_FILTROS, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
} from "@/components/tabla/estandar/estilos";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";

// Áreas de Check, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina con «Nueva área»
// (antes dos botones iguales: «Nueva área» y «Agregar nueva área»), fila de filtros sin tarjeta (buscador, Unidad de
// negocio y Limpiar), y una tabla estándar con BarraTabla arriba en lugar de las tarjetas por área y TablePagination
// abajo. Misma consulta (area_check2), mismas ventanas (ModalArea y la confirmación de eliminar).
const COMBO_FILTRO = "min-w-[250px] [&_button]:h-9 [&_button]:w-full [&_button]:rounded-xl [&_button]:border-gray-200 [&_button]:font-semibold [&_button]:text-gray-700";

function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="mb-6">
            <div className="flex items-start justify-between">
              <h2 className="text-2xl font-bold mb-2 flex">{title}</h2>
              <button
                onClick={onClose}
                className=" text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-full p-1 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

function AlertDialog({ isOpen, onClose, onConfirm, title, description }) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/30 backdrop-blur-sm bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl overflow-hidden max-w-md w-full border border-gray-100 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 bg-red-600 text-white">
          <h3 className="text-base font-bold">{title}</h3>
          <p className="text-sm text-red-100 mt-1">
            Esta acción no se puede deshacer.
          </p>
        </div>
        <div className="p-5">
          <p className="text-sm text-gray-700">{description}</p>
        </div>
        <div className="bg-gray-50 border-t border-gray-100 p-4 flex gap-2 sm:justify-end">
          <Button
            variant="outline"
            onClick={onClose}
            className="border-gray-300 text-gray-700 hover:bg-gray-100"
          >
            Cancelar
          </Button>
          <Button onClick={onConfirm} variant="destructive" className="gap-2">
            <Trash2 className="h-4 w-4" />
            Eliminar
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function AreasCheckPage() {
  const API_URL = process.env.NEXT_PUBLIC_RUTA_BACKEND;
  const { enqueueSnackbar } = useSnackbar();
  const { dataUser } = useAuth();
  const searchParams = useSearchParams();

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const initialNombre = searchParams.get("nombre") || "";
  const [search, setSearch] = useState(initialNombre);
  const [debouncedSearch, setDebouncedSearch] = useState(initialNombre);

  const [unidadActiva, setUnidadActiva] = useState("all");
  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();
  const empresaActiva =
    unidadActiva === "all"
      ? "all"
      : String(unidadById[unidadActiva]?.id_empresa || "all");

  // 🕒 Debounce (para no spamear el servidor)
  const handleSearchChange = debounce((value) => {
    setDebouncedSearch(value);
    setPage(1);
  }, 600);

  const { data, isLoading, mutate } = useSWR(
    dataUser
      ? `${API_URL}/checador/area_check2?id_empresa=${empresaActiva}&search=${debouncedSearch}&page=${page}&limit=${limit}`
      : null,
    fetcherWithToken,
  );

  const areas = data?.data || [];

  const [areaAEliminar, setAreaAEliminar] = useState(null);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [editandoArea, setEditandoArea] = useState(null);
  const [nuevaArea, setNuevaArea] = useState({
    nombre_area: "",
    latitud: null,
    longitud: null,
  });

  const abrirModalNuevaArea = () => {
    setEditandoArea(null);
    setMostrarModal(true);
  };

  const abrirModalEditar = (area) => {
    setEditandoArea(area);
    setTimeout(() => setMostrarModal(true), 0);
  };

  const cerrarModal = () => {
    setMostrarModal(false);
    setEditandoArea(null);
    setEditandoArea({ nombre_area: "", latitud: null, longitud: null });
  };

  const guardarArea = async (formData) => {
    if (!formData.id_empresa && empresaActiva === "all") {
      enqueueSnackbar("Debes seleccionar una unidad de negocio para el área", {
        variant: "warning",
      });
      return;
    }

    if (!formData?.nombre_area?.trim()) {
      enqueueSnackbar("El nombre del área es requerido", { variant: "error" });
      return;
    }

    if ([formData.latitud, formData.longitud].some(value => value == null || value === "" || !Number.isFinite(Number(value)))) {
      enqueueSnackbar("Debes seleccionar una ubicación en el mapa", {
        variant: "error",
      });
      return;
    }

    const radius = Number(formData.radio_metros ?? 100);
    if (!Number.isFinite(radius) || radius < 10 || radius > 1000) {
      enqueueSnackbar("El radio debe estar entre 10 y 1000 metros", {variant: "error"});
      return;
    }
    setGuardando(true);
    try {
      const datos = {
        ...formData,
        radio_metros: radius,
        id_empresa: formData.id_empresa || empresaActiva,
        latitud: Number(formData.latitud),
        longitud: Number(formData.longitud),
      };

      if (formData.id_area) {
        await axios.put(
          `${API_URL}/checador/area_check2/${formData.id_area}`,
          datos,
        );
        enqueueSnackbar("Área actualizada exitosamente", {
          variant: "success",
        });
      } else {
        await axios.post(`${API_URL}/checador/area_check2`, datos);
        enqueueSnackbar("Área creada exitosamente", { variant: "success" });
      }

      await mutate();
      cerrarModal();
    } catch (error) {
      enqueueSnackbar(error.response?.data?.error || "Error guardando área", {
        variant: "error",
      });
    } finally {
      setGuardando(false);
    }
  };

  // Eliminar área
  const confirmarEliminarArea = async () => {
    if (!areaAEliminar) return;

    try {
      await axios.delete(
        `${API_URL}/checador/area_check2/${areaAEliminar.id_area}`,
      );
      enqueueSnackbar("Área eliminada exitosamente", { variant: "success" });
      await mutate();
    } catch (error) {
      // console.error("Error eliminando área:", error);
      enqueueSnackbar(
        error.response?.data?.message || "Error al eliminar el área",
        { variant: "error" },
      );
    } finally {
      setAreaAEliminar(null);
    }
  };

  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Áreas de Check"
        descripcion="Administra áreas y radio permitido para registro."
        acciones={(
          <Button onClick={abrirModalNuevaArea} className="rounded-xl" data-accion="nueva-area">
            <Plus aria-hidden="true" /> Nueva área
          </Button>
        )}
      />

      <div role="search" aria-label="Filtros de áreas" className={FILA_FILTROS}>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar por nombre de área</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input
            type="search"
            className={BUSCADOR_CAMPO}
            placeholder="Buscar área…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              handleSearchChange(e.target.value);
            }}
          />
        </label>
        <div className={COMBO_FILTRO} role="group" aria-label="Unidad de negocio">
          <Combobox
            options={[
              { value: "all", label: "Todas las unidades de negocio" },
              ...unidadOptions,
            ]}
            value={unidadActiva}
            onChange={(val) => setUnidadActiva(val || "all")}
          />
        </div>
        <Button
          variant="ghost"
          className={BOTON_LIMPIAR}
          disabled={!search && unidadActiva === "all"}
          onClick={() => {
            setSearch("");
            handleSearchChange("");
            setUnidadActiva("all");
          }}
        >
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>

      {/* Tabla estándar (antes tarjetas por área): una línea por área, Editar / Eliminar a la derecha. */}
      <section className={TARJETA_TABLA} aria-label="Áreas de Check">
        <BarraTabla page={page} limit={limit} total={Number(data?.total ?? areas.length)} onPageChange={setPage} onLimitChange={setLimit} />
        {isLoading ? (
          <p className={SIN_DATOS}>Cargando áreas…</p>
        ) : areas.length > 0 ? (
          <div className={DESPLAZA_TABLA}>
            <table className="w-full border-collapse" data-tabla-areas>
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>Área</th>
                  <th scope="col" className={TH}>Unidad de negocio</th>
                  <th scope="col" className={TH}>Radio permitido</th>
                  <th scope="col" className={TH}>Coordenadas</th>
                  <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {areas.map((area) => (
                  <tr key={area.id_area} className={FILA} data-area={area.id_area}>
                    <td className={CELDA_NOMBRE}>
                      <span className="inline-flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                        {area.nombre_area}
                      </span>
                    </td>
                    <td>{area.unidad_negocio || area.sucursal || area.empresa_nombre || <span className={VACIO}>—</span>}</td>
                    <td>{area.radio_metros} m</td>
                    <td className="font-mono text-[12.5px]">
                      {area.latitud && area.longitud
                        ? `${Number(area.latitud).toFixed(6)}, ${Number(area.longitud).toFixed(6)}`
                        : <span className={VACIO}>—</span>}
                    </td>
                    <td className={CELDA_ACCIONES}>
                      <AccionesFila acciones={[
                        { accion: "editar", onClick: () => abrirModalEditar(area) },
                        { accion: "eliminar", onClick: () => setAreaAEliminar(area) },
                      ]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          // Cuando no hay áreas o no hay resultados de búsqueda
          <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
            <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><MapPin className="h-5 w-5" /></span>
            <p className="m-0 text-sm font-semibold text-slate-700">
              {search ? "No se encontraron áreas" : "No hay áreas registradas"}
            </p>
            <p className="m-0 max-w-md text-[13px] text-slate-400">
              {search
                ? `No encontramos áreas que coincidan con "${search}". Intenta con otro término.`
                : "Comienza creando tu primera área de check para que los empleados puedan registrar su asistencia."}
            </p>
            {search ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  handleSearchChange("");
                }}
                className="mt-2 rounded-xl"
              >
                <X className="mr-2 h-4 w-4" />
                Limpiar búsqueda
              </Button>
            ) : (
              <Button onClick={abrirModalNuevaArea} className="mt-2 rounded-xl">
                <Plus className="mr-2 h-4 w-4" />
                Crear primera área
              </Button>
            )}
          </div>
        )}
      </section>

      <ModalArea
        empresas={dataUser?.empresas_detalle}
        id_empresa_defecto={empresaActiva}
        isOpen={mostrarModal}
        onClose={cerrarModal}
        onSave={guardarArea}
        initialData={editandoArea}
        loading={guardando}
      />
      {/* AlertDialog para confirmar eliminación */}
      <AlertDialog
        isOpen={!!areaAEliminar}
        onClose={() => setAreaAEliminar(null)}
        onConfirm={confirmarEliminarArea}
        title="¿Estás seguro?"
        description={
          areaAEliminar
            ? `Esta acción eliminará permanentemente el área "${areaAEliminar.nombre_area}". Los empleados ya no podrán registrar asistencia en esta ubicación.`
            : ""
        }
      />
      {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
      <AccesosRapidos />
    </div>
  );
}
