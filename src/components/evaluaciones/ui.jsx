"use client";
// Piezas de Evaluación de desempeño. (01/12/2026, homologación ADAMIA; docs/homologacion.md) Ya no tienen estilo propio
// (evaluaciones.css): usan las piezas del estándar.
//   - Heading → EncabezadoPagina (@/components/formulario).
//   - Panel → sección PLANA (título 15 px negrita, descripción 13 px), como SeccionFicha / SeccionFormulario.
//   - DataTable → tabla estándar (TARJETA_TABLA + BarraTabla arriba + TH / FILA / CELDA_NOMBRE + AccionesFila fija a la
//     derecha); en celular, una tarjeta por registro con «etiqueta: valor».
//   - Field / Input / Select / Textarea → etiqueta 13 px slate-500 y campo de 36 px (CONTROL del estándar de editar).
//   - Badge / Status → etiqueta() de las listas.
//   (01/12/2026, homologación, parte 3; docs/estandar-editar.md) Dentro de un formulario a página completa (asistente de
//   campaña, responder, editor de plantilla, configuración) los campos van «en línea» como el resto de ADAMIA:
//   FormularioEv pone la variante y los tokens del estándar (36 px, 13 px). Fuera de él (filtros de las listas) siguen
//   en caja. variante="caja" en un Input / Select lo deja en caja dentro del formulario (los filtros de una tabla).
//   REJILLA_3: la grilla de 3 columnas (1 en celular) sin renglones a medias; ANCHO_2 / ANCHO_3 para ocupar 2 o 3.
import { useState, useId, cloneElement } from "react";
import { ArrowDown, ArrowUp, FileSpreadsheet, Inbox, Search, AlertTriangle, Info, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import { AYUDA, CONTROL, ETIQUETA as ETIQUETA_CAMPO, SUBTITULO_SECCION, TEXTO_LARGO, TITULO_SECCION, TOKENS_ESTANDAR } from "@/components/formulario/estandar";
import { EstiloCampos, claseControl, useVarianteCampo } from "@/components/formulario/CampoFormulario";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila, BotonAccion, BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_BARRA,
  BUSCADOR,
  BUSCADOR_ICONO,
  CELDA_ACCIONES,
  CELDA_NOMBRE,
  DESPLAZA_TABLA,
  FILA,
  FILA_ENCABEZADO,
  SIN_DATOS,
  TARJETA_TABLA,
  TH,
  TH_ACCIONES,
  TH_NOMBRE,
  etiqueta,
} from "@/components/tabla/estandar/estilos";
import { cn } from "@/lib/utils";
import { useEvaluations } from "./EvaluationContext";
import { scoreText } from "@/lib/evaluaciones/model.mjs";
export { Button };

// Clases de acomodo que antes vivían en evaluaciones.css (ev-stack, ev-grid, ev-actions…).
export const PILA = "flex min-w-0 flex-col gap-4";
export const REJILLA = "grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2";
export const REJILLA_3 = "grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-3";
export const ANCHO_2 = "md:col-span-2";
export const ANCHO_3 = "md:col-span-3";
export const ACCIONES = "flex flex-wrap items-center gap-2";
export const RENGLON = "flex items-center justify-between gap-3 py-2 text-[13px]";
export const OPCION = "flex items-center gap-2.5 py-1.5 text-[13px] text-slate-700 [&_input]:h-4 [&_input]:w-4 [&_input]:accent-[#2563eb]";
export const CHIPS = "flex flex-wrap gap-x-5 gap-y-1";
export const ENLACE = "font-semibold text-[#2563eb] hover:underline disabled:opacity-50";
// Columna principal + columna lateral fija (editor de plantilla, campaña y respuesta).
export const EDITOR = "grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]";
export const LATERAL = `${PILA} lg:sticky lg:top-5`;
// Fila de filtros arriba de una tabla (estándar de listas, sin tarjeta).
export const FILTROS = "flex flex-wrap items-center gap-2.5 print:hidden";
// Campo de filtro (select nativo) del ancho de su contenido.
export const SELECT_FILTRO = "w-auto min-w-[170px] font-semibold text-slate-700";

