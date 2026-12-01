"use client";

import AdministrativeTable from "@/components/AdministrativeMinutesTable";
import { Button } from "@/components/ui/button";
import { useAdministrativeMinutes } from "@/hooks/useAdministrativeMinutes";
import { PlusIcon, AlertTriangle } from "lucide-react";
import { EncabezadoPagina } from "@/components/formulario";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { rutaEditarActa, rutaNuevaActa } from "@/lib/actas/formularioActa.mjs";
import useSWR from "swr";
import { fetcherWithToken } from "@/lib/fetcher";
import AccesosRapidos from "@/components/AccesosRapidos";
import { AdministrativeDetailsModal } from "@/components/AdministrativeDetailsModal";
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
import { administrativeMinutesApi } from "@/lib/administrativeMinutesApi";
import { useSnackbar } from "notistack";

// ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): EncabezadoPagina → ResumenFranja (antes 5 StatCards:
// Total, Borradores, Elaboradas, Cerradas, Graves; los segmentos filtran por Estado o Gravedad con los mismos filtros de
// columna de la tabla) → tabla con BarraTabla arriba (registros por página y paginación; antes TablePagination abajo).
// Colores de la franja por estatus.
const COLOR_FRANJA = { borrador: "#94a3b8", elaborada: "#0ea5e9", cerrada: "#22c55e", grave: "#ef4444" };

