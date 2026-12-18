"use client";

import { demoCompartida } from "@/lib/demo-compartida.mjs";
import { ALCANCE_TXT, HORAS_TXT, normalizarTipo } from "@/lib/asistencia/tiposGoce.mjs";
import { ICONO_ROL, capturaDe, claseDe, nombreTipo, rolDe } from "@/lib/asistencia/quePasoMotivo.mjs";
import { ChevronRight } from "lucide-react";
import useSWR from "swr";
import { fetcherWithToken, swr_config } from "@/lib/fetcher";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE,
  etiqueta,
} from "@/components/tabla/estandar/estilos";

// «Qué pasó»: solo los tipos que se ofrecen en capturas nuevas (`captura` 1). El goce y las horas de Inasistencia y de
// los parciales los pone el MOTIVO (sección «Motivos»); los días de ley tienen su goce fijo (🔒). Los tipos anteriores
// (`captura` 0: «Inasistencia justificada», «Visita al médico»…) siguen en el historial y se listan plegados abajo.
// Los íconos van por rol, no por nombre.
// Estándar de listas ADAMIA (01/12/2026): TARJETA_TABLA con BarraTabla arriba (antes TablePagination abajo), una línea
// por tipo y Editar / Eliminar con AccionesFila en la columna fija de la derecha (solo los propios que no son de ley).
function goceYHoras(t, regi) {
  const clase = claseDe(regi);
  if (t.fijo) return { texto: `🔒 ${t.goce === "con" ? "Con goce" : "Sin goce"}`, nota: t.razon?.etiqueta };
  if (clase === "asistencia") return { texto: "Día trabajado", nota: "Las horas las calcula el reloj" };
  if (clase === "inasistencia") return { texto: "El pago lo decide el motivo", nota: "Sin motivo: injustificada, sin goce y acta en borrador" };
  if (rolDe(regi) !== "propio" && rolDe(regi) !== "heredado" && clase === "parcial") {
    const sin = { entrada: "retardo sin permiso", salida: "salida antes sin permiso", medio: "salida sin permiso" }[t.alcance] ?? "sin permiso";
    return { texto: "El pago lo decide el motivo", nota: `Con motivo: día con goce y horas según el motivo · sin motivo: ${sin}` };
  }
  return { texto: `${t.goce === "con" ? "Con goce" : "Sin goce"}${t.parcial ? ` · ${HORAS_TXT[t.horas]}` : ""}`, nota: t.cambia ? "Se cambia al aplicar" : "No se cambia al aplicar" };
}
const iconoTipo = (regi) => {
  const rol = rolDe(regi);
  return rol === "sistema" ? "" : `${ICONO_ROL[rol] ?? "📝"} `;
};

