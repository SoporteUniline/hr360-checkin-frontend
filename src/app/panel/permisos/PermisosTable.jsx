"use client";

// Tabla de solicitudes de permiso, ESTILO ADAMIA (28/11/2026, mockup «EstiloAsistencias»; pedido del dueño: «hazme
// Permisos con ese estilo»). Encabezado de fondo suave con todos los títulos iguales; Empleado con su área y unidad
// chiquitas abajo (sin columna aparte); Tipo como texto con su ícono (sin colores: el color es del estado); fechas, días
// totales y hábiles en una sola columna de fechas (src/lib/permisosDias.js, la misma cuenta de siempre); Estado como etiqueta redonda; acciones
// compactas: Aprobar y Rechazar solo si está Pendiente y «⋯» con Ver, Editar y Eliminar. Picar el renglón abre el
// detalle. En celular (< 768 px) cada permiso es una tarjeta con lo mismo.
// Los filtros (tarjetas, buscador, fechas, tipo o motivo) los aplica page.jsx; aquí solo se dibuja lo que llega.
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Eye, Inbox, MoreHorizontal, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EtiquetaEstado } from "@/components/formulario";
import LoadingTable from "@/components/LoadingTable";
import { formatDateDMY } from "@/lib/formatDate";
import { calcDiasTotalesYHabiles } from "@/lib/permisosDias";
import { horarioPermiso } from "@/lib/asistencia/permisoHoras.mjs";
import { lineaUnidad, nombreTipo, tonoEstado } from "@/lib/permisos/detallePermiso.mjs";
import { rutaDetallePermiso } from "@/lib/permisos/paginaPermiso.mjs";
import IconoTipo from "./IconoTipo";

const COLUMNAS = ["Empleado", "Tipo", "Fechas", "Días totales", "Días hábiles", "Estado"];
// Los días van en dos renglones si hace falta («Días / hábiles»): así a 1366 px cabe todo sin desplazar la tabla.
const ANCHO_COLUMNA = ["min-w-[180px]", "min-w-[170px]", "whitespace-nowrap", "w-[88px]", "w-[88px]", "whitespace-nowrap"];
// Un clic en un botón, enlace o menú del renglón no abre el detalle.
const esControl = (e) => Boolean(e.target.closest("button, a, [role=menuitem], [data-no-row-click]"));

function Acciones({ row, onAprobar, onRechazar, onVer, onEditar, onEliminar, ocupado }) {
  const nombre = String(row.empleado_nombre ?? "").trim();
  return (
    <div className="flex items-center justify-end gap-1.5" data-no-row-click>
      {row.estado === "Pendiente" ? (
        <>
          <Button size="icon" variant="outline" title="Aprobar" aria-label={`Aprobar el permiso de ${nombre}`} data-accion-fila="aprobar"
            disabled={ocupado} onClick={() => onAprobar?.(row)}><Check aria-hidden="true" /></Button>
          <Button size="icon" variant="outline" title="Rechazar" aria-label={`Rechazar el permiso de ${nombre}`} data-accion-fila="rechazar"
            disabled={ocupado} onClick={() => onRechazar?.(row)}><X aria-hidden="true" /></Button>
        </>
      ) : null}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="ghost" title="Más acciones" aria-label={`Más acciones del permiso de ${nombre}`} data-accion-fila="mas">
            <MoreHorizontal aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onSelect={() => onVer?.(row)} className="min-h-11 text-[15px]"><Eye aria-hidden="true" /> Ver</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onEditar?.(row)} className="min-h-11 text-[15px]"><Pencil aria-hidden="true" /> Editar</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => onEliminar?.(row)} className="min-h-11 text-[15px] text-peligro-texto focus:text-peligro-texto"><Trash2 aria-hidden="true" /> Eliminar</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function Tipo({ row }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="inline-flex min-w-0 items-center gap-2 font-medium text-texto"><IconoTipo permiso={row} /><span className="break-words">{nombreTipo(row)}</span></span>
      {row.modalidad === "horas" ? <span data-chico className="pl-[26px] text-[15px] text-texto-secundario">{horarioPermiso(row)}</span> : null}
      {row.motivo_permiso ? <span data-chico className="pl-[26px] text-[15px] text-texto-secundario">{row.motivo_permiso}</span> : null}
    </div>
  );
}

/**
 * items: los permisos de esta página (ya filtrados). festivosSet: festivos (días hábiles). ocupados: ids que se están
 * aprobando o rechazando. vacio: { titulo, texto } cuando no hay nada. footer: la paginación.
 */
