"use client";

// Dashboard de nómina (29/11/2026, mockup aprobado «12 · Dashboard de nómina»; docs/nomina/dashboard.md). Pantalla de
// entrada del módulo (pestaña «Resumen»). Datos: GET /checador/nomina/resumen (agregado en el servidor). Al picar un
// departamento se vuelve a pedir con ?departamento= y TODO (tarjetas, gráfica, composición, horas extra, préstamos) queda
// filtrado; «Ver todos» lo quita. «Ver prenómina» y «Autorizar y timbrar» llevan al flujo de siempre del periodo (no se
// duplica la lógica de autorizar ni de timbrar).
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Banknote, X } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import SelectorSuave from "@/components/lista/SelectorSuave";
import { etiqueta } from "@/components/tabla/estandar/estilos";
import { SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BOTON_NOMINA, FranjaCifras, SelectorEmpresa, useEmpresaNomina } from "@/components/nomina/comun";
import { ModuloNomina, Cargando, ErrorCarga, Vacio } from "@/components/nomina/ModuloNomina";
import GraficaCostoPeriodos from "./GraficaCostoPeriodos";
import {
  COLORES, barrasDepartamentos, descripcion, dinero, enlaces, listaAvisos, notaCosto, personas, segmentos, textoTimbrado, textoVariacion, vistas,
} from "@/lib/nomina/resumen.mjs";

const get = (url) => axios.get(url).then((r) => r.data);

// (01/12/2026, homologación: docs/homologacion.md, «Tableros») Las 5 tarjetas grandes pasaron a una fila compacta de
// cifras (FranjaCifras) y las secciones son planas (SeccionFicha: título de 15 px, separador arriba, sin fondo azul-gris
// ni caja blanca adentro), con texto de 13 px. La gráfica se queda.
function Seccion({ titulo, accion = null, children, className = "", ...resto }) {
  return (
    <SeccionFicha titulo={titulo} acciones={accion} className={`min-w-0 ${className}`} {...resto}>
      {children}
    </SeccionFicha>
  );
}