export default function TiposRegistroTable({
  id_empresa,
  filter,
  swrKey,
  onEdit,
  onDelete,
  onCopiar = null, // (18/12/2026) copia un tipo propio a las demás empresas del usuario; null = una sola empresa
  onTotalChange,
  onLoad,
  page,
  setPage,
}) {
  const { dataUser } = useAuth();
  const [limit, setLimit] = useState(10);
  const mostrarColumnaEmpresa = id_empresa === "all";
  const key = `${swrKey}&captura=1&page=${page}&limit=${limit}&nombre=${filter}`;
  const { data, error, isLoading } = useSWR(key, fetcherWithToken, swr_config);
  // Tipos anteriores (solo historial): todos los del catálogo con `captura` 0.
  const { data: dataTodos } = useSWR(`${swrKey}&page=1&limit=${demoCompartida ? 100 : 200}&nombre=${filter}`, fetcherWithToken, swr_config);
  const anteriores = (dataTodos?.tiposPermiso ?? []).filter((t) => !capturaDe(t) && rolDe(t) !== "sistema");
  const esPropio = (regi) => Boolean(dataUser?.empresas?.includes(Number(regi.id_empresa)));

  useEffect(() => {
    if (data?.total && onTotalChange) {
      onTotalChange(data.total);
    }
  }, [data?.total, onTotalChange]);

  const registros = (data?.tiposPermiso || []).filter((t) => capturaDe(t) && rolDe(t) !== "sistema");
  useEffect(() => {
    if (onLoad) {
      onLoad(registros);
    }
  }, [registros]);

  // Una línea por tipo (estándar de listas): la nota y el detalle del goce van tenues en la misma línea, recortados con
  // «…» y completos en el `title`.
  let cuerpo;
  if (isLoading) {
    cuerpo = <p className={SIN_DATOS}>Cargando…</p>;
  } else if (error) {
    cuerpo = <p className={`${SIN_DATOS} !text-red-500`}>Error al cargar registros</p>;
  } else {
    cuerpo = (
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" data-tabla-tipos-registro>
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th scope="col" className={TH_NOMBRE}>Qué pasó</th>
              {mostrarColumnaEmpresa && <th scope="col" className={TH}>Unidad de negocio</th>}
              <th scope="col" className={TH}>Abarca</th>
              <th scope="col" className={TH}>Goce y horas</th>
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {registros.length === 0 ? (
              <tr>
                <td colSpan={mostrarColumnaEmpresa ? 5 : 4} className={SIN_DATOS}>No se encontraron registros.</td>
              </tr>
            ) : (
              registros.map((regi) => {
                const t = normalizarTipo(regi);
                // Los de ley no se editan (🔒). Asistencia, Inasistencia y los parciales del sistema tampoco: su pago lo
                // pone el motivo. Los propios de la empresa se editan o se eliminan.
                const propio = esPropio(regi);
                const gh = goceYHoras(t, regi);
                const nombreEmpresa = dataUser?.empresas_detalle?.find((e) => e.id_empresa === regi.id_empresa)?.nombre || "Sistema / Global";
                const nota = t.razon?.nota || regi.descripcion;
                const notaGoce = gh.nota && !t.fijo ? gh.nota : "";
                return (
                  <tr key={regi.id} data-tipo={regi.id} className={FILA}>
                    <td className={CELDA_NOMBRE}>
                      <span className="flex max-w-[460px] items-center gap-1.5"
                        title={[`${iconoTipo(regi)}${nombreTipo(regi)}`, t.fijo ? `🔒 ${t.razon?.etiqueta ?? ""}` : "", nota].filter(Boolean).join(" · ")}>
                        <span className="shrink-0">{iconoTipo(regi)}{nombreTipo(regi)}</span>
                        {t.fijo ? <span data-fijo className="shrink-0 text-[12px] font-normal text-slate-500" title={t.razon?.nota}>🔒 {t.razon?.etiqueta}</span> : null}
                        {regi.personalizado ? (
                          <span data-personalizado title="Tu empresa cambió la configuración de este tipo del sistema"
                            className={`${etiqueta("info")} shrink-0`}>Personalizado</span>
                        ) : null}
                        {nota ? <span className={`min-w-0 truncate font-normal ${SECUNDARIO}`}>· {nota}</span> : null}
                      </span>
                    </td>
                    {mostrarColumnaEmpresa && (
                      <td>
                        <span className={etiqueta(propio ? "info" : "neutro")}>
                          {regi.unidad_negocio || regi.nombre_sucursal || regi.sucursal || nombreEmpresa}
                        </span>
                      </td>
                    )}
                    <td>{ALCANCE_TXT[t.alcance]}</td>
                    <td data-goce-horas>
                      <span className="flex max-w-[420px] items-center gap-1.5" title={[gh.texto, notaGoce].filter(Boolean).join(" · ")}>
                        <span className="shrink-0 text-slate-800">{gh.texto}</span>
                        {notaGoce ? <span className={`min-w-0 truncate ${SECUNDARIO}`}>· {notaGoce}</span> : null}
                      </span>
                    </td>
                    <td className={CELDA_ACCIONES}>
                      {propio && !t.fijo ? (
                        <AccionesFila acciones={[
                          { accion: "editar", onClick: () => onEdit(regi, registros), "aria-label": `Editar ${regi.nombre}` },
                          { accion: "duplicar", etiqueta: "Copiar a mis otras empresas", oculto: !onCopiar, onClick: () => onCopiar?.(regi),
                            "aria-label": `Copiar ${regi.nombre} a mis otras empresas` },
                          { accion: "eliminar", onClick: () => onDelete(regi.id), "aria-label": `Eliminar ${regi.nombre}` },
                        ]} />
                      ) : (
                        <span className={`mr-2 text-[12px] ${SECUNDARIO}`}>{t.fijo ? "No editable" : "Sistema"}</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      <section className={TARJETA_TABLA} aria-label="Tipos de registro">
        <BarraTabla page={page} limit={limit} total={Number(data?.total ?? 0)} onPageChange={setPage} onLimitChange={setLimit} />
        {cuerpo}
      </section>
      {anteriores.length ? (
        <details data-tipos-anteriores className="group rounded-xl border border-gray-100 bg-white shadow-sm">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-[13.5px] font-semibold text-slate-700 [&::-webkit-details-marker]:hidden">
            <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-90" aria-hidden />
            Tipos anteriores (solo historial) <span className="font-normal text-slate-500">· {anteriores.length}</span>
          </summary>
          <div className="border-t border-gray-100 px-4 py-3">
            <p className="text-[12.5px] text-slate-500">Ya no se ofrecen en capturas nuevas: ahora son un motivo («Inasistencia» + «Visita al médico»). Los registros que ya los tienen se ven y se pagan igual que siempre.</p>
            <ul className="mt-2 divide-y divide-slate-100">
              {anteriores.map((regi) => (
                <li key={regi.id} data-tipo-anterior={regi.id} className="flex min-h-10 items-center justify-between gap-3 py-1.5 text-[13.5px] text-slate-700">
                  <span className="min-w-0 break-words">{nombreTipo(regi)}</span>
                  <span className="shrink-0 text-[12px] text-slate-400">Solo historial</span>
                </li>
              ))}
            </ul>
          </div>
        </details>
      ) : null}
    </>
  );
}
