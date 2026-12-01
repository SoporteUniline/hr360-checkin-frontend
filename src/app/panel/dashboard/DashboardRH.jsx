"use client";

import { demoCompartida, paginasDemo } from "@/lib/demo-compartida.mjs";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import dayjs from "dayjs";
import {
  AlarmClock,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  FileCheck2,
  FileText,
  Gift,
  LayoutDashboard,
  Minus,
  PartyPopper,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  UserMinus,
  Users,
  UsersRound,
  XCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { EncabezadoPagina } from "@/components/formulario";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import { Pestanas } from "@/components/tabla/estandar/Segmentado";
import {
  AccionesFila,
  BOTON_TEXTO,
  BotonTexto,
  VARIANTE_TEXTO,
} from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES,
  CELDA_NOMBRE,
  DESPLAZA_TABLA,
  FILA,
  FILA_ENCABEZADO,
  SECUNDARIO,
  TH,
  TH_ACCIONES,
  TH_NOMBRE,
  VACIO,
  etiqueta,
} from "@/components/tabla/estandar/estilos";
import { useAuth } from "@/context/AuthContext";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import SystemMessageRenderer from "@/components/system-messages/SystemMessageRenderer";
import DashboardFilters from "./DashboardFilters";
import WeeklyTrend from "./WeeklyTrend";
import PermisosCalendario from "../permisos/PermisosCalendario";
import { buildQuery, previousRange, rangeFromPreset } from "./lib/periodos";
import {
  fmtDayMonthDeMX,
  formatDateDMY,
  formatTimeMexico,
  getAnniversaryYears,
} from "./lib/format";
import { useModulosActivos } from "@/components/modulos/useModulos";
import { rutaPermitida } from "@/lib/modulos/menu.mjs";

const hasOwn = (object, key) =>
  Boolean(object) && Object.prototype.hasOwnProperty.call(object, key);
const pick = (...values) =>
  values.find((value) => value !== undefined && value !== null);
const clamp = (value, min = 0, max = 100) =>
  Math.min(max, Math.max(min, Number(value) || 0));

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function permissionStatus(permission) {
  return normalizeText(
    permission?.estado ?? permission?.estadoBase ?? permission?.status?.label,
  );
}

function isPendingPermission(permission) {
  const status = permissionStatus(permission);
  return status.includes("pendiente") || status.includes("por aprobar");
}

function isActivePermission(permission) {
  const status = permissionStatus(permission);
  return (
    status === "aprobado" ||
    status === "activo" ||
    status === "en curso" ||
    status === "autorizado"
  );
}

function isPermissionOngoing(permission, reference = dayjs()) {
  if (!isActivePermission(permission)) return false;
  const start = permission?.inicio || permission?.fecha_inicio;
  const end = permission?.fin || permission?.fecha_fin || start;
  if (!start || !end || !dayjs(start).isValid() || !dayjs(end).isValid()) {
    return true;
  }
  const day = dayjs(reference).startOf("day");
  return (
    !day.isBefore(dayjs(start).startOf("day")) &&
    !day.isAfter(dayjs(end).endOf("day"))
  );
}

function employeeName(row) {
  return (
    row?.nombre_empleado ||
    [row?.nombre, row?.apellido_paterno, row?.apellido_materno]
      .filter(Boolean)
      .join(" ") ||
    "Empleado"
  );
}

function personKey(row, fallback = "") {
  const id = row?.id_empleado ?? row?.empleado_id;
  if (id !== undefined && id !== null) return `id:${id}`;
  return `name:${normalizeText(employeeName(row)) || fallback}`;
}

function isVacationPermission(permission) {
  return normalizeText(permission?.tipo).includes("vacacion");
}

function uniquePeople(rows = []) {
  const people = new Map();
  rows.forEach((row, index) => {
    const key = personKey(row, index);
    if (!people.has(key)) people.set(key, row);
  });
  return Array.from(people.values());
}

