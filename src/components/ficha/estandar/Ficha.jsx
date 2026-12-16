"use client";

// Estándar de ficha (detalle de un registro) de ADAMIA, 01/12/2026. Maqueta aprobada: «Empleados homologado».
//  Encabezado compacto → FranjaDatos (datos clave con etiqueta) → AvisoFicha (lo urgente) → PestanasFicha → SeccionFicha.
//  Etiqueta y valor del MISMO tamaño (13 px). (01/12/2026, aprobado por el dueño: «todo el texto negro») Etiqueta en
//  negritas slate-900 y valor slate-900; subtítulos slate-700; «Sin capturar» en cursiva slate-500. Sin tarjetas dentro de tarjetas.
import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2, Pencil } from "lucide-react";
import { MenuAcciones } from "@/components/tabla/estandar/Acciones";
import { etiqueta as clasesEtiqueta } from "@/components/tabla/estandar/estilos";

export const ETIQUETA_CAMPO = "text-[13px] font-semibold text-slate-900";
export const VALOR_CAMPO = "mt-0.5 text-[13px] text-slate-900";
export const VACIO_CAMPO = "mt-0.5 text-[13px] italic text-slate-500";

// Encabezado: migas + avatar + nombre + estado + subtítulo; a la derecha `acciones` (BotonTexto…) y `menu` («⋯»).
export function EncabezadoFicha({ volver, migas, titulo, subtitulo, iniciales, foto, estado, acciones = null, menu = [], children = null, ...resto }) {
  return (
    <header className="space-y-4" {...resto}>
      {volver ? (
        <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-slate-500" aria-label="Ruta">
          <Link href={volver.href} className="inline-flex items-center gap-1.5 font-semibold text-[#2563eb] hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />{volver.texto}
          </Link>
          {(migas ?? titulo) ? <span className="truncate">/ {migas ?? titulo}</span> : null}
        </nav>
      ) : null}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          {foto ? <img src={foto} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover sm:h-14 sm:w-14" />
            : iniciales ? <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-blue-50 text-[15px] font-bold text-[#2563eb] sm:h-14 sm:w-14 sm:text-[18px]">{iniciales}</span> : null}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="font-titulo text-[22px] font-bold leading-tight tracking-tight text-[#0b1437] sm:text-[28px]">{titulo}</h1>
              {estado ? <span className={clasesEtiqueta(estado.tono)} data-estado={estado.dato ?? estado.texto}>{estado.texto}</span> : null}
            </div>
            {subtitulo ? <p className="mt-1 text-[13px] text-slate-700">{subtitulo}</p> : null}
          </div>
        </div>
        {(acciones || menu.length) ? (
          <div className="flex flex-wrap items-center gap-2">
            {acciones}
            {menu.length ? (
              <MenuAcciones acciones={menu} boton={
                <button type="button" aria-label="Más acciones" title="Más acciones"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 md:h-9 md:w-9 bg-white text-slate-600 hover:bg-slate-50 [&_svg]:h-4 [&_svg]:w-4">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>
                </button>} />
            ) : null}
          </div>
        ) : null}
      </div>
      {children}
    </header>
  );
}

// Franja de datos clave: [{ etiqueta, valor, href?, onClick?, destacado? }]. Una línea en escritorio, 2 columnas en celular.
// (16/12/2026) ajustar: true deja que un valor largo (p. ej. un rango de fechas) baje de línea en celular en vez de cortarse.
export function FranjaDatos({ datos = [], ...resto }) {
  const items = datos.filter(Boolean);
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:flex lg:divide-x lg:divide-slate-100" {...resto}>
      {items.map((d, i) => {
        const cuerpo = (
          <>
            <dt className={ETIQUETA_CAMPO}>{d.etiqueta}</dt>
            <dd className={`${VALOR_CAMPO} ${d.ajustar ? "break-words" : "truncate"} ${d.destacado ? "font-semibold tabular-nums" : ""}`}>{d.valor ?? <span className="italic text-slate-500">—</span>}</dd>
          </>
        );
        const borde = `border-slate-100 ${i % 2 === 0 ? "border-r" : ""} ${i < items.length - 2 ? "border-b" : ""} lg:border-0`;
        const clases = `min-w-0 flex-auto px-4 py-3 ${borde}`;
        const extra = d.dato ? { "data-dato": d.dato } : {};
        if (d.href) return <Link key={i} href={d.href} className={`${clases} hover:bg-slate-50`} {...extra}>{cuerpo}</Link>;
        if (d.onClick) return <button key={i} type="button" onClick={d.onClick} className={`${clases} text-left hover:bg-slate-50`} {...extra}>{cuerpo}</button>;
        return <div key={i} className={clases} {...extra}>{cuerpo}</div>;
      })}
    </dl>
  );
}

// Aviso de lo urgente con una acción para resolverlo.
// (16/12/2026) tono «exito»: el aviso estándar de algo que salió bien («Checklist guardado», «Aprobado con 87.5 %»).
export function AvisoFicha({ children, accion = null, tono = "aviso" }) {
  const t = tono === "error" ? "border-red-200 bg-red-50 text-red-900" : tono === "exito" ? "border-green-200 bg-green-50 text-green-900" : "border-amber-200 bg-amber-50 text-amber-900";
  const ic = tono === "error" ? "text-red-600" : tono === "exito" ? "text-green-600" : "text-amber-600";
  const Icono = tono === "exito" ? CheckCircle2 : AlertTriangle;
  return (
    <div role="status" className={`flex items-start gap-2.5 rounded-xl border px-4 py-2.5 text-[13px] ${t}`} data-aviso-ficha={tono}>
      <Icono className={`mt-0.5 h-4 w-4 shrink-0 ${ic}`} aria-hidden="true" />
      <span className="min-w-0">
        {children}
        {accion ? (accion.href
          ? <> · <Link href={accion.href} className="font-semibold text-[#2563eb] hover:underline">{accion.texto}</Link></>
          : <> · <button type="button" onClick={accion.onClick} className="font-semibold text-[#2563eb] hover:underline">{accion.texto}</button></>) : null}
      </span>
    </div>
  );
}

// Pestañas con subrayado: [{ id, texto, aviso?, n? }]. Se desplazan de lado en celular.
export function PestanasFicha({ pestanas = [], valor, onElegir, etiqueta = "Secciones" }) {
  return (
    <div role="tablist" aria-label={etiqueta} className="flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none]">
      {pestanas.map((p) => {
        const activa = p.id === valor;
        return (
          <button key={p.id} type="button" role="tab" aria-selected={activa} data-pestana={p.id} onClick={() => onElegir?.(p.id)}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[14px] transition-colors ${activa ? "border-[#2563eb] font-semibold text-[#2563eb]" : "border-transparent text-slate-500 hover:text-slate-900"}`}>
            {p.texto}
            {p.aviso ? <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-500 align-middle" aria-label="con pendientes" /> : null}
            {Number(p.n) > 0 ? <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 text-[11.5px] font-bold text-slate-600">{p.n}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

// Sección plana: título 15 px + «✎ Editar» junto al título + acciones a la derecha. Separador arriba si no es la primera.
export function SeccionFicha({ titulo, subtitulo = null, onEditar, hrefEditar, textoEditar = "Editar", acciones = null, children, primera = false, className = "", ...resto }) {
  const editar = hrefEditar
    ? <Link href={hrefEditar} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-[#2563eb] hover:bg-blue-50"><Pencil className="h-3.5 w-3.5" />{textoEditar}</Link>
    : onEditar ? <button type="button" onClick={onEditar} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-[#2563eb] hover:bg-blue-50"><Pencil className="h-3.5 w-3.5" />{textoEditar}</button> : null;
  return (
    <section className={`${primera ? "" : "border-t border-slate-100 pt-5"} ${className}`} {...resto}>
      {(titulo || editar || acciones) ? (
        <div className="flex flex-wrap items-center gap-2">
          {titulo ? <h2 className="text-[15px] font-bold text-slate-900">{titulo}</h2> : null}
          {editar}
          {acciones ? <div className="ml-auto flex items-center gap-2">{acciones}</div> : null}
        </div>
      ) : null}
      {subtitulo ? <p className="mt-1 text-[13px] text-slate-700">{subtitulo}</p> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

// Rejilla de campos (3 columnas en escritorio, 2 en celular) y un campo etiqueta/valor.
export function Campos({ columnas = 3, children }) {
  const c = columnas === 4 ? "lg:grid-cols-4" : columnas === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3";
  return <dl className={`grid grid-cols-2 gap-x-8 gap-y-4 ${c}`}>{children}</dl>;
}
export function Campo({ etiqueta, valor, vacio = "Sin capturar", tono = null, ancho = false, children, ...resto }) {
  const contenido = children ?? valor;
  const hay = contenido !== null && contenido !== undefined && contenido !== "";
  const color = tono === "aviso" ? "font-semibold text-amber-700" : tono === "error" ? "font-semibold text-red-600" : "";
  return (
    <div className={`min-w-0 ${ancho ? "col-span-2 lg:col-span-1" : ""}`} {...resto}>
      <dt className={ETIQUETA_CAMPO}>{etiqueta}</dt>
      <dd className={hay ? `${VALOR_CAMPO} break-words ${color}` : VACIO_CAMPO}>{hay ? contenido : vacio}</dd>
    </div>
  );
}
