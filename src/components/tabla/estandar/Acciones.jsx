"use client";

// Sistema de acciones de ADAMIA (homologado 01/12/2026). Una sola regla para tablas y fichas:
//  - botón de ícono 32×32, radio 8 px, ícono 16 px; nombre en tooltip (title) y aria-label;
//  - azul para todo, rojo solo para lo que borra/da de baja/rechaza, verde solo para aprobar/reactivar;
//  - orden fijo (ORDEN) y máximo `max` visibles; el resto va al menú «⋯». «Eliminar» siempre al final.
import Link from "next/link";
import {
  Check, Download, Ellipsis, Eye, History, KeyRound, Copy, Pencil, Printer, Send, Share2, Upload, UserPlus, Trash2, UserCheck, UserX, X,
} from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const ACCIONES = {
  ver: { Icono: Eye, texto: "Ver", tono: "azul" },
  editar: { Icono: Pencil, texto: "Editar", tono: "azul" },
  descargar: { Icono: Download, texto: "Descargar", tono: "azul" },
  historial: { Icono: History, texto: "Historial", tono: "azul" },
  compartir: { Icono: Share2, texto: "Compartir", tono: "azul" },
  contrasena: { Icono: KeyRound, texto: "Cambiar contraseña", tono: "azul" },
  aprobar: { Icono: Check, texto: "Aprobar", tono: "verde" },
  rechazar: { Icono: X, texto: "Rechazar", tono: "rojo" },
  reactivar: { Icono: UserCheck, texto: "Reactivar", tono: "verde" },
  baja: { Icono: UserX, texto: "Dar de baja", tono: "rojo" },
  eliminar: { Icono: Trash2, texto: "Eliminar", tono: "rojo" },
  imprimir: { Icono: Printer, texto: "Imprimir", tono: "azul" },
  duplicar: { Icono: Copy, texto: "Duplicar", tono: "azul" },
  asignar: { Icono: UserPlus, texto: "Asignar", tono: "azul" },
  enviar: { Icono: Send, texto: "Enviar", tono: "azul" },
  subir: { Icono: Upload, texto: "Subir", tono: "azul" },
  mas: { Icono: Ellipsis, texto: "Más acciones", tono: "azul" },
};
const ORDEN = ["aprobar", "rechazar", "ver", "editar", "duplicar", "asignar", "enviar", "subir", "descargar", "historial", "compartir", "contrasena", "reactivar", "baja", "eliminar"];
const posicion = (a) => { const i = ORDEN.indexOf(a.accion); return i < 0 ? ORDEN.length - 2 : i; };

export const TONO_ICONO = {
  azul: "text-[#2563eb] hover:bg-blue-50 hover:text-[#1d4ed8]",
  rojo: "text-red-500 hover:bg-red-50 hover:text-red-600",
  verde: "text-green-600 hover:bg-green-50 hover:text-green-700",
};
export const BOTON_ICONO = "inline-grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] disabled:pointer-events-none disabled:opacity-40 [&_svg]:h-4 [&_svg]:w-4";

function datos(a) {
  const base = ACCIONES[a.accion] || {};
  return { Icono: a.Icono || base.Icono || Ellipsis, texto: a.etiqueta || base.texto || a.accion, tono: a.tono || base.tono || "azul" };
}

// Botón de ícono de una sola acción.
export function BotonAccion({ accion, etiqueta, Icono, tono, onClick, href, disabled, className = "", ...resto }) {
  const d = datos({ accion, etiqueta, Icono, tono });
  const clases = `${BOTON_ICONO} ${TONO_ICONO[d.tono]} ${className}`;
  const parar = (e) => { e.stopPropagation(); onClick?.(e); };
  if (href && !disabled) {
    return <Link href={href} title={d.texto} aria-label={d.texto} className={clases} onClick={(e) => e.stopPropagation()} {...resto}><d.Icono strokeWidth={1.9} /></Link>;
  }
  return (
    <button type="button" title={d.texto} aria-label={d.texto} onClick={parar} disabled={disabled} className={clases} {...resto}>
      <d.Icono strokeWidth={1.9} />
    </button>
  );
}

