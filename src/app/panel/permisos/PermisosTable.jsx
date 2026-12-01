"use client";

// Tabla de solicitudes de permiso, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md; referencia visual:
// Asistencias). Una tarjeta (TARJETA_TABLA) con la barra arriba (`barra`: Exportar Excel, registros por página,
// Columnas y la paginación) y la tabla debajo: UNA línea por permiso, 13 px. Columnas propias para lo que antes se
// apilaba: Unidad y Departamento (antes «Ventas · Uniline Centro» bajo el nombre), Inicio y Fin (antes «al 24/12/2026»),
// Días totales y Días hábiles (src/lib/permisosDias.js, la misma cuenta de siempre). El horario del permiso por horas y
// el motivo van tenues en la misma línea del Tipo (y completos en el `title`). Estado como etiqueta; acciones compactas:
// Aprobar y Rechazar (32 px) solo si está Pendiente y «⋯» con Ver, Editar y Eliminar. Picar el renglón abre el detalle.
// En celular (< 768 px) cada permiso es una tarjeta con lo mismo.
// Los filtros (franja de estados, buscador, fechas, tipo o motivo) los aplica page.jsx; aquí solo se dibuja lo que llega.
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Eye, Inbox, MoreHorizontal, Pencil, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import LoadingTable from "@/components/LoadingTable";
import { formatDateDMY } from "@/lib/formatDate";
import { calcDiasTotalesYHabiles } from "@/lib/permisosDias";
import { horarioPermiso } from "@/lib/asistencia/permisoHoras.mjs";
import { lineaUnidad, nombreTipo, tonoEstado } from "@/lib/permisos/detallePermiso.mjs";
import { rutaDetallePermiso } from "@/lib/permisos/paginaPermiso.mjs";
import {
  CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_NOMBRE, VACIO, etiqueta,
  TH_ACCIONES,
  CELDA_ACCIONES,
} from "@/components/tabla/estandar/estilos";
import IconoTipo from "./IconoTipo";

// Registro de columnas (para ColumnasSelector, storageKey "permisos-columnas-visibles").
export const COLUMNAS_PERMISOS = [
  { key: "empleado", label: "Empleado" },
  { key: "unidad", label: "Unidad" },
  { key: "departamento", label: "Departamento" },
  { key: "tipo", label: "Tipo de permiso" },
  { key: "inicio", label: "Inicio" },
  { key: "fin", label: "Fin" },
  { key: "dias_totales", label: "Días totales" },
  { key: "dias_habiles", label: "Días hábiles" },
  { key: "estado", label: "Estado" },
];
export const COLUMNAS_PERMISOS_DEFECTO = COLUMNAS_PERMISOS.map((c) => c.key);

// Un clic en un botón, enlace o menú del renglón no abre el detalle.
const esControl = (e) => Boolean(e.target.closest("button, a, [role=menuitem], [data-no-row-click]"));
// Unidad y departamento por separado (lineaUnidad los junta con « · »; aquí cada uno en su columna, mismos campos).
const unidadDe = (p) => p?.unidad_negocio || p?.nombre_sucursal || p?.sucursal || p?.nombre_empresa || p?.empresa_nombre || "";
const departamentoDe = (p) => (p?.departamento && p.departamento !== "—" ? p.departamento : "");
const nombreDe = (row) => String(row.empleado_nombre ?? "").trim() || `Empleado ${row.id_empleado}`;
const Vacio = () => <span className={VACIO}>—</span>;

