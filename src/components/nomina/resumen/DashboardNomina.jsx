"use client";

// Dashboard de nómina (29/11/2026, mockup aprobado «12 · Dashboard de nómina»; docs/nomina/dashboard.md). Pantalla de
// entrada del módulo (pestaña «Resumen»). Datos: GET /checador/nomina/resumen (agregado en el servidor). Al picar un
// departamento se vuelve a pedir con ?departamento= y TODO (tarjetas, gráfica, composición, horas extra, préstamos) queda
// filtrado; «Ver todos» lo quita. «Ver prenómina» y «Autorizar y timbrar» llevan al flujo de siempre del periodo (no se
// duplica la lógica de autorizar ni de timbrar).
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Banknote, ClipboardCheck, Clock, PieChart, Users, X } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import SelectorSuave from "@/components/lista/SelectorSuave";
import EtiquetaEstado from "@/components/formulario/EtiquetaEstado";
import { SelectorEmpresa, useEmpresaNomina } from "@/components/nomina/comun";
import { ModuloNomina, Cargando, ErrorCarga, Vacio } from "@/components/nomina/ModuloNomina";
import GraficaCostoPeriodos from "./GraficaCostoPeriodos";
import {
  COLORES, barrasDepartamentos, descripcion, dinero, enlaces, listaAvisos, notaCosto, personas, segmentos, textoTimbrado, textoVariacion, vistas,
} from "@/lib/nomina/resumen.mjs";

const get = (url) => axios.get(url).then((r) => r.data);

function Tarjeta({ titulo, valor, de = null, nota = null, notaTono = "apagado", dinero: esDinero = false, clave }) {
  const tonos = { apagado: "text-texto-apagado", aviso: "font-semibold text-estado-aviso-texto" };
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-[18px] bg-suave px-4 py-3.5 lg:px-[18px] lg:py-4" data-tarjeta-resumen={clave}>
      <p className="m-0 text-etiqueta font-semibold text-texto-apagado">{titulo}</p>
      <p className={`m-0 font-titulo text-[26px] font-bold leading-tight tabular-nums sm:text-[30px] xl:text-[32px] ${esDinero ? "text-brand" : "text-navy"}`} data-valor>
        {valor}{de ? <span className="ml-1.5 text-[18px] font-semibold text-texto-apagado">{de}</span> : null}
      </p>
      {nota ? <p className={`m-0 text-[15px] ${tonos[notaTono] ?? tonos.apagado}`} data-chico>{nota}</p> : null}
    </div>
  );
}