// Acciones de una fila: [{ accion, onClick?, href?, etiqueta?, Icono?, tono?, disabled?, oculto? }].
// Muestra hasta `max` en orden fijo; si hay más, las sobrantes (menos «eliminar», que queda visible al final) van a «⋯».
export function AccionesFila({ acciones = [], max = 4, className = "" }) {
  const lista = acciones.filter((a) => a && !a.oculto).sort((a, b) => posicion(a) - posicion(b));
  let visibles = lista;
  let menu = [];
  if (lista.length > max) {
    const eliminar = lista.filter((a) => a.accion === "eliminar");
    const resto = lista.filter((a) => a.accion !== "eliminar");
    const caben = max - 1 - eliminar.length;
    visibles = [...resto.slice(0, Math.max(0, caben)), ...eliminar];
    menu = resto.slice(Math.max(0, caben));
  }
  const sinMenu = visibles.filter((a) => a.accion !== "eliminar");
  const finales = visibles.filter((a) => a.accion === "eliminar");
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} onClick={(e) => e.stopPropagation()}>
      {sinMenu.map((a, i) => <BotonAccion key={`${a.accion}-${i}`} {...a} />)}
      {menu.length ? <MenuAcciones acciones={menu} /> : null}
      {finales.map((a, i) => <BotonAccion key={`f-${i}`} {...a} />)}
    </span>
  );
}

// Menú «⋯» con acciones (mismos íconos y colores, con texto).
export function MenuAcciones({ acciones = [], etiqueta = "Más acciones", boton = null, align = "end" }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        {boton || <button type="button" title={etiqueta} aria-label={etiqueta} className={`${BOTON_ICONO} ${TONO_ICONO.azul}`} onClick={(e) => e.stopPropagation()}><Ellipsis strokeWidth={1.9} /></button>}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-56 rounded-xl p-1">
        {acciones.filter((a) => a && !a.oculto).map((a, i) => {
          const d = datos(a);
          const color = d.tono === "rojo" ? "text-red-600 focus:text-red-600" : d.tono === "verde" ? "text-green-700 focus:text-green-700" : "text-slate-700";
          const icono = d.tono === "rojo" ? "text-red-500" : d.tono === "verde" ? "text-green-600" : "text-[#2563eb]";
          const contenido = <><d.Icono className={`h-4 w-4 ${icono}`} strokeWidth={1.9} />{d.texto}</>;
          return a.href
            ? <DropdownMenuItem key={i} asChild disabled={a.disabled} className={`gap-2.5 rounded-lg px-3 py-2 text-[13px] ${color}`}><Link href={a.href}>{contenido}</Link></DropdownMenuItem>
            : <DropdownMenuItem key={i} disabled={a.disabled} onSelect={() => a.onClick?.()} className={`gap-2.5 rounded-lg px-3 py-2 text-[13px] ${color}`}>{contenido}</DropdownMenuItem>;
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Botón con texto para encabezados de página o ficha: 36 px, 13 px, mismo ícono y color que en la tabla.
export const BOTON_TEXTO = "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] disabled:pointer-events-none disabled:opacity-50 [&_svg]:h-4 [&_svg]:w-4";
export const VARIANTE_TEXTO = {
  primario: "bg-[#2563eb] text-white hover:bg-[#1d4ed8]",
  secundario: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  peligro: "border border-slate-200 bg-white text-red-600 hover:bg-red-50",
};
export function BotonTexto({ accion, etiqueta, Icono, variante, onClick, href, disabled, className = "", children, ...resto }) {
  const d = datos({ accion, etiqueta, Icono });
  // Sin ícono si se pasa Icono={false} o la acción no está en el catálogo y no trae ícono propio.
  if (Icono === false || (!Icono && !ACCIONES[accion])) d.Icono = null;
  const v = variante || (d.tono === "rojo" ? "peligro" : "secundario");
  const clases = `${BOTON_TEXTO} ${VARIANTE_TEXTO[v]} ${className}`;
  const cuerpo = <>{d.Icono ? <d.Icono strokeWidth={1.9} /> : null}{children || d.texto}</>;
  if (href && !disabled) return <Link href={href} className={clases} {...resto}>{cuerpo}</Link>;
  return <button type="button" onClick={onClick} disabled={disabled} className={clases} {...resto}>{cuerpo}</button>;
}
