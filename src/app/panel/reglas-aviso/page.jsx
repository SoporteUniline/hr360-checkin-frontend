"use client";

import React, { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useAuth } from "@/context/AuthContext";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import axios from "@/lib/axios";
import Cookies from "js-cookie";

// UI (shadcn)
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Iconos
import {
  AlertTriangle,
  Copy,
  Filter,
  Info,
  RotateCcw,
  Save,
  Search,
  Settings2,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import AccesosRapidos from "@/components/AccesosRapidos";
import { Combobox } from "@/components/Combobox";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import { EncabezadoPagina } from "@/components/formulario";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO,
  FILA_FILTROS, SELECT_FILTRO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";
import { BotonAlta } from "@/components/tabla/estandar/Acciones";
import { SelectorEmpresa, useEmpresaNomina } from "@/components/nomina/comun";

// Reglas de aviso, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina, ResumenFranja
// (antes 4 StatCards: total, activas, inactivas y empleados; Activas/Inactivas ahora filtran por estado), fila de
// filtros sin tarjeta (buscador, Unidad de negocio, Estado y Limpiar) y la tabla estándar con BarraTabla arriba
// (antes TablePagination abajo); Editar, Duplicar y Eliminar con AccionesFila fijas a la derecha. Ventanas igual.
// (17/12/2026, homologación fase 1, pedido del dueño: «Sí, agregar Nueva regla») «Nueva regla» arriba a la derecha:
// elige empresa (si hay varias) y tipo de aviso, y llena el mismo formulario que Editar/Duplicar. Guarda por la misma
// ruta que Duplicar (POST /reglas-aviso/duplicar, que solo usa tipo, empresa y configuración; antes verifica que no
// exista otra igual). El servidor la crea DESACTIVADA, como al duplicar: se avisa en el formulario. Las de «Felicitar»
// no se ofrecen: son solo encendido/apagado (como en la tabla, que no deja editarlas ni duplicarlas).
const esTipoFelicitar = (nombre) => (nombre || "").toLowerCase().includes("felicitar");
const COMBO_FILTRO = "min-w-[250px] [&_button]:h-9 [&_button]:w-full [&_button]:rounded-xl [&_button]:border-gray-200 [&_button]:font-semibold [&_button]:text-gray-700";

// Utilidades locales
const diasSemanaMap = {
  lunes: "Lunes",
  martes: "Martes",
  miercoles: "Miércoles",
  jueves: "Jueves",
  viernes: "Viernes",
  sabado: "Sábado",
  domingo: "Domingo",
};

function descripcionConfig(regla) {
  const tipoRegla = (regla.nombre || "").toLowerCase();
  if (tipoRegla.includes("felicitar"))
    return "🎉 Felicitación automática (solo ON/OFF)";

  if (
    (tipoRegla.includes("cumpleaños") ||
      tipoRegla.includes("cumpleañero") ||
      tipoRegla.includes("aniversario")) &&
    tipoRegla.includes("avisar")
  ) {
    if (regla.periodicidad === "semanal") {
      return `Cada ${
        diasSemanaMap[regla.diaSemana] || "Lunes"
      }: próxima semana`;
    }
    if (regla.periodicidad === "mensual") {
      const diaTexto = regla.esUltimoDiaMes
        ? "Último día"
        : regla.esPrimerDiaMes
          ? "Día 1"
          : `Día ${regla.diaMes || 1}`;
      if (regla.diasAnticipacion === 30) return `${diaTexto}: este mes`;
      if (regla.diasAnticipacion === 60) return `${diaTexto}: próximo mes`;
    }
  }

  if (tipoRegla.includes("contratos") || tipoRegla.includes("vencer")) {
    if (regla.periodicidad === "semanal") {
      return `Cada ${diasSemanaMap[regla.diaSemana] || "Lunes"}: próximos ${
        regla.diasAnticipacion
      } días`;
    }
    if (regla.periodicidad === "mensual") {
      const diaTexto = regla.esUltimoDiaMes
        ? "Último día"
        : regla.esPrimerDiaMes
          ? "Día 1"
          : `Día ${regla.diaMes || 1}`;
      return `${diaTexto}: próximos ${regla.diasAnticipacion} días`;
    }
    if (regla.periodicidad === "diario") {
      return `Diario: próximos ${regla.diasAnticipacion} días`;
    }
  }

  if (regla.periodicidad === "diario") return "Reporte diario";
  if (regla.periodicidad === "semanal")
    return `Reporte cada ${diasSemanaMap[regla.diaSemana] || "Lunes"}`;

  return "Configurado";
}

export default function ReglasAvisoPage() {
  const { dataUser } = useAuth();
  const [unidadFiltro, setUnidadFiltro] = useState("all");
  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();
  const empresaFiltro =
    unidadFiltro === "all"
      ? "all"
      : String(unidadById[unidadFiltro]?.id_empresa || "all");

  const [search, setSearch] = useState("");
  const [estado, setEstado] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const swrKey = `/checador/reglas-aviso?empresa=${empresaFiltro}`;
  const { data, isLoading, error, mutate } = useSWR(
    swrKey,
    fetcherWithToken,
    swr_config,
  );

  const opcionesUnidades = React.useMemo(
    () => [
      { label: "Todas las unidades de negocio", value: "all" },
      ...unidadOptions,
    ],
    [unidadOptions],
  );

  const reglas = data || [];

  // Estadísticas
  const stats = useMemo(() => {
    const total = reglas.length;
    const activas = reglas.filter((r) => r.activa).length;
    const inactivas = total - activas;
    const totalEmp = reglas.reduce(
      (sum, r) => sum + (r.totalEmpleados || 0),
      0,
    );
    return { total, activas, inactivas, totalEmp };
  }, [reglas]);

  // Filtros simples
  const reglasFiltradas = useMemo(() => {
    return reglas.filter((r) => {
      const q = search.trim().toLowerCase();
      const mSearch = !q || r.nombre?.toLowerCase().includes(q);
      const mEstado =
        estado === "all" ||
        (estado === "activa" && r.activa) ||
        (estado === "inactiva" && !r.activa);
      return mSearch && mEstado;
    });
  }, [reglas, search, estado]);

  // Paginación (cliente)
  useEffect(() => {
    setPage(1);
  }, [search, estado, limit]);

  const total = reglasFiltradas.length;
  const start = (page - 1) * limit;
  const end = start + limit;
  const filas =
    limit === 1000000 ? reglasFiltradas : reglasFiltradas.slice(start, end);

  // Modales (editar / duplicar)
  const [openEdit, setOpenEdit] = useState(false);
  const [openDup, setOpenDup] = useState(false);
  const [loadingModal, setLoadingModal] = useState(false);
  const [reglaDetalle, setReglaDetalle] = useState(null); // incluye empleadosSeleccionados
  const [empleados, setEmpleados] = useState([]); // empleados de la empresa

  /**
   * Eliminación (confirmación).
   * Relación:
   * - Backend: `DELETE /api/checador/reglas-aviso/:id?empresa=...`
   *   (ver `hr360-checkin-backend/modules/attendance/controllers/reglasAvisoController.js`)
   */
  const [deleteRow, setDeleteRow] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Helpers para cargar detalle + empleados
  const listaEmpleados = (resEmpleados) =>
    ordenarEmpleados((resEmpleados.data?.data || []).map((e) => ({
        id: e.id_empleado,
        nombre: `${e.nombre} ${e.apellido_paterno || ""} ${
          e.apellido_materno || ""
        }`.trim(),
        correo: e.correo || "Sin correo",
      })), (e) => e.nombre); // A→Z
  const cargarDetalleYEmpleados = async (regla) => {
    setLoadingModal(true);
    try {
      const token = Cookies.get("token");
      const auth = { headers: { Authorization: `Bearer ${token}` } };
      const [resDetalle, resEmpleados] = await Promise.all([
        axios.get(`/checador/reglas-aviso/${regla.id}`, auth),
        axios.get(
          `/checador/empleados?empresa=${regla.idEmpresa}&page=1&limit=1000`,
          auth,
        ),
      ]);
      setReglaDetalle({ ...regla, ...resDetalle.data });
      setEmpleados(listaEmpleados(resEmpleados));
    } finally {
      setLoadingModal(false);
    }
  };

  // Nueva regla: paso 1 empresa + tipo; paso 2 el formulario de siempre (modo «nuevo»).
  const empresaNueva = useEmpresaNomina();
  const [openNueva, setOpenNueva] = useState(false);
  const [tipoNuevo, setTipoNuevo] = useState("");
  const [nuevaDetalle, setNuevaDetalle] = useState(null);
  const [errorNueva, setErrorNueva] = useState("");
  const { data: tiposData, error: tiposError } = useSWR(
    openNueva ? "/checador/reglas-aviso/tipos" : null,
    fetcherWithToken,
    swr_config,
  );
  const tiposNuevos = (Array.isArray(tiposData) ? tiposData : []).filter((t) => !esTipoFelicitar(t.nombre));
  const abrirNueva = () => {
    setTipoNuevo("");
    setNuevaDetalle(null);
    setErrorNueva("");
    setOpenNueva(true);
  };
  const continuarNueva = async () => {
    const tipo = tiposNuevos.find((t) => String(t.id) === String(tipoNuevo));
    if (!tipo || !empresaNueva.idEmpresa) return;
    setErrorNueva("");
    setLoadingModal(true);
    try {
      const token = Cookies.get("token");
      const res = await axios.get(
        `/checador/empleados?empresa=${empresaNueva.idEmpresa}&page=1&limit=1000`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setEmpleados(listaEmpleados(res));
      setNuevaDetalle({ idTipoRegla: tipo.id, idEmpresa: empresaNueva.idEmpresa, nombre: tipo.nombre, empleadosSeleccionados: [] });
    } catch (e) {
      setErrorNueva(e.response?.data?.error || "No se pudieron cargar los empleados. Intenta de nuevo.");
    } finally {
      setLoadingModal(false);
    }
  };

  const abrirEditar = async (regla) => {
    await cargarDetalleYEmpleados(regla);
    setOpenEdit(true);
  };

  const abrirDuplicar = async (regla) => {
    await cargarDetalleYEmpleados(regla);
    setOpenDup(true);
  };

  const toggleEstado = async (regla, nuevo) => {
    try {
      const token = Cookies.get("token");
      await axios.patch(
        `/checador/reglas-aviso/${regla.id}/estado`,
        { activa: nuevo },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      mutate();
    } catch (e) {
      // noop: UI silenciosa
    }
  };

  const onDeleteRegla = (regla) => {
    setDeleteRow(regla);
  };

  const confirmDelete = async () => {
    if (!deleteRow?.id) return;
    try {
      setDeleting(true);
      const token = Cookies.get("token");
      await axios.delete(`/checador/reglas-aviso/${deleteRow.id}`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { empresa: deleteRow.idEmpresa },
      });
      setDeleteRow(null);
      await mutate?.();
    } catch (e) {
      console.log("Error al eliminar:", e);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Reglas de aviso"
        descripcion="Edita configuración, duplica reglas y activa/desactiva notificaciones."
        alta={<BotonAlta corto="Nueva" data-accion="nueva-regla" onClick={abrirNueva}>Nueva regla</BotonAlta>}
      />

      {/* Indicadores (antes 4 StatCards): total de reglas; Activas / Inactivas filtran por estado. */}
      <ResumenFranja
        cifra={stats.total}
        etiqueta={<>Reglas<br />de aviso</>}
        cargando={isLoading}
        segmentos={[
          { id: "activa", label: "Activas", n: stats.activas, color: "#22c55e", activo: estado === "activa", onClick: () => setEstado(estado === "activa" ? "all" : "activa") },
          { id: "inactiva", label: "Inactivas", n: stats.inactivas, color: "#94a3b8", activo: estado === "inactiva", onClick: () => setEstado(estado === "inactiva" ? "all" : "inactiva") },
          { id: "empleados", label: "Total empleados", n: stats.totalEmp, color: "#f59e0b", enBarra: false },
        ]}
      />

      {/* Filtros (sin tarjeta). */}
      <div role="search" aria-label="Filtros de reglas de aviso" className={FILA_FILTROS}>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar regla por nombre</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input
            type="search"
            placeholder="Buscar regla…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={BUSCADOR_CAMPO}
          />
        </label>
        <div className={COMBO_FILTRO} role="group" aria-label="Unidad de negocio">
          <Combobox
            options={opcionesUnidades}
            value={String(unidadFiltro)}
            onChange={(val) => {
              setUnidadFiltro(val || "all");
              setPage(1);
            }}
            placeholder="Filtrar por unidad..."
            emptyText="Unidad no encontrada"
          />
        </div>
        <Select value={estado} onValueChange={setEstado}>
          <SelectTrigger className={SELECT_FILTRO} aria-label="Estado">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            <SelectItem value="activa">Activas</SelectItem>
            <SelectItem value="inactiva">Inactivas</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          className={BOTON_LIMPIAR}
          disabled={!search && estado === "all" && unidadFiltro === "all"}
          onClick={() => {
            setSearch("");
            setEstado("all");
            setUnidadFiltro("all");
          }}
        >
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>

      {/* Tabla estándar con BarraTabla arriba (antes TablePagination abajo). Acciones fijas a la derecha. */}
      <section className={TARJETA_TABLA} aria-label="Reglas de aviso">
        <BarraTabla page={page} limit={limit} total={total} onPageChange={setPage} onLimitChange={setLimit} />
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse" data-tabla-reglas-aviso>
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th scope="col" className={TH_NOMBRE}>Tipo de regla</th>
                <th scope="col" className={TH}>Unidad de negocio</th>
                <th scope="col" className={TH}>Configuración actual</th>
                <th scope="col" className={TH}>Empleados</th>
                <th scope="col" className={TH}>Estado</th>
                <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr>
                  <td colSpan={6} className={SIN_DATOS}>Cargando...</td>
                </tr>
              )}
              {error && !isLoading && (
                <tr>
                  <td colSpan={6} className={`${SIN_DATOS} !text-red-600`}>Error al cargar reglas</td>
                </tr>
              )}
              {!isLoading &&
                !error &&
                filas.map((regla) => {
                  const esFelicitar = (regla.nombre || "")
                    .toLowerCase()
                    .includes("felicitar");
                  return (
                    <tr key={regla.id} className={FILA} data-regla={regla.id}>
                      <td className={CELDA_NOMBRE}>
                        <span className="inline-flex items-center gap-2">
                          {regla.nombre}
                          {esFelicitar && <span className={etiqueta("exito")}>Solo ON/OFF</span>}
                        </span>
                      </td>
                      <td>
                        {regla.unidad_negocio ||
                          regla.nombre_sucursal ||
                          regla.sucursal ||
                          regla.empresa}
                      </td>
                      <td>{descripcionConfig(regla)}</td>
                      <td>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {esFelicitar ? "Todos" : `${regla.totalEmpleados || 0}`}
                        </span>
                      </td>
                      <td>
                        <Switch
                          checked={!!regla.activa}
                          onCheckedChange={(v) => toggleEstado(regla, v)}
                          aria-label={regla.activa ? "Desactivar regla" : "Activar regla"}
                        />
                      </td>
                      <td className={CELDA_ACCIONES}>
                        {/*
                          Acciones por regla:
                          - Editar/Duplicar solo para reglas que no son "felicitar"
                          - Eliminar para cualquier regla (según solicitud)
                        */}
                        <AccionesFila acciones={[
                          !esFelicitar ? { accion: "editar", onClick: () => abrirEditar(regla) } : null,
                          !esFelicitar ? { accion: "duplicar", etiqueta: "Duplicar", Icono: Copy, onClick: () => abrirDuplicar(regla) } : null,
                          { accion: "eliminar", onClick: () => onDeleteRegla(regla) },
                        ]} />
                      </td>
                    </tr>
                  );
                })}
              {!isLoading && !error && reglasFiltradas.length === 0 && (
                <tr>
                  <td colSpan={6} className={SIN_DATOS}>No hay reglas que coincidan con los filtros.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Dialogo Editar */}
      <Dialog open={openEdit} onOpenChange={setOpenEdit}>
        <DialogContent className="p-0 overflow-hidden w-[95vw] md:max-w-6xl max-h-[90vh] md:max-h-[85vh]">
          <div className="p-5 bg-brand text-white">
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <span className="grid size-9 place-items-center rounded-lg bg-white/15">
                <Settings2 className="size-5 text-white" />
              </span>
              Configurar regla
              {reglaDetalle?.nombre ? ` - ${reglaDetalle.nombre}` : ""}
            </DialogTitle>
            <p className="text-sm text-white/80">
              Define la frecuencia, alcance y destinatarios del aviso.
            </p>
          </div>
          <div className="max-h-[calc(90vh-92px)] md:max-h-[calc(85vh-92px)] overflow-y-auto overscroll-contain p-5">
            {loadingModal ? (
              <div className="py-10 text-center text-sm text-gray-600">
                Cargando...
              </div>
            ) : reglaDetalle ? (
              <FormularioRegla
                modo="editar"
                detalle={reglaDetalle}
                empleados={empleados}
                onClose={() => setOpenEdit(false)}
                onSaved={() => {
                  setOpenEdit(false);
                  mutate();
                }}
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialogo Nueva regla */}
      <Dialog open={openNueva} onOpenChange={setOpenNueva}>
        <DialogContent data-dialogo="nueva-regla" className="p-0 overflow-hidden w-[95vw] md:max-w-6xl max-h-[90vh] md:max-h-[85vh]">
          <div className="p-5 bg-brand text-white">
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <span className="grid size-9 place-items-center rounded-lg bg-white/15">
                <Settings2 className="size-5 text-white" />
              </span>
              Nueva regla
              {nuevaDetalle?.nombre ? ` - ${nuevaDetalle.nombre}` : ""}
            </DialogTitle>
            <p className="text-sm text-white/80">
              {nuevaDetalle ? "Define la frecuencia, alcance y destinatarios del aviso." : "Elige qué aviso quieres recibir."}
            </p>
          </div>
          <div className="max-h-[calc(90vh-92px)] md:max-h-[calc(85vh-92px)] overflow-y-auto overscroll-contain p-5">
            {loadingModal ? (
              <div className="py-10 text-center text-sm text-gray-600">Cargando...</div>
            ) : nuevaDetalle ? (
              <FormularioRegla
                modo="nuevo"
                detalle={nuevaDetalle}
                empleados={empleados}
                onClose={() => setOpenNueva(false)}
                onSaved={() => {
                  setOpenNueva(false);
                  mutate();
                }}
              />
            ) : (
              <div className="space-y-4">
                {errorNueva || tiposError ? (
                  <Alert className="border-red-200 bg-red-50">
                    <AlertDescription className="text-sm text-red-800">
                      {errorNueva || "No se pudieron cargar los tipos de aviso."}
                    </AlertDescription>
                  </Alert>
                ) : null}
                <SelectorEmpresa {...empresaNueva} />
                <div className="space-y-2">
                  <Label htmlFor="tipo-nueva-regla">Tipo de aviso</Label>
                  <Select value={tipoNuevo} onValueChange={setTipoNuevo}>
                    <SelectTrigger id="tipo-nueva-regla" aria-label="Tipo de aviso" className="h-11 md:h-9">
                      <SelectValue placeholder={tiposData ? "Elige el tipo de aviso" : "Cargando..."} />
                    </SelectTrigger>
                    <SelectContent>
                      {tiposNuevos.map((t) => (
                        <SelectItem key={t.id} value={String(t.id)}>{t.nombre}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
                  <Button variant="outline" onClick={() => setOpenNueva(false)} className="border-gray-300 text-gray-700 hover:bg-gray-100">
                    <X className="h-4 w-4 mr-2" /> Cancelar
                  </Button>
                  <Button onClick={continuarNueva} disabled={!tipoNuevo || !empresaNueva.idEmpresa}>
                    Continuar
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialogo Duplicar */}
      <Dialog open={openDup} onOpenChange={setOpenDup}>
        <DialogContent className="p-0 overflow-hidden w-[95vw] md:max-w-6xl max-h-[90vh] md:max-h-[85vh]">
          <div className="p-5 bg-brand text-white">
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <span className="grid size-9 place-items-center rounded-lg bg-white/15">
                <Copy className="size-5 text-white" />
              </span>
              Duplicar regla
              {reglaDetalle?.nombre ? ` - ${reglaDetalle.nombre}` : ""}
            </DialogTitle>
            <p className="text-sm text-white/80">
              Crea una copia con una configuración diferente para evitar
              duplicados.
            </p>
          </div>
          <div className="max-h-[calc(90vh-92px)] md:max-h-[calc(85vh-92px)] overflow-y-auto overscroll-contain p-5">
            {loadingModal ? (
              <div className="py-10 text-center text-sm text-gray-600">
                Cargando...
              </div>
            ) : reglaDetalle ? (
              <FormularioRegla
                modo="duplicar"
                detalle={reglaDetalle}
                empleados={empleados}
                onClose={() => setOpenDup(false)}
                onSaved={() => {
                  setOpenDup(false);
                  mutate();
                }}
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
      <AccesosRapidos />

      {/* Confirmación de eliminación */}
      <AlertDialog
        open={!!deleteRow}
        onOpenChange={(open) => !open && setDeleteRow(null)}
      >
        <AlertDialogContent className="p-0 overflow-hidden sm:max-w-lg">
          <div className="p-5 bg-red-600 text-white">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-base font-bold text-white">
                <span className="grid size-9 place-items-center rounded-lg bg-white/15">
                  <AlertTriangle className="size-5 text-white" />
                </span>
                Eliminar regla de aviso
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm text-red-100">
                Esta acción no se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
          </div>

          <div className="p-5">
            <Alert className="border-red-200 bg-red-50">
              <AlertDescription className="text-sm text-red-800">
                {deleteRow
                  ? `Se eliminará la regla “${deleteRow.nombre || "Regla"}”.`
                  : "Se eliminará la regla seleccionada."}
              </AlertDescription>
            </Alert>
          </div>

          <AlertDialogFooter className="bg-gray-50 border-t border-gray-100 p-4 flex gap-2 sm:justify-end">
            <AlertDialogCancel
              className="border border-gray-300 text-gray-700 hover:bg-gray-100"
              disabled={deleting}
            >
              <span className="inline-flex items-center">
                <X className="h-4 w-4 mr-2" /> Cancelar
              </span>
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <span className="inline-flex items-center">
                <Trash2 className="h-4 w-4 mr-2" />
                {deleting ? "Eliminando..." : "Eliminar"}
              </span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function FormularioRegla({ modo, detalle, empleados, onClose, onSaved }) {
  const [form, setForm] = useState(() => {
    const base = {
      idTipoRegla: detalle.idTipoRegla,
      idEmpresa: detalle.idEmpresa,
      idRegla: detalle.id,
      tipoNotificacion: detalle.tipoNotificacion || "reporte_periodico",
      periodicidad: detalle.periodicidad || "diario",
      diaSemana: detalle.diaSemana || null,
      diaMes: detalle.diaMes || null,
      esPrimerDiaMes: !!detalle.esPrimerDiaMes,
      esUltimoDiaMes: !!detalle.esUltimoDiaMes,
      diasAnticipacion: detalle.diasAnticipacion || 0,
      tipoAviso: detalle.tipoAviso || "antes",
      avisarUsuario: !!detalle.avisarUsuario,
      activa: !!detalle.activa,
      empleadosSeleccionados: detalle.empleadosSeleccionados || [],
    };
    return base;
  });
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const tipoNombre = (detalle.nombre || "").toLowerCase();

  const marcarTodos = (checked) => {
    if (checked) {
      setForm((f) => ({
        ...f,
        empleadosSeleccionados: empleados.map((e) => e.id),
      }));
    } else {
      setForm((f) => ({ ...f, empleadosSeleccionados: [] }));
    }
  };

  const update = (patch) => setForm((f) => ({ ...f, ...patch }));

  // Guardar edición
  const guardar = async () => {
    setErrorMsg("");
    setSaving(true);
    try {
      // Validación simple
      if (form.empleadosSeleccionados.length === 0) {
        setErrorMsg("Debes seleccionar al menos un empleado.");
        return;
      }
      const token = Cookies.get("token");
      const auth = { headers: { Authorization: `Bearer ${token}` } };

      if (modo === "editar") {
        await axios.put(`/checador/reglas-aviso/${form.idRegla}`, form, auth);
        onSaved?.();
      } else {
        // Primero verificar duplicado
        setChecking(true);
        const ver = await axios.post(
          `/checador/reglas-aviso/verificar-duplicado`,
          form,
          auth,
        );
        if (ver.data?.existeDuplicado) {
          setErrorMsg(
            "⚠️ Ya existe una regla con esta configuración exacta. Por favor cambia la frecuencia, día o ventana de días.",
          );
          setChecking(false);
          return;
        }
        // Crear
        await axios.post(`/checador/reglas-aviso/duplicar`, form, auth);
        setChecking(false);
        onSaved?.();
      }
    } catch (e) {
      setErrorMsg(e.response?.data?.message || "Ocurrió un error al guardar");
    } finally {
      setSaving(false);
    }
  };

  // Vista compacta basada en los 3 tipos principales del HTML
  const isContratos =
    tipoNombre.includes("contratos") || tipoNombre.includes("vencer");
  const isCumpleAvisar =
    (tipoNombre.includes("cumpleaños") ||
      tipoNombre.includes("cumpleañero") ||
      tipoNombre.includes("aniversario")) &&
    tipoNombre.includes("avisar");
  const isReporte =
    tipoNombre.includes("inasistencia") ||
    tipoNombre.includes("llegadas") ||
    tipoNombre.includes("tarde");

  return (
    <div className="space-y-4">
      {modo === "nuevo" && (
        <div data-aviso-nueva-desactivada className="border border-blue-200 bg-blue-50 text-blue-900 rounded-md p-3 text-sm flex gap-2">
          <Settings2 className="h-4 w-4 mt-0.5 text-blue-700" aria-hidden="true" />
          La regla se crea desactivada: actívala con el interruptor de la tabla cuando esté lista.
        </div>
      )}

      {modo === "duplicar" && (
        <div className="border border-amber-500/50 bg-amber-50 text-amber-900 rounded-md p-3 text-sm flex gap-2">
          <AlertTriangle className="h-4 w-4 mt-0.5 text-amber-700" />
          <strong>Importante:</strong> Debes cambiar la configuración para
          evitar duplicados. No se permite crear reglas con la misma
          configuración exacta.
        </div>
      )}

      {errorMsg && (
        <Alert className="border-red-200 bg-red-50">
          <AlertDescription className="text-sm text-red-800">
            {errorMsg}
          </AlertDescription>
        </Alert>
      )}

      {/* Configuración */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="border border-gray-100 rounded-xl p-4 bg-white shadow-sm">
          <div className="font-semibold mb-3">
            {isContratos
              ? "¿Cuándo recibir el reporte?"
              : isCumpleAvisar
                ? "¿Cuándo avisar?"
                : "Configuración"}
          </div>

          {/* Frecuencia */}
          <div className="space-y-2 mb-3">
            <Label>
              {isCumpleAvisar ? "Frecuencia del reporte" : "Frecuencia"}
            </Label>
            <Select
              value={form.periodicidad}
              onValueChange={(v) => update({ periodicidad: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Seleccione" />
              </SelectTrigger>
              <SelectContent>
                {/* Etiquetas según tipo para coincidir con el HTML original */}
                {isContratos && (
                  <SelectItem value="diario">Todos los días</SelectItem>
                )}
                {isReporte && (
                  <SelectItem value="diario">Todos los días</SelectItem>
                )}
                {isReporte && (
                  <SelectItem value="semanal">
                    Semanalmente (resumen)
                  </SelectItem>
                )}
                {isContratos && (
                  <SelectItem value="semanal">
                    Día específico de la semana
                  </SelectItem>
                )}
                {isContratos && (
                  <SelectItem value="mensual">
                    Día específico del mes
                  </SelectItem>
                )}
                {isCumpleAvisar && (
                  <SelectItem value="semanal">Semanalmente</SelectItem>
                )}
                {isCumpleAvisar && (
                  <SelectItem value="mensual">Mensualmente</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Día semana */}
          {form.periodicidad === "semanal" && (
            <div className="space-y-2 mb-3">
              <Label>¿Qué día de la semana?</Label>
              <Select
                value={form.diaSemana || "lunes"}
                onValueChange={(v) => update({ diaSemana: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.keys(diasSemanaMap).map((k) => (
                    <SelectItem key={k} value={k}>
                      {diasSemanaMap[k]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Día mes para mensual */}
          {form.periodicidad === "mensual" && (
            <div className="space-y-2 mb-3">
              <Label>¿Qué día del mes?</Label>
              <Select
                value={
                  form.esUltimoDiaMes
                    ? "31"
                    : form.esPrimerDiaMes
                      ? "1"
                      : `${form.diaMes || 1}`
                }
                onValueChange={(v) => {
                  if (v === "31") {
                    update({
                      diaMes: null,
                      esPrimerDiaMes: false,
                      esUltimoDiaMes: true,
                    });
                  } else if (v === "1") {
                    update({
                      diaMes: 1,
                      esPrimerDiaMes: true,
                      esUltimoDiaMes: false,
                    });
                  } else {
                    update({
                      diaMes: parseInt(v),
                      esPrimerDiaMes: false,
                      esUltimoDiaMes: false,
                    });
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Día 1 (primer día)</SelectItem>
                  <SelectItem value="5">Día 5</SelectItem>
                  <SelectItem value="10">Día 10</SelectItem>
                  <SelectItem value="15">Día 15</SelectItem>
                  <SelectItem value="20">Día 20</SelectItem>
                  <SelectItem value="25">Día 25</SelectItem>
                  <SelectItem value="31">Último día del mes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Ventana de días (contratos y reportes) o rango (cumple/anniv mensual) */}
          {(isContratos || isReporte) && (
            <div className="space-y-2">
              <Label>
                {isContratos
                  ? "¿En cuántos días vencerán los contratos que quieres monitorear?"
                  : "¿En cuántos días?"}
              </Label>
              {isContratos && (
                <div className="border border-amber-400/60 bg-amber-50 text-amber-900 rounded p-2 text-xs flex gap-2">
                  <Info className="h-4 w-4 mt-0.5 text-amber-700" />
                  <div>
                    <strong>Ejemplo:</strong> Si ingresas &quot;30&quot;, recibirás los
                    contratos que vencen en los próximos 30 días desde hoy.
                  </div>
                </div>
              )}
              <Input
                type="number"
                min={1}
                max={365}
                value={form.diasAnticipacion}
                onChange={(e) =>
                  update({ diasAnticipacion: parseInt(e.target.value || "0") })
                }
                className="w-36"
              />
            </div>
          )}
          {isCumpleAvisar && form.periodicidad === "mensual" && (
            <div className="space-y-2">
              <Label>¿De quiénes avisar?</Label>
              <Select
                value={`${form.diasAnticipacion || 30}`}
                onValueChange={(v) => update({ diasAnticipacion: parseInt(v) })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">Los de este mes</SelectItem>
                  <SelectItem value="60">Los del próximo mes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Avisar al usuario (contratos) */}
          {isContratos && (
            <div className="mt-3 flex items-center gap-2">
              <Checkbox
                id="avisar-usuario"
                checked={!!form.avisarUsuario}
                onCheckedChange={(v) => update({ avisarUsuario: !!v })}
              />
              <Label htmlFor="avisar-usuario">
                También notificar a cada empleado sobre su propio contrato
              </Label>
            </div>
          )}
        </div>

        {/* Empleados */}
        <div className="border border-gray-100 rounded-xl p-4 bg-white shadow-sm">
          <div className="font-semibold mb-3">¿A quién enviar el reporte?</div>
          <div className="mb-2 flex items-center gap-2">
            <Checkbox
              id="todos"
              checked={
                form.empleadosSeleccionados.length > 0 &&
                form.empleadosSeleccionados.length === empleados.length
              }
              onCheckedChange={(v) => marcarTodos(!!v)}
            />
            <Label htmlFor="todos">Seleccionar todos</Label>
          </div>
          <div className="max-h-72 overflow-auto border border-gray-200 rounded-lg p-2 space-y-2 bg-gray-50">
            {empleados.map((emp) => {
              const checked = form.empleadosSeleccionados.includes(emp.id);
              return (
                <label
                  key={emp.id}
                  className="flex items-center gap-2 border border-gray-200 bg-white rounded-lg px-2 py-2"
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(v) => {
                      if (v) {
                        update({
                          empleadosSeleccionados: [
                            ...form.empleadosSeleccionados,
                            emp.id,
                          ],
                        });
                      } else {
                        update({
                          empleadosSeleccionados:
                            form.empleadosSeleccionados.filter(
                              (x) => x !== emp.id,
                            ),
                        });
                      }
                    }}
                  />
                  <div className="flex-1">
                    <div className="font-medium text-sm">{emp.nombre}</div>
                    <div className="text-xs text-muted-foreground">
                      {emp.correo}
                    </div>
                  </div>
                </label>
              );
            })}
            {empleados.length === 0 && (
              <div className="text-sm text-muted-foreground py-6 text-center">
                No hay empleados disponibles.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 bg-gray-50 border-t border-gray-100 p-4 -mx-5 mt-4">
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end px-5">
          {/*
          Botones con paleta del sistema (ver `Colores.txt`):
          - Secundario: fondo blanco + borde gris (#d1d5db) + hover #f9fafb
          - Primario: #37495E + hover #2c3a4a + sombra

          Relación:
          - Otros módulos usan este patrón, por ejemplo Actas (botón principal slate) y confirmaciones.
        */}
          <Button
            variant="outline"
            onClick={onClose}
            disabled={saving}
            className="border-gray-300 text-gray-700 hover:bg-gray-100"
          >
            <X className="h-4 w-4 mr-2" /> Cancelar
          </Button>
          <Button
            onClick={guardar}
            disabled={
              saving || checking || form.empleadosSeleccionados.length === 0
            }
            className="bg-[#2563EB] hover:bg-[#1d4ed8] text-white"
          >
            {modo === "editar" ? (
              <>
                <Save className="h-4 w-4 mr-2" />
                {saving ? "Guardando..." : "Guardar cambios"}
              </>
            ) : (
              <>
                {modo === "nuevo" ? <Plus className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                {checking
                  ? "Verificando..."
                  : saving
                    ? "Guardando..."
                    : modo === "nuevo"
                      ? "Crear regla"
                      : "Crear regla duplicada"}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