export default function DashboardNomina() {
  const empresa = useEmpresaNomina();
  const [vista, setVista] = useState("periodo");
  const [depto, setDepto] = useState(null);
  const url = empresa.idEmpresa
    ? `/checador/nomina/resumen?${new URLSearchParams({ empresa: String(empresa.idEmpresa), vista, ...(depto ? { departamento: depto } : {}) })}`
    : null;
  // keepPreviousData: al picar un departamento la pantalla no parpadea mientras llega el filtro.
  const { data, error, isLoading, isValidating } = useSWR(url, get, { keepPreviousData: true, revalidateOnFocus: false });
  const ref = data?.referencia;
  const ir = enlaces(ref);
  const cambiarEmpresa = (id) => { setDepto(null); empresa.setIdEmpresa(id); };
  const elegir = (nombre) => setDepto((d) => (d === nombre ? null : nombre));

  const acciones = (
    <>
      <SelectorEmpresa {...empresa} setIdEmpresa={cambiarEmpresa} />
      <SelectorSuave etiqueta="Periodo del resumen" opciones={vistas(ref?.periodicidad)} valor={vista} alCambiar={setVista} />
      {ir.prenomina ? <Button asChild variant="outline" className={BOTON_NOMINA}><Link href={ir.prenomina} data-ver-prenomina>Ver prenómina</Link></Button> : <Button variant="outline" className={BOTON_NOMINA} disabled>Ver prenómina</Button>}
      {ir.autorizar ? <Button asChild className={BOTON_NOMINA}><Link href={ir.autorizar} data-autorizar-timbrar>Autorizar y timbrar</Link></Button> : <Button className={BOTON_NOMINA} disabled>Autorizar y timbrar</Button>}
    </>
  );

  let contenido;
  if (error) contenido = <ErrorCarga error={error} texto="No se pudo cargar el resumen de nómina." />;
  else if (!data || (isLoading && !data)) contenido = <Cargando texto="Cargando el resumen…" />;
  else if (data.vacio) {
    contenido = (
      <Vacio titulo="Aún no hay nóminas." texto="Cuando calcules la primera nómina aquí verás cuánto cuesta, a dónde se va el dinero y qué revisar antes de autorizar.">
        <Button asChild className={BOTON_NOMINA}><Link href="/panel/nomina/nominas">Ir a Nóminas</Link></Button>
      </Vacio>
    );
  } else {
    const t = data.tarjetas;
    const variacion = textoVariacion(t.variacion, data.vista);
    const tim = textoTimbrado(t);
    const deptos = barrasDepartamentos(data.departamentos);
    const partes = segmentos(t.composicion);
    const avisos = listaAvisos(data.antes_de_autorizar);
    contenido = (
      <div className={`flex flex-col gap-5 text-[13px] text-slate-700 transition-opacity ${isValidating ? "opacity-80" : ""}`} aria-busy={isValidating} data-dashboard-cargado>
        {depto ? (
          <div role="status" className="flex flex-wrap items-center gap-2 self-start rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-[13px] text-blue-900" data-filtrado>
            <span>Filtrado: <b>{depto}</b></span>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => setDepto(null)} className="inline-flex min-h-9 items-center gap-1 font-semibold text-[#2563eb] hover:underline" data-ver-todos>
              <X aria-hidden="true" className="size-4" /> Ver todos
            </button>
          </div>
        ) : null}

        <div>
          <FranjaCifras data-tarjetas items={[
            { clave: "costo", etiqueta: "Costo total para la empresa", valor: dinero(t.costo), tono: "dinero", nota: variacion ?? notaCosto(t), atributos: { "data-tarjeta-resumen": "costo" } },
            { clave: "neto", etiqueta: "Neto a pagar", valor: dinero(t.neto), nota: `A ${personas(t.personas)}`, atributos: { "data-tarjeta-resumen": "neto" } },
            { clave: "isr", etiqueta: "ISR retenido", valor: dinero(t.isr), nota: t.recibos_formales ? "Ya con subsidio para el empleo" : "Sin nómina formal", atributos: { "data-tarjeta-resumen": "isr" } },
            { clave: "imss", etiqueta: "IMSS (trabajador + patrón)", valor: dinero(t.imss), nota: t.recibos_formales ? `Trabajador ${dinero(t.imss_obrero)} · patrón ${dinero(t.imss_patronal)}` : "Sin nómina formal", atributos: { "data-tarjeta-resumen": "imss" } },
            { clave: "timbrados", etiqueta: "Recibos timbrados", valor: <>{tim.valor}{tim.de ? <span className="ml-1 font-semibold text-slate-500">{tim.de}</span> : null}</>, nota: tim.nota ? <span className="font-semibold text-amber-700">{tim.nota}</span> : null, atributos: { "data-tarjeta-resumen": "timbrados" } },
          ]} />
          {variacion ? <p className="m-0 mt-2 text-[12px] text-slate-500" data-chico data-nota-costo>{notaCosto(t)}.</p> : null}
        </div>

        <div className="grid gap-x-8 gap-y-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <section className="min-w-0 border-t border-slate-100 pt-5" data-seccion="tendencia">
            <GraficaCostoPeriodos tendencia={data.tendencia}
              titulo={data.vista === "periodo" ? "Costo de nómina · últimos 12 periodos" : data.vista === "mes" ? "Costo de nómina · últimos 12 meses" : `Costo de nómina por mes · ${ref?.fecha_fin?.slice(0, 4) ?? ""}`} />
          </section>

          <Seccion titulo="Por departamento" data-seccion="departamentos"
            accion={depto ? <button type="button" onClick={() => setDepto(null)} className="min-h-9 shrink-0 text-[13px] font-semibold text-[#2563eb] hover:underline">Ver todos</button> : null}>
            <div className="flex flex-col gap-1" role="group" aria-label="Costo por departamento: pica uno para filtrar todo el resumen">
              {deptos.length ? deptos.map((d) => {
                const elegido = depto === d.nombre;
                const apagado = depto && !elegido;
                return (
                  <button key={d.nombre} type="button" aria-pressed={elegido} onClick={() => elegir(d.nombre)} data-depto={d.nombre}
                    className={`flex w-full flex-col gap-1.5 rounded-lg px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/40 ${elegido ? "bg-blue-50" : "hover:bg-slate-50"}`}>
                    <span className="flex w-full items-baseline justify-between gap-3 text-[13px] font-semibold text-slate-800">
                      <span className="min-w-0 truncate">{d.nombre}</span>
                      <span className="shrink-0 tabular-nums">{dinero(d.costo)}</span>
                    </span>
                    <span aria-hidden="true" className="block h-2 w-full rounded-full bg-slate-100">
                      <span className="block h-2 rounded-full" style={{ width: `${d.ancho}%`, background: apagado ? COLORES.apagado : COLORES.neto }} />
                    </span>
                    <span className="text-[12px] text-slate-500" data-chico>{personas(d.personas)}</span>
                  </button>
                );
              }) : <p className="m-0 p-2 text-slate-500">Sin recibos en este periodo.</p>}
            </div>
          </Seccion>
        </div>

        <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2 xl:grid-cols-3">
          <Seccion titulo="¿A dónde se va el dinero?" data-seccion="composicion">
            <div className="flex flex-col gap-3">
              {partes.length ? (
                <>
                  <div className="flex h-3.5 gap-[2px] overflow-hidden rounded-full" role="img" aria-label={`Composición del costo: ${partes.map((p) => `${p.texto} ${p.porcentaje} %`).join(", ")}.`}>
                    {partes.filter((p) => p.porcentaje > 0).map((p) => <span key={p.clave} title={`${p.texto}: ${p.porcentaje} %`} style={{ width: `${p.porcentaje}%`, background: p.color }} />)}
                  </div>
                  <ul className="m-0 grid list-none grid-cols-1 gap-x-4 gap-y-2 p-0 sm:grid-cols-2">
                    {partes.map((p) => (
                      <li key={p.clave} className="flex items-start gap-2 text-slate-700" data-parte={p.clave}>
                        <span aria-hidden="true" className="mt-1 size-2.5 shrink-0 rounded-[3px]" style={{ background: p.color }} />
                        <span><b className="tabular-nums text-slate-900">{p.porcentaje.toLocaleString("es-MX")} %</b> {p.texto}<span className="block text-[12px] tabular-nums text-slate-500" data-chico>{dinero(p.importe)}</span></span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : <p className="m-0 text-slate-500">Sin importes en este periodo.</p>}
            </div>
          </Seccion>

          <Seccion titulo="Horas extra y préstamos" data-seccion="extras">
            <dl className="m-0 grid grid-cols-2 gap-x-8 gap-y-3">
              <div data-horas-extra>
                <dt className="text-slate-500">Horas extra</dt>
                <dd className="m-0 mt-0.5 text-[15px] font-bold tabular-nums text-slate-900">{data.horas_extra.horas.toLocaleString("es-MX")} h</dd>
                <dd className="m-0 text-[12px] text-slate-500" data-chico>{dinero(data.horas_extra.importe)} · {personas(data.horas_extra.personas)}</dd>
              </div>
              <div data-prestamos>
                <dt className="text-slate-500">Préstamos activos</dt>
                <dd className="m-0 mt-0.5 text-[15px] font-bold tabular-nums text-slate-900">{data.prestamos.activos}</dd>
                <dd className="m-0 text-[12px] text-slate-500" data-chico>{dinero(data.prestamos.descuento)} se descuentan</dd>
              </div>
            </dl>
            <Link href="/panel/nomina/prestamos" className="mt-3 inline-block font-semibold text-[#2563eb] no-underline hover:underline" data-chico>Ver préstamos →</Link>
          </Seccion>

          <Seccion titulo="Antes de autorizar" className="lg:col-span-2 xl:col-span-1" data-seccion="antes">
            <div>
              {ref ? <p className="m-0 border-b border-slate-100 pb-2.5 text-slate-500" data-chico>{ref.texto}</p> : null}
              {avisos.length ? (
                <ul className="m-0 max-h-[420px] list-none overflow-y-auto p-0" data-avisos>
                  {avisos.map((a, i) => (
                    <li key={`${a.clave}-${i}`} className="flex flex-col gap-1 border-b border-slate-100 py-2.5 last:border-b-0" data-aviso={a.clave} data-nivel={a.nivel}>
                      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                        <span className="min-w-[60%] flex-1 text-slate-700">{a.texto}</span>
                        <span className={`${etiqueta(a.tono)} shrink-0`} data-estado={a.tono}>{a.etiqueta}</span>
                      </div>
                      {a.personas?.length ? <span className="text-[12px] text-slate-500" data-chico>{a.personas.slice(0, 4).map((p) => p.nombre).join(", ")}{a.personas.length > 4 ? ` y ${a.personas.length - 4} más` : ""}</span> : null}
                      {a.enlace?.href ? <Link href={a.enlace.href} className="self-start font-semibold text-[#2563eb] no-underline hover:underline" data-chico data-enlace-aviso>{a.enlace.texto} →</Link> : null}
                    </li>
                  ))}
                </ul>
              ) : <p className="m-0 py-3 text-slate-500">Nada pendiente.</p>}
            </div>
          </Seccion>
        </div>
        <p className="m-0 flex items-center gap-2 text-[12px] text-slate-500" data-chico>
          <Banknote aria-hidden="true" className="size-4" />
          Costo = percepciones + IMSS patronal (con nómina formal). Sin INFONAVIT ni impuesto sobre nómina estatal.
        </p>
      </div>
    );
  }

  return (
    <div data-vista="dashboard-nomina">
      <ModuloNomina acciones={acciones} descripcion={data && !data.vacio ? descripcion(data) : undefined}>
        {contenido}
      </ModuloNomina>
    </div>
  );
}