const TONO = { gray: "neutro", blue: "info", green: "exito", amber: "aviso", red: "error", violet: "violeta" };
export const tono = (t) => TONO[t] || (["neutro", "info", "exito", "aviso", "error", "violeta"].includes(t) ? t : "neutro");

export function ActionLink({ to, children, primary = false, ...props }) {
  const { href } = useEvaluations();
  return (
    <BotonTexto href={href(to)} Icono={false} variante={primary ? "primario" : "secundario"} {...props}>
      {children}
    </BotonTexto>
  );
}
export function Heading({ title, description, actions, back, backText = "Volver" }) {
  const { href } = useEvaluations();
  return (
    <EncabezadoPagina
      titulo={title}
      descripcion={description}
      volver={back !== undefined ? { href: href(back), texto: backText } : null}
      acciones={actions || null}
    />
  );
}
// Sección plana: título 15 px + descripción 13 px y acciones a la derecha. Línea fina arriba si va después de otra.
export function Panel({ title, description, actions, children, className = "", ...resto }) {
  return (
    <section
      data-ev-seccion
      className={`flex min-w-0 flex-col gap-3 border-slate-100 [[data-ev-seccion]+&]:border-t [[data-ev-seccion]+&]:pt-6 print:break-inside-avoid ${className}`}
      {...resto}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          <div className="min-w-0 flex-1">
            <h2 className={TITULO_SECCION}>{title}</h2>
            {description && <p className={SUBTITULO_SECCION}>{description}</p>}
          </div>
          {actions ? <div className={`${ACCIONES} print:hidden`}>{actions}</div> : null}
        </div>
      )}
      {children}
    </section>
  );
}
export function Field({ label, hint, children, className = "" }) {
  const id = useId();
  const control =
    children?.type === Input ||
    children?.type === Select ||
    children?.type === Textarea;
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={control ? id : undefined} className={ETIQUETA_CAMPO}>{label}</label>
      <div>{control ? cloneElement(children, { id }) : children}</div>
      {hint && <p className={AYUDA}>{hint}</p>}
    </div>
  );
}

// Clases del control: en caja (CONTROL) o en línea (CLASE_CONTROL_LINEA del estándar de editar).
const claseEv = (variante, extra, className) =>
  variante === "linea" ? claseControl(null, cn(extra, className), "linea") : cn(CONTROL, extra, className);
export function Input({ label, className = "", variante = null, ...props }) {
  const deFormulario = useVarianteCampo();
  const v = variante ?? deFormulario;
  return <input aria-label={label} data-variante={v === "linea" ? "linea" : undefined} className={claseEv(v, "", className)} {...props} />;
}
export function Select({ label, children, className = "", variante = null, ...props }) {
  const deFormulario = useVarianteCampo();
  const v = variante ?? deFormulario;
  return (
    <select aria-label={label} data-variante={v === "linea" ? "linea" : undefined} className={claseEv(v, "", className)} {...props}>
      {children}
    </select>
  );
}
export function Textarea({ label, className = "", variante = null, ...props }) {
  const context = useEvaluations();
  const deFormulario = useVarianteCampo();
  const v = variante ?? deFormulario;
  return (
    <textarea
      aria-label={label}
      data-variante={v === "linea" ? "linea" : undefined}
      className={claseEv(v, cn(TEXTO_LARGO, "resize-y"), className)}
      maxLength={context?.capabilities?.limits?.comment || 4000}
      {...props}
    />
  );
}
/**
 * Contenedor de un formulario a página completa del módulo: campos «en línea» y los tokens del estándar de editar (36 px,
 * 13 px). movil44: en celular los campos y botones quedan de 44 px (pantallas que responde el colaborador).
 */
