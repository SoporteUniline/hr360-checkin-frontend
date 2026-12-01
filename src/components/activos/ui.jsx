"use client";
// Piezas del módulo «Activos y uniformes». (01/12/2026) Homologadas con el estándar ADAMIA (docs/homologacion.md):
//  - Heading: EncabezadoPagina con las acciones a la derecha.
//  - Panel sin título: TARJETA_TABLA (contenedor de una lista). Panel con título: sección plana (título 15 px negrita),
//    sin tarjeta; las tablas de adentro llevan un marco fino.
//  - Table: TH / FILA de las listas (12.5 px / 13 px). ListaTabla: TARJETA_TABLA + BarraTabla arriba (Exportar,
//    10/50/100 y «1–10 de N») en lugar de la paginación de abajo.
//  - Field / Select / Textarea: etiqueta 13 px slate-500 y campos de 36 px (docs/estandar-editar.md).
//  - Badge: etiqueta() de las tablas. Stats: fila compacta de cifras (FranjaDatos), sin tarjetas grandes.
import Link from "next/link";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import { CONTROL, TEXTO_LARGO } from "@/components/formulario/estandar";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { FranjaDatos } from "@/components/ficha/estandar/Ficha";
import {
  TARJETA_TABLA,
  DESPLAZA_TABLA,
  FILA_ENCABEZADO,
  TH,
  TH_ACCIONES,
  BUSCADOR,
  BUSCADOR_ICONO,
  BUSCADOR_CAMPO,
  etiqueta,
} from "@/components/tabla/estandar/estilos";
import { cn } from "@/lib/utils";
import { useActivos } from "./ActivosProvider";
import { resourceHref } from "@/lib/activos/module.mjs";
export function ResourceLink({ to = "", moduleType, children, ...props }) {
  const ctx = useActivos();
  return (
    <Link
      href={resourceHref(
        moduleType || ctx?.resourceType,
        to,
        ctx?.company.id || "",
        ctx?.self
      )}
      {...props}
    >
      {children}
    </Link>
  );
}
// La misma ruta que ResourceLink, como texto (para BotonTexto / AccionesFila, que reciben `href`).
export function useEnlace() {
  const ctx = useActivos();
  return (to = "", moduleType) =>
    resourceHref(
      moduleType || ctx?.resourceType,
      to,
      ctx?.company.id || "",
      ctx?.self
    );
}
export function Heading({ title, subtitle, children }) {
  return (
    <div className="mb-5">
      <EncabezadoPagina
        titulo={title}
        descripcion={subtitle}
        acciones={
          children ? (
            <div className="flex flex-wrap items-center gap-2">{children}</div>
          ) : null
        }
      />
    </div>
  );
}
const TONO_BADGE = {
  blue: "info",
  green: "exito",
  amber: "aviso",
  gray: "neutro",
  red: "error",
};
export function Badge({ children, tone = "blue" }) {
  return <span className={etiqueta(TONO_BADGE[tone])}>{children}</span>;
}
// Cuerpo de una sección plana: sin el relleno de tarjeta que traían los hijos (p-5 / p-4) y con marco fino en las tablas.
const CUERPO_SECCION = [
  "mt-3 [&>*+*]:mt-4",
  "[&>.p-5]:p-0 [&>.p-4]:px-0 [&>.p-4]:pb-0",
  "[&>div:has(>table)]:overflow-hidden [&>div:has(>table)]:rounded-xl [&>div:has(>table)]:border [&>div:has(>table)]:border-slate-200",
].join(" ");
export function Panel({ title, actions, children }) {
  if (!title && !actions)
    return <section className={TARJETA_TABLA}>{children}</section>;
  return (
    <section data-seccion-plana className="min-w-0">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold text-slate-900">{title}</h2>
        {actions}
      </header>
      <div className={CUERPO_SECCION}>{children}</div>
    </section>
  );
}
// Campos de 36 px con letra de 13 px (16 en celular) para los <Input> de shadcn que van dentro.
const CAMPOS_DENTRO = [
  "[&_input:not([type=checkbox]):not([type=radio]):not([type=file])]:h-9",
  "[&_input:not([type=checkbox]):not([type=radio]):not([type=file])]:rounded-xl",
  "[&_input:not([type=checkbox]):not([type=radio]):not([type=file])]:border-slate-200",
  "[&_input:not([type=checkbox]):not([type=radio]):not([type=file])]:shadow-none",
  "[&_input:not([type=checkbox]):not([type=radio]):not([type=file])]:text-[16px]",
  "[&_input:not([type=checkbox]):not([type=radio]):not([type=file])]:text-slate-800",
  "md:[&_input:not([type=checkbox]):not([type=radio]):not([type=file])]:text-[13px]",
].join(" ");
export function Field({ label, children, hint }) {
  return (
    <label
      className={`grid content-start gap-1.5 text-[13px] font-normal text-slate-500 ${CAMPOS_DENTRO}`}
    >
      {label}
      {children}
      {hint && (
        <span data-chico className="text-[12.5px] text-slate-500">
          {hint}
        </span>
      )}
    </label>
  );
}
export function Select({ children, className = "", ...props }) {
  return (
    <select {...props} className={cn(CONTROL, className)}>
      {children}
    </select>
  );
}
export function Textarea(props) {
  return <textarea {...props} className={`${CONTROL} ${TEXTO_LARGO}`} />;
}
export function Empty({ children = "No hay registros para mostrar." }) {
  return (
    <div className="px-4 py-10 text-center text-[13px] text-slate-500">
      {children}
    </div>
  );
}
// Fila compacta de cifras (tableros): [[etiqueta, valor, dato?]].
export function Stats({ items }) {
  return (
    <div className="mb-5" data-cifras>
      <FranjaDatos
        datos={items.map(([label, value, dato]) => ({
          etiqueta: label,
          valor: value,
          destacado: true,
          dato,
        }))}
      />
    </div>
  );
}
// Filas de una tabla con las medidas de las listas; con `acciones` la última columna queda fija a la derecha.
const CUERPO_TABLA = [
  "[&>tr]:border-b [&>tr]:border-gray-100 [&>tr:last-child]:border-0 [&>tr:hover]:bg-gray-50",
  "[&>tr]:text-[13px] [&>tr]:tabular-nums [&>tr]:text-slate-700",
  "[&>tr>td]:whitespace-nowrap [&>tr>td]:px-3 [&>tr>td]:py-2.5 [&>tr>td]:align-middle",
].join(" ");
export function Table({ headers, children, acciones = false }) {
  return (
    <div className={`w-full ${DESPLAZA_TABLA}`}>
      <table className="w-full text-left">
        <thead>
          <tr className={FILA_ENCABEZADO}>
            {headers.map((h, i) => (
              <th
                key={h || i}
                className={
                  acciones && i === headers.length - 1 ? TH_ACCIONES : TH
                }
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={CUERPO_TABLA}>{children}</tbody>
      </table>
    </div>
  );
}
// Lista estándar: TARJETA_TABLA con BarraTabla arriba (Exportar a la izquierda; 10/50/100 y «1–10 de N» a la derecha).
export function ListaTabla({
  headers,
  rows,
  render,
  exportar = null,
  acciones = true,
  vacio,
}) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const paginas = Math.max(1, Math.ceil(rows.length / limit));
  const actual = Math.min(page, paginas);
  return (
    <section className={TARJETA_TABLA} data-lista-activos>
      <BarraTabla
        page={actual}
        limit={limit}
        total={rows.length}
        onPageChange={setPage}
        onLimitChange={setLimit}
        izquierda={
          exportar ? (
            <BotonTexto accion="descargar" onClick={exportar}>
              Exportar
            </BotonTexto>
          ) : null
        }
      />
      <Table headers={headers} acciones={acciones}>
        {rows.length ? (
          rows.slice((actual - 1) * limit, actual * limit).map(render)
        ) : (
          <tr>
            <td colSpan={headers.length}>
              <Empty>{vacio}</Empty>
            </td>
          </tr>
        )}
      </Table>
    </section>
  );
}
export function SearchBox({ value, onChange, placeholder = "Buscar…" }) {
  return (
    <div className={BUSCADOR}>
      <Search className={BUSCADOR_ICONO} />
      <Input
        className={`${BUSCADOR_CAMPO} h-9 bg-white md:text-[13px]`}
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
// Select nativo de la fila de filtros (ancho según su contenido, como SELECT_FILTRO).
export const SELECT_FILTRO_ACTIVOS = "w-auto min-w-[170px] font-semibold text-gray-700";
export function matches(query, ...values) {
  const normalize = (s) =>
    String(s || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase();
  return normalize(values.join(" ")).includes(normalize(query));
}
// Paginación local de filas dentro de una <Table> (se conserva por compatibilidad; las listas usan ListaTabla).
export function PagedRows({ rows, render, columns }) {
  const [page, setPage] = useState(0);
  const count = Math.ceil(rows.length / 10);
  const actual = Math.min(page, Math.max(0, count - 1));
  return (
    <>
      {rows.length ? (
        rows.slice(actual * 10, actual * 10 + 10).map(render)
      ) : (
        <tr>
          <td colSpan={columns}>
            <Empty />
          </td>
        </tr>
      )}
      {count > 1 && (
        <tr>
          <td colSpan={columns}>
            <div className="flex items-center justify-end gap-3 text-[13px]">
              <BotonTexto
                variante="secundario"
                disabled={!actual}
                onClick={() => setPage(actual - 1)}
              >
                Anterior
              </BotonTexto>
              {actual + 1} / {count}
              <BotonTexto
                variante="secundario"
                disabled={actual === count - 1}
                onClick={() => setPage(actual + 1)}
              >
                Siguiente
              </BotonTexto>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
export const money = (value) =>
  Number(value || 0).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
  });
export function dateLabel(value) {
  if (!value) return "Sin fecha";
  return new Date(value + "T12:00:00").toLocaleDateString("es-MX");
}
export function downloadCsv(name, rows) {
  const cell = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^[=+@-]/, "'$&")
      .replace(/"/g, '""') +
    '"';
  const blob = new Blob(
    ["﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n")],
    { type: "text/csv;charset=utf-8" }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
