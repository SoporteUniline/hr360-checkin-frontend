"use client";
// Comunicados › Administrar, ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md y docs/homologacion.md;
// referencia: Permisos). Antes (maqueta «Main», 27/11/2026): 4 tarjetas de resumen, botones-filtro redondos, lista en
// rejilla y paginación abajo. Ahora, de arriba a abajo:
//   - EncabezadoPagina: título, descripción, selector de empresa y «+ Nuevo comunicado» (solo con permiso de editar);
//   - pestañas de Comunicados (PestanasComunicados, compartidas con el muro);
//   - ResumenFranja: publicados este mes (cifra) y, en la leyenda, Programados y Por aprobar (FILTRAN, como antes los
//     botones) más Lectura promedio y Confirmaciones pendientes (solo informan, como las tarjetas de antes);
//   - aviso «N publicaciones esperan tu aprobación» con «Revisar» (AvisoFicha);
//   - fila de filtros: buscador por título (se manda al pulsar Enter, como antes) y el filtro de siempre en un select;
//   - TARJETA_TABLA con BarraTabla arriba (paginación del servidor: el backend da 20 por página y no recibe tamaño, así que
//     no hay 10/50/100; tampoco había exportar) y la tabla de UNA línea por comunicado; acciones de fila: Ver
//     seguimiento y, en «Por aprobar», Aprobar y publicar / Rechazar (con su ventana de motivo). Picar el renglón abre
//     el seguimiento.
// En celular (< 768 px) cada comunicado es una tarjeta con lo mismo.
// Backend (sin cambios): GET /checador/comunicados, POST /:id/aprobar, POST /:id/rechazar.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Inbox, Pin, Plus, Search } from "lucide-react";
import axios from "@/lib/axios";
import { EncabezadoPagina } from "@/components/formulario";
import { SelectorEmpresa } from "@/components/nomina/comun";
import { Ventana } from "@/components/avisos/Ventana";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import {
  BUSCADOR, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, FILA_FILTROS, SECUNDARIO,
  SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE,
} from "@/components/tabla/estandar/estilos";
import {
  API, FILTROS_PANEL, LIMITES, RUTA_NUEVO, errorDe, etiquetaEstado, fechaRelativa, filtrarLocal,
  rutaSeguimiento, textoCanales, textoLectura, textoPara, textoTipo, urlListado,
} from "@/lib/comunicados/comunicados.mjs";
import PestanasComunicados from "./PestanasComunicados";
import { claseEtiqueta } from "./estandar";
import { AvisoError, Mensaje, botonPrimario, botonSecundario, entrada, get, opcionesSwr, useZona, useEmpresa, usePuedeEditar } from "./comun";

const POR_PAGINA = 20;
// Colores de la franja (los de Asistencias): Programados violeta, Por aprobar ámbar; los que solo informan, gris.
const COLOR = { programados: "#8b5cf6", por_aprobar: "#eab308", info: "#cbd5e1" };
const CONTROL_FILTRO = "h-9 min-w-[200px] rounded-xl border border-gray-200 bg-white px-3 text-[13px] font-semibold text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";
const CAMPO_BUSCAR = "h-9 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-[13px] text-slate-800 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";
// Un clic en un botón o enlace del renglón no abre el seguimiento.
const esControl = (e) => Boolean(e.target.closest("button, a, [role=menuitem], [data-no-row-click]"));