function Acciones({ row, onAprobar, onRechazar, onVer, onEditar, onEliminar, ocupado }) {
  const nombre = String(row.empleado_nombre ?? "").trim();
  return (
    <div className="flex items-center justify-end gap-1" data-no-row-click>
      {row.estado === "Pendiente" ? (
        <>
          <Button size="icon" variant="outline" title="Aprobar" aria-label={`Aprobar el permiso de ${nombre}`} data-accion-fila="aprobar"
            disabled={ocupado} onClick={() => onAprobar?.(row)}
            className="h-8 w-8 rounded-lg border-slate-200 text-green-700 shadow-none hover:border-green-300 hover:bg-green-50 hover:text-green-800"><Check className="h-4 w-4" aria-hidden="true" /></Button>
          <Button size="icon" variant="outline" title="Rechazar" aria-label={`Rechazar el permiso de ${nombre}`} data-accion-fila="rechazar"
            disabled={ocupado} onClick={() => onRechazar?.(row)}
            className="h-8 w-8 rounded-lg border-slate-200 text-red-600 shadow-none hover:border-red-300 hover:bg-red-50 hover:text-red-700"><X className="h-4 w-4" aria-hidden="true" /></Button>
        </>
      ) : null}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button size="icon" variant="ghost" title="Más acciones" aria-label={`Más acciones del permiso de ${nombre}`} data-accion-fila="mas"
            className="h-8 w-8 rounded-lg text-slate-500 hover:text-slate-900">
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          <DropdownMenuItem onSelect={() => onVer?.(row)} className="text-[13px]"><Eye aria-hidden="true" /> Ver</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onEditar?.(row)} className="text-[13px]"><Pencil aria-hidden="true" /> Editar</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => onEliminar?.(row)} className="text-[13px] text-peligro-texto focus:text-peligro-texto"><Trash2 aria-hidden="true" /> Eliminar</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// Tipo en una sola línea: ícono + nombre y, tenue, el horario (por horas) y el motivo; todo completo en el `title`.
function Tipo({ row }) {
  const horario = row.modalidad === "horas" ? horarioPermiso(row) : "";
  const motivo = row.motivo_permiso ? String(row.motivo_permiso) : "";
  const titulo = [nombreTipo(row), horario, motivo].filter(Boolean).join(" · ");
  return (
    <span className="flex min-w-0 max-w-[170px] items-center gap-2" title={titulo}>
      <IconoTipo permiso={row} className="h-4 w-4" />
      <span className="min-w-0 truncate">
        <span className="font-medium text-slate-700">{nombreTipo(row)}</span>
        {horario ? <span className={SECUNDARIO}> · {horario}</span> : null}
        {motivo ? <span className={SECUNDARIO} data-motivo> · {motivo}</span> : null}
      </span>
    </span>
  );
}

/**
 * items: los permisos de esta página (ya filtrados). festivosSet: festivos (días hábiles). ocupados: ids que se están
 * aprobando o rechazando. vacio: { titulo, texto } cuando no hay nada. barra: la BarraTabla (exportar, columnas y
 * paginación) que va arriba de la tabla. columnas: keys visibles (COLUMNAS_PERMISOS).
 */
