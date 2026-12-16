"use client";

// Revisar checklists: LISTA de envíos por revisar (decisiones definitivas del dueño, 16/12/2026, regla 1; mockup
// «PilotoRevisar»). Una fila por envío (Persona, Checklist, Sucursal, Enviado, Puntualidad, Nota y «Revisar») y cada
// envío se revisa en SU página (/panel/checklists/revisar/<id>, DetalleRevision.jsx). Nada se abre solo: el revisor elige.
// Al volver del detalle se conservan búsqueda, filtros, página y la fila (el estado vive en la dirección y la fila en
// sessionStorage). La consulta al servidor es la de siempre (lib/tareas/revisarLista.mjs explica qué se filtra aquí).
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import axios from "@/lib/axios";
import {
  ESTADO_INICIAL, PERIODOS_REVISAR, PUNTUALIDAD, consultaDeEstado, desdeDePeriodo, filtrarEnvios, hayFiltros, leerEstado, opcionesChecklist,
  paginar, textoEnviado,
} from "@/lib/tareas/revisarLista.mjs";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { BotonLimpiar, Buscador, FilaFiltros, FiltroCatalogo, FiltroLista } from "@/components/tabla/estandar/Filtros";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { useTareas } from "./store";
import { Avatar, colorCalificacion } from "./comun";

const get = (url) => axios.get(url).then((r) => r.data);
// sessionStorage: a dónde regresar desde el detalle, qué fila se abrió, el aviso al volver y los datos de la fila.
export const CLAVES_REVISAR = { volver: "revisar:volver", ultimo: "revisar:ultimo", aviso: "revisar:aviso", fila: (id) => `revisar:fila:${id}` };
export const sesion = {
  leer: (k) => { try { return window.sessionStorage.getItem(k); } catch { return null; } },
  poner: (k, v) => { try { window.sessionStorage.setItem(k, v); } catch { /* sin almacenamiento: no se conserva */ } },
  quitar: (k) => { try { window.sessionStorage.removeItem(k); } catch { /* nada */ } },
};
const iniciales = (nombre = "") => nombre.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";

