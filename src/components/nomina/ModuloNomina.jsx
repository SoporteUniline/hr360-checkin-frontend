"use client";

// Marco común del módulo Nómina: mismo encabezado (título y subtítulo de la sección), selector de empresa y botón
// principal; misma tabla con renglones que llevan al detalle y mismo estado vacío.
// (01/12/2026, homologación: docs/homologacion.md y docs/estandar-listas.md) El encabezado es el EncabezadoPagina de
// @/components/formulario y la tabla común es la del estándar de listas: TARJETA_TABLA con la BarraTabla arriba
// (registros por página y «1–10 de N»), TH/FILA/CELDA_NOMBRE, una línea por registro y la columna de acciones fija a
// la derecha (AccionesFila). Así la siguen todas las pantallas que la usan.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { EncabezadoPagina } from "@/components/formulario";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_CLIC, FILA_ENCABEZADO, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE,
} from "@/components/tabla/estandar/estilos";
import { mensajeError } from "./comun";
import { SECCIONES_NOMINA, seccionNomina } from "@/lib/nomina/secciones.mjs";

// (01/12/2026, pedido del dueño: «no quiero tabs cuando tienen vista») Sin barra de pestañas: cada sección es su página
// y se llega desde el menú lateral (grupo NÓMINA). El encabezado muestra el título y el subtítulo de la sección actual.
export const PESTANAS = SECCIONES_NOMINA;

export function ModuloNomina({ acciones, descripcion, children }) {
  const actual = seccionNomina(usePathname());
  return (
    <div className="space-y-5" data-estilo="adamia" data-modulo-nomina data-seccion-nomina={actual.clave}>
      <EncabezadoPagina titulo={actual.titulo} descripcion={descripcion ?? actual.subtitulo} acciones={acciones ? <div className="flex flex-wrap items-center justify-end gap-2">{acciones}</div> : null} />
      {children}
    </div>
  );
}

// Encabezado de un detalle: regreso a su sección + título. (Se conserva por compatibilidad; los detalles del módulo usan
// EncabezadoFicha de @/components/ficha/estandar/Ficha.)
export function EncabezadoDetalle({ regreso, textoRegreso, titulo, subtitulo, acciones }) {
  return (
    <>
      <Link href={regreso} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563eb] hover:underline"><ArrowLeft className="size-4" /> {textoRegreso}</Link>
      <EncabezadoPagina titulo={titulo} descripcion={subtitulo} acciones={acciones} />
    </>
  );
}

export function Cargando({ texto = "Cargando…" }) {
  return <p role="status" className="text-[13px] text-slate-500">{texto}</p>;
}

export function ErrorCarga({ error, texto }) {
  return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">{mensajeError(error, texto)}</p>;
}

export function Vacio({ titulo, texto, children }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <p className="text-[15px] font-bold text-slate-900">{titulo}</p>
      {texto ? <p className="mx-auto mt-1 max-w-md text-[13px] text-slate-500">{texto}</p> : null}
      {children ? <div className="mt-4 flex justify-center">{children}</div> : null}
    </div>
  );
}

// Paginación en el navegador para la BarraTabla (10/50/100). Vuelve a la página 1 si cambia la cantidad de registros.
export function usePaginacion(items = [], inicial = 10) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(inicial);
  const total = items.length;
  useEffect(() => { setPage(1); }, [total]);
  const visibles = useMemo(() => items.slice((page - 1) * limit, page * limit), [items, page, limit]);
  return { page, limit, total, visibles, onPageChange: setPage, onLimitChange: setLimit };
}

// Tabla común del estándar de listas. columnas: [{ titulo, clase?, fija? }]; la primera queda fija a la izquierda
// (nombre) salvo fija: false. barra: la BarraTabla. acciones: agrega la columna fija de acciones a la derecha (cada
// renglón pone su <CeldaAcciones>). vacio: texto en lugar de la tabla. El contenido son <FilaEnlace> o <tr className={FILA}>.
export function Tabla({ columnas, minimo = 760, barra = null, acciones = false, etiqueta, vacio = null, children, ...resto }) {
  return (
    <section className={TARJETA_TABLA} aria-label={etiqueta} {...resto}>
      {barra}
      {vacio ? <p className={SIN_DATOS}>{vacio}</p> : (
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse" style={{ minWidth: minimo }}>
            <thead>
              <tr className={FILA_ENCABEZADO}>
                {columnas.map((c, i) => <th key={c.titulo || i} scope="col" className={`${i === 0 && c.fija !== false ? TH_NOMBRE : TH} ${c.clase ?? ""}`}>{c.titulo}</th>)}
                {acciones ? <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th> : null}
              </tr>
            </thead>
            <tbody>{children}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

// Renglón que lleva a su detalle: clic (o Enter) en cualquier parte; los botones y enlaces de adentro conservan su acción.
// La primera celda lleva un enlace real (Ctrl/⌘+clic abre otra pestaña y el lector de pantalla lo anuncia).
export function FilaEnlace({ href, etiqueta, children, ...resto }) {
  const router = useRouter();
  const ir = (e) => {
    if (e.target.closest("a,button,input,select,textarea,label,[data-no-row-click]")) return;
    if (e.metaKey || e.ctrlKey) { window.open(href, "_blank", "noopener"); return; }
    router.push(href);
  };
  return (
    <tr className={FILA_CLIC} onClick={ir}
      onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) router.push(href); }} tabIndex={0} aria-label={etiqueta} {...resto}>
      {children}
    </tr>
  );
}

// Celdas: el padding y los 13 px los pone FILA; `celda` queda vacío para no romper a quien lo usa.
export const celda = "";
export const FILA_NOMINA = FILA;
export function CeldaEnlace({ href, children, secundario }) {
  return (
    <td className={CELDA_NOMBRE}>
      <Link href={href} className="text-slate-800 hover:text-[#2563eb] hover:underline">{children}</Link>
      {secundario ? <span className={`ml-1.5 font-normal ${SECUNDARIO}`}>{secundario}</span> : null}
    </td>
  );
}
export function CeldaNombre({ children, ...resto }) {
  return <td className={CELDA_NOMBRE} {...resto}>{children}</td>;
}
export function CeldaAcciones({ acciones, max = 4 }) {
  return <td className={CELDA_ACCIONES}><AccionesFila acciones={acciones} max={max} /></td>;
}
