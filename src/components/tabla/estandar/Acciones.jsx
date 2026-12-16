"use client";

// Sistema de acciones de ADAMIA (homologado 01/12/2026). Una sola regla para tablas y fichas:
//  - botón de ícono 32×32, radio 8 px, ícono 16 px; nombre en tooltip (title) y aria-label;
//  - azul para todo, rojo solo para lo que borra/da de baja/rechaza, verde solo para aprobar/reactivar;
//  - orden fijo (ORDEN) y máximo `max` visibles; el resto va al menú «⋯». «Eliminar» siempre al final.
// (16/12/2026, decisiones definitivas del dueño; docs/sistema-diseno.md §10) El COLOR SALE DE LA INTENCIÓN, aquí y solo
// aquí: crear y acciones generales en AZUL, ARCHIVAR en azul (es reversible), APROBAR y REACTIVAR/RESTAURAR en VERDE,
// ELIMINAR, DAR DE BAJA y RECHAZAR en ROJO. Nadie pinta un botón verde o rojo por su cuenta (el candado lo detecta):
// en la fila, la acción del catálogo; en el encabezado, <BotonTexto accion="aprobar" variante="exito" /> o <BotonAlta />.
// Táctil (regla 6): bajo md (< 768 px, celular) los botones miden 44 px; desde md, las medidas del estándar (32 y 36).
import Link from "next/link";
import {
  Archive, ArchiveRestore, Check, Download, Plus, Ellipsis, Eye, History, KeyRound, Copy, Pencil, Printer, Send, Share2, Upload, UserPlus, Trash2, UserCheck, UserX, X,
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
  // (16/12/2026) Decisiones definitivas: archivar es reversible → azul; restaurar es reactivar → verde; crear → azul.
  archivar: { Icono: Archive, texto: "Archivar", tono: "azul" },
  restaurar: { Icono: ArchiveRestore, texto: "Restaurar", tono: "verde" },
  crear: { Icono: Plus, texto: "Nuevo", tono: "azul" },
};
/** Intención → tono. Lo usan las pruebas y el candado para saber qué color le toca a cada acción. */
export const TONO_DE_ACCION = Object.fromEntries(Object.entries(ACCIONES).map(([k, v]) => [k, v.tono]));
const ORDEN = ["aprobar", "rechazar", "ver", "editar", "duplicar", "asignar", "enviar", "subir", "descargar", "historial", "compartir", "contrasena", "archivar", "reactivar", "restaurar", "baja", "eliminar"];
const posicion = (a) => { const i = ORDEN.indexOf(a.accion); return i < 0 ? ORDEN.length - 2 : i; };

export const TONO_ICONO = {
  azul: "text-[#2563eb] hover:bg-blue-50 hover:text-[#1d4ed8]",
  rojo: "text-red-500 hover:bg-red-50 hover:text-red-600",
  verde: "text-green-600 hover:bg-green-50 hover:text-green-700",
};
export const BOTON_ICONO = "inline-grid h-11 w-11 shrink-0 md:h-8 md:w-8 place-items-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] disabled:pointer-events-none disabled:opacity-40 [&_svg]:h-4 [&_svg]:w-4";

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
    return <Link href={href} title={d.texto} aria-label={d.texto} data-tono={d.tono} className={clases} onClick={(e) => e.stopPropagation()} {...resto}><d.Icono strokeWidth={1.9} /></Link>;
  }
  return (
    <button type="button" title={d.texto} aria-label={d.texto} data-tono={d.tono} onClick={parar} disabled={disabled} className={clases} {...resto}>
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
        {boton || <button type="button" title={etiqueta} aria-label={etiqueta} data-tono="azul" className={`${BOTON_ICONO} ${TONO_ICONO.azul}`} onClick={(e) => e.stopPropagation()}><Ellipsis strokeWidth={1.9} /></button>}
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

// Botón con texto para encabezados de página o ficha: 36 px, 13 px, mismo ícono y color que en la tabla (44 px en celular).
export const BOTON_TEXTO = "inline-flex h-11 shrink-0 md:h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] disabled:pointer-events-none disabled:opacity-50 [&_svg]:h-4 [&_svg]:w-4";
export const VARIANTE_TEXTO = {
  primario: "bg-[#2563eb] text-white hover:bg-[#1d4ed8]",
  secundario: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  // (16/12/2026, regla 2) Contorno con texto azul: acciones generales reversibles con nombre (Archivar).
  azul: "border border-slate-200 bg-white text-[#2563eb] hover:bg-blue-50",
  peligro: "border border-slate-200 bg-white text-red-600 hover:bg-red-50",
  // (16/12/2026, regla 7) Aprobar, reactivar y restaurar como acción principal del encabezado: verde, relleno.
  exito: "bg-green-600 text-white hover:bg-green-700",
  // Eliminar o rechazar como acción principal (confirmada): rojo, relleno.
  peligroRelleno: "bg-red-600 text-white hover:bg-red-700",
};
// Variante que le toca a una acción si no se dice: rojo → peligro (contorno), lo demás → secundario. Las acciones
// principales se piden explícitas: variante="primario" (azul), "exito" (verde) o "peligroRelleno" (rojo).
export function BotonTexto({ accion, etiqueta, Icono, variante, onClick, href, disabled, className = "", children, ...resto }) {
  const d = datos({ accion, etiqueta, Icono });
  // Sin ícono si se pasa Icono={false} o la acción no está en el catálogo y no trae ícono propio.
  if (Icono === false || (!Icono && !ACCIONES[accion])) d.Icono = null;
  const v = variante || (d.tono === "rojo" ? "peligro" : "secundario");
  const clases = `${BOTON_TEXTO} ${VARIANTE_TEXTO[v]} ${className}`;
  const cuerpo = <>{d.Icono ? <d.Icono strokeWidth={1.9} /> : null}{children || d.texto}</>;
  if (href && !disabled) return <Link href={href} onClick={onClick} className={clases} data-variante-accion={v} {...resto}>{cuerpo}</Link>;
  return <button type="button" onClick={onClick} disabled={disabled} className={clases} data-variante-accion={v} {...resto}>{cuerpo}</button>;
}

// (16/12/2026, regla 5) Botón de ALTA: azul, con «+», para la esquina superior derecha del encabezado
// (EncabezadoPagina `alta` o AltaEncabezado). En celular, `corto` («Nuevo») cabe junto al título.
// Con `corto`, el nombre accesible sigue siendo el completo («Nuevo checklist»), que contiene el texto visible.
export function BotonAlta({ children, corto = null, ...resto }) {
  const nombre = corto && typeof children === "string" ? { "aria-label": children } : {};
  return (
    <BotonTexto accion="crear" variante="primario" data-alta {...nombre} {...resto}>
      {corto ? <><span className="md:hidden">{corto}</span><span className="max-md:hidden">{children}</span></> : children}
    </BotonTexto>
  );
}
