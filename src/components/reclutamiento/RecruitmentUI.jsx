"use client";

// Piezas de Reclutamiento sobre el estándar ADAMIA (docs/homologacion.md, 01/12/2026): etiquetas con etiqueta(),
// buscador y selects de la fila de filtros (FILA_FILTROS), vacío y pestañas chicas. Las ventanas (Modal) y los campos
// de los formularios (Field) siguen con el estilo propio del módulo.
import { useId } from "react";
import { Search, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BUSCADOR,
  BUSCADOR_CAMPO,
  BUSCADOR_ICONO,
  SELECT_FILTRO,
  etiqueta,
} from "@/components/tabla/estandar/estilos";
import { VACANCY_STATUSES, STAGES } from "@/lib/reclutamiento/model";
import s from "./reclutamiento.module.css";

// Tono del modelo (green, blue…) → tono de etiqueta() y color de la franja de indicadores.
export const TONO = { green: "exito", blue: "info", amber: "aviso", violet: "violeta", neutral: "neutro" };
export const COLOR_TONO = { green: "#16a34a", blue: "#2563eb", amber: "#f59e0b", violet: "#8b5cf6", neutral: "#94a3b8" };
export const COLOR_ETAPA = {
  new: "#2563eb",
  review: "#8b5cf6",
  interview: "#f59e0b",
  documents: "#0d9488",
  offer: "#0ea5e9",
  hired: "#16a34a",
  rejected: "#94a3b8",
};
export const COLOR_ESTADO_VACANTE = {
  open: "#16a34a",
  draft: "#94a3b8",
  paused: "#f59e0b",
  closed: "#cbd5e1",
  expired: "#f97316",
};
export const tonoEtapa = (stage) => TONO[STAGES.find((item) => item.id === stage)?.tone] || "neutro";
export const tonoVacante = (status) => TONO[VACANCY_STATUSES[status]?.tone] || "neutro";
export const iniciales = (name = "") =>
  String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

export function Badge({ status, stage }) {
  const item = stage ? STAGES.find((value) => value.id === stage) : VACANCY_STATUSES[status];
  return (
    <span className={etiqueta(TONO[item?.tone] || "neutro")} data-tone={item?.tone || "neutral"}>
      {item?.singular || item?.label || status}
    </span>
  );
}
export function Field({ label, error, hint, children, className = "" }) {
  // Children is a render function so label, description and control share IDs.
  const id = useId();
  return (
    <div className={`${s.field} ${className}`}>
      <label htmlFor={id}>{label}</label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error || hint ? `${id}-help` : undefined,
      })}
      {error || hint ? (
        <span id={`${id}-help`} className={error ? s.fieldError : s.small}>
          {error || hint}
        </span>
      ) : null}
    </div>
  );
}
// Buscador de la fila de filtros (BUSCADOR del estándar).
export function Buscador({ value, onChange, label, placeholder }) {
  return (
    <label className={BUSCADOR}>
      <span className="sr-only">{label}</span>
      <Search aria-hidden="true" className={BUSCADOR_ICONO} />
      <Input
        type="search"
        placeholder={placeholder || label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={BUSCADOR_CAMPO}
      />
    </label>
  );
}
// Select de la fila de filtros (SELECT_FILTRO): opciones [{ id, texto }].
export function FiltroSelect({ value, onChange, label, opciones, activo = false, className = "" }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={label}
        className={`${SELECT_FILTRO} max-w-full ${activo ? "border-blue-300 text-[#1d4ed8]" : ""} ${className}`}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {opciones.map((item) => (
          <SelectItem key={item.id} value={item.id}>
            {item.texto}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function EmptyState({ title, description, children, icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center" data-lista-vacia="">
      <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-[#2563eb]">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="m-0 text-sm font-semibold text-slate-700">{title}</h3>
      <p className="m-0 max-w-md text-[13px] text-slate-400">{description}</p>
      {children ? <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}
export function FilterTabs({ items, value, onChange, label }) {
  return (
    <div className="inline-flex max-w-full flex-wrap gap-1 rounded-[10px] bg-[#e8ebf3] p-1" role="group" aria-label={label}>
      {items.map((item) => {
        const activo = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={activo}
            onClick={() => onChange(item.id)}
            className={`inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] transition-colors ${
              activo ? "bg-white font-semibold text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,.08)]" : "font-medium text-slate-600 hover:text-slate-900"
            }`}
          >
            {item.label}
            {item.count !== undefined && (
              <span className="rounded-full bg-slate-100 px-1.5 text-[11.5px] font-bold tabular-nums text-slate-600">{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
export function Modal({
  title,
  description,
  children,
  footer,
  onClose,
  className = "",
  beforeBody,
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className={`${s.dialog} ${s.root} ${className}`}>
        <DialogHeader className={s.dialogHeader}>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {beforeBody}
        <div className={s.dialogBody}>{children}</div>
        {footer && <div className={s.dialogFooter}>{footer}</div>}
      </DialogContent>
    </Dialog>
  );
}
export function ConfirmDialog({ title, description, confirmLabel, onConfirm, onClose, busy = false }) {
  return (
    <Modal
      title={title}
      description={description}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button className={s.primary} onClick={onConfirm} loading={busy} disabled={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className={s.muted}>Los candidatos y su historial se conservarán.</p>
    </Modal>
  );
}
export function Person({ candidate }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5 text-left">
      <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-50 text-[11.5px] font-bold text-[#2563eb]">
        {iniciales(candidate.name)}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] font-semibold text-slate-800">{candidate.name}</span>
        <span className="block truncate text-[12px] text-slate-400">
          {candidate.origin === "whatsapp"
            ? `WhatsApp · ${candidate.phone}`
            : candidate.email || candidate.phone}
        </span>
      </span>
    </span>
  );
}