export default function Revisar() {
  const { idEmpresa, persona, hoy } = useTareas();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [estado, setEstado] = useState(() => leerEstado(params));
  const [aviso] = useState(() => { const a = sesion.leer(CLAVES_REVISAR.aviso); sesion.quitar(CLAVES_REVISAR.aviso); return a; });
  const [ultimo, setUltimo] = useState(null);
  const restaurado = useRef(false);
  const desde = desdeDePeriodo(hoy, estado.periodo);
  const { data, isLoading, error, mutate } = useSWR(`/checador/tareas/envios?empresa=${idEmpresa}&desde=${desde}&hasta=${hoy}&estado=por_revisar`, get);
  const envios = useMemo(() => data?.envios ?? [], [data]);
  const sucursalDe = (e) => e.sucursal || persona(e.id_empleado)?.sucursal || "";
  const lista = filtrarEnvios(envios, estado, sucursalDe);
  const { filas, pagina, total } = paginar(lista, estado.pagina, estado.por);
  const consulta = consultaDeEstado(estado);

  // El estado de la lista va a la dirección (sin agregar historial): así «← Revisar checklists» y el botón Atrás vuelven igual.
  useEffect(() => {
    const destino = consulta ? `${pathname}?${consulta}` : pathname;
    sesion.poner(CLAVES_REVISAR.volver, destino);
    if (`?${params.toString()}` !== `?${consulta}`) router.replace(destino, { scroll: false });
  }, [consulta, pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Al volver del detalle: la fila que se abrió queda a la vista, marcada y con el foco en su «Revisar» (una sola vez).
  useEffect(() => {
    if (restaurado.current || !data) return;
    restaurado.current = true;
    const id = sesion.leer(CLAVES_REVISAR.ultimo);
    sesion.quitar(CLAVES_REVISAR.ultimo);
    if (!id) return;
    setUltimo(id);
    const enfocar = () => {
      const fila = [...document.querySelectorAll(`[data-envio="${CSS.escape(id)}"]`)].find((el) => el.getBoundingClientRect().height > 0);
      fila?.scrollIntoView({ block: "center" });
      fila?.querySelector("[data-revisar]")?.focus({ preventScroll: true });
    };
    // Dos veces: al dibujarse y después del desplazamiento al inicio que hace el enrutador al cambiar de página.
    requestAnimationFrame(enfocar);
    const t = setTimeout(enfocar, 200);
    return () => clearTimeout(t);
  }, [data]);

  const cambiar = (cambios) => setEstado((e) => ({ ...e, pagina: 1, ...cambios }));
  const abrir = (e) => {
    sesion.poner(CLAVES_REVISAR.ultimo, String(e.id));
    sesion.poner(CLAVES_REVISAR.fila(e.id), JSON.stringify({ persona: e.persona, sucursal: sucursalDe(e), checklist: e.checklist }));
  };
  const rutaDe = (e) => `/panel/checklists/revisar/${e.id}`;
  const personaDe = (e) => persona(e.id_empleado) ?? { nombre: e.persona, ini: iniciales(e.persona) };
  const sucursales = [...new Set(envios.map(sucursalDe).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  const puntualidad = (e) => (Number(e.a_tiempo) ? <span className={etiqueta("exito")}>A tiempo</span> : <span className={etiqueta("aviso")}>Tarde</span>);
  const nota = (e) => <b className={`font-semibold tabular-nums ${colorCalificacion(e.calificacion)}`}>{e.calificacion ?? "—"} %</b>;
  const vacio = envios.length ? "Ningún envío coincide con los filtros." : "No hay checklists por revisar. Cuando alguien envíe uno, aparece aquí.";

  return (
    <div className="space-y-5" data-lista-revisar>
      {aviso ? <AvisoFicha tono="exito">{aviso}</AvisoFicha> : null}
      <FilaFiltros etiqueta="Filtros de envíos por revisar" data-filtros-revisar>
        <Buscador valor={estado.q} alCambiar={(q) => cambiar({ q })} placeholder="Buscar persona…" etiqueta="Buscar persona" className="md:min-w-[180px] md:max-w-[190px]" data-buscar-revisar />
        <FiltroCatalogo id="revisar-filtro-checklist" etiqueta="Checklist" todos="Todos los checklists" buscar="Buscar checklist…" valor={estado.checklist}
          alCambiar={(checklist) => cambiar({ checklist })} opciones={opcionesChecklist(envios)} className="md:min-w-[170px]" data-filtro="checklist" />
        <FiltroCatalogo id="revisar-filtro-sucursal" etiqueta="Sucursal" todos="Todas las sucursales" buscar="Buscar sucursal…" valor={estado.sucursal}
          alCambiar={(sucursal) => cambiar({ sucursal })} opciones={sucursales.map((x) => ({ value: x, label: x }))} className="md:min-w-[170px]" data-filtro="sucursal" />
        <FiltroLista etiqueta="Periodo" inicial={ESTADO_INICIAL.periodo} valor={estado.periodo} alCambiar={(periodo) => cambiar({ periodo })} opciones={PERIODOS_REVISAR} data-filtro="periodo" />
        <FiltroLista etiqueta="Puntualidad" valor={estado.puntualidad} alCambiar={(p) => cambiar({ puntualidad: p })} opciones={PUNTUALIDAD} data-filtro="puntualidad" />
        <BotonLimpiar alLimpiar={() => setEstado({ ...ESTADO_INICIAL, por: estado.por })} deshabilitado={!hayFiltros(estado)} />
      </FilaFiltros>
      {error ? <AvisoFicha tono="error" accion={{ texto: "Reintentar", onClick: () => mutate() }}>No se pudieron cargar los envíos por revisar.</AvisoFicha> : null}
      <section className={TARJETA_TABLA} aria-label="Envíos por revisar" data-tabla-revisar>
        <BarraTabla page={pagina} limit={estado.por} total={total} onPageChange={(p) => setEstado((e) => ({ ...e, pagina: p }))} onLimitChange={(por) => setEstado((e) => ({ ...e, por, pagina: 1 }))} />
        {isLoading && !data ? <p role="status" className={SIN_DATOS}>Cargando…</p> : !filas.length ? <p className={SIN_DATOS}>{vacio}</p> : (
          <>
            <div className={`${DESPLAZA_TABLA} max-md:hidden`}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Persona</th>
                    <th scope="col" className={TH}>Checklist</th>
                    <th scope="col" className={TH}>Sucursal</th>
                    <th scope="col" className={TH}>Enviado</th>
                    <th scope="col" className={TH}>Puntualidad</th>
                    <th scope="col" className={TH}>Nota</th>
                    <th scope="col" className={TH_ACCIONES}><span className="sr-only">Revisar</span></th>
                  </tr>
                </thead>
                <tbody>
                  {filas.map((e) => (
                    <tr key={e.id} className={`${FILA_CLIC} ${ultimo === String(e.id) ? "bg-blue-50/60" : ""}`} data-envio={e.id} data-ultimo={ultimo === String(e.id) ? "" : undefined}
                      onClick={() => { abrir(e); router.push(rutaDe(e)); }}>
                      <td className={CELDA_NOMBRE}><span className="flex items-center gap-2"><Avatar persona={personaDe(e)} tam="size-7" />{e.persona}</span></td>
                      <td>{e.checklist}</td>
                      <td>{sucursalDe(e) || <span className="text-slate-300">—</span>}</td>
                      <td>{textoEnviado(e)}</td>
                      <td>{puntualidad(e)}</td>
                      <td>{nota(e)}</td>
                      <td className={CELDA_ACCIONES}>
                        <BotonTexto href={rutaDe(e)} variante="azul" Icono={false} onClick={(ev) => { ev.stopPropagation(); abrir(e); }} data-revisar aria-label={`Revisar «${e.checklist}» de ${e.persona}`}>Revisar</BotonTexto>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-slate-100 md:hidden" aria-label="Envíos por revisar" data-revisar-movil>
              {filas.map((e) => (
                <li key={e.id} className={`space-y-2 px-4 py-3.5 ${ultimo === String(e.id) ? "bg-blue-50/60" : ""}`} data-envio={e.id}>
                  <div className="flex items-start gap-3">
                    <Avatar persona={personaDe(e)} tam="size-9" />
                    <div className="min-w-0 flex-1">
                      <p className="m-0 truncate text-[15px] font-semibold text-slate-900">{e.persona}</p>
                      <p className="m-0 truncate text-[13px] text-slate-600">{e.checklist}{sucursalDe(e) ? ` · ${sucursalDe(e)}` : ""}</p>
                    </div>
                    <span className="text-[17px]">{nota(e)}</span>
                  </div>
                  <p className="m-0 flex flex-wrap items-center gap-2 text-[13px] text-slate-700">Enviado {textoEnviado(e)} {puntualidad(e)}</p>
                  <BotonTexto href={rutaDe(e)} variante="azul" Icono={false} className="w-full" onClick={() => abrir(e)} data-revisar aria-label={`Revisar «${e.checklist}» de ${e.persona}`}>Revisar</BotonTexto>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      {/* Para pruebas y lectores: cuántos envíos se ven con los filtros. */}
      <p className="sr-only" role="status" data-cuantos>{total === 1 ? "1 envío" : `${total} envíos`}</p>
    </div>
  );
}