function DialogoRechazar({ item, alCerrar, alRechazar }) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const rechazar = async () => {
    if (!motivo.trim()) { setError("Escribe por qué no se publica (se le avisa a quien la escribió)."); return; }
    setEnviando(true);
    try { await alRechazar(motivo.trim()); alCerrar(); } catch (e) { setError(errorDe(e)); } finally { setEnviando(false); }
  };
  return (
    <Ventana abierta={Boolean(item)} onOpenChange={(o) => !o && alCerrar()} titulo="Rechazar publicación" descripcion={item?.titulo} className="sm:max-w-md">
      <div className="grid gap-3 px-4 pb-5 pt-3 sm:px-6">
        <label htmlFor="motivo-rechazo" className="text-sm font-semibold text-slate-800">Motivo</label>
        <textarea id="motivo-rechazo" rows={3} maxLength={LIMITES.motivo} value={motivo} onChange={(e) => { setMotivo(e.target.value); setError(null); }} aria-invalid={Boolean(error)} aria-describedby={error ? "motivo-rechazo-error" : undefined} className={`${entrada} py-2`} />
        {error ? <span id="motivo-rechazo-error" className="text-[13px] text-red-700">{error}</span> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={botonSecundario} onClick={alCerrar}>Cancelar</button>
          <button type="button" className={`${botonPrimario} bg-red-600 hover:bg-red-700`} disabled={enviando} onClick={rechazar}>{enviando ? "Rechazando…" : "Rechazar"}</button>
        </div>
      </div>
    </Ventana>
  );
}

// Acciones de la fila: Ver seguimiento siempre; en «Por aprobar» (con permiso), Aprobar y publicar y Rechazar.
function Acciones({ it, porAprobar, alAprobar, alRechazar }) {
  const acciones = [
    porAprobar ? { accion: "aprobar", etiqueta: "Aprobar y publicar", onClick: () => alAprobar(it), "data-accion-fila": "aprobar" } : null,
    porAprobar ? { accion: "rechazar", onClick: () => alRechazar(it), "data-accion-fila": "rechazar" } : null,
    { accion: "ver", etiqueta: "Ver seguimiento", href: rutaSeguimiento(it.id), "data-accion-fila": "ver" },
  ].filter(Boolean);
  return <AccionesFila acciones={acciones} max={4} />;
}