function Delta({ current, previous, meaning = "neutral", suffix = "" }) {
  if (
    current === undefined ||
    current === null ||
    previous === undefined ||
    previous === null
  ) {
    return null;
  }

  const difference = Math.round((Number(current) - Number(previous)) * 10) / 10;
  const isUp = difference > 0;
  const isFlat = difference === 0;
  const isGood =
    isFlat || meaning === "neutral" ? null : meaning === "up" ? isUp : !isUp;
  const styles =
    isFlat || isGood === null
      ? "bg-slate-100 text-slate-600"
      : isGood
      ? "bg-emerald-50 text-emerald-700"
      : "bg-rose-50 text-rose-700";
  const Icon = isFlat ? Minus : isUp ? ArrowUp : ArrowDown;

  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[12px] font-bold tabular-nums ${styles}`}
      title="Variación contra el periodo anterior"
    >
      <Icon className="size-3" />
      {isFlat ? "0" : `${isUp ? "+" : ""}${difference}`}
      {suffix}
    </span>
  );
}

// Sección plana del estándar (docs/homologacion.md, tableros): título 15 px negrita, descripción 13 px y el enlace
// a la derecha; sin tarjeta ni ícono (la prop `icon` se acepta y ya no se dibuja).
function Section({ title, description, action, children, className = "" }) {
  return (
    <section className={`min-w-0 border-t border-slate-100 pt-5 ${className}`} data-seccion-dashboard>
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold text-slate-900">{title}</h2>
          {description && (
            <p className="mt-1 text-[13px] text-slate-500">{description}</p>
          )}
        </div>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function SectionLink({ href, children }) {
  if (demoCompartida && !paginasDemo.has(href)) return null;
  return (
    <Link
      href={href}
      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-2 text-[13px] font-semibold text-[#2563eb] transition hover:bg-blue-50"
    >
      {children} <ArrowRight className="size-3.5" />
    </Link>
  );
}

// Página de tablero del estándar: fondo blanco de orilla a orilla (como la ficha) con secciones planas.
const PAGE_CLASS =
  "-m-5 flex min-h-[calc(100dvh-4rem)] min-w-0 flex-col gap-5 bg-white px-4 pb-8 pt-5 lg:px-10 lg:pt-7";

const DASHBOARD_VIEWS = [
  { id: "inicio", texto: "Operación de hoy" },
  { id: "ausencias", texto: "Ausencias y calendario" },
  { id: "kpis", texto: "KPIs y análisis" },
];

// Fila compacta de cifras (sin StatCards): etiqueta 12 px, cifra 20 px, ayuda 12 px.
function CompactFigures({ label, items }) {
  return (
    <section
      aria-label={label}
      data-cifras-dashboard
      className="flex flex-wrap gap-x-10 gap-y-3 rounded-2xl border border-gray-100 bg-white px-6 py-4 shadow-sm"
    >
      {items.map(({ label: name, value, helper, delta, negative = false }) => (
        <div key={name} className="min-w-[140px]">
          <p className="text-[12px] font-semibold text-slate-500">{name}</p>
          <p className="mt-0.5 text-[20px] font-bold leading-tight text-slate-900 tabular-nums">
            {value}
          </p>
          <p className="mt-0.5 text-[12px] text-slate-500">
            {helper}
            {delta && (
              <span
                className={`ml-1.5 font-semibold ${
                  negative ? "text-rose-600" : "text-emerald-600"
                }`}
              >
                {delta}
              </span>
            )}
          </p>
        </div>
      ))}
    </section>
  );
}

function getContractDays(contract) {
  const explicit = contract?.dias_restantes ?? contract?.diasRestantes;
  if (explicit !== undefined && explicit !== null && explicit !== "") {
    const parsed = Number(explicit);
    return Number.isFinite(parsed) ? parsed : null;
  }
  const expiration =
    contract?.fecha_vencimiento || contract?.fecha_fin || contract?.fechaFin;
  if (!expiration || !dayjs(expiration).isValid()) return null;
  return dayjs(expiration).startOf("day").diff(dayjs().startOf("day"), "day");
}

function contractDeadlineLabel(days) {
  if (days == null) return "Sin fecha";
  if (days < 0)
    return `Vencido hace ${Math.abs(days)} día${
      Math.abs(days) === 1 ? "" : "s"
    }`;
  if (days === 0) return "Vence hoy";
  if (days === 1) return "Vence mañana";
  return `Vence en ${days} días`;
}

// Tabla dentro de una sección (mismas clases que las listas y la ficha).
const CAJA_TABLA = `${DESPLAZA_TABLA} rounded-xl border border-slate-200`;

function ContractExpiryBoard({ rows, available }) {
  const sorted = [...rows].sort((a, b) => {
    const daysA = getContractDays(a);
    const daysB = getContractDays(b);
    return (daysA ?? 99999) - (daysB ?? 99999);
  });
  const expired = sorted.filter(
    (row) => (getContractDays(row) ?? 1) < 0,
  ).length;
  const critical = sorted.filter((row) => {
    const days = getContractDays(row);
    return days != null && days >= 0 && days <= 7;
  }).length;
  const upcoming = sorted.filter((row) => {
    const days = getContractDays(row);
    return days != null && days > 7 && days <= 30;
  }).length;

  return (
    <Section
      title="Contratos por vencer"
      description="Prioridad operativa: vencidos, próximos vencimientos y acciones antes de que se pase una fecha."
      action={
        <SectionLink href="/panel/contratos">Gestionar contratos</SectionLink>
      }
    >
      {available && sorted.length > 0 ? (
        <div className="space-y-3">
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-slate-600">
            <span>
              Vencidos{" "}
              <b className="font-bold text-rose-700 tabular-nums">{expired}</b>
            </span>
            <span>
              Próximos 7 días{" "}
              <b className="font-bold text-amber-700 tabular-nums">{critical}</b>
            </span>
            <span>
              Dentro de 30 días{" "}
              <b className="font-bold text-blue-700 tabular-nums">{upcoming}</b>
            </span>
          </p>

          <div className={CAJA_TABLA}>
            <table className="w-full min-w-[680px]">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th className={TH_NOMBRE}>Empleado</th>
                  <th className={TH}>Departamento</th>
                  <th className={TH}>Contrato</th>
                  <th className={TH}>Fecha de vencimiento</th>
                  <th className={TH}>Urgencia</th>
                  <th className={TH_ACCIONES}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {sorted.slice(0, 6).map((contract, index) => {
                  const days = getContractDays(contract);
                  const urgent = days != null && days <= 7;
                  const warning = days != null && days > 7 && days <= 30;
                  return (
                    <tr
                      key={`${
                        contract.id || contract.nombre_empleado
                      }-${index}`}
                      className={FILA}
                    >
                      <td className={CELDA_NOMBRE}>
                        {contract.nombre_empleado || "Empleado"}
                      </td>
                      <td>
                        {contract.departamento || (
                          <span className={VACIO}>Sin departamento</span>
                        )}
                      </td>
                      <td>
                        {contract.tipo_contrato || contract.tipo || "Contrato"}
                      </td>
                      <td>
                        {formatDateDMY(
                          contract.fecha_vencimiento || contract.fecha_fin,
                        )}
                      </td>
                      <td>
                        <span
                          className={etiqueta(
                            urgent ? "error" : warning ? "aviso" : "info",
                          )}
                        >
                          {contractDeadlineLabel(days)}
                        </span>
                      </td>
                      <td className={CELDA_ACCIONES}>
                        <AccionesFila
                          acciones={[
                            {
                              accion: "ver",
                              etiqueta: "Revisar",
                              href: "/panel/contratos",
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : available ? (
        <EmptyState positive>No hay contratos próximos a vencer.</EmptyState>
      ) : (
        <EmptyState>
          El servicio todavía no entregó información de vencimientos de
          contratos.
        </EmptyState>
      )}
    </Section>
  );
}

function AbsenceOverview({ rows }) {
  const visible = rows
    .filter((row) => isPermissionOngoing(row) || isPendingPermission(row))
    .sort((a, b) =>
      String(a.regresa || a.fin || "9999").localeCompare(
        String(b.regresa || b.fin || "9999"),
      ),
    )
    .slice(0, 6);

  return (
    <Section
      title="Ausencias y próximos regresos"
      description="Quién continúa fuera, desde cuándo y qué día debe reincorporarse."
      action={
        <SectionLink href="/panel/permisos">
          Ver calendario completo
        </SectionLink>
      }
    >
      {visible.length ? (
        <div className={CAJA_TABLA}>
          <table className="w-full min-w-[680px]">
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th className={TH_NOMBRE}>Empleado</th>
                <th className={TH}>Departamento</th>
                <th className={TH}>Tipo</th>
                <th className={TH}>Del</th>
                <th className={TH}>Al</th>
                <th className={TH}>Regresa</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((permission, index) => {
                const pending = isPendingPermission(permission);
                return (
                  <tr key={`${permission.id_permiso || index}`} className={FILA}>
                    <td className={CELDA_NOMBRE}>{employeeName(permission)}</td>
                    <td>
                      {permission.departamento ||
                        permission.nombre_empresa || (
                          <span className={VACIO}>Sin departamento</span>
                        )}
                    </td>
                    <td>
                      <span className={etiqueta(pending ? "aviso" : "info")}>
                        {permission.tipo || "Permiso"}
                        {pending ? " · Pendiente" : " · En curso"}
                      </span>
                    </td>
                    <td>{formatDateDMY(permission.inicio)}</td>
                    <td>{formatDateDMY(permission.fin)}</td>
                    <td className="font-semibold text-blue-700">
                      {permission.regresa
                        ? formatDateDMY(permission.regresa)
                        : "Por confirmar"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState positive>
          No hay ausencias activas ni solicitudes pendientes.
        </EmptyState>
      )}
    </Section>
  );
}

function EmptyState({ children, positive = false }) {
  return (
    <div
      className={`flex min-h-20 items-center justify-center rounded-xl border border-dashed px-4 text-center text-[13px] ${
        positive
          ? "border-emerald-200 bg-emerald-50/60 text-emerald-700"
          : "border-slate-200 bg-slate-50/60 text-slate-500"
      }`}
    >
      {positive && <CheckCircle2 className="mr-2 size-4" />}
      {children}
    </div>
  );
}

// Colores de la franja (los mismos tonos que Asistencias).
const STATUS_COLORS = {
  present: "#22c55e",
  late: "#f59e0b",
  absent: "#ef4444",
  vacation: "#8b5cf6",
  permission: "#3b82f6",
};

// Antes: 6 tarjetas de estadísticas. Ahora la franja estándar (ResumenFranja): la plantilla es la cifra principal y
// cada estado es un segmento que filtra la lista de abajo (clic otra vez para quitar el filtro).
function OperationalStatusStrip({ items, value, onChange, title, comparing }) {
  const [plantilla, ...estados] = items;
  const ayudas = items
    .filter((item) => item.key !== "all" && item.helperVisible)
    .map((item) => item.helper);
  return (
    <ResumenFranja
      cifra={plantilla.value ?? "—"}
      etiqueta={
        <span className="inline-flex flex-col gap-0.5">
          <span>{title}</span>
          <span className="inline-flex items-center gap-1.5 font-normal text-gray-500">
            {plantilla.label} · {plantilla.helper}
            {plantilla.delta}
          </span>
        </span>
      }
      titulo={comparing ? "Las variaciones son contra el periodo anterior" : null}
      segmentos={estados.map((item) => ({
        id: item.key,
        dato: item.key,
        label: item.label,
        n: item.value ?? 0,
        color: STATUS_COLORS[item.key],
        activo: value === item.key,
        onClick: () => onChange(value === item.key ? "all" : item.key),
        extra: item.delta,
      }))}
    >
      {ayudas.length > 0 && (
        <span className="text-xs text-gray-500">{ayudas.join(" · ")}</span>
      )}
    </ResumenFranja>
  );
}

const PERSON_STATUS = {
  present: { label: "Presente", tono: "exito" },
  late: { label: "Tardanza", tono: "aviso" },
  absent: { label: "Falta", tono: "error" },
  vacation: { label: "Vacaciones", tono: "violeta" },
  permission: { label: "Permiso", tono: "info" },
};

function OperationalRoster({ rows, filter, expectedCount = 0 }) {
  const visibleRows = rows.filter((row) => {
    if (filter === "all") return true;
    if (filter === "present") {
      return row.status === "present" || row.status === "late";
    }
    return row.status === filter;
  });

  if (!visibleRows.length) {
    return (
      <EmptyState positive={Number(expectedCount) === 0}>
        {Number(expectedCount) > 0
          ? `El resumen indica ${expectedCount} persona${
              Number(expectedCount) === 1 ? "" : "s"
            }, pero el backend no entregó el detalle de nombres.`
          : "No hay personas en este estado."}
      </EmptyState>
    );
  }

  return (
    <div className={`${CAJA_TABLA} max-h-[430px] overflow-y-auto`}>
      <table className="w-full min-w-[820px]">
        <thead>
          <tr className={FILA_ENCABEZADO}>
            <th className={TH_NOMBRE}>Empleado</th>
            <th className={TH}>Departamento</th>
            <th className={TH}>Estado</th>
            <th className={TH}>Entrada / inicio</th>
            <th className={TH}>Salida / regreso</th>
            <th className={TH}>Unidad</th>
          </tr>
        </thead>
        <tbody>
          {visibleRows.map((row, index) => {
            const status = PERSON_STATUS[row.status] || PERSON_STATUS.present;
            return (
              <tr key={`${row.key}-${index}`} className={FILA}>
                <td className={CELDA_NOMBRE}>{row.name}</td>
                <td>
                  {row.department || (
                    <span className={VACIO}>Sin departamento</span>
                  )}
                </td>
                <td>
                  <span className={etiqueta(status.tono)}>{status.label}</span>
                </td>
                <td>
                  {row.start || "—"}
                  {row.startLabel && (
                    <span className={SECUNDARIO}> · {row.startLabel}</span>
                  )}
                </td>
                <td>
                  {row.end || "—"}
                  {row.endLabel && (
                    <span className={SECUNDARIO}> · {row.endLabel}</span>
                  )}
                </td>
                <td>{row.unit || <span className={VACIO}>—</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AttentionCard({ item }) {
  const styles = {
    amber: "border-amber-200 bg-amber-50/70 text-amber-800",
    rose: "border-rose-200 bg-rose-50/70 text-rose-700",
    violet: "border-violet-200 bg-violet-50/70 text-violet-800",
    blue: "border-blue-200 bg-blue-50/70 text-blue-800",
  };
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className={`group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[13px] transition hover:shadow-sm ${
        styles[item.tone]
      }`}
    >
      <Icon className="size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          <span className="tabular-nums">{item.count}</span> {item.label}
        </p>
        <p className="truncate text-[12px] opacity-80">{item.hint}</p>
      </div>
      <ArrowRight className="size-4 shrink-0 opacity-50 transition group-hover:translate-x-0.5" />
    </Link>
  );
}

function HorizontalBars({ items, percent = false }) {
  const max = percent
    ? 100
    : Math.max(1, ...items.map((item) => Number(item.value) || 0));

  return (
    <div className="space-y-3">
      {items.slice(0, 8).map((item, index) => {
        const value = Number(item.value) || 0;
        const width = clamp((value / max) * 100);
        return (
          <div key={`${item.name}-${index}`}>
            <div className="mb-1 flex items-center justify-between gap-3 text-[13px]">
              <span className="truncate text-slate-700">{item.name}</span>
              <span className="shrink-0 font-semibold text-slate-800 tabular-nums">
                {value}
                {percent ? "%" : ""}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${item.color || "bg-blue-500"}`}
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function IncidentRanking({ items }) {
  const ranked = items
    .map((item) => ({
      ...item,
      total: (Number(item.faltas) || 0) + (Number(item.tardanzas) || 0),
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  return (
    <div className={CAJA_TABLA}>
      <table className="w-full">
        <thead>
          <tr className={FILA_ENCABEZADO}>
            <th className={TH}>#</th>
            <th className={TH}>Departamento</th>
            <th className={TH}>Faltas</th>
            <th className={TH}>Tardanzas</th>
            <th className={`${TH} text-right`}>Total</th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((item, index) => (
            <tr key={`${item.departamento}-${index}`} className={FILA}>
              <td className={index === 0 ? "font-bold text-rose-600" : "text-slate-500"}>
                {index + 1}
              </td>
              <td className="font-semibold text-slate-800">
                {item.departamento || item.nombre || "Sin departamento"}
              </td>
              <td>{item.faltas || 0}</td>
              <td>{item.tardanzas || 0}</td>
              <td className="text-right font-bold text-rose-600">{item.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CompactList({ rows, type }) {
  const isDocument = type === "document";
  return (
    <div className={CAJA_TABLA}>
      <table className="w-full min-w-[560px]">
        <thead>
          <tr className={FILA_ENCABEZADO}>
            <th className={TH_NOMBRE}>Empleado</th>
            <th className={TH}>{isDocument ? "Documento" : "Contrato"}</th>
            <th className={TH}>Vence</th>
            <th className={TH}>Días</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const days = row.dias_restantes ?? row.diasRestantes;
            return (
              <tr
                key={`${row.id || row.nombre_empleado}-${index}`}
                className={FILA}
              >
                <td className={CELDA_NOMBRE}>
                  {row.nombre_empleado || "Empleado"}
                </td>
                <td>
                  {isDocument
                    ? row.documento || "Documento"
                    : row.tipo_contrato || row.tipo || "Contrato"}
                </td>
                <td>
                  {row.fecha_vencimiento ? (
                    formatDateDMY(row.fecha_vencimiento)
                  ) : (
                    <span className={VACIO}>—</span>
                  )}
                </td>
                <td>
                  <span
                    className={etiqueta(
                      days != null && days <= 7 ? "error" : "aviso",
                    )}
                  >
                    {days == null ? row.estado || "Vigente" : `${days} días`}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function EventList({ rows, kind }) {
  const isBirthday = kind === "birthday";

  return (
    <div className={CAJA_TABLA}>
      <table className="w-full">
        <thead>
          <tr className={FILA_ENCABEZADO}>
            <th className={TH}>Día</th>
            <th className={TH}>Empleado</th>
            <th className={TH}>{isBirthday ? "Empresa" : "Antigüedad"}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const originalDate = isBirthday
              ? row.fecha_nacimiento
              : row.fecha_ingreso;

            const eventDate = row.fecha_evento || originalDate;

            const years = isBirthday
              ? null
              : getAnniversaryYears(originalDate, eventDate);

            const eventDay = dayjs(eventDate).format("DD");
            const eventMonth = dayjs(eventDate)
              .locale("es")
              .format("MMM")
              .replace(".", "")
              .toUpperCase();

            return (
              <tr key={`${kind}-${row.id_empleado || index}`} className={FILA}>
                <td
                  className={`font-semibold ${
                    isBirthday ? "text-amber-700" : "text-blue-700"
                  }`}
                >
                  {eventDay} {eventMonth}
                </td>
                <td className="font-semibold text-slate-800">
                  {row.nombre_empleado}
                </td>
                <td>
                  {isBirthday
                    ? row.nombre_empresa || <span className={VACIO}>—</span>
                    : `${years} año${years === 1 ? "" : "s"} · ${fmtDayMonthDeMX(
                        eventDate,
                      )}`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RotationSummary({ data }) {
  const net = Number(data.plantillaNeta) || 0;
  const cifras = [
    { label: "Altas", value: `+${data.altas || 0}`, tone: "text-emerald-700" },
    { label: "Bajas", value: data.bajas || 0, tone: "text-rose-700" },
    { label: "Rotación", value: `${data.rotacionPct ?? 0}%`, tone: "text-slate-900" },
    { label: "Plantilla neta", value: `${net >= 0 ? "+" : ""}${net}`, tone: "text-blue-700" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-8 gap-y-4">
      {cifras.map((cifra) => (
        <div key={cifra.label}>
          <dt className="text-[13px] text-slate-500">{cifra.label}</dt>
          <dd className={`mt-0.5 text-[20px] font-bold leading-tight tabular-nums ${cifra.tone}`}>
            {cifra.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Heatmap({ data }) {
  const days = data.dias || [];
  const units = data.unidades || [];
  const values = data.valores || [];
  const columns = `120px repeat(${days.length}, minmax(32px, 1fr))`;
  const color = (value) => {
    const percentage = clamp(value);
    if (percentage >= 90) return "bg-emerald-500 text-white";
    if (percentage >= 80) return "bg-emerald-200 text-emerald-900";
    if (percentage >= 65) return "bg-amber-200 text-amber-900";
    return "bg-rose-200 text-rose-900";
  };

  return (
    <div className="overflow-x-auto pb-1">
      <div className="min-w-[520px] space-y-1.5">
        <div className="grid gap-1.5" style={{ gridTemplateColumns: columns }}>
          <span />
          {days.map((day, index) => (
            <span
              key={`${day}-${index}`}
              className="text-center text-[12px] font-semibold text-slate-500"
            >
              {day}
            </span>
          ))}
        </div>
        {units.slice(0, 8).map((unit, rowIndex) => (
          <div
            key={`${unit}-${rowIndex}`}
            className="grid items-center gap-1.5"
            style={{ gridTemplateColumns: columns }}
          >
            <span
              className="truncate text-[13px] text-slate-700"
              title={unit}
            >
              {unit}
            </span>
            {days.map((_, columnIndex) => {
              const value = values[rowIndex]?.[columnIndex] ?? 0;
              return (
                <span
                  key={`${rowIndex}-${columnIndex}`}
                  className={`grid h-7 place-content-center rounded-md text-[11px] font-bold tabular-nums ${color(
                    value,
                  )}`}
                  title={`${unit}: ${Math.round(value)}%`}
                >
                  {Math.round(value)}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

const QUICK_ACTIONS = [
  { href: "/panel/empleados", label: "Empleados", icon: UsersRound },
  { href: "/panel/registro-asistencia", label: "Asistencia", icon: UserCheck },
  { href: "/panel/permisos", label: "Permisos", icon: CalendarCheck2 },
  { href: "/panel/reporte-horas", label: "Reportes", icon: BarChart3 },
  { href: "/panel/contratos", label: "Contratos", icon: FileText },
];

function QuickActions() {
  // Módulos por empresa: solo accesos a lo que la empresa tiene activo (p. ej. Permisos).
  const { activos, opciones } = useModulosActivos();
  return (
    <div className="flex flex-wrap gap-2">
      {QUICK_ACTIONS.filter(({ href }) => (!demoCompartida || paginasDemo.has(href)) && rutaPermitida(href, activos, opciones)).map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={`${BOTON_TEXTO} ${VARIANTE_TEXTO.secundario}`}
        >
          <Icon strokeWidth={1.9} className="text-[#2563eb]" />
          {label}
        </Link>
      ))}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1480px] animate-pulse space-y-4">
      <div className="h-16 rounded-2xl bg-slate-100" />
      <div className="h-10 rounded-2xl bg-slate-100" />
      <div className="h-20 rounded-2xl bg-slate-100" />
      <div className="h-80 rounded-2xl bg-slate-100" />
    </div>
  );
}

export default function DashboardRH() {
  const router = useRouter();
  const { dataUser, isAuthChecked } = useAuth();
  const [activeView, setActiveView] = useState("inicio");
  const [peopleFilter, setPeopleFilter] = useState("all");
  const [filters, setFilters] = useState({
    preset: "hoy",
    custom: {},
    compare: false,
    id_empresa: "all",
    id_sucursal: "all",
    id_sucursal_option: "all",
    id_departamento: "all",
  });
  const updateFilters = (nextFilters) => {
    setPeopleFilter("all");
    setFilters(nextFilters);
  };
  const monthRange = {
    fechaInicio: dayjs().startOf("month").format("YYYY-MM-DD"),
    fechaFin: dayjs().endOf("month").format("YYYY-MM-DD"),
  };
  const changeView = (view) => {
    setActiveView(view);
    setPeopleFilter("all");
    setFilters((current) => {
      if (view === "inicio") {
        return { ...current, preset: "hoy", custom: {}, compare: false };
      }
      if (view === "ausencias") {
        return {
          ...current,
          preset: "custom",
          custom: monthRange,
          compare: false,
        };
      }
      return { ...current, preset: "30d", custom: {}, compare: true };
    });
  };

  const range = useMemo(
    () => rangeFromPreset(filters.preset, filters.custom),
    [filters.preset, filters.custom],
  );
  const previous = useMemo(() => previousRange(range), [range]);
  const companies = dataUser?.empresas_detalle || [];
  const canSelectAllCompanies = companies.length > 1;
  const idEmpresa =
    filters.id_empresa !== "all"
      ? filters.id_empresa
      : canSelectAllCompanies
      ? null
      : dataUser?.id_empresa || companies[0]?.id_empresa || null;

  const queryParams = {
    fechaInicio: range.fechaInicio,
    fechaFin: range.fechaFin,
    id_empresa: idEmpresa || "all",
    id_sucursal: filters.id_sucursal,
    id_departamento: filters.id_departamento,
    ...(filters.compare !== false
      ? {
          fechaInicioPrev: previous.fechaInicioPrev,
          fechaFinPrev: previous.fechaFinPrev,
        }
      : {}),
  };

  // No se consulta hasta que el contexto autenticado determine el alcance de empresa.
  const dashboardKey =
    isAuthChecked && dataUser
      ? `/checador/dashboard${buildQuery(queryParams)}`
      : null;
  const {
    data: response,
    error,
    isLoading,
    isValidating,
    mutate,
  } = useSWR(dashboardKey, fetcherWithToken, {
    ...swr_config,
    keepPreviousData: true,
  });

  const responseFailed = response?.ok === false;
  const data = responseFailed
    ? null
    : response?.data || (response && !hasOwn(response, "ok") ? response : null);

  // Encabezado estándar (EncabezadoPagina) con las vistas como Pestanas y «Actualizar» a la derecha.
  const pageHeader = (
    <EncabezadoPagina
      titulo="Inicio"
      descripcion={
        activeView === "inicio"
          ? "Operación diaria del personal, ausencias, regresos y contratos que requieren atención."
          : activeView === "ausencias"
          ? "Calendario completo de vacaciones, permisos, incapacidades y regresos."
          : "Indicadores estadísticos de asistencia, puntualidad e incidencias."
      }
      acciones={
        <>
          <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
            <Pestanas
              etiqueta="Vistas de Inicio"
              opciones={DASHBOARD_VIEWS}
              valor={activeView}
              onElegir={changeView}
            />
          </div>
          <BotonTexto
            accion="actualizar"
            etiqueta="Actualizar"
            Icono={RefreshCw}
            onClick={() => mutate()}
            disabled={isValidating}
            className={isValidating ? "[&_svg]:animate-spin" : ""}
          />
        </>
      }
    />
  );

  if (!isAuthChecked || (isLoading && !data)) return <DashboardSkeleton />;

  if (error || responseFailed || !data) {
    return (
      <div className={PAGE_CLASS} data-vista="dashboard" data-estilo="estandar">
        {pageHeader}
        <DashboardFilters
          value={filters}
          onChange={updateFilters}
          resetPreset={
            activeView === "inicio"
              ? "hoy"
              : activeView === "kpis"
              ? "30d"
              : "custom"
          }
          resetCustom={activeView === "ausencias" ? monthRange : {}}
          resetCompare={activeView === "kpis"}
        />
        <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-6 text-center">
          <ShieldAlert className="mx-auto size-6 text-rose-600" />
          <h2 className="mt-2 text-[15px] font-bold text-slate-900">
            No fue posible actualizar Inicio
          </h2>
          <p className="mx-auto mt-1 max-w-md text-[13px] text-slate-500">
            Revisa la conexión o restablece los filtros. La unidad de negocio
            ahora se envía con su identificador correcto.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button
              variant="outline"
              className="h-9 rounded-xl text-[13px]"
              onClick={() =>
                updateFilters({
                  preset:
                    activeView === "inicio"
                      ? "hoy"
                      : activeView === "kpis"
                      ? "30d"
                      : "custom",
                  custom: activeView === "ausencias" ? monthRange : {},
                  compare: activeView === "kpis",
                  id_empresa: "all",
                  id_sucursal: "all",
                  id_sucursal_option: "all",
                  id_departamento: "all",
                })
              }
            >
              Restablecer filtros
            </Button>
            <Button
              onClick={() => mutate()}
              className="h-9 gap-1.5 rounded-xl bg-blue-600 text-[13px] hover:bg-blue-700"
            >
              <RefreshCw className="size-4" /> Reintentar
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const totalEmployees = Number(pick(data.totalEmpleados, 0));
  const present = Number(pick(data.presentes, data.presentesHoy, 0));
  const late = Number(pick(data.tardanzas, data.tardanzasHoy, 0));
  const absent = Number(pick(data.ausentes, data.ausentesHoy, 0));
  const trend = Array.isArray(data.tendenciaSemanal)
    ? data.tendenciaSemanal
    : [];
  const presentDetails = uniquePeople(
    Array.isArray(data.presentesDetalle) && data.presentesDetalle.length
      ? data.presentesDetalle
      : Array.isArray(data.asistenciasDetalle)
      ? data.asistenciasDetalle
      : [],
  );
  const absentDetails = uniquePeople(
    Array.isArray(data.sinChecar) ? data.sinChecar : [],
  );
  const today = rangeFromPreset("hoy");
  const showingToday =
    range.fechaInicio === today.fechaInicio &&
    range.fechaFin === today.fechaFin;

  const fallbackAttendancePct = (() => {
    if (totalEmployees <= 0) return null;
    if (trend.length) {
      const validDays = trend.filter((day) => day.asistencias != null);
      if (!validDays.length) return null;
      return Math.round(
        validDays.reduce(
          (sum, day) =>
            sum + clamp((Number(day.asistencias) / totalEmployees) * 100),
          0,
        ) / validDays.length,
      );
    }
    if (range.fechaInicio === range.fechaFin) {
      return Math.round(clamp((present / totalEmployees) * 100));
    }
    return null;
  })();
  const attendancePct = pick(data.asistenciaPromedioPct, fallbackAttendancePct);

  const permissions = Array.isArray(data.permisosRangos)
    ? data.permisosRangos
    : [];
  const approvedPermissions = permissions.filter(isActivePermission);
  const activePermissions = permissions.filter((permission) =>
    isPermissionOngoing(permission),
  );
  const pendingPermissions = permissions.filter(isPendingPermission);
  const vacationPermissions = activePermissions.filter(isVacationPermission);
  const otherPermissions = activePermissions.filter(
    (permission) => !isVacationPermission(permission),
  );
  const approvedVacationPermissions =
    approvedPermissions.filter(isVacationPermission);
  const approvedOtherPermissions = approvedPermissions.filter(
    (permission) => !isVacationPermission(permission),
  );
  const previousData =
    filters.compare !== false ? data.periodoAnterior || {} : {};

  const latePeople = new Set(
    uniquePeople(
      Array.isArray(data.tardanzasDetalle) ? data.tardanzasDetalle : [],
    ).map((row, index) => personKey(row, index)),
  );
  const operationalPeople = new Map();

  activePermissions.forEach((permission, index) => {
    const key = personKey(permission, `permission-${index}`);
    const vacation = isVacationPermission(permission);
    operationalPeople.set(key, {
      key,
      name: employeeName(permission),
      department: permission.departamento,
      unit: permission.nombre_empresa,
      status: vacation ? "vacation" : "permission",
      start: formatDateDMY(permission.inicio),
      startLabel: "Inicio",
      end: formatDateDMY(permission.regresa || permission.fin),
      endLabel: permission.regresa ? "Regresa" : "Termina",
    });
  });

  presentDetails.forEach((person, index) => {
    const key = personKey(person, `present-${index}`);
    if (operationalPeople.has(key)) return;
    const latePerson = latePeople.has(key);
    const exit = person.hora_salida || person.salida;
    operationalPeople.set(key, {
      key,
      name: employeeName(person),
      department: person.departamento,
      unit: person.nombre_empresa || person.unidad_negocio,
      status: latePerson ? "late" : "present",
      start: formatTimeMexico(person.hora_entrada || person.entrada),
      startLabel: latePerson ? "Llegó tarde" : "Entrada",
      end: exit ? formatTimeMexico(exit) : "—",
      endLabel: exit ? "Salida" : "Salida pendiente",
    });
  });

  absentDetails.forEach((person, index) => {
    const key = personKey(person, `absent-${index}`);
    if (operationalPeople.has(key)) return;
    operationalPeople.set(key, {
      key,
      name: employeeName(person),
      department: person.departamento,
      unit: person.nombre_empresa || person.unidad_negocio,
      status: "absent",
      start: "Sin registro",
      startLabel: person.horario_entrada
        ? `Turno ${formatTimeMexico(person.horario_entrada)}`
        : "Entrada esperada",
      end: "—",
      endLabel: "Por revisar",
    });
  });

  const operationalRows = Array.from(operationalPeople.values()).sort(
    (a, b) => {
      const order = {
        absent: 0,
        late: 1,
        vacation: 2,
        permission: 3,
        present: 4,
      };
      return (
        (order[a.status] ?? 9) - (order[b.status] ?? 9) ||
        a.name.localeCompare(b.name, "es")
      );
    },
  );

  const expectedPeopleCount = {
    all: totalEmployees,
    present,
    late,
    absent,
    vacation: vacationPermissions.length,
    permission: otherPermissions.length,
  }[peopleFilter];

  const statusItems = [
    {
      key: "all",
      label: "Plantilla",
      value: totalEmployees,
      helper:
        data.promedioHoras != null
          ? `${data.promedioHoras} h promedio`
          : "Personal activo",
      icon: UsersRound,
      tone: "slate",
      delta: (
        <Delta
          current={totalEmployees}
          previous={previousData.totalEmpleados}
        />
      ),
    },
    {
      key: "present",
      label: "Presentes",
      value: present,
      helper:
        attendancePct != null
          ? `${Math.round(attendancePct)}% de asistencia`
          : "Con entrada registrada",
      icon: UserCheck,
      tone: "emerald",
      helperVisible: true,
      delta: (
        <Delta
          current={present}
          previous={previousData.presentes}
          meaning="up"
        />
      ),
    },
    {
      key: "late",
      label: "Tardanzas",
      value: late,
      helper: "Llegaron después",
      icon: AlarmClock,
      tone: "amber",
      delta: (
        <Delta
          current={late}
          previous={previousData.tardanzas}
          meaning="down"
        />
      ),
    },
    {
      key: "absent",
      label: "Faltaron",
      value: absent,
      helper: "Sin registro",
      icon: UserMinus,
      tone: "rose",
      delta: (
        <Delta
          current={absent}
          previous={previousData.ausentes}
          meaning="down"
        />
      ),
    },
    {
      key: "vacation",
      label: "Vacaciones",
      value: vacationPermissions.length,
      helper: "Con descanso autorizado",
      icon: CalendarDays,
      tone: "violet",
    },
    {
      key: "permission",
      label: "Con permiso",
      value: otherPermissions.length,
      helper: pendingPermissions.length
        ? `${pendingPermissions.length} pendiente${
            pendingPermissions.length === 1 ? "" : "s"
          }`
        : "Sin pendientes",
      icon: CalendarCheck2,
      tone: "blue",
      helperVisible: true,
      delta: (
        <Delta
          current={otherPermissions.length}
          previous={previousData.permisosActivos}
        />
      ),
    },
  ];

  const distribution = Array.isArray(data.distribucionAsistenciaDetallada)
    ? data.distribucionAsistenciaDetallada
    : Array.isArray(data.distribucionAsistencia)
    ? data.distribucionAsistencia
    : [];
  const departmentAttendance = Array.isArray(data.asistenciaPorDepartamento)
    ? data.asistenciaPorDepartamento
    : [];
  const departmentIncidents = Array.isArray(data.incidenciasPorDepartamento)
    ? data.incidenciasPorDepartamento
    : [];
  const headcount = Array.isArray(data.distribucionPorDepartamento)
    ? data.distribucionPorDepartamento
    : [];

  const contractsAvailable = hasOwn(data, "contratosPorVencer");
  const documentsAvailable = hasOwn(data, "documentosPorVencer");
  const rotationAvailable = hasOwn(data, "rotacion") && data.rotacion;
  const contracts = Array.isArray(data.contratosPorVencer)
    ? data.contratosPorVencer
    : [];
  const documents = Array.isArray(data.documentosPorVencer)
    ? data.documentosPorVencer
    : [];
  const missingCheckinsAvailable =
    hasOwn(data, "sinChecarCount") || hasOwn(data, "sinChecar");
  const missingCheckins = Number(
    pick(
      data.sinChecarCount,
      Array.isArray(data.sinChecar) ? data.sinChecar.length : 0,
    ),
  );

  const birthdays = Array.isArray(data.cumpleanosMes) ? data.cumpleanosMes : [];
  const anniversaries = (
    Array.isArray(data.aniversariosMes) ? data.aniversariosMes : []
  ).filter(
    (anniversary) =>
      getAnniversaryYears(
        anniversary.fecha_ingreso,
        anniversary.fecha_evento,
      ) >= 1,
  );
  const monthLabel = new Intl.DateTimeFormat("es-MX", {
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${range.fechaInicio}T00:00:00Z`));

  const attentionItems = [
    pendingPermissions.length > 0 && {
      count: pendingPermissions.length,
      label: "Permisos pendientes",
      hint: "Requieren aprobación",
      href: "/panel/permisos",
      icon: CalendarCheck2,
      tone: "violet",
    },
    contractsAvailable &&
      contracts.length > 0 && {
        count: contracts.length,
        label: "Contratos por vencer",
        hint: `${
          contracts.filter(
            (contract) =>
              (contract.dias_restantes ?? contract.diasRestantes ?? 99) <= 7,
          ).length
        } vencen en 7 días`,
        href: "/panel/contratos",
        icon: BriefcaseBusiness,
        tone: "amber",
      },
    documentsAvailable &&
      documents.length > 0 && {
        count: documents.length,
        label: "Documentos por vencer",
        hint: "Revisar vigencias",
        href: "/panel/gestion-documental/documentos",
        icon: FileCheck2,
        tone: "blue",
      },
    missingCheckinsAvailable &&
      missingCheckins > 0 && {
        count: missingCheckins,
        label: "Registros sin checar",
        hint: "Validar incidencias",
        href: "/panel/registro-asistencia",
        icon: XCircle,
        tone: "rose",
      },
  ].filter(Boolean);

  const dataSourcesAvailable = [
    true,
    contractsAvailable,
    documentsAvailable,
    missingCheckinsAvailable,
  ].filter(Boolean).length;
  const punctualityPct =
    present > 0
      ? Math.round(clamp(((present - late) / present) * 100) * 10) / 10
      : null;
  const absenteeismBase = present + absent;
  const absenteeismPct =
    absenteeismBase > 0
      ? Math.round(clamp((absent / absenteeismBase) * 100) * 10) / 10
      : null;
  const calendarPermissions = permissions.map((permission, index) => ({
    ...permission,
    id_empleado:
      permission.id_empleado ?? permission.empleado_id ?? `permiso-${index}`,
    empleado_nombre: employeeName(permission),
    tipo_permiso_nombre:
      permission.tipo_permiso_nombre || permission.tipo || "Permiso",
    fecha_inicio: permission.fecha_inicio || permission.inicio,
    fecha_fin: permission.fecha_fin || permission.fin || permission.inicio,
    estado: permission.estado || permission.status?.label || "Sin estado",
  }));

  return (
    <main className={PAGE_CLASS} data-vista="dashboard" data-estilo="estandar">
      <SystemMessageRenderer tipo="interna" contexto="dashboard" />

      {pageHeader}

      <DashboardFilters
        value={filters}
        onChange={updateFilters}
        resetPreset={
          activeView === "inicio"
            ? "hoy"
            : activeView === "kpis"
            ? "30d"
            : "custom"
        }
        resetCustom={activeView === "ausencias" ? monthRange : {}}
        resetCompare={activeView === "kpis"}
      />

      {isValidating && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-[13px] font-medium text-blue-700">
          <RefreshCw className="size-4 animate-spin" />
          Actualizando resultados para los filtros seleccionados…
        </div>
      )}

      {activeView === "inicio" && (
        <>
          <section
            aria-busy={isValidating}
            className={
              isValidating
                ? "opacity-60 transition-opacity"
                : "transition-opacity"
            }
          >
            <h2 className="sr-only">
              {showingToday
                ? "Estado del personal hoy"
                : "Estado del personal en el periodo"}
            </h2>
            <OperationalStatusStrip
              items={statusItems}
              value={peopleFilter}
              onChange={setPeopleFilter}
              title={
                showingToday
                  ? "Estado del personal hoy"
                  : "Estado del personal en el periodo"
              }
              comparing={
                filters.compare !== false && hasOwn(data, "periodoAnterior")
              }
            />
          </section>

          <Section
            title={
              showingToday
                ? "Dónde está cada persona hoy"
                : "Detalle operativo del personal"
            }
            description="Una sola lista con estado, horario y fecha de regreso. Usa los indicadores superiores para filtrar."
            icon={UsersRound}
            action={
              <SectionLink href={showingToday && !demoCompartida ? "/panel/monitor" : "/panel/registro-asistencia"}>
                Ver detalle
              </SectionLink>
            }
          >
            <OperationalRoster
              rows={operationalRows}
              filter={peopleFilter}
              expectedCount={expectedPeopleCount}
            />
          </Section>

          <section className="border-t border-slate-100 pt-5">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="size-4 text-violet-500" />
              <h2 className="text-[15px] font-bold text-slate-900">
                Requiere atención
              </h2>
            </div>
            {attentionItems.length > 0 ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {attentionItems.map((item) => (
                  <AttentionCard key={item.label} item={item} />
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-[13px] text-emerald-700">
                <CheckCircle2 className="size-4 shrink-0" />
                <div>
                  <p className="font-semibold">
                    Sin pendientes críticos en la información disponible
                  </p>
                  <p className="mt-0.5 text-[12px] opacity-80">
                    {dataSourcesAvailable < 4
                      ? "Se muestran únicamente las fuentes integradas por el backend."
                      : "Todos los indicadores operativos están al corriente."}
                  </p>
                </div>
              </div>
            )}
          </section>

          <AbsenceOverview rows={permissions} />

          <ContractExpiryBoard
            rows={contracts}
            available={contractsAvailable}
          />
        </>
      )}

      {activeView === "kpis" && (
        <>
          <CompactFigures
            label="Indicadores del periodo"
            items={[
              {
                label: "Asistencia",
                value:
                  attendancePct != null
                    ? `${Math.round(Number(attendancePct) * 10) / 10}%`
                    : "—",
                helper: "Cumplimiento del periodo",
                delta: hasOwn(previousData, "asistenciaPromedioPct")
                  ? "vs. periodo anterior"
                  : null,
              },
              {
                label: "Puntualidad",
                value: punctualityPct != null ? `${punctualityPct}%` : "—",
                helper: "Entradas registradas a tiempo",
              },
              {
                label: "Ausentismo",
                value: absenteeismPct != null ? `${absenteeismPct}%` : "—",
                helper: `${absent} falta${absent === 1 ? "" : "s"} en el periodo`,
                negative: absenteeismPct > 5,
              },
              {
                label: "Tardanzas",
                value: late,
                helper: "Incidencias registradas",
                negative: late > 0,
              },
            ]}
          />

          <div className="grid gap-x-8 gap-y-5 lg:grid-cols-3">
            <Section
              title="Tendencia de asistencia"
              description="Personas presentes por día; las incidencias se resumen por separado."
              icon={BarChart3}
              className="lg:col-span-2"
              action={
                <SectionLink href="/panel/reporte-horas">
                  Ver reporte
                </SectionLink>
              }
            >
              {trend.length ? (
                <WeeklyTrend data={trend} />
              ) : (
                <EmptyState>
                  No hay tendencia disponible para este periodo.
                </EmptyState>
              )}
            </Section>

            <Section
              title="Distribución de registros"
              description="Composición de las incidencias capturadas."
              icon={LayoutDashboard}
              action={
                <SectionLink href="/panel/registro-asistencia">
                  Ver detalle
                </SectionLink>
              }
            >
              {distribution.some((item) => Number(item.count) > 0) ? (
                <HorizontalBars
                  items={distribution
                    .filter((item) => Number(item.count) > 0)
                    .map((item, index) => ({
                      name: item.label || item.key,
                      value: item.count,
                      color: [
                        "bg-blue-500",
                        "bg-emerald-500",
                        "bg-amber-500",
                        "bg-rose-500",
                        "bg-violet-500",
                      ][index % 5],
                    }))}
                />
              ) : (
                <EmptyState>No hay registros para mostrar.</EmptyState>
              )}
            </Section>
          </div>

          {(departmentAttendance.length > 0 ||
            departmentIncidents.length > 0) && (
            <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
              {departmentAttendance.length > 0 && (
                <Section
                  title="Asistencia por departamento"
                  description="Porcentaje de cumplimiento del periodo seleccionado."
                  icon={Building2}
                >
                  <HorizontalBars
                    percent
                    items={departmentAttendance.map((department) => {
                      const value = Math.round(
                        department.pct ?? department.porcentaje ?? 0,
                      );
                      return {
                        name: department.departamento || department.nombre,
                        value,
                        color:
                          value >= 90
                            ? "bg-emerald-500"
                            : value >= 80
                            ? "bg-amber-500"
                            : "bg-rose-500",
                      };
                    })}
                  />
                </Section>
              )}

              {departmentIncidents.length > 0 && (
                <Section
                  title="Departamentos con más incidencias"
                  description="Prioriza las áreas con faltas y tardanzas acumuladas."
                  icon={ShieldAlert}
                  action={
                    <SectionLink href="/panel/registro-asistencia">
                      Revisar
                    </SectionLink>
                  }
                >
                  <IncidentRanking items={departmentIncidents} />
                </Section>
              )}
            </div>
          )}

          {data.heatmapUnidad?.unidades?.length > 0 && (
            <Section
              title="Asistencia por día y unidad"
              description="Comparativo porcentual entre unidades de negocio."
              icon={Building2}
            >
              <Heatmap data={data.heatmapUnidad} />
            </Section>
          )}

          {(headcount.length > 0 || rotationAvailable) && (
            <div className="grid gap-x-8 gap-y-5 lg:grid-cols-3">
              {headcount.length > 0 && (
                <Section
                  title="Distribución de la plantilla"
                  description="Personal activo por departamento."
                  icon={Users}
                  className={
                    rotationAvailable ? "lg:col-span-2" : "lg:col-span-3"
                  }
                  action={
                    <SectionLink href="/panel/empleados">
                      Ver empleados
                    </SectionLink>
                  }
                >
                  <HorizontalBars
                    items={headcount.map((department, index) => ({
                      name: department.departamento || department.nombre,
                      value: department.count ?? department.total ?? 0,
                      color: index % 2 ? "bg-violet-500" : "bg-blue-500",
                    }))}
                  />
                </Section>
              )}
              {rotationAvailable && (
                <Section
                  title="Movimiento de personal"
                  description="Altas, bajas y variación de plantilla."
                  icon={RefreshCw}
                >
                  <RotationSummary data={data.rotacion} />
                </Section>
              )}
            </div>
          )}
        </>
      )}

      {activeView === "ausencias" && (
        <>
          <CompactFigures
            label="Ausencias del mes"
            items={[
              {
                label: "Ausencias autorizadas",
                value: approvedPermissions.length,
                helper: "Dentro del mes consultado",
              },
              {
                label: "Vacaciones",
                value: approvedVacationPermissions.length,
                helper: "Periodos aprobados",
              },
              {
                label: "Otros permisos",
                value: approvedOtherPermissions.length,
                helper: "Permisos e incapacidades",
              },
              {
                label: "Pendientes",
                value: pendingPermissions.length,
                helper: "Solicitudes por resolver",
                negative: pendingPermissions.length > 0,
              },
            ]}
          />

          <PermisosCalendario
            desde={range.fechaInicio}
            hasta={range.fechaFin}
            registros={calendarPermissions}
            onVerPermiso={() => router.push("/panel/permisos")}
            titulo="Calendario mensual de ausencias"
            headerTone="blue"
          />

          <AbsenceOverview rows={permissions} />
        </>
      )}

      {activeView === "inicio" && documentsAvailable && (
        <Section
          title="Documentos próximos a vencer"
          description="Vigencias registradas en el expediente del personal."
          icon={FileCheck2}
          action={
            <SectionLink href="/panel/gestion-documental/documentos">
              Ver todos
            </SectionLink>
          }
        >
          {documents.length ? (
            <CompactList rows={documents} type="document" />
          ) : (
            <EmptyState positive>
              No hay documentos próximos a vencer.
            </EmptyState>
          )}
        </Section>
      )}

      {activeView === "inicio" && (
        <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
          <Section
            title={`Cumpleaños de ${monthLabel}`}
            description={`Celebraciones del personal durante ${monthLabel}.`}
            icon={Gift}
          >
            {birthdays.length > 0 ? (
              <EventList rows={birthdays} kind="birthday" />
            ) : (
              <EmptyState positive>
                No hay cumpleaños en {monthLabel}.
              </EmptyState>
            )}
          </Section>

          <Section
            title={`Aniversarios de ${monthLabel}`}
            description={`Aniversarios laborales durante ${monthLabel}.`}
            icon={PartyPopper}
          >
            {anniversaries.length > 0 ? (
              <EventList rows={anniversaries} kind="anniversary" />
            ) : (
              <EmptyState positive>
                No hay aniversarios en {monthLabel}.
              </EmptyState>
            )}
          </Section>
        </div>
      )}

      {activeView === "inicio" && (
        <section className="border-t border-slate-100 pt-5">
          <h2 className="mb-3 text-[15px] font-bold text-slate-900">
            Accesos rápidos
          </h2>
          <QuickActions />
        </section>
      )}
    </main>
  );
}
