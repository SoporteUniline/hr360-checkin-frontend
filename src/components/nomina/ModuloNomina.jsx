"use client";

// Marco común del módulo Nómina: mismo encabezado, pestañas Nóminas / Bonos y descuentos / Préstamos, selector de
// empresa y botón principal; misma tabla con renglones que llevan al detalle y mismo estado vacío.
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

export const PESTANAS = [
  // (29/11/2026) Dashboard de nómina: la pantalla de entrada del módulo (docs/nomina/dashboard.md). La lista de nóminas
  // pasó a /panel/nomina/nominas.
  { href: "/panel/nomina", texto: "Resumen", exacta: true, subtitulo: "Cuánto cuesta la nómina, a dónde se va el dinero y qué revisar antes de autorizar." },
  { href: "/panel/nomina/nominas", texto: "Nóminas", subtitulo: "Calcula, revisa y autoriza el pago de tu equipo. Recibos sin timbrar." },
  { href: "/panel/nomina/bonos", texto: "Bonos y descuentos", subtitulo: "Catálogo de bonos y descuentos y a quién se le aplican." },
  { href: "/panel/nomina/prestamos", texto: "Préstamos", subtitulo: "Sin intereses. Se descuentan en la nómina cuando la persona firma su acuerdo." },
  // (27/11/2026) Nómina formal: el interruptor, datos fiscales de la empresa y de cada persona, y lo que falta.
  { href: "/panel/nomina/configuracion", texto: "Configuración", subtitulo: "Nómina formal (ISR e IMSS), datos fiscales y lo que falta para calcularla." },
  // (28/11/2026) Timbrado CFDI de nómina: sello digital, datos para timbrar y timbres del mes.
  { href: "/panel/nomina/timbrado", texto: "Timbrado", subtitulo: "Sello digital (CSD), datos para timbrar los recibos ante el SAT, logo del recibo y timbres del mes." },
  // (29/11/2026) Venta de timbres: saldo, compra con Stripe e historial (página propia, estilo ADAMIA).
  { href: "/panel/nomina/timbres", texto: "Mis timbres", subtitulo: "Saldo, compra e historial de tus timbres de nómina." },
];

export function ModuloNomina({ acciones, descripcion, children }) {
  const pathname = usePathname();
  const actual = [...PESTANAS].reverse().find((p) => pathname === p.href || (!p.exacta && pathname.startsWith(`${p.href}/`))) ?? PESTANAS[0];
  return (
    <div className="space-y-5" data-estilo="adamia" data-modulo-nomina>
      <EncabezadoPagina titulo="Nómina" descripcion={descripcion ?? actual.subtitulo} acciones={acciones ? <div className="flex flex-wrap items-center justify-end gap-2">{acciones}</div> : null} />
      {/* Pestañas del módulo con subrayado (mismo trazo que PestanasFicha): son enlaces, cada sección es su página. */}
      <nav aria-label="Secciones de nómina" className="-mt-1 flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none]">
        {PESTANAS.map((p) => {
          const activa = p === actual;
          return (
            <Link key={p.href} href={p.href} aria-current={activa ? "page" : undefined}
              className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[14px] transition-colors ${activa ? "border-[#2563eb] font-semibold text-[#2563eb]" : "border-transparent text-slate-500 hover:text-slate-900"}`}>
              {p.texto}
            </Link>
          );
        })}
      </nav>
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