export default function PanelComunicados() {
  const router = useRouter();
  const empresa = useEmpresa();
  const tz = useZona();
  const editar = usePuedeEditar();
  const [filtro, setFiltro] = useState("todos");
  const [busqueda, setBusqueda] = useState("");
  const [q, setQ] = useState("");
  const [pagina, setPagina] = useState(1);
  const [rechazando, setRechazando] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const url = empresa.listo ? urlListado({ filtro, q, pagina, empresa: empresa.idEmpresa }) : null;
  const { data, error, isLoading, mutate } = useSWR(url, get, { ...opcionesSwr, keepPreviousData: true });
  const resumen = data?.resumen ?? {};
  const items = filtrarLocal(data?.items ?? [], filtro);
  const total = Number(data?.total ?? items.length);
  const porPagina = Number(data?.por_pagina) || POR_PAGINA;
  const porAprobar = filtro === "por_aprobar";
  const pendientes = Number(resumen.pendientes_aprobacion) || 0;
  const elegir = (f) => { setFiltro(f); setPagina(1); };
  const conEmpresa = (cuerpo = {}) => (empresa.idEmpresa ? { ...cuerpo, empresa: empresa.idEmpresa } : cuerpo);
  const opciones = { tz };
  const aprobable = (it) => editar && porAprobar && it.estado === "pendiente_aprobacion";

  const aprobar = async (it) => {
    setMensaje(null);
    try { await axios.post(`${API}/${it.id}/aprobar`, conEmpresa()); setMensaje({ tipo: "ok", texto: `«${it.titulo}» quedó publicada en el muro.` }); await mutate(); }
    catch (e) { setMensaje({ tipo: "error", texto: errorDe(e) }); }
  };
  const rechazar = async (motivo) => {
    await axios.post(`${API}/${rechazando.id}/rechazar`, conEmpresa({ motivo }));
    setMensaje({ tipo: "ok", texto: `«${rechazando.titulo}» no se publicó; se le avisó a quien la escribió.` });
    await mutate();
  };

  // Franja: cifra = publicados este mes; Programados y Por aprobar filtran (otro clic en el activo vuelve a «Todos»).
  // Lectura promedio y Confirmaciones pendientes solo se leen (lo mismo que mostraban las tarjetas, tarjetasResumen()).
  const alternar = (f) => elegir(filtro === f ? "todos" : f);
  const valor = (v) => (v == null ? "—" : v);
  const segmentos = [
    { id: "programados", dato: "programados", label: "Programados", n: valor(resumen.programados), color: COLOR.programados, activo: filtro === "programados", onClick: () => alternar("programados") },
    { id: "por_aprobar", dato: "por_aprobar", label: "Por aprobar", n: pendientes, color: COLOR.por_aprobar, activo: porAprobar, onClick: () => alternar("por_aprobar") },
    { id: "lectura_promedio", dato: "lectura_promedio", label: "Lectura promedio", n: resumen.lectura_promedio == null ? "—" : `${Math.round(Number(resumen.lectura_promedio))} %`, color: COLOR.info, enBarra: false },
    { id: "confirmaciones_pendientes", dato: "confirmaciones_pendientes", label: "Confirmaciones pendientes", n: resumen.confirmaciones_pendientes == null ? "—" : `${resumen.confirmaciones_pendientes} ${Number(resumen.confirmaciones_pendientes) === 1 ? "persona" : "personas"}`, color: COLOR.info, enBarra: false },
  ];
  const vacio = porAprobar ? "No hay publicaciones por aprobar." : q ? "Nada coincide con tu búsqueda." : "Aún no hay comunicados. Publica el primero con «Nuevo comunicado».";

  let cuerpo = null;
  if (isLoading && !data) {
    cuerpo = <p role="status" className={SIN_DATOS}>Cargando comunicados…</p>;
  } else if (data && !items.length) {
    cuerpo = (
      <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
        <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><Inbox className="h-5 w-5" /></span>
        <p className="m-0 text-[13px] text-slate-500">{vacio}</p>
      </div>
    );
  } else if (items.length) {
    cuerpo = (
      <>
        {/* Escritorio y tableta: una línea por comunicado. */}
        <div className={`hidden md:block ${DESPLAZA_TABLA}`}>
          <table className="w-full border-collapse" data-tabla-comunicados>
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th scope="col" className={TH_NOMBRE}>Comunicado</th>
                <th scope="col" className={TH}>Estado</th>
                {porAprobar ? <th scope="col" className={TH}>Escrita por</th> : null}
                <th scope="col" className={TH}>Tipo</th>
                <th scope="col" className={TH}>Para</th>
                <th scope="col" className={TH}>Canales</th>
                <th scope="col" className={TH}>Lectura</th>
                <th scope="col" className={TH}>Fecha</th>
                <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => {
                const etq = etiquetaEstado(it);
                return (
                  <tr key={it.id} data-comunicado={it.id} className={FILA_CLIC} onClick={(e) => { if (!esControl(e)) router.push(rutaSeguimiento(it.id)); }}>
                    <td className={CELDA_NOMBRE} data-col="titulo">
                      <span className="inline-flex max-w-[340px] items-center gap-1.5" title={it.titulo}>
                        {it.fijado ? <Pin className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" aria-label="Fijado en el muro" /> : null}
                        <Link href={rutaSeguimiento(it.id)} className="truncate text-slate-800 no-underline hover:text-brand">{it.titulo}</Link>
                      </span>
                    </td>
                    <td data-col="estado">{etq ? <span className={claseEtiqueta(etq)}>{etq.texto}</span> : null}</td>
                    {porAprobar ? <td data-col="autor">{it.autor?.nombre || <span className={SECUNDARIO}>—</span>}</td> : null}
                    <td data-col="tipo">{textoTipo(it.tipo)}</td>
                    <td data-col="para"><span className="block max-w-[220px] truncate" title={textoPara(it)}>{textoPara(it)}</span></td>
                    <td data-col="canales">{textoCanales(it.canales)}</td>
                    <td data-col="lectura" className="font-semibold text-slate-800" data-lectura>{textoLectura(it, opciones)}</td>
                    <td data-col="fecha">{fechaRelativa(it.publicado_en || it.publicar_en, opciones) || <span className={SECUNDARIO}>—</span>}</td>
                    <td className={CELDA_ACCIONES}><Acciones it={it} porAprobar={aprobable(it)} alAprobar={aprobar} alRechazar={setRechazando} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Celular: una tarjeta por comunicado (lo mismo que la tabla). */}
        <ul className="m-0 flex list-none flex-col p-0 md:hidden" aria-label="Comunicados">
          {items.map((it) => {
            const etq = etiquetaEstado(it);
            return (
              <li key={it.id} data-comunicado-movil={it.id} className="flex flex-col gap-1 border-t border-gray-100 px-4 py-3 text-[13px] text-slate-700 first:border-t-0">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                    {it.fijado ? <Pin className="h-3.5 w-3.5 shrink-0 text-[#2563EB]" aria-label="Fijado en el muro" /> : null}
                    <Link href={rutaSeguimiento(it.id)} className="flex min-h-11 items-center break-words text-slate-800 no-underline">{it.titulo}</Link>
                  </span>
                  {etq ? <span className={`${claseEtiqueta(etq)} mt-3`}>{etq.texto}</span> : null}
                </div>
                {it.autor?.nombre && porAprobar ? <span className={SECUNDARIO}>Escrita por {it.autor.nombre}</span> : null}
                <span>{textoTipo(it.tipo)} · {textoPara(it)}</span>
                <span className={SECUNDARIO}>{textoCanales(it.canales)}</span>
                <span className="font-semibold text-slate-800">{textoLectura(it, opciones)}</span>
                <span className={SECUNDARIO}>{fechaRelativa(it.publicado_en || it.publicar_en, opciones) || "—"}</span>
                <div className="flex justify-end"><Acciones it={it} porAprobar={aprobable(it)} alAprobar={aprobar} alRechazar={setRechazando} /></div>
              </li>
            );
          })}
        </ul>
      </>
    );
  }

  return (
    <div className="space-y-5" data-pantalla="comunicados" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Comunicados"
        descripcion="Publica una vez y llega por la app, correo, notificación y aviso en el panel."
        acciones={(
          <>
            <SelectorEmpresa {...empresa} />
            {editar ? <BotonTexto accion="nuevo" Icono={Plus} variante="primario" href={RUTA_NUEVO} data-accion="nuevo">Nuevo comunicado</BotonTexto> : null}
          </>
        )}
      />
      <PestanasComunicados />

      <ResumenFranja cifra={valor(resumen.publicados_mes)} etiqueta={<>Publicados<br />este mes</>} segmentos={segmentos} cargando={isLoading && !data} />

      {pendientes > 0 && !porAprobar ? (
        <div data-aviso-aprobar>
          <AvisoFicha accion={{ texto: "Revisar", onClick: () => elegir("por_aprobar") }}>
            {pendientes === 1 ? "1 publicación de un empleado espera tu aprobación." : `${pendientes} publicaciones de empleados esperan tu aprobación.`}
          </AvisoFicha>
        </div>
      ) : null}

      <div className={FILA_FILTROS} data-filtros-comunicados>
        <form role="search" className={BUSCADOR} onSubmit={(e) => { e.preventDefault(); setQ(busqueda); setPagina(1); }}>
          <label htmlFor="buscar-comunicado" className="sr-only">Buscar comunicado</label>
          <Search className={BUSCADOR_ICONO} aria-hidden="true" />
          <input id="buscar-comunicado" type="search" placeholder="Buscar por título" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className={CAMPO_BUSCAR} />
        </form>
        <select aria-label="Filtrar comunicados" value={filtro} onChange={(e) => elegir(e.target.value)} className={CONTROL_FILTRO} data-filtro="comunicados">
          {FILTROS_PANEL.map((f) => (
            <option key={f.clave} value={f.clave}>{f.texto}{f.clave === "por_aprobar" && pendientes ? ` (${pendientes})` : ""}</option>
          ))}
        </select>
      </div>

      <Mensaje mensaje={mensaje} />
      <AvisoError error={error} porDefecto="No se pudieron cargar los comunicados." reintentar={mutate} />

      <section aria-label="Comunicados" className={TARJETA_TABLA} data-lista-comunicados>
        <BarraTabla page={pagina} limit={porPagina} total={total} onPageChange={setPagina} />
        {cuerpo}
      </section>

      <DialogoRechazar item={rechazando} alCerrar={() => setRechazando(null)} alRechazar={rechazar} />
    </div>
  );
}