export default function PermisosTable({
  items, loading, festivosSet = new Set(), ocupados = new Set(), onCreate, onEdit, onView, onDelete, onAprobar, onRechazar,
  barra = null, columnas = COLUMNAS_PERMISOS_DEFECTO,
  vacio = { titulo: "Sin permisos para mostrar", texto: "Ajusta los filtros o crea un nuevo permiso." },
}) {
  const router = useRouter();
  const filas = Array.isArray(items) ? items : [];
  const ver = onView ?? ((row) => router.push(rutaDetallePermiso(row.id)));
  const props = { onAprobar, onRechazar, onVer: ver, onEditar: onEdit, onEliminar: onDelete };
  const dias = (row) => calcDiasTotalesYHabiles({ fechaInicio: row.fecha_inicio, fechaFin: row.fecha_fin, festivosSet, diasTrabajo: row.dias_trabajo });
  const visibles = COLUMNAS_PERMISOS.filter((c) => columnas.includes(c.key));
  // La primera columna visible queda fija a la izquierda (como Empleado en Asistencias).
  const primera = visibles[0]?.key;

  const celdas = {
    empleado: (row) => (
      <Link href={rutaDetallePermiso(row.id)} className="text-slate-800 no-underline hover:text-brand" data-nombre-permiso>{nombreDe(row)}</Link>
    ),
    unidad: (row) => unidadDe(row) || <Vacio />,
    departamento: (row) => departamentoDe(row) || <Vacio />,
    tipo: (row) => <Tipo row={row} />,
    inicio: (row) => (row.fecha_inicio ? formatDateDMY(row.fecha_inicio) : <Vacio />),
    fin: (row) => (row.fecha_fin ? formatDateDMY(row.fecha_fin) : <Vacio />),
    dias_totales: (_row, d) => <span data-dias-totales>{d.diasTotales}</span>,
    dias_habiles: (_row, d) => <span className="font-semibold" data-dias-habiles>{d.diasHabiles}</span>,
    estado: (row) => <span className={etiqueta(tonoEstado(row.estado))}>{row.estado || "—"}</span>,
  };

  let cuerpo;
  if (loading) {
    cuerpo = <LoadingTable />;
  } else if (!filas.length) {
    cuerpo = (
      <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
        <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><Inbox className="h-5 w-5" /></span>
        <p className="m-0 text-sm font-semibold text-slate-700">{vacio.titulo}</p>
        <p className="m-0 text-[13px] text-slate-400">{vacio.texto}</p>
        {onCreate ? <Button className="mt-2 rounded-xl" onClick={onCreate}><Plus aria-hidden="true" /> Nuevo permiso</Button> : null}
      </div>
    );
  } else {
    cuerpo = (
      <>
        {/* Escritorio y tableta: tabla, una línea por permiso. */}
        <div className={`hidden md:block ${DESPLAZA_TABLA}`}>
          <table className="w-full border-collapse" data-tabla-permisos-estandar>
            <thead>
              <tr className={FILA_ENCABEZADO}>
                {visibles.map((c) => (
                  <th key={c.key} scope="col" className={c.key === primera ? TH_NOMBRE : TH}>{c.label}</th>
                ))}
                <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {filas.map((row) => {
                const d = dias(row);
                return (
                  <tr key={row.id} data-permiso={row.id} className={FILA_CLIC} onClick={(e) => { if (!esControl(e)) ver(row); }}>
                    {visibles.map((c) => (
                      <td key={c.key} className={c.key === primera ? CELDA_NOMBRE : undefined} data-col={c.key}>{celdas[c.key](row, d)}</td>
                    ))}
                    <td className={CELDA_ACCIONES}><Acciones row={row} {...props} ocupado={ocupados.has(row.id)} /></td>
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
            const horario = row.modalidad === "horas" ? horarioPermiso(row) : "";
            return (
              <li key={row.id} data-permiso-movil={row.id} className="flex flex-col gap-1.5 border-t border-gray-100 px-4 py-3 text-[13px] text-slate-700 first:border-t-0"
                onClick={(e) => { if (!esControl(e)) ver(row); }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={rutaDetallePermiso(row.id)} className="font-semibold text-slate-800 no-underline">{String(row.empleado_nombre ?? "").trim()}</Link>
                    {unidad ? <div className={`text-xs ${SECUNDARIO}`}>{unidad}</div> : null}
                  </div>
                  <span className={etiqueta(tonoEstado(row.estado))}>{row.estado || "—"}</span>
                </div>
                <div className="flex min-w-0 items-center gap-2">
                  <IconoTipo permiso={row} className="h-4 w-4" />
                  <span className="font-medium">{nombreTipo(row)}</span>
                </div>
                {horario ? <div className={`pl-6 text-xs ${SECUNDARIO}`}>{horario}</div> : null}
                {row.motivo_permiso ? <div className={`pl-6 text-xs ${SECUNDARIO}`}>{row.motivo_permiso}</div> : null}
                <div className="tabular-nums text-slate-500">
                  {row.fecha_inicio ? formatDateDMY(row.fecha_inicio) : "—"}{row.fecha_fin && row.fecha_fin !== row.fecha_inicio ? ` al ${formatDateDMY(row.fecha_fin)}` : ""}
                  {" · "}{diasHabiles} {diasHabiles === 1 ? "día hábil" : "días hábiles"} de {diasTotales}
                </div>
                <Acciones row={row} {...props} ocupado={ocupados.has(row.id)} />
              </li>
            );
          })}
        </ul>
      </>
    );
  }

  return (
    <section className={TARJETA_TABLA} aria-label="Permisos" data-tabla-permisos>
      {barra}
      {cuerpo}
    </section>
  );
}
