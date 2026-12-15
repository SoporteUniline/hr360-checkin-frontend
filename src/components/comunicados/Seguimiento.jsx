"use client";
// Seguimiento de lectura de un comunicado, ESTÁNDAR DE FICHAS ADAMIA (01/12/2026, docs/estandar-fichas.md y
// docs/homologacion.md; referencia: permisos/[id]). Antes (maqueta «Seguimiento», 27/11/2026): encabezado con 6 botones,
// 4 tarjetas de cifras, lista en rejilla y una columna derecha con «Así lo ven» y «Entregas por canal» en tarjetas.
// Ahora, de arriba a abajo y sin tarjetas dentro de tarjetas:
//   EncabezadoFicha: «← Comunicados», título, estado (etiqueta) y la línea de siempre (nivel, para quién, cuándo, quién).
//     A la vista: Editar (borrador/programado), Aprobar y publicar / Rechazar (post de un empleado) y «Recordar a los N que
//     faltan» (primario). En «⋯»: Fijar/Desfijar del muro, Descargar constancia (PDF) y Archivar.
//   FranjaDatos: Tipo, Para y las cifras de lectura (confirmaron, lo abrieron sin confirmar / lo vieron, no lo han
//     abierto, sin canal), cada una con data-dato=<clave> (antes data-kpi).
//   AvisoFicha: por qué aún no hay lista (programado, por aprobar o borrador).
//   Secciones planas: Destinatarios (pestañas Faltan / Confirmaron / Todos, tabla estándar con BarraTabla y la acción
//     «Marcar avisado en persona»), Así lo ven (Campos) y Entregas por canal (tabla).
// Quién confirmó, quién lo abrió sin confirmar, quién no lo ha abierto y quién no tiene canal (avisar en persona); recordar
// a los que faltan (1 vez por hora), constancia PDF, entregas por canal y «así lo ven». También fijar en el muro (máx. 3),
// archivar, editar (borrador/programado) y aprobar/rechazar posts de empleados.
// Backend (sin cambios): GET /:id, GET /:id/destinatarios, POST /:id/recordar, POST /:id/destinatarios/:idEmpleado/
// avisado-persona, GET /:id/constancia.pdf, POST /:id/fijar, POST /:id/archivar, POST /:id/aprobar, POST /:id/rechazar.
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Archive, BellRing, ChevronLeft, Download, Loader2, Pin, PinOff, UserCheck } from "lucide-react";
import axios from "@/lib/axios";
import { Ventana } from "@/components/avisos/Ventana";
import { descargar } from "@/components/nomina/comun";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { Pestanas } from "@/components/tabla/estandar/Segmentado";
import { AvisoFicha, Campo, Campos, EncabezadoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE,
} from "@/components/tabla/estandar/estilos";
import {
  API, FILTROS_DESTINATARIOS, RUTA_PANEL, errorDe, etiquetaEstado, faltan, fechaRelativa, fotosDe, pdfDe, principal, rutaEditar, tarjetasSeguimiento,
  textoDestinatario, textoEntregas, textoTipo, totalesPestanas,
} from "@/lib/comunicados/comunicados.mjs";
import { tonoEtiqueta } from "./estandar";
import { AvisoError, Mensaje, TextoPlano, botonPrimario, botonSecundario, conEmpresa, get, opcionesSwr, useEmpresa, usePuedeEditar, useZona } from "./comun";

const POR_PAGINA = 50;

