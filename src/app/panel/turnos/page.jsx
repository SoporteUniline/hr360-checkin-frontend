"use client";

// Turnos, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina con «Nuevo turno» (antes en
// una tarjeta con el selector), fila de filtros sin tarjeta (Unidad de negocio, solo con varias empresas) y la tabla
// estándar con BarraTabla arriba (antes «Lista de turnos · N turno(s)» en la tarjeta, sin paginación: la misma consulta
// de hasta 100 turnos se pagina aquí). Editar, Asignar empleados y Eliminar con AccionesFila. Ventanas igual.

import axios from "@/lib/axios";
import useSWR from "swr";
import { useAuth } from "@/context/AuthContext";
import { fetcherWithToken } from "@/lib/fetcher";
import { useEffect, useState } from "react";
import { Plus, UsersRound } from "lucide-react";
import TurnoDialog from "./TurnoDialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import AsignarEmpleadosDialog from "./AsignarEmpleadosDialog";
import { EncabezadoPagina } from "@/components/formulario";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, FILA_FILTROS, SELECT_FILTRO, SIN_DATOS, TARJETA_TABLA, TH,
  TH_ACCIONES, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";
import LoadingTable from "@/components/LoadingTable";
import ErrorPage from "@/components/ErrorPage";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function TurnosPage() {
  const [modalTurnoAbierto, setModalTurnoAbierto] = useState(false);
  const [turnoSeleccionado, setTurnoSeleccionado] = useState(null);
  const [turnoEliminar, setTurnoEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState("");
  const { dataUser } = useAuth();

  const [empresaActiva, setEmpresaActiva] = useState("all");

  const [turnoAsignar, setTurnoAsignar] = useState(null);

  // Paginación en pantalla (la consulta trae hasta 100 turnos, como siempre).
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  useEffect(() => {
    if (dataUser?.empresas_detalle?.length === 1) {
      setEmpresaActiva(String(dataUser.empresas_detalle[0].id_empresa));
    }
  }, [dataUser]);

  const idEmpresa =
    empresaActiva && empresaActiva !== "all" ? empresaActiva : null;

  const { data, error, isLoading, mutate } = useSWR(
    idEmpresa
      ? `/checador/turnos?id_empresa=${idEmpresa}&page=1&limit=100`
      : null,
    fetcherWithToken,
    {
      revalidateOnFocus: false,
    },
  );

  const turnos = data?.turnos || [];

  const abrirNuevoTurno = () => {
    setTurnoSeleccionado(null);
    setModalTurnoAbierto(true);
  };

  const abrirEditarTurno = (turno) => {
    console.log("TURNO A EDITAR:", turno);
    setTurnoSeleccionado(turno);
    setModalTurnoAbierto(true);
  };

  const eliminarTurno = async () => {
    if (!turnoEliminar?.id_turno) return;

    try {
      setEliminando(true);
      setErrorEliminar("");

      await axios.delete(
        `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/turnos/${turnoEliminar.id_turno}`,
      );

      setTurnoEliminar(null);
      await mutate();
    } catch (err) {
      let mensaje = "No se pudo eliminar el turno.";

      if (err?.response?.status === 409) {
        mensaje =
          "No se puede eliminar este turno porque tiene empleados asignados. " +
          "Quita o cambia el turno de esos empleados antes de eliminarlo.";
      } else {
        mensaje =
          err?.response?.data?.error ||
          err?.response?.data?.mensaje ||
          err?.message ||
          mensaje;
      }

      setErrorEliminar(mensaje);
    } finally {
      setEliminando(false);
    }
  };

  if (error) {
    return (
      <ErrorPage message={error?.message || "Error al cargar los turnos"} />
    );
  }

  const esMultiEmpresa = dataUser?.empresas_detalle?.length > 1;

  const totalTurnos = turnos.length;
  // Si se borra el último turno de la última página, se queda en la página que sí existe.
  const paginaActual = Math.min(page, Math.max(1, Math.ceil(totalTurnos / limit)));
  const turnosPagina = turnos.slice((paginaActual - 1) * limit, paginaActual * limit);

  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Turnos"
        descripcion="Catálogo y asignación de horarios laborales"
        acciones={(
          <Button type="button" disabled={!idEmpresa} className="rounded-xl" onClick={abrirNuevoTurno} data-accion="nuevo-turno">
            <Plus aria-hidden="true" /> Nuevo turno
          </Button>
        )}
      />

      {esMultiEmpresa ? (
        <div role="search" aria-label="Filtros de turnos" className={FILA_FILTROS}>
          <Select value={empresaActiva} onValueChange={(v) => { setEmpresaActiva(v); setPage(1); }}>
            <SelectTrigger className={SELECT_FILTRO} aria-label="Unidad de negocio">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Selecciona una empresa</SelectItem>
              {dataUser?.empresas_detalle?.map((empresa) => (
                <SelectItem key={String(empresa.id_empresa)} value={String(empresa.id_empresa)}>
                  {empresa.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}

      {!idEmpresa ? (
        <div className={`${TARJETA_TABLA} ${SIN_DATOS}`}>
          Selecciona una empresa para consultar sus turnos.
        </div>
      ) : (
        <section className={TARJETA_TABLA} aria-label="Lista de turnos">
          <BarraTabla page={paginaActual} limit={limit} total={totalTurnos} onPageChange={setPage} onLimitChange={setLimit} />
          {isLoading ? (
            <LoadingTable rows={6} />
          ) : (
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse" data-tabla-turnos>
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Nombre</th>
                    <th scope="col" className={`${TH} w-full`}>Descripción</th>
                    <th scope="col" className={TH}>Días configurados</th>
                    <th scope="col" className={TH}>Estado</th>
                    <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {turnos.length === 0 ? (
                    <tr>
                      <td colSpan={5} className={SIN_DATOS}>No hay turnos registrados.</td>
                    </tr>
                  ) : (
                    turnosPagina.map((turno) => (
                      <tr key={turno.id_turno} className={FILA} data-turno={turno.id_turno}>
                        <td className={CELDA_NOMBRE}>{turno.nombre}</td>
                        <td>
                          <span className="block max-w-[420px] truncate" title={turno.descripcion || undefined}>
                            {turno.descripcion || <span className={VACIO}>—</span>}
                          </span>
                        </td>
                        <td>{turno.dias?.length ?? 0}</td>
                        <td>
                          <span className={etiqueta(turno.activo ? "exito" : "neutro")}>
                            {turno.activo ? "Activo" : "Inactivo"}
                          </span>
                        </td>
                        <td className={CELDA_ACCIONES}>
                          <AccionesFila acciones={[
                            { accion: "editar", etiqueta: "Editar turno", onClick: () => abrirEditarTurno(turno) },
                            { accion: "asignar", etiqueta: "Asignar empleados", Icono: UsersRound, onClick: () => setTurnoAsignar(turno) },
                            {
                              accion: "eliminar",
                              etiqueta: "Eliminar turno",
                              onClick: () => {
                                setErrorEliminar("");
                                setTurnoEliminar(turno);
                              },
                            },
                          ]} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <TurnoDialog
        open={modalTurnoAbierto}
        onOpenChange={(open) => {
          setModalTurnoAbierto(open);

          if (!open) {
            setTurnoSeleccionado(null);
          }
        }}
        idEmpresa={idEmpresa}
        turno={turnoSeleccionado}
        onSaved={mutate}
      />

      <Dialog
        open={Boolean(turnoEliminar)}
        onOpenChange={(open) => {
          if (!open && !eliminando) {
            setTurnoEliminar(null);
            setErrorEliminar("");
          }
        }}
      >
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Eliminar turno</DialogTitle>

            <DialogDescription className="text-left">
              ¿Seguro que deseas eliminar el turno{" "}
              <strong>{turnoEliminar?.nombre}</strong>?
            </DialogDescription>
          </DialogHeader>

          {errorEliminar && (
            <div className="rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
              {errorEliminar}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={eliminando}
              onClick={() => {
                setTurnoEliminar(null);
                setErrorEliminar("");
              }}
            >
              Cancelar
            </Button>

            <Button
              type="button"
              disabled={eliminando}
              onClick={eliminarTurno}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {eliminando ? "Eliminando..." : "Eliminar turno"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AsignarEmpleadosDialog
        open={Boolean(turnoAsignar)}
        onOpenChange={(open) => {
          if (!open) {
            setTurnoAsignar(null);
          }
        }}
        turno={turnoAsignar}
        idEmpresa={idEmpresa}
        onSaved={async () => {
          await mutate();
        }}
      />
    </div>
  );
}