export function FormularioEv({ children, className = "", movil44 = false, ...resto }) {
  return (
    <EstiloCampos variante="linea">
      <div data-ev-formulario className={cn("flex min-w-0 flex-col gap-6", TOKENS_ESTANDAR,
        movil44 && "max-md:[--adamia-alto-campo-linea:44px] max-md:[--adamia-alto-boton:44px]", className)} {...resto}>
        {children}
      </div>
    </EstiloCampos>
  );
}
// Interruptor plano (sin caja): etiqueta 13 px negrita, ayuda debajo y el switch a la derecha. separado: una línea fina
// abajo (listas de interruptores); sin ella, para ponerlo en una celda de la grilla.
export function Toggle({ label, hint, checked, onChange, disabled = false, separado = true, className = "" }) {
  return (
    <label className={cn("flex cursor-pointer items-start justify-between gap-6 py-3", separado && "border-b border-slate-100 last:border-b-0", className)} data-ev-interruptor>
      <div className="min-w-0">
        <strong className="block text-[13px] font-semibold text-slate-900">{label}</strong>
        {hint && <p className={`${AYUDA} mt-0.5`}>{hint}</p>}
      </div>
      <input
        type="checkbox"
        role="switch"
        className="mt-0.5 h-4 w-4 shrink-0 accent-[#2563eb]"
        checked={!!checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
    </label>
  );
}
export function Badge({ children, tone = "gray", ...props }) {
  return <span className={etiqueta(tono(tone))} data-ev-etiqueta {...props}>{children}</span>;
}
export const STATES = {
  active: ["Activa", "blue"],
  scheduled: ["Programada", "blue"],
  draft: ["Borrador", "gray"],
  closed: ["Cerrada", "gray"],
  pending: ["Pendiente", "amber"],
  submitted: ["Completada", "green"],
  in_progress: ["En proceso", "blue"],
  completed: ["Completado", "green"],
  overdue: ["Vencida", "red"],
};
export function Status({ value }) {
  const [label, t] = STATES[value] || [value, "gray"];
  return <Badge tone={t} data-estado={value}>{label}</Badge>;
}
// Estado para EncabezadoFicha ({ texto, tono, dato }).
export const estadoFicha = (value) => {
  const [texto, t] = STATES[value] || [value, "gray"];
  return { texto, tono: tono(t), dato: value };
};
export function Progress({ value = 0, label }) {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div className="min-w-[80px]">
      {label && (
        <div className="mb-1.5 flex justify-between gap-2.5 text-[13px] text-slate-500">
          {label}
          <span className="tabular-nums">{Math.round(safe)}%</span>
        </div>
      )}
      <div
        className="h-1.5 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label={label || "Avance"}
        aria-valuenow={safe}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <i className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${safe}%` }} />
      </div>
    </div>
  );
}
export function Empty({
  title = "Sin resultados",
  description = "Prueba con otros filtros.",
  action,
}) {
  return (
    <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
      <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-[#2563eb]">
        <Inbox className="h-5 w-5" />
      </span>
      <h3 className="m-0 text-sm font-semibold text-slate-700">{title}</h3>
      {description ? <p className="m-0 max-w-[380px] text-[13px] text-slate-400">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
// Aviso con la forma de AvisoFicha (borde, 13 px, ícono). Tonos: blue (info), green, amber y red.
const AVISO = {
  blue: ["border-blue-200 bg-blue-50 text-blue-900", "text-[#2563eb]", Info],
  green: ["border-green-200 bg-green-50 text-green-900", "text-green-600", CheckCircle2],
  amber: ["border-amber-200 bg-amber-50 text-amber-900", "text-amber-600", AlertTriangle],
  red: ["border-red-200 bg-red-50 text-red-900", "text-red-600", AlertTriangle],
};
export function Notice({ children, tone = "blue" }) {
  const [clases, icono, Icono] = AVISO[tone] || AVISO.blue;
  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-2.5 text-[13px] leading-relaxed ${clases}`}
      role={tone === "red" ? "alert" : undefined}
    >
      <Icono className={`mt-0.5 h-4 w-4 shrink-0 ${icono}`} aria-hidden="true" />
      <div className="min-w-0 flex-1 [&_ul]:list-disc [&_ul]:pl-[18px]">{children}</div>
    </div>
  );
}
export function Errors({ errors = [] }) {
  return (
    errors.length > 0 && (
      <Notice tone="red">
        <strong>Revisa lo siguiente:</strong>
        <ul>
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </Notice>
    )
  );
}
export function SearchInput({
  value,
  onChange,
  placeholder = "Buscar en todos los registros…",
}) {
  return (
    <div className={BUSCADOR}>
      <Search aria-hidden="true" className={BUSCADOR_ICONO} />
      <Input
        type="search"
        label={placeholder}
        placeholder={placeholder}
        value={value}
        className="pl-9"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
// Pestañas con subrayado (las de PestanasFicha): [{ value, label, count }].
export function Segments({ items, value, onChange, label = "Vistas" }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none] print:hidden">
      {items.map((item) => {
        const activa = value === item.value;
        return (
          <button
            type="button"
            role="tab"
            key={item.value}
            aria-selected={activa}
            onClick={() => onChange(item.value)}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[14px] transition-colors ${activa ? "border-[#2563eb] font-semibold text-[#2563eb]" : "border-transparent text-slate-500 hover:text-slate-900"}`}
          >
            {item.label}
            {item.count !== undefined && <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 text-[11.5px] font-bold text-slate-600">{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
const TAMANOS = [10, 50, 100];
/**
 * Tabla estándar de listas. Props:
 *   columns     [{ key, label, render? }]: la primera es el nombre (fija a la izquierda).
 *   rows        registros (con id).
 *   acciones    (row) => [{ accion, etiqueta?, onClick?, href?, … }] para AccionesFila (columna fija a la derecha).
 *   query/page/setPage/limit/setLimit  paginación del servidor (BarraTabla arriba con «1–10 de N» y 10/50/100).
 *   Sin query: se pagina aquí mismo (10/50/100). La barra sale si hay paginación del servidor, `izquierda` (Exportar)
 *   o más registros que la página.
 *   izquierda   lo que va a la izquierda de la barra (Exportar).
 *   etiqueta    nombre de la tabla para lectores de pantalla.
 */
export function DataTable({
  columns,
  rows,
  empty = "No hay registros para estos filtros.",
  acciones = null,
  query = null,
  page: paginaServidor,
  setPage: setPaginaServidor,
  limit: limiteServidor,
  setLimit: setLimiteServidor,
  izquierda = null,
  etiqueta: nombre = "Registros",
}) {
  const [paginaLocal, setPaginaLocal] = useState(1),
    [limiteLocal, setLimiteLocal] = useState(10);
  const servidor = !!query;
  const total = servidor ? query.pagination?.total ?? rows.length : rows.length;
  const limite = servidor ? limiteServidor ?? query.pagination?.pageSize ?? (rows.length || 10) : limiteLocal;
  const paginas = Math.max(1, Math.ceil(total / (limite || 1)));
  const pagina = servidor ? paginaServidor ?? 1 : Math.min(paginaLocal, paginas);
  const visibles = servidor ? rows : rows.slice((pagina - 1) * limite, pagina * limite);
  const conBarra = servidor || izquierda || rows.length > TAMANOS[0];
  const [primera, ...resto] = columns;
  const conAcciones = typeof acciones === "function";
  return (
    <section className={`${TARJETA_TABLA} print:overflow-visible print:shadow-none`} aria-label={nombre} data-ev-tabla>
      {conBarra ? (
        <div className="print:hidden">
          <BarraTabla
            page={pagina}
            limit={limite}
            total={total}
            onPageChange={servidor ? setPaginaServidor : setPaginaLocal}
            onLimitChange={servidor ? setLimiteServidor : setLimiteLocal}
            tamanos={TAMANOS}
            izquierda={izquierda}
          />
        </div>
      ) : null}
      {!rows.length ? (
        <Empty description={empty} />
      ) : (
        <>
          <div className={`hidden md:block print:block ${DESPLAZA_TABLA}`}>
            <table className="w-full border-collapse">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>{primera.label}</th>
                  {resto.map((c) => (
                    <th key={c.key} scope="col" className={TH}>
                      {c.label}
                    </th>
                  ))}
                  {conAcciones ? (
                    <th scope="col" className={`${TH_ACCIONES} print:hidden`}><span className="sr-only">Acciones</span></th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {visibles.map((row) => (
                  <tr key={row.id} className={FILA}>
                    <td className={CELDA_NOMBRE} data-col={primera.key}>{primera.render ? primera.render(row) : row[primera.key]}</td>
                    {resto.map((c) => (
                      <td key={c.key} data-col={c.key}>
                        {c.render ? c.render(row) : row[c.key]}
                      </td>
                    ))}
                    {conAcciones ? (
                      <td className={`${CELDA_ACCIONES} print:hidden`}><AccionesFila acciones={acciones(row)} max={4} /></td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Celular: una tarjeta por registro con «etiqueta: valor». */}
          <ul className="m-0 flex list-none flex-col p-0 md:hidden print:hidden" aria-label={nombre}>
            {visibles.map((row) => (
              <li key={row.id} className="flex flex-col gap-1.5 border-t border-gray-100 px-4 py-3 text-[13px] text-slate-700 first:border-t-0">
                <div className="font-semibold text-slate-800 [overflow-wrap:anywhere]">{primera.render ? primera.render(row) : row[primera.key]}</div>
                {resto.map((c) => (
                  <div key={c.key} className="flex flex-wrap items-center justify-between gap-2 [overflow-wrap:anywhere]">
                    {c.label ? <span className="text-slate-500">{c.label}</span> : null}
                    <span className="min-w-0">{c.render ? c.render(row) : row[c.key]}</span>
                  </div>
                ))}
                {conAcciones ? <AccionesFila acciones={acciones(row)} max={4} className="-mr-1.5 self-end pt-0.5" /> : null}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
export function Person({ person }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-50 text-[11.5px] font-bold text-[#2563eb]">
        {person.name
          .split(" ")
          .slice(0, 2)
          .map((n) => n[0])
          .join("")}
      </span>
      <div className="min-w-0 text-[13px]">
        <strong className="font-semibold text-slate-800">{person.name}</strong>
        <small className="block text-[13px] text-slate-500">
          {person.position} · {person.area}
        </small>
      </div>
    </div>
  );
}
export function ScoreBar({ label, score }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between gap-4 text-[13px] text-slate-700">
        <span>{label}</span>
        <strong className="font-semibold tabular-nums text-slate-800">
          {scoreText(score)} <small className="font-normal text-slate-400">/ 5</small>
        </strong>
      </div>
      <Progress value={score === null ? 0 : (score / 5) * 100} />
    </div>
  );
}
export function Confirm({
  open,
  onOpenChange,
  title,
  description,
  action = "Confirmar",
  onConfirm,
}) {
  const context = useEvaluations();
  return (
    <Dialog open={open} onOpenChange={context?.busy ? undefined : onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button disabled={context?.busy} onClick={onConfirm}>
            {context?.busy ? "Guardando…" : action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        <DialogFooter>{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
export function Reorder({ index, total, onMove, label }) {
  return (
    <div className="flex shrink-0">
      <BotonAccion Icono={ArrowUp} etiqueta={`Subir ${label}`} disabled={index === 0} onClick={() => onMove(index, index - 1)} />
      <BotonAccion Icono={ArrowDown} etiqueta={`Bajar ${label}`} disabled={index === total - 1} onClick={() => onMove(index, index + 1)} />
    </div>
  );
}
export function moveItem(items, from, to) {
  const next = [...items];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}
export function downloadCsv(name, content) {
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/csv;charset=utf-8" })
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// Estados de carga y exportación compartidos por todas las vistas; viven aquí y no en ApiViews
// para evitar dependencias circulares. (La paginación de abajo ya no existe: va en BarraTabla, arriba de la tabla.)
export function QueryState({ query, children }) {
  if (query.loading && query.data == null)
    return (
      <div className="py-6 text-[13px] text-slate-500" role="status">
        Cargando…
      </div>
    );
  if (query.error)
    return (
      <Notice tone="red">
        <p role="alert" className="m-0">{query.error}</p>
        <Button variant="outline" className="mt-2" onClick={query.reload}>
          Reintentar
        </Button>
      </Notice>
    );
  return children;
}
// Exportar CSV del servidor (mismo archivo de siempre). useExportar sirve para ponerlo en un menú «⋯».
export function useExportar() {
  const { api, perform, busy } = useEvaluations();
  const exportar = (kind = "results", filters = {}) =>
    perform(async () => {
      const { blob, filename } = await api.exportCsv(kind, filters);
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  return { exportar, busy };
}
export function ExportButton({ kind = "results", filters = {} }) {
  const { exportar, busy } = useExportar();
  return (
    <Button variant="outline" className={BOTON_BARRA} disabled={busy} onClick={() => exportar(kind, filters)}>
      <FileSpreadsheet className="mr-2 h-4 w-4" aria-hidden="true" /> Exportar CSV
    </Button>
  );
}