function Confirmar({ abierta, titulo, texto, accion, alCerrar, alConfirmar, peligro = false }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const ok = async () => { setEnviando(true); setError(null); try { await alConfirmar(); alCerrar(); } catch (e) { setError(errorDe(e)); } finally { setEnviando(false); } };
  return (
    <Ventana abierta={abierta} onOpenChange={(o) => !o && alCerrar()} titulo={titulo} className="sm:max-w-md">
      <div className="grid gap-3 px-4 pb-5 pt-3 sm:px-6">
        <p className="text-sm text-slate-700">{texto}</p>
        {error ? <p role="alert" className="text-[13px] text-red-700">{error}</p> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={botonSecundario} onClick={alCerrar}>Cancelar</button>
          <button type="button" className={`${botonPrimario} ${peligro ? "bg-red-600 hover:bg-red-700" : ""}`} disabled={enviando} onClick={ok}>{enviando ? "Un momento…" : accion}</button>
        </div>
      </div>
    </Ventana>
  );
}

function Destinatarios({ id, empresa, nivel, tz, lista, filtro, setFiltro, pagina, setPagina, alCambiar, puedeRecordar }) {
  const [mensaje, setMensaje] = useState(null);
  const { data, error, isLoading, mutate } = lista;
  const items = data?.items ?? [];
  const total = totalesPestanas(data?.conteos ?? {}, nivel);
  const filtros = nivel === "confirmacion" ? FILTROS_DESTINATARIOS : FILTROS_DESTINATARIOS.map((f) => ({ ...f, texto: { faltan: "Sin ver", confirmaron: "Ya lo vieron", todos: "Todos" }[f.clave] }));
  const enFiltro = Number(data?.total ?? total[filtro] ?? items.length);
  const porPagina = Number(data?.por_pagina) || POR_PAGINA;
  const avisado = async (d) => {
    setMensaje(null);
    try {
      await axios.post(`${API}/${encodeURIComponent(id)}/destinatarios/${encodeURIComponent(d.id_empleado)}/avisado-persona`, empresa ? { empresa } : {});
      setMensaje({ tipo: "ok", texto: `Quedó registrado que ${d.nombre} fue avisado en persona.` });
      await Promise.all([mutate(), alCambiar()]);
    } catch (e) { setMensaje({ tipo: "error", texto: errorDe(e) }); }
  };
  return (
    <SeccionFicha titulo="Destinatarios" primera data-destinatarios
      subtitulo="Si RH o el jefe lo marca «avisado en persona» queda registrado con su nombre y hora.">
      <div className="space-y-3">
        <div className="max-w-full overflow-x-auto [scrollbar-width:none]">
          <Pestanas opciones={filtros.map((f) => ({ id: f.clave, texto: `${f.texto} (${total[f.clave] ?? 0})` }))} valor={filtro}
            onElegir={(f) => { setFiltro(f); setPagina(1); }} etiqueta="Filtrar personas" />
        </div>
        <Mensaje mensaje={mensaje} />
        <AvisoError error={error} porDefecto="No se pudo cargar la lista." reintentar={mutate} />
        <div className={TARJETA_TABLA}>
          <BarraTabla page={pagina} limit={porPagina} total={enFiltro} onPageChange={setPagina} />
          {isLoading && !data ? <p role="status" className={SIN_DATOS}>Cargando…</p> : null}
          {data && !items.length ? <p className={SIN_DATOS}>{filtro === "faltan" ? "¡Nadie falta!" : "Sin personas en esta lista."}</p> : null}
          {items.length ? (
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse" data-tabla-destinatarios>
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Empleado</th>
                    <th scope="col" className={TH}>Puesto</th>
                    <th scope="col" className={TH}>Estado</th>
                    <th scope="col" className={TH}>Recordatorios</th>
                    {puedeRecordar ? <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th> : null}
                  </tr>
                </thead>
                <tbody>
                  {items.map((d) => {
                    const est = textoDestinatario(d, { tz });
                    const sinCanal = d.estado === "sin_canal" && !d.avisado_persona_en;
                    return (
                      <tr key={d.id_empleado} data-destinatario={d.id_empleado} className={FILA}>
                        <td className={CELDA_NOMBRE}>{d.nombre}</td>
                        <td>{d.puesto || <span className="text-slate-300">—</span>}</td>
                        <td className={`font-semibold ${est.tono}`}>{est.texto}</td>
                        <td>{d.estado === "confirmado" ? <span className="text-slate-300">—</span> : `${Number(d.recordatorios) || 0} ${Number(d.recordatorios) === 1 ? "recordatorio" : "recordatorios"}`}</td>
                        {puedeRecordar ? (
                          <td className={CELDA_ACCIONES}>
                            <AccionesFila acciones={[sinCanal ? { accion: "avisado", etiqueta: "Marcar avisado en persona", Icono: UserCheck, onClick: () => avisado(d) } : null].filter(Boolean)} />
                          </td>
                        ) : null}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      </div>
    </SeccionFicha>
  );
}

export default function Seguimiento({ id }) {
  const empresa = useEmpresa();
  const tz = useZona();
  const editar = usePuedeEditar();
  const url = empresa.listo ? conEmpresa(`${API}/${encodeURIComponent(id)}`, empresa.idEmpresa) : null;
  const { data, error, isLoading, mutate } = useSWR(url, get, opcionesSwr);
  const c = principal(data);
  const [mensaje, setMensaje] = useState(null);
  const [pregunta, setPregunta] = useState(null); // "archivar" | "rechazar"
  const [ocupado, setOcupado] = useState(null);
  const conf = c?.nivel === "confirmacion";
  const publicado = c?.estado === "publicado";
  const conLista = c && ["publicado", "archivado"].includes(c.estado);
  const [filtro, setFiltro] = useState(null);
  const filtroActual = filtro ?? (conf ? "faltan" : "todos");
  const [pagina, setPagina] = useState(1);
  const lista = useSWR(conLista ? conEmpresa(`${API}/${encodeURIComponent(id)}/destinatarios?filtro=${filtroActual}&pagina=${pagina}`, empresa.idEmpresa) : null, get, { ...opcionesSwr, keepPreviousData: true });
  const conteos = lista.data?.conteos ?? {};
  const nfaltan = faltan(conteos, c?.nivel);
  const cuerpoEmpresa = (x = {}) => (empresa.idEmpresa ? { ...x, empresa: empresa.idEmpresa } : x);

  const accion = async (clave, fn, ok) => {
    setOcupado(clave); setMensaje(null);
    try { await fn(); if (ok) setMensaje({ tipo: "ok", texto: ok }); await Promise.all([mutate(), lista.mutate()]); }
    catch (e) { setMensaje({ tipo: "error", texto: errorDe(e) }); }
    finally { setOcupado(null); }
  };
  const recordar = () => accion("recordar", () => axios.post(`${API}/${encodeURIComponent(id)}/recordar`, cuerpoEmpresa()), `Listo: le recordamos a ${nfaltan === 1 ? "la persona que falta" : `las ${nfaltan} personas que faltan`}.`);
  const fijar = () => accion("fijar", () => axios.post(`${API}/${encodeURIComponent(id)}/fijar`, cuerpoEmpresa({ fijado: !c.fijado })), c.fijado ? "Ya no está fijado en el muro." : "Fijado arriba del muro.");
  const aprobar = () => accion("aprobar", () => axios.post(`${API}/${encodeURIComponent(id)}/aprobar`, cuerpoEmpresa()), "Publicado en el muro.");
  const constancia = () => accion("constancia", () => descargar(axios, conEmpresa(`${API}/${encodeURIComponent(id)}/constancia.pdf`, empresa.idEmpresa), `constancia-comunicado-${id}.pdf`));

  if (isLoading && !data) return <p role="status" className="p-6 text-[13px] text-slate-500">Cargando comunicado…</p>;
  if (error || !c) return <div className="mx-auto max-w-3xl space-y-3 p-1"><Link href={RUTA_PANEL} className="inline-flex min-h-11 items-center gap-1 text-[13px] font-semibold text-[#2563eb]"><ChevronLeft className="size-4" aria-hidden="true" />Comunicados</Link><AvisoError error={error ?? { message: "x" }} porDefecto="Ese comunicado no existe o no lo puedes ver." reintentar={mutate} /></div>;

  const opciones = { tz };
  const conAdjuntos = { ...c, adjuntos: c.adjuntos ?? data?.adjuntos ?? [] };
  const fotos = fotosDe(conAdjuntos);
  const pdf = pdfDe(conAdjuntos);
  const entregas = c.entregas ?? data?.entregas;
  const linea = [conf ? "Requiere confirmación" : "Normal", c.audiencia_texto, c.publicado_en ? `publicado ${fechaRelativa(c.publicado_en, opciones).toLowerCase()}` : null, c.autor?.nombre ? `por ${c.autor.nombre}${c.autor.rol ? ` (${c.autor.rol})` : ""}` : null].filter(Boolean).join(" · ");
  const etq = etiquetaEstado(c);
  const estado = etq ? { texto: etq.texto, tono: tonoEtiqueta(etq) } : null;

  // A la vista: Editar, Aprobar/Rechazar y Recordar (la principal). Lo demás en «⋯» (mismas reglas de permiso que antes).
  const acciones = (
    <>
      {editar && c.estado === "pendiente_aprobacion" ? (
        <>
          <BotonTexto accion="rechazar" onClick={() => setPregunta("rechazar")} data-accion="rechazar" />
          <BotonTexto accion="aprobar" variante="primario" disabled={ocupado === "aprobar"} onClick={aprobar} data-accion="aprobar">Aprobar y publicar</BotonTexto>
        </>
      ) : null}
      {editar && ["borrador", "programado"].includes(c.estado) ? <BotonTexto accion="editar" variante="primario" href={rutaEditar(id)} data-accion="editar" /> : null}
      {editar && conf && publicado && nfaltan > 0 ? (
        <BotonTexto accion="recordar" Icono={BellRing} variante="primario" disabled={ocupado === "recordar"} onClick={recordar} data-accion="recordar">
          {ocupado === "recordar" ? "Enviando…" : `Recordar a ${nfaltan === 1 ? "la persona que falta" : `los ${nfaltan} que faltan`}`}
        </BotonTexto>
      ) : null}
      {ocupado === "constancia" ? <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-500" role="status"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Preparando constancia…</span> : null}
    </>
  );
  const menu = [
    editar && publicado ? { accion: "fijar", etiqueta: c.fijado ? "Desfijar del muro" : "Fijar en el muro", Icono: c.fijado ? PinOff : Pin, onClick: fijar, disabled: ocupado === "fijar" } : null,
    conf && publicado ? { accion: "descargar", etiqueta: "Descargar constancia (PDF)", Icono: Download, onClick: constancia, disabled: ocupado === "constancia" } : null,
    editar && publicado ? { accion: "archivar", etiqueta: "Archivar", Icono: Archive, onClick: () => setPregunta("archivar") } : null,
  ].filter(Boolean);

  const cifras = conLista ? tarjetasSeguimiento(conteos, c.nivel).map((t) => ({ etiqueta: t.texto, valor: <span className={t.tono}>{t.valor}</span>, destacado: true, dato: t.clave })) : [];

  return (
    <div className="space-y-5 text-slate-800" data-pantalla="seguimiento" data-estilo="ficha-estandar">
      <EncabezadoFicha
        volver={{ href: RUTA_PANEL, texto: "Comunicados" }}
        titulo={<span className="break-words">{c.titulo}</span>}
        migas={c.titulo}
        estado={estado}
        subtitulo={linea}
        acciones={acciones}
        menu={menu}
      />
      <Mensaje mensaje={mensaje} />

      <FranjaDatos datos={[
        { etiqueta: "Tipo", valor: textoTipo(c.tipo) },
        { etiqueta: "Para", valor: c.audiencia_texto || "Toda la empresa" },
        ...cifras,
      ]} />

      {!conLista ? (
        <AvisoFicha>
          {c.estado === "programado" ? "La lista de destinatarios se congela cuando se publique." : c.estado === "pendiente_aprobacion" ? "Publicación de un empleado: al aprobarla sale en el muro de toda la empresa." : "Aún no se publica."}
        </AvisoFicha>
      ) : null}

      <div className="space-y-5">
        {conLista ? <Destinatarios id={id} empresa={empresa.idEmpresa} nivel={c.nivel} tz={tz} lista={lista} filtro={filtroActual} setFiltro={setFiltro} pagina={pagina} setPagina={setPagina} alCambiar={mutate} puedeRecordar={editar && publicado} /> : null}

        <SeccionFicha titulo="Así lo ven" primera={!conLista} data-asi-lo-ven
          subtitulo={conf ? "La confirmación guarda fecha, hora, IP y dispositivo: sirve como evidencia ante una auditoría." : null}>
          <Campos columnas={3}>
            <Campo etiqueta="Tipo" valor={`${textoTipo(c.tipo)}${conf ? " · requiere confirmación" : ""}`} />
            <Campo etiqueta="Título" valor={c.titulo} />
            <Campo etiqueta="Adjuntos">
              {fotos.length || pdf || c.youtube_id ? (
                <span className="flex flex-wrap gap-x-3 gap-y-1">
                  {fotos.length ? <span>{fotos.length === 1 ? "1 foto" : `${fotos.length} fotos`}</span> : null}
                  {pdf ? <a href={pdf.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#2563EB] hover:underline">Adjunto: {pdf.nombre || "documento.pdf"}</a> : null}
                  {c.youtube_id ? <span>Video de YouTube incrustado</span> : null}
                </span>
              ) : null}
            </Campo>
          </Campos>
          <dl className="mt-4">
            <dt className="text-[13px] text-slate-500">Mensaje</dt>
            <dd className="mt-0.5"><TextoPlano className="text-[13px] leading-relaxed text-slate-800">{c.cuerpo}</TextoPlano></dd>
          </dl>
        </SeccionFicha>

        {entregas ? (
          <SeccionFicha titulo="Entregas por canal" data-entregas>
            <div className={`${TARJETA_TABLA} ${DESPLAZA_TABLA}`}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Canal</th>
                    <th scope="col" className={TH}>Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {textoEntregas(entregas).map((e) => (
                    <tr key={e.canal} className={FILA}><td className={CELDA_NOMBRE}>{e.canal}</td><td>{e.detalle}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SeccionFicha>
        ) : null}
      </div>

      <Confirmar abierta={pregunta === "archivar"} titulo="Archivar comunicado" accion="Archivar" alCerrar={() => setPregunta(null)}
        texto="Deja de verse en el muro y ya no se recuerda. El historial y las confirmaciones se conservan."
        alConfirmar={async () => { await axios.post(`${API}/${encodeURIComponent(id)}/archivar`, cuerpoEmpresa()); setMensaje({ tipo: "ok", texto: "Comunicado archivado." }); await mutate(); }} />
      <RechazarPost abierta={pregunta === "rechazar"} alCerrar={() => setPregunta(null)}
        alRechazar={async (motivo) => { await axios.post(`${API}/${encodeURIComponent(id)}/rechazar`, cuerpoEmpresa({ motivo })); setMensaje({ tipo: "ok", texto: "No se publicó; se le avisó a quien la escribió." }); await mutate(); }} />
    </div>
  );
}

function RechazarPost({ abierta, alCerrar, alRechazar }) {
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState(null);
  return (
    <Confirmar abierta={abierta} titulo="Rechazar publicación" accion="Rechazar" peligro alCerrar={() => { setError(null); alCerrar(); }}
      texto={(
        <span className="grid gap-2">
          <label htmlFor="seg-motivo" className="font-semibold">Motivo (se le avisa a quien la escribió)</label>
          <textarea id="seg-motivo" rows={3} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} className="min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2 text-base sm:text-sm" />
          {error ? <span className="text-[13px] text-red-700">{error}</span> : null}
        </span>
      )}
      alConfirmar={async () => { if (!motivo.trim()) { setError("Escribe el motivo."); throw Object.assign(new Error("motivo"), { response: { data: { mensaje: "Escribe el motivo." } } }); } await alRechazar(motivo.trim()); }} />
  );
}
