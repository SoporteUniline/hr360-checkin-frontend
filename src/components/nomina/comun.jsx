"use client";

// Piezas compartidas de las pantallas de nómina (R1).
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";

import { etiqueta } from "@/components/tabla/estandar/estilos";

// (01/12/2026, homologación: docs/homologacion.md) Las etiquetas de estado son las del estándar de listas (12 px,
// etiqueta(tono) de tabla/estandar/estilos.js). Los nombres de tono de nómina (gris, azul, verde, ambar, rojo) se
// conservan para no tocar lib/nomina.
const TONO_ESTANDAR = { gris: "neutro", azul: "info", verde: "exito", ambar: "aviso", rojo: "error" };
export const tonoEstandar = (tono) => TONO_ESTANDAR[tono] ?? "neutro";

export function Chip({ tono = "gris", children }) {
  return <span className={etiqueta(tonoEstandar(tono))}>{children}</span>;
}

// Botón con texto del estándar (36 px, 13 px) sobre el Button de shadcn (conserva loading, variant y asChild).
export const BOTON_NOMINA = "h-9 rounded-xl px-3.5 text-[13px] has-[>svg]:px-3 lg:px-3.5 lg:has-[>svg]:px-3 [&_svg:not([class*='size-'])]:size-4";

// Cifra suelta (se conserva por compatibilidad; las pantallas de nómina usan FranjaCifras).
export function Kpi({ titulo, valor, nota, clase = "text-slate-900" }) {
  return (
    <div className="min-w-0">
      <p className="text-[13px] text-slate-500">{titulo}</p>
      <p className={`mt-0.5 text-[15px] font-bold tabular-nums ${clase}`}>{valor}</p>
      {nota ? <p className="text-[12px] text-slate-500">{nota}</p> : null}
    </div>
  );
}

// Fila compacta de cifras (tableros y fichas de nómina): la FranjaDatos del estándar de fichas con la cifra en 15 px
// y una nota de 12 px debajo. items: [{ clave, etiqueta, valor, nota?, tono?, atributos? }]. Una línea en escritorio,
// 2 columnas en celular. Sin tarjetas grandes.
const TONO_CIFRA = { dinero: "text-[#2563eb]", aviso: "text-amber-700", error: "text-red-700", exito: "text-green-700" };
export function FranjaCifras({ items = [], className = "", ...resto }) {
  const lista = items.filter(Boolean);
  return (
    <dl className={`grid grid-cols-2 overflow-hidden rounded-2xl border border-slate-200 bg-white lg:flex lg:divide-x lg:divide-slate-100 ${className}`} {...resto}>
      {lista.map((d, i) => {
        const borde = `border-slate-100 ${i % 2 === 0 ? "border-r" : ""} ${i < lista.length - 2 ? "border-b" : ""} lg:border-0`;
        return (
          <div key={d.clave ?? i} className={`min-w-0 flex-auto px-4 py-3 ${borde}`} data-cifra={d.clave} {...(d.atributos ?? {})}>
            <dt className="text-[13px] text-slate-500">{d.etiqueta}</dt>
            <dd className={`mt-0.5 text-[15px] font-bold tabular-nums ${TONO_CIFRA[d.tono] ?? "text-slate-900"}`} data-valor>{d.valor ?? "—"}</dd>
            {d.nota ? <dd className="mt-0.5 text-[12px] text-slate-500">{d.nota}</dd> : null}
          </div>
        );
      })}
    </dl>
  );
}

// Empresa sobre la que se trabaja: la primera de la sesión, o la que elija el usuario si tiene varias.
// preferida: la empresa con la que se llega (p. ej. ?empresa= desde la lista), si el usuario la tiene.
export function useEmpresaNomina(preferida = null) {
  const { dataUser } = useAuth();
  const empresas = useMemo(() => (dataUser?.empresas_detalle ?? []).map((e) => ({ id: Number(e.id_empresa), nombre: e.nombre })), [dataUser]);
  const [idEmpresa, setIdEmpresa] = useState(null);
  useEffect(() => {
    if (!idEmpresa && empresas.length) setIdEmpresa(empresas.find((e) => e.id === Number(preferida))?.id ?? empresas[0].id);
  }, [empresas, idEmpresa, preferida]);
  return { empresas, idEmpresa, setIdEmpresa };
}

export function SelectorEmpresa({ empresas, idEmpresa, setIdEmpresa }) {
  if (empresas.length < 2) return null;
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-gray-500">Empresa</span>
      <select className="h-11 rounded-lg border border-gray-300 bg-white px-2 sm:h-9" value={idEmpresa ?? ""} onChange={(e) => setIdEmpresa(Number(e.target.value))}>
        {empresas.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
      </select>
    </label>
  );
}

// Mensaje del backend (incluye «Falta correr la migración…») o uno genérico.
export const mensajeError = (e, porDefecto = "No se pudo completar la acción.") => e?.response?.data?.error || porDefecto;

// Descarga un archivo protegido (PDF o Excel) con la sesión y lo abre o guarda.
export async function descargar(axios, url, nombre, abrir = false) {
  const r = await axios.get(url, { responseType: "blob" });
  const enlace = URL.createObjectURL(r.data);
  if (abrir) window.open(enlace, "_blank", "noopener,noreferrer");
  else {
    const a = document.createElement("a");
    a.href = enlace;
    a.download = nombre;
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(enlace), 60000);
}