function Seccion({ titulo, icono: Icono, accion = null, children, className = "", ...resto }) {
  return (
    <section className={`flex min-w-0 flex-col gap-3.5 rounded-tarjeta bg-suave p-4 lg:p-[22px] ${className}`} {...resto}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {Icono ? <span aria-hidden="true" className="grid size-icono-seccion shrink-0 place-items-center rounded-icono-seccion bg-icono-seccion text-brand"><Icono className="size-[22px]" /></span> : null}
          <h2 className="m-0 font-titulo text-titulo-seccion font-bold text-navy">{titulo}</h2>
        </div>
        {accion}
      </div>
      {children}
    </section>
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
      {ir.prenomina ? <Button asChild variant="outline"><Link href={ir.prenomina} data-ver-prenomina>Ver prenómina</Link></Button> : <Button variant="outline" disabled>Ver prenómina</Button>}
      {ir.autorizar ? <Button asChild><Link href={ir.autorizar} data-autorizar-timbrar>Autorizar y timbrar</Link></Button> : <Button disabled>Autorizar y timbrar</Button>}
    </>
  );

  let contenido;
  if (error) contenido = <ErrorCarga error={error} texto="No se pudo cargar el resumen de nómina." />;
  else if (!data || (isLoading && !data)) contenido = <Cargando texto="Cargando el resumen…" />;
  else if (data.vacio) {
    contenido = (
      <Vacio titulo="Aún no hay nóminas." texto="Cuando calcules la primera nómina aquí verás cuánto cuesta, a dónde se va el dinero y qué revisar antes de autorizar.">
        <Button asChild><Link href="/panel/nomina/nominas">Ir a Nóminas</Link></Button>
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
      <div className={`flex flex-col gap-5 transition-opacity ${isValidating ? "opacity-80" : ""}`} aria-busy={isValidating} data-dashboard-cargado>
        {depto ? (
          <div role="status" className="flex flex-wrap items-center gap-3 self-start rounded-[12px] bg-icono-seccion px-4 py-2 text-cuerpo text-estado-info-texto" data-filtrado>
            <span>Filtrado: <b>{depto}</b></span>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => setDepto(null)} className="inline-flex min-h-12 items-center gap-1 font-semibold text-brand hover:text-brand-hover lg:min-h-10" data-ver-todos>
              <X aria-hidden="true" className="size-4" /> Ver todos
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 xl:grid-cols-5" data-tarjetas>
          <div className="col-span-2 xl:col-span-1">
            <Tarjeta clave="costo" titulo="Costo total para la empresa" valor={dinero(t.costo)} dinero nota={variacion ?? notaCosto(t)} />
          </div>
          <Tarjeta clave="neto" titulo="Neto a pagar" valor={dinero(t.neto)} nota={`A ${personas(t.personas)}`} />
          <Tarjeta clave="isr" titulo="ISR retenido" valor={dinero(t.isr)} nota={t.recibos_formales ? "Ya con subsidio para el empleo" : "Sin nómina formal"} />
          <Tarjeta clave="imss" titulo="IMSS (trabajador + patrón)" valor={dinero(t.imss)} nota={t.recibos_formales ? `Trabajador ${dinero(t.imss_obrero)} · patrón ${dinero(t.imss_patronal)}` : "Sin nómina formal"} />
          <Tarjeta clave="timbrados" titulo="Recibos timbrados" valor={tim.valor} de={tim.de} nota={tim.nota} notaTono="aviso" />
        </div>
        {variacion ? <p className="-mt-2 m-0 text-[15px] text-texto-apagado" data-chico data-nota-costo>{notaCosto(t)}.</p> : null}

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <section className="flex min-w-0 flex-col gap-3.5 rounded-tarjeta bg-suave p-4 lg:p-[22px]" data-seccion="tendencia">
            <GraficaCostoPeriodos tendencia={data.tendencia}
              titulo={data.vista === "periodo" ? "Costo de nómina · últimos 12 periodos" : data.vista === "mes" ? "Costo de nómina · últimos 12 meses" : `Costo de nómina por mes · ${ref?.fecha_fin?.slice(0, 4) ?? ""}`} />
          </section>

          <Seccion titulo="Por departamento" icono={Users} data-seccion="departamentos"
            accion={depto ? <button type="button" onClick={() => setDepto(null)} className="min-h-12 shrink-0 text-boton font-semibold text-brand hover:text-brand-hover lg:min-h-10">Ver todos</button> : null}>
            <div className="flex flex-col gap-1.5 rounded-seccion bg-white p-2.5 lg:p-3" role="group" aria-label="Costo por departamento: pica uno para filtrar todo el resumen">
              {deptos.length ? deptos.map((d) => {
                const elegido = depto === d.nombre;
                const apagado = depto && !elegido;
                return (
                  <button key={d.nombre} type="button" aria-pressed={elegido} onClick={() => elegir(d.nombre)} data-depto={d.nombre}
                    className={`flex min-h-12 w-full flex-col gap-1.5 rounded-[10px] px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${elegido ? "bg-icono-seccion" : "hover:bg-suave"}`}>
                    <span className="flex w-full items-baseline justify-between gap-3 text-cuerpo font-semibold text-navy">
                      <span className="min-w-0 truncate">{d.nombre}</span>
                      <span className="shrink-0 tabular-nums">{dinero(d.costo)}</span>
                    </span>
                    <span aria-hidden="true" className="block h-2.5 w-full rounded-full bg-[#EEF0F7]">
                      <span className="block h-2.5 rounded-full" style={{ width: `${d.ancho}%`, background: apagado ? COLORES.apagado : COLORES.neto }} />
                    </span>
                    <span className="text-[15px] text-texto-apagado" data-chico>{personas(d.personas)}</span>
                  </button>
                );
              }) : <p className="m-0 p-2 text-cuerpo text-texto-apagado">Sin recibos en este periodo.</p>}
            </div>
          </Seccion>
        </div>

        <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
          <Seccion titulo="¿A dónde se va el dinero?" icono={PieChart} data-seccion="composicion">
            <div className="flex flex-col gap-3 rounded-seccion bg-white p-4 lg:p-[18px]">
              {partes.length ? (
                <>
                  <div className="flex h-[18px] gap-[2px] overflow-hidden rounded-full" role="img" aria-label={`Composición del costo: ${partes.map((p) => `${p.texto} ${p.porcentaje} %`).join(", ")}.`}>
                    {partes.filter((p) => p.porcentaje > 0).map((p) => <span key={p.clave} title={`${p.texto}: ${p.porcentaje} %`} style={{ width: `${p.porcentaje}%`, background: p.color }} />)}
                  </div>
                  <ul className="m-0 grid list-none grid-cols-1 gap-x-4 gap-y-2 p-0 sm:grid-cols-2">
                    {partes.map((p) => (
                      <li key={p.clave} className="flex items-start gap-2 text-cuerpo text-texto" data-parte={p.clave}>
                        <span aria-hidden="true" className="mt-1.5 size-2.5 shrink-0 rounded-[3px]" style={{ background: p.color }} />
                        <span><b className="tabular-nums">{p.porcentaje.toLocaleString("es-MX")} %</b> {p.texto}<span className="block text-[15px] tabular-nums text-texto-apagado" data-chico>{dinero(p.importe)}</span></span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : <p className="m-0 text-cuerpo text-texto-apagado">Sin importes en este periodo.</p>}
            </div>
          </Seccion>

          <Seccion titulo="Horas extra y préstamos" icono={Clock} data-seccion="extras">
            <div className="grid grid-cols-2 gap-3 rounded-seccion bg-white p-4 lg:p-[18px]">
              <div data-horas-extra>
                <p className="m-0 text-[15px] text-texto-apagado" data-chico>Horas extra</p>
                <p className="m-0 font-titulo text-[28px] font-bold leading-tight tabular-nums text-navy">{data.horas_extra.horas.toLocaleString("es-MX")} h</p>
                <p className="m-0 text-[15px] text-texto-apagado" data-chico>{dinero(data.horas_extra.importe)} · {personas(data.horas_extra.personas)}</p>
              </div>
              <div data-prestamos>
                <p className="m-0 text-[15px] text-texto-apagado" data-chico>Préstamos activos</p>
                <p className="m-0 font-titulo text-[28px] font-bold leading-tight tabular-nums text-navy">{data.prestamos.activos}</p>
                <p className="m-0 text-[15px] text-texto-apagado" data-chico>{dinero(data.prestamos.descuento)} se descuentan</p>
              </div>
              <Link href="/panel/nomina/prestamos" className="col-span-2 text-[15px] font-semibold text-brand no-underline hover:text-brand-hover" data-chico>Ver préstamos →</Link>
            </div>
          </Seccion>

          <Seccion titulo="Antes de autorizar" icono={ClipboardCheck} className="lg:col-span-2 xl:col-span-1" data-seccion="antes">
            <div className="rounded-seccion bg-white px-4 py-1 lg:px-[18px]">
              {ref ? <p className="m-0 border-b border-[#F0F1F6] py-2.5 text-[15px] text-texto-apagado" data-chico>{ref.texto}</p> : null}
              {avisos.length ? (
                <ul className="m-0 max-h-[420px] list-none overflow-y-auto p-0" data-avisos>
                  {avisos.map((a, i) => (
                    <li key={`${a.clave}-${i}`} className="flex flex-col gap-1 border-b border-[#F0F1F6] py-2.5 last:border-b-0" data-aviso={a.clave} data-nivel={a.nivel}>
                      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                        <span className="min-w-[60%] flex-1 text-cuerpo text-texto">{a.texto}</span>
                        <EtiquetaEstado tono={a.tono} className="shrink-0">{a.etiqueta}</EtiquetaEstado>
                      </div>
                      {a.personas?.length ? <span className="text-[15px] text-texto-apagado" data-chico>{a.personas.slice(0, 4).map((p) => p.nombre).join(", ")}{a.personas.length > 4 ? ` y ${a.personas.length - 4} más` : ""}</span> : null}
                      {a.enlace?.href ? <Link href={a.enlace.href} className="self-start text-[15px] font-semibold text-brand no-underline hover:text-brand-hover" data-chico data-enlace-aviso>{a.enlace.texto} →</Link> : null}
                    </li>
                  ))}
                </ul>
              ) : <p className="m-0 py-3 text-cuerpo text-texto-apagado">Nada pendiente.</p>}
            </div>
          </Seccion>
        </div>
        <p className="m-0 flex items-center gap-2 text-[15px] text-texto-apagado" data-chico>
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
