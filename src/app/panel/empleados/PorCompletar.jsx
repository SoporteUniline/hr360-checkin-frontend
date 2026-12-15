"use client";
// Personas › Empleados › «Por completar» (16/01/2027, maqueta aprobada, pestaña 4): empleados ACTIVOS a los que les falta
// puesto, CURP, NSS, sueldo o correo (por ejemplo, los que se crearon con «Traer personas del reloj»). Columna «Falta»,
// «Completar» abre su ficha en edición y «Descargar Excel para completar» baja la plantilla de «Importar Excel ›
// Actualizar» con solo estas personas (se sube por /panel/empleados/importar?tipo=actualizar). Backend:
// GET /checador/empleados/por-completar y …/importar/actualizar/plantilla?por_completar=1. Reglas: traerReloj.mjs.
import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { Download, Search, Upload } from "lucide-react";
import axios from "@/lib/axios";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import {
  BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA, TH, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";

const pedir = (url) => axios.get(url).then((r) => r.data);
const CAMPO = "h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-900 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-blue-100";
const sinAcentos = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

async function mensajeDe(err, general) {
  const datos = err?.response?.data;
  if (datos instanceof Blob) {
    try { return JSON.parse(await datos.text()).error || general; } catch { return general; }
  }
  return datos?.error || general;
}
function guardarArchivo(blob, nombre) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

/** Cuántos hay por completar (para el selector de la lista). */
export function usePorCompletar(idEmpresa, activo = true) {
  const unica = idEmpresa && idEmpresa !== "all";
  const { data, error, isLoading, mutate } = useSWR(activo ? `/checador/empleados/por-completar${unica ? `?empresa=${encodeURIComponent(idEmpresa)}` : ""}` : null, pedir, {
    revalidateOnFocus: false, shouldRetryOnError: false,
  });
  return { empleados: data?.empleados ?? [], total: data?.total ?? null, error, cargando: isLoading, recargar: mutate };
}

/** Props: idEmpresa ("all" o el id), datos (de usePorCompletar). */
export default function PorCompletar({ idEmpresa, datos }) {
  const [buscar, setBuscar] = useState("");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [bajando, setBajando] = useState(false);
  const unica = idEmpresa && idEmpresa !== "all";
  const filtrados = useMemo(() => {
    const q = sinAcentos(buscar).trim();
    return q ? datos.empleados.filter((e) => [e.nombre, e.codigo, e.departamento, e.puesto].some((v) => sinAcentos(v).includes(q))) : datos.empleados;
  }, [datos.empleados, buscar]);
  const pagina0 = Math.min(pagina, Math.max(1, Math.ceil(filtrados.length / porPagina)));
  const visibles = filtrados.slice((pagina0 - 1) * porPagina, pagina0 * porPagina);

  const descargar = async () => {
    setBajando(true);
    try {
      const r = await axios.get("/checador/empleados/importar/actualizar/plantilla", { params: { id_empresa: idEmpresa, por_completar: 1 }, responseType: "blob" });
      guardarArchivo(new Blob([r.data]), "empleados_por_completar_adamia.xlsx");
    } catch (err) {
      enqueueSnackbar(await mensajeDe(err, "No se pudo descargar el Excel."), { variant: "error" });
    } finally {
      setBajando(false);
    }
  };

  if (datos.error) return <AvisoFicha tono="error" accion={{ texto: "Volver a intentar", onClick: () => datos.recargar() }}>No se pudo cargar a los empleados por completar.</AvisoFicha>;

  return (
    <div className="space-y-3" data-vista="por-completar">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className={BUSCADOR}>
          <Search className={BUSCADOR_ICONO} aria-hidden="true" />
          <input type="search" value={buscar} onChange={(e) => { setBuscar(e.target.value); setPagina(1); }} placeholder="Buscar…" aria-label="Buscar empleado por completar" className={`${CAMPO} ${BUSCADOR_CAMPO}`} />
        </div>
        <div className="flex-1" />
        <BotonTexto Icono={Download} onClick={descargar} disabled={!unica || bajando || !datos.empleados.length} data-descargar-completar
          title={unica ? "La plantilla de «Importar Excel › Actualizar» con estas personas ya puestas" : "Elige una empresa para descargar su Excel"}>
          {bajando ? "Descargando…" : "Descargar Excel para completar"}
        </BotonTexto>
        <BotonTexto variante="primario" Icono={Upload} href={`/panel/empleados/importar?${unica ? `empresa=${encodeURIComponent(idEmpresa)}&` : ""}tipo=actualizar`} disabled={!unica}>Importar Excel</BotonTexto>
      </div>
      <p className="m-0 text-[13px] text-slate-700">
        {datos.total == null ? "Cargando…" : datos.total === 1 ? "1 empleado activo por completar." : `${datos.total} empleados activos por completar.`} Complétalos uno por uno en su ficha o todos juntos: descarga el Excel, llénalo y súbelo en «Importar Excel › Actualizar». CURP, NSS y correo se capturan en su ficha.
      </p>
      <div className={TARJETA_TABLA}>
        <BarraTabla page={pagina0} limit={porPagina} total={filtrados.length} onPageChange={setPagina} onLimitChange={setPorPagina} />
        {!filtrados.length ? (
          <p className="m-0 px-5 py-10 text-center text-[13px] text-slate-500" data-vacio>{datos.cargando ? "Cargando…" : datos.empleados.length ? "Nadie con esa búsqueda." : "Nadie por completar: todos tienen puesto, CURP, NSS, sueldo y correo."}</p>
        ) : (
          <>
            <ul className="m-0 list-none divide-y divide-slate-100 p-0 lg:hidden" aria-label="Empleados por completar">
              {visibles.map((e) => (
                <li key={e.id_empleado} data-renglon={e.id_empleado} className="flex flex-col gap-1.5 px-4 py-3 text-[13px] text-slate-900">
                  <span className="flex items-center justify-between gap-2"><b className="font-semibold">{e.nombre}</b>
                    <Link href={`/panel/empleados/${e.id_empleado}/editar`} className="font-semibold text-[#2563eb] hover:underline">Completar</Link></span>
                  <span className="text-slate-700">Código <span className="font-mono">{e.codigo ?? "—"}</span>{e.departamento ? ` · ${e.departamento}` : ""}</span>
                  <span className={etiqueta("aviso")} data-falta>{e.falta.join(" · ")}</span>
                </li>
              ))}
            </ul>
            <div className={`${DESPLAZA_TABLA} hidden lg:block`}>
              <table className="w-full border-collapse" style={{ minWidth: 860 }} aria-label="Empleados por completar">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Empleado</th>
                    <th scope="col" className={TH}>Código</th>
                    <th scope="col" className={TH}>Departamento</th>
                    <th scope="col" className={TH}>Puesto</th>
                    <th scope="col" className={TH}>Falta</th>
                    <th scope="col" className={TH}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((e) => (
                    <tr key={e.id_empleado} className={FILA} data-fila={e.id_empleado}>
                      <td className={CELDA_NOMBRE}>{e.nombre}</td>
                      <td className="font-mono">{e.codigo ?? <span className={VACIO}>—</span>}</td>
                      <td>{e.departamento ?? <span className={VACIO}>—</span>}</td>
                      <td>{e.puesto ?? <span className={VACIO}>—</span>}</td>
                      <td><span className={etiqueta("aviso")} data-falta>{e.falta.join(" · ")}</span></td>
                      <td className="text-right"><BotonTexto Icono={false} href={`/panel/empleados/${e.id_empleado}/editar`} className="!h-8" data-completar={e.id_empleado}>Completar</BotonTexto></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