export default function PermisosTable({
  items, loading, festivosSet = new Set(), ocupados = new Set(), onCreate, onEdit, onView, onDelete, onAprobar, onRechazar,
  footer, vacio = { titulo: "Sin permisos para mostrar", texto: "Ajusta los filtros o crea un nuevo permiso." },
}) {
  const router = useRouter();
  const filas = Array.isArray(items) ? items : [];
  const ver = onView ?? ((row) => router.push(rutaDetallePermiso(row.id)));
  const props = { onAprobar, onRechazar, onVer: ver, onEditar: onEdit, onEliminar: onDelete };

  if (loading) return <LoadingTable />;
  if (!filas.length) {
    return (
      <section className="flex flex-col items-center gap-2 rounded-tarjeta border border-borde px-6 py-12 text-center" data-lista-vacia>
        <span aria-hidden="true" className="grid size-12 place-items-center rounded-icono-seccion bg-icono-seccion text-brand"><Inbox className="size-6" /></span>
        <p className="m-0 font-titulo text-[20px] font-bold text-navy">{vacio.titulo}</p>
        <p className="m-0 text-texto-apagado">{vacio.texto}</p>
        {onCreate ? <Button className="mt-2" onClick={onCreate}><Plus aria-hidden="true" /> Nuevo permiso</Button> : null}
      </section>
    );
  }

  const dias = (row) => calcDiasTotalesYHabiles({ fechaInicio: row.fecha_inicio, fechaFin: row.fecha_fin, festivosSet, diasTrabajo: row.dias_trabajo });
  return (
    <section className="overflow-hidden rounded-tarjeta border border-borde bg-white" aria-label="Permisos" data-tabla-permisos>
      {/* Escritorio y tableta: tabla. */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-cuerpo" data-tabla-adamia>
          <thead>
            <tr className="bg-suave text-left text-texto-apagado">
              {COLUMNAS.map((c, i) => (
                <th key={c} scope="col" className={i === 0 ? `py-3 pl-5 pr-3 font-semibold ${ANCHO_COLUMNA[i]}` : `px-3 py-3 font-semibold leading-tight ${ANCHO_COLUMNA[i]}`}>{c}</th>
              ))}
              <th scope="col" className="py-3 pl-3 pr-5 text-right font-semibold"><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {filas.map((row) => {
              const { diasTotales, diasHabiles } = dias(row);
              const unidad = lineaUnidad(row);
              return (
                <tr key={row.id} data-permiso={row.id} className="cursor-pointer border-t border-[#F0F1F6] align-top transition-colors hover:bg-[#FAFBFE]"
                  onClick={(e) => { if (!esControl(e)) ver(row); }}>
                  <td className="py-3 pl-5 pr-3">
                    <Link href={rutaDetallePermiso(row.id)} className="font-semibold text-texto no-underline hover:text-brand" data-nombre-permiso>
                      {String(row.empleado_nombre ?? "").trim() || `Empleado ${row.id_empleado}`}
                    </Link>
                    {unidad ? <div data-chico className="text-[15px] text-texto-secundario">{unidad}</div> : null}
                  </td>
                  <td className="px-3 py-3"><Tipo row={row} /></td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums" data-fechas>
                    {row.fecha_inicio ? formatDateDMY(row.fecha_inicio) : "—"}
                    {row.fecha_fin && String(row.fecha_fin).slice(0, 10) !== String(row.fecha_inicio).slice(0, 10)
                      ? <div data-chico className="text-[15px] text-texto-secundario">al {formatDateDMY(row.fecha_fin)}</div> : null}
                  </td>
                  <td className="px-3 py-3 tabular-nums" data-dias-totales>{diasTotales}</td>
                  <td className="px-3 py-3 font-semibold tabular-nums" data-dias-habiles>{diasHabiles}</td>
                  <td className="px-3 py-3"><EtiquetaEstado tono={tonoEstado(row.estado)}>{row.estado || "—"}</EtiquetaEstado></td>
                  <td className="py-2 pl-3 pr-5"><Acciones row={row} {...props} ocupado={ocupados.has(row.id)} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Celular: una tarjeta por permiso (lo mismo que la tabla). */}
      <ul className="m-0 flex list-none flex-col p-0 md:hidden" aria-label="Permisos">
        {filas.map((row) => {
          const { diasTotales, diasHabiles } = dias(row);
          const unidad = lineaUnidad(row);
          return (
            <li key={row.id} data-permiso-movil={row.id} className="flex flex-col gap-2 border-t border-[#F0F1F6] px-4 py-3.5 first:border-t-0"
              onClick={(e) => { if (!esControl(e)) ver(row); }}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={rutaDetallePermiso(row.id)} className="font-semibold text-texto no-underline">{String(row.empleado_nombre ?? "").trim()}</Link>
                  {unidad ? <div data-chico className="text-[15px] text-texto-secundario">{unidad}</div> : null}
                </div>
                <EtiquetaEstado tono={tonoEstado(row.estado)}>{row.estado || "—"}</EtiquetaEstado>
              </div>
              <Tipo row={row} />
              <div className="text-texto-apagado">
                {row.fecha_inicio ? formatDateDMY(row.fecha_inicio) : "—"}{row.fecha_fin && row.fecha_fin !== row.fecha_inicio ? ` al ${formatDateDMY(row.fecha_fin)}` : ""}
                {" · "}{diasHabiles} {diasHabiles === 1 ? "día hábil" : "días hábiles"} de {diasTotales}
              </div>
              <Acciones row={row} {...props} ocupado={ocupados.has(row.id)} />
            </li>
          );
        })}
      </ul>
      {footer ? <div className="border-t border-borde">{footer}</div> : null}
    </section>
  );
}