const ActasAdministrativasPage = () => {
  const { enqueueSnackbar } = useSnackbar();
  const [empresaSeleccionada] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [filters] = useState({});
  const [headerFilterMeta, setHeaderFilterMeta] = useState({
    active: false,
    total: 0,
  });
  // (28/11/2026) Nueva y editar: en su propia página, por pasos (antes la ventana NewActaModal). Al guardar o cancelar
  // se regresa aquí.
  const router = useRouter();
  const [actaToView, setActaToView] = useState(null);
  const [openView, setOpenView] = useState(false);
  const [deleteRow, setDeleteRow] = useState(null);
  // Filtros de Estado y Gravedad (los de la columna), compartidos con la franja de indicadores.
  const [estatusSel, setEstatusSel] = useState([]);
  const [gravedadSel, setGravedadSel] = useState([]);
  // Enlace desde Asistencias («📄 Acta en borrador»): ?acta=<id_acta> abre su detalle.
  const searchParams = useSearchParams();
  const actaEnlace = searchParams.get("acta");
  const [enlaceAbierto, setEnlaceAbierto] = useState(null);
  const { data: dataEnlace } = useSWR(
    actaEnlace ? `/checador/administrativeMinutes?page=1&limit=500&id_acta=${encodeURIComponent(actaEnlace)}` : null,
    fetcherWithToken,
  );
  useEffect(() => {
    if (!actaEnlace || enlaceAbierto === actaEnlace) return;
    const acta = (dataEnlace?.data ?? []).find((a) => String(a.id_acta) === String(actaEnlace));
    if (acta) { setActaToView(acta); setOpenView(true); setEnlaceAbierto(actaEnlace); }
  }, [actaEnlace, dataEnlace, enlaceAbierto]);
  const {
    data,
    mutate: mutateActas,
    total,
    stats,
    isLoading,
  } = useAdministrativeMinutes(empresaSeleccionada, page, limit, filters);

  /**
   * Acciones por fila (Ver/Editar/Eliminar).
   * Relación:
   * - UI: `src/components/AdministrativeMinutesTable.jsx`
   * - PDF: `src/components/AdministrativeDetailsModal.jsx` (botón Descargar PDF)
   */
  const onViewActa = (acta) => {
    setActaToView(acta);
    setOpenView(true);
  };

  const onEditActa = (acta) => router.push(rutaEditarActa(acta.id_acta));

  const onDeleteActa = (acta) => {
    setDeleteRow(acta);
  };

  const confirmDelete = async () => {
    if (!deleteRow) return;

    try {
      await administrativeMinutesApi.eliminar(
        deleteRow.id_acta,
        deleteRow.id_empresa,
      );

      enqueueSnackbar("Acta eliminada correctamente", {
        variant: "success",
      });

      setDeleteRow(null);
      await mutateActas?.();
    } catch (error) {
      console.error("Error al eliminar acta:", error);

      enqueueSnackbar(
        error?.response?.data?.error || "Hubo un error al eliminar el acta",
        {
          variant: "error",
        },
      );
    }
  };

  // Un clic en un segmento filtra por ese estado (o gravedad); otro clic en el activo lo quita.
  const soloEstatus = (v) => { setGravedadSel([]); setEstatusSel(estatusSel.length === 1 && estatusSel[0] === v ? [] : [v]); };
  const soloGrave = () => { setEstatusSel([]); setGravedadSel(gravedadSel.length === 1 && gravedadSel[0] === "GRAVE" ? [] : ["GRAVE"]); };
  const esEstatus = (v) => estatusSel.length === 1 && estatusSel[0] === v;
  const segmentos = [
    { id: "borrador", label: "Borradores", n: Number(stats?.totalBorradores ?? 0), color: COLOR_FRANJA.borrador, activo: esEstatus("borrador"), onClick: () => soloEstatus("borrador") },
    { id: "elaborada", label: "Elaboradas", n: Number(stats?.totalElaboradas ?? 0), color: COLOR_FRANJA.elaborada, activo: esEstatus("elaborada"), onClick: () => soloEstatus("elaborada") },
    { id: "cerrada", label: "Cerradas", n: Number(stats?.totalCerradas ?? 0), color: COLOR_FRANJA.cerrada, activo: esEstatus("cerrada"), onClick: () => soloEstatus("cerrada") },
    // Graves cruza los estados: solo en la leyenda, no en la barra.
    { id: "grave", label: "Graves", n: Number(stats?.totalGraves ?? 0), color: COLOR_FRANJA.grave, enBarra: false, activo: gravedadSel.length === 1 && gravedadSel[0] === "GRAVE", onClick: soloGrave },
  ];
  const sinFiltroFranja = !estatusSel.length && !gravedadSel.length;

  return (
    <>
      <div className="space-y-5" data-vista="lista-actas" data-estilo="adamia">
        <EncabezadoPagina
          titulo="Actas administrativas"
          descripcion="Registro y seguimiento de actas por empleado"
          acciones={
            <Button onClick={() => router.push(rutaNuevaActa())} className="rounded-xl" data-accion="nueva-acta">
              <PlusIcon aria-hidden="true" /> Nueva acta
            </Button>
          }
        />

        <ResumenFranja
          cifra={Number(stats?.totalActas ?? 0)}
          etiqueta={<>Total<br />actas</>}
          segmentos={segmentos}
          cargando={isLoading && !data}
        >
          <button type="button" onClick={() => { setEstatusSel([]); setGravedadSel([]); }} aria-pressed={sinFiltroFranja} data-franja-todos
            className={`inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors ${sinFiltroFranja ? "text-brand shadow-[0_1.5px_0_0_#2563eb]" : "text-gray-600 hover:text-gray-900"}`}>
            Todas <b className="font-bold tabular-nums text-gray-900">{Number(stats?.totalActas ?? 0)}</b>
          </button>
        </ResumenFranja>

        <AdministrativeTable
          actas={data}
          page={page}
          limit={limit}
          onView={onViewActa}
          onEdit={onEditActa}
          onDelete={onDeleteActa}
          onPageChange={setPage}
          onHeaderFilterMetaChange={setHeaderFilterMeta}
          estatus={estatusSel}
          onEstatusChange={setEstatusSel}
          gravedad={gravedadSel}
          onGravedadChange={setGravedadSel}
          barra={(
            <BarraTabla
              page={page}
              limit={limit}
              total={headerFilterMeta.active ? headerFilterMeta.total : total}
              onPageChange={setPage}
              onLimitChange={setLimit}
            />
          )}
        />

        {/* Ver (detalle + Descargar PDF) */}
        <AdministrativeDetailsModal
          open={openView}
          onClose={() => setOpenView(false)}
          acta={actaToView}
          // Refresca el listado (SWR) cuando se cambia estatus desde el modal.
          // Relación: `src/components/AdministrativeDetailsModal.jsx` -> `onEstatusUpdated`
          onEstatusUpdated={mutateActas}
        />

        {/* Confirmación de eliminación (shadcn/ui) */}

        <AlertDialog
          open={!!deleteRow}
          onOpenChange={(open) => !open && setDeleteRow(null)}
        >
          <AlertDialogContent className="sm:max-w-[425px] p-0">
            <AlertDialogHeader className="bg-red-600 text-white p-6 rounded-t-lg">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-6 w-6" />
                <AlertDialogTitle className="text-white">
                  ¿Eliminar acta administrativa?
                </AlertDialogTitle>
              </div>
            </AlertDialogHeader>
            <div className="p-6 space-y-4">
              <div className="bg-red-50 border-l-4 border-red-500 text-red-800 p-4 rounded-md">
                <AlertDialogDescription className="text-sm">
                  {deleteRow
                    ? `Esta acción no se puede deshacer. Se eliminará el acta ${
                        deleteRow?.folio || ""
                      } del empleado ${deleteRow?.nombre_empleado || ""}.`
                    : ""}
                </AlertDialogDescription>
              </div>
            </div>
            <AlertDialogFooter className="bg-gray-50 p-4 flex justify-end gap-2 rounded-b-lg">
              <AlertDialogCancel className="border-gray-300">
                Cancelar
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDelete}
                className="bg-red-600 hover:bg-red-700 text-white shadow-sm"
              >
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

      </div>
      {/* Accesos Rápidos - Componente reutilizable (al final de la página) */}
      <div className="mt-6"><AccesosRapidos /></div>
    </>
  );
};

export default ActasAdministrativasPage;
