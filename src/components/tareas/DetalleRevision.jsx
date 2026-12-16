"use client";

// Detalle de un envío por revisar: SU página (/panel/checklists/revisar/<id>), decisiones definitivas del dueño
// 16/12/2026 (regla 1; mockup «PilotoRevisarDetalle»). Ficha estándar: «← Revisar checklists / Persona», nombre y estado,
// acciones en el encabezado (Regresar para corregir · Aprobar en VERDE, regla 7), franja de datos, Respuestas en tabla con
// «Corregir» por fila, Evidencias, Nota y comentario (campo en línea, regla 4).
// La lógica de revisar NO cambia respecto a la versión anterior: mismas correcciones, mismo recálculo
// (aplicarCorrecciones/calificarRespuestas) y la misma llamada revisarEnvio (POST /envios/<id>/revisar con versión).
// El comentario se guarda en sessionStorage mientras se escribe: si algo falla o se recarga la página, no se pierde.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR, { useSWRConfig } from "swr";
import { RotateCcw, Undo2 } from "lucide-react";
import axios from "@/lib/axios";
import { aplicarCorrecciones, calificarRespuestas, esCalificable, puntajePregunta, textoRespuesta, TIPOS } from "@/lib/tareas/preguntas.mjs";
import { dePreguntaApi } from "@/lib/tareas/api.mjs";
import { rutaVolver, textoEnviado } from "@/lib/tareas/revisarLista.mjs";
import { claseControl, CLASE_TEXTO_LARGO_LINEA } from "@/components/formulario";
import { TOKENS_ESTANDAR } from "@/components/formulario/estandar";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { AvisoFicha, EncabezadoFicha, ETIQUETA_CAMPO, FranjaDatos, SeccionFicha, VALOR_CAMPO } from "@/components/ficha/estandar/Ficha";
import { CELDA_ACCIONES, DESPLAZA_TABLA, FILA_ENCABEZADO, TARJETA_TABLA, TH, TH_ACCIONES, etiqueta } from "@/components/tabla/estandar/estilos";
import { useTareas } from "./store";
import { CampoRespuesta, ChipPuntaje, IconoTipo } from "./Preguntas";
import { FotoSegura, colorCalificacion } from "./comun";
import { CLAVES_REVISAR, sesion } from "./Revisar";

const get = (url) => axios.get(url).then((r) => r.data);
const claveComentario = (id) => `revisar:comentario:${id}`;
const iniciales = (nombre = "") => nombre.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
const tipoTexto = (tipo) => TIPOS.find((t) => t.clave === tipo)?.texto ?? tipo;
const leerJSON = (k) => { try { return JSON.parse(sesion.leer(k) ?? "null"); } catch { return null; } };
const esArchivo = (pg) => pg.tipo === "foto" || pg.tipo === "firma";

export default function DetalleRevision({ idEnvio, alCambiar }) {
  const { persona, revisarEnvio } = useTareas();
  const router = useRouter();
  const { mutate: mutarGlobal } = useSWRConfig();
  const { data, error, isLoading, mutate } = useSWR(`/checador/tareas/envios/${idEnvio}`, get);
  const envio = data?.envio;
  const [volver] = useState(() => rutaVolver(sesion.leer(CLAVES_REVISAR.volver)));
  const [fila] = useState(() => leerJSON(CLAVES_REVISAR.fila(idEnvio)));
  // Preguntas como estaban al responder (texto, tipo y peso guardados) con sus opciones; y lo que respondió.
  const { preguntas, base } = useMemo(() => {
    const rs = envio?.respuestas ?? [];
    return {
      preguntas: rs.map((r) => ({ ...(r.pregunta ? dePreguntaApi(r.pregunta) : { opciones: [] }), id: r.id_pregunta, texto: r.pregunta_texto, tipo: r.tipo, peso: r.peso })),
      base: Object.fromEntries(rs.map((r) => [r.id_pregunta, r.respuesta])),
    };
  }, [envio]);
  const [correcciones, setCorrecciones] = useState({});
  const [abierta, setAbierta] = useState(null);
  const [comentario, setComentarioEstado] = useState(() => sesion.leer(claveComentario(idEnvio)) ?? "");
  const [enviando, setEnviando] = useState(false);
  const setComentario = (t) => { setComentarioEstado(t); if (t) sesion.poner(claveComentario(idEnvio), t); else sesion.quitar(claveComentario(idEnvio)); };
  const enlaceVolver = { href: volver, texto: "Revisar checklists" };

  if (error) {
    return (
      <div className="space-y-5" data-detalle-revision="error">
        <EncabezadoFicha volver={enlaceVolver} migas={fila?.persona} titulo={fila?.persona ?? "Checklist por revisar"} />
        <AvisoFicha tono="error" accion={{ texto: "Reintentar", onClick: () => mutate() }}>No se pudo abrir este checklist.</AvisoFicha>
      </div>
    );
  }
  if (isLoading || !envio) {
    return (
      <div className="space-y-5" data-detalle-revision="cargando">
        <EncabezadoFicha volver={enlaceVolver} migas={fila?.persona} titulo={fila?.persona ?? "Checklist por revisar"} />
        <p role="status" className="text-[13px] text-slate-500">Abriendo…</p>
      </div>
    );
  }

  const { finales, cambios } = aplicarCorrecciones(preguntas, base, correcciones);
  const calif = calificarRespuestas(preguntas, finales);
  const p = persona(envio.id_empleado) ?? { nombre: fila?.persona ?? "", ini: iniciales(fila?.persona) };
  const nombreCompleto = p.nombre || fila?.persona || "Sin nombre";
  const nombre = nombreCompleto.split(" ")[0];
  const sucursal = p.sucursal || fila?.sucursal || "";
  const checklist = envio.checklist_nombre ?? fila?.checklist ?? "Checklist";
  const enviado = textoEnviado(envio);
  const porRevisar = envio.estado == null || envio.estado === "por_revisar";
  const sinComentario = !comentario.trim();

  const revisar = async (aprobar) => {
    setEnviando(true);
    const r = await revisarEnvio(envio, { aprobar, comentario, correcciones: Object.fromEntries(cambios.map((c) => [c.pregunta, correcciones[c.pregunta]])) });
    setEnviando(false);
    if (!r.ok) return; // el aviso de error lo muestra el store; el comentario y las correcciones se quedan
    sesion.quitar(claveComentario(idEnvio));
    sesion.poner(CLAVES_REVISAR.aviso, aprobar
      ? `Aprobado con ${r.data?.envio?.calificacion ?? calif} %${cambios.length ? ` (corregiste ${cambios.length})` : ""}.`
      : `Regresado a ${nombre} con tu comentario.`);
    await mutarGlobal((k) => typeof k === "string" && k.startsWith("/checador/tareas/envios?"));
    alCambiar?.();
    router.push(volver);
  };

  const acciones = porRevisar ? (
    <>
      <BotonTexto Icono={Undo2} disabled={sinComentario || enviando} onClick={() => revisar(false)} data-accion="regresar"
        title={sinComentario ? "Escribe un comentario para regresarlo" : undefined}>Regresar para corregir</BotonTexto>
      <BotonTexto accion="aprobar" variante="exito" disabled={enviando} onClick={() => revisar(true)} data-accion="aprobar">
        {enviando ? "Guardando…" : `Aprobar con ${calif ?? 0} %`}
      </BotonTexto>
    </>
  ) : null;

  const evidencias = preguntas.flatMap((pg, i) => {
    const r = base[pg.id];
    const llave = esArchivo(pg) ? r?.valor : r?.foto;
    return llave ? [{ llave, pg, n: i + 1 }] : [];
  });
  const respuestaDe = (pg) => {
    const r = base[pg.id];
    if (pg.tipo === "foto") return r?.valor ? "1 foto" : "Sin contestar";
    if (pg.tipo === "firma") return r?.valor ? "Firmado" : "Sin firmar";
    return textoRespuesta(pg, r);
  };
  const corregible = (pg) => esCalificable(pg) && pg.tipo !== "foto" && pg.opciones !== undefined;
  // Corregir una respuesta: el mismo campo con el que se contesta; «Dejar lo que respondió» quita la corrección.
  const panelCorregir = (pg, cambio) => (
    <>
      <CampoRespuesta pregunta={{ ...pg, pideFoto: false }} respuesta={finales[pg.id]} onChange={(r) => setCorrecciones((c) => ({ ...c, [pg.id]: r }))} />
      {cambio ? (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="m-0 text-[13px] text-amber-800">Respondió «{cambio.antes}»; tú lo corriges a «{cambio.despues}».</p>
          <BotonTexto Icono={RotateCcw} onClick={() => setCorrecciones((c) => { const x = { ...c }; delete x[pg.id]; return x; })}>Dejar lo que respondió</BotonTexto>
        </div>
      ) : null}
    </>
  );
  const botonCorregir = (pg, clase = "") => (porRevisar && corregible(pg) ? (abierta === pg.id
    ? <BotonTexto Icono={false} variante="azul" className={clase} onClick={() => setAbierta(null)} data-listo>Listo</BotonTexto>
    : <BotonTexto accion="editar" className={clase} onClick={() => setAbierta(pg.id)} aria-label={`Corregir «${pg.texto}»`} data-corregir>Corregir</BotonTexto>) : null);
  const respuestaCelda = (pg, cambio) => (cambio
    ? <><b className="font-semibold">{cambio.despues}</b> <span className="text-slate-500">antes: {cambio.antes}</span></>
    : respuestaDe(pg));

  return (
    <div className="space-y-6" data-detalle-revision={envio.id}>
      <EncabezadoFicha volver={enlaceVolver} migas={nombreCompleto} titulo={nombreCompleto} iniciales={p.ini || iniciales(nombreCompleto)}
        estado={porRevisar ? { texto: "Por revisar", tono: "aviso" } : { texto: envio.estado === "aprobado" ? "Aprobado" : "Revisado", tono: "exito" }}
        subtitulo={[checklist, sucursal, enviado ? `Enviado el ${enviado}` : null].filter(Boolean).join(" · ")} acciones={acciones} />

      <FranjaDatos data-franja-revision datos={[
        { etiqueta: "Checklist", valor: checklist },
        { etiqueta: "Sucursal", valor: sucursal || null },
        { etiqueta: "Enviado", valor: enviado || null },
        { etiqueta: "Puntualidad", valor: Number(envio.a_tiempo) ? <span className={etiqueta("exito")}>A tiempo</span> : <span className={etiqueta("aviso")}>Tarde</span> },
        { etiqueta: "Nota enviada", valor: `${envio.calificacion_persona ?? envio.calificacion ?? "—"} %`, destacado: true },
        { etiqueta: "Nota con correcciones", valor: <b className={`font-semibold ${cambios.length ? "text-[#2563eb]" : colorCalificacion(calif)}`} data-calificacion>{calif ?? "—"} %</b>, destacado: true },
      ]} />

      <SeccionFicha primera titulo="Respuestas" acciones={<span className="text-[13px] text-slate-500">La nota se recalcula al corregir</span>}>
        <div className={TARJETA_TABLA}>
          <div className={`${DESPLAZA_TABLA} max-md:hidden`}>
            <table className="w-full border-collapse" data-respuestas>
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={`${TH} w-10`}>#</th>
                  <th scope="col" className={TH}>Pregunta</th>
                  <th scope="col" className={`${TH} max-md:hidden`}>Tipo</th>
                  <th scope="col" className={TH}>Respuesta</th>
                  <th scope="col" className={`${TH} max-md:hidden`}>Peso</th>
                  <th scope="col" className={TH}>Vale</th>
                  <th scope="col" className={TH_ACCIONES}><span className="sr-only">Corregir</span></th>
                </tr>
              </thead>
              <tbody>
                {preguntas.map((pg, i) => {
                  const cambio = cambios.find((c) => c.pregunta === pg.id);
                  const puntaje = puntajePregunta(pg, finales[pg.id]);
                  const abiertaEsta = abierta === pg.id;
                  return [
                    <tr key={pg.id} className={`border-b border-slate-100 text-[13px] text-slate-900 ${puntaje != null && puntaje < 100 ? "bg-red-50/40" : ""}`} data-pregunta={pg.id}>
                      <td className="px-4 py-2.5 text-slate-500 tabular-nums">{i + 1}</td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex flex-wrap items-center gap-2 font-medium">
                          <IconoTipo tipo={pg.tipo} className="size-4 shrink-0 text-slate-400 md:hidden" />{pg.texto}
                          {cambio ? <span className={etiqueta("info")} data-corregida>Corregida</span> : null}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 max-md:hidden">{tipoTexto(pg.tipo)}</td>
                      <td className="px-4 py-2.5">
                        {respuestaCelda(pg, cambio)}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums max-md:hidden">{esCalificable(pg) ? pg.peso : 0}</td>
                      <td className="px-4 py-2.5"><ChipPuntaje valor={esCalificable(pg) ? puntaje : null} /></td>
                      <td className={CELDA_ACCIONES}>{botonCorregir(pg)}</td>
                    </tr>,
                    abiertaEsta ? (
                      <tr key={`${pg.id}-corregir`} className="border-b border-slate-100 bg-blue-50/40">
                        <td colSpan={7} className="px-4 py-3">
                          {panelCorregir(pg, cambio)}
                        </td>
                      </tr>
                    ) : null,
                  ];
                })}
              </tbody>
            </table>
          </div>
          {/* Celular: una fila apilada por pregunta (sin tabla que se desplace de lado). */}
          <ol className="divide-y divide-slate-100 md:hidden" aria-label="Respuestas" data-respuestas-movil>
            {preguntas.map((pg, i) => {
              const cambio = cambios.find((c) => c.pregunta === pg.id);
              const puntaje = puntajePregunta(pg, finales[pg.id]);
              return (
                <li key={pg.id} className={`space-y-2 px-4 py-3.5 text-[13px] text-slate-900 ${puntaje != null && puntaje < 100 ? "bg-red-50/40" : ""}`} data-pregunta={pg.id}>
                  <p className="m-0 flex flex-wrap items-center gap-2 text-[15px] font-semibold">
                    <span className="tabular-nums text-slate-500">{i + 1}.</span>{pg.texto}
                    {cambio ? <span className={etiqueta("info")} data-corregida>Corregida</span> : null}
                  </p>
                  <p className="m-0 flex flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0">{respuestaCelda(pg, cambio)} <span className="text-slate-500">· {tipoTexto(pg.tipo)}</span></span>
                    <ChipPuntaje valor={esCalificable(pg) ? puntaje : null} />
                  </p>
                  {botonCorregir(pg, "w-full")}
                  {abierta === pg.id ? <div className="rounded-xl bg-blue-50/40 p-3">{panelCorregir(pg, cambio)}</div> : null}
                </li>
              );
            })}
          </ol>
        </div>
      </SeccionFicha>

      {evidencias.length ? (
        <SeccionFicha titulo="Evidencias" data-evidencias>
          <ul className="flex flex-wrap gap-4">
            {evidencias.map(({ llave, pg, n }) => (
              <li key={`${pg.id}-${llave}`} className="w-[200px] max-w-full">
                <FotoSegura llave={llave} alt={pg.tipo === "firma" ? `Firma: ${pg.texto}` : `Foto: ${pg.texto}`}
                  className={`h-[130px] w-full rounded-xl border border-slate-200 ${pg.tipo === "firma" ? "bg-white object-contain" : "object-cover"}`} />
                <p className="m-0 mt-2 truncate text-[13px] font-semibold text-slate-900">{pg.texto}</p>
                <p className="m-0 text-[12.5px] text-slate-600">Pregunta {n}{pg.tipo === "firma" ? ` · ${nombreCompleto}` : ""}</p>
              </li>
            ))}
          </ul>
        </SeccionFicha>
      ) : null}

      <SeccionFicha titulo="Nota y comentario" data-nota-comentario>
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <p className={`m-0 ${ETIQUETA_CAMPO}`}>Nota de {nombre}</p>
            {envio.nota ? <p className={VALOR_CAMPO}>{envio.nota}</p> : <p className="mt-0.5 text-[13px] italic text-slate-500">No dejó nota.</p>}
          </div>
          {porRevisar ? (
            <label className={`block ${ETIQUETA_CAMPO} ${TOKENS_ESTANDAR}`}>
              Comentario para {nombre} <span className="font-normal text-slate-700">(obligatorio si lo regresas)</span>
              <textarea rows={2} className={`mt-1 ${claseControl(null, CLASE_TEXTO_LARGO_LINEA, "linea")}`} data-variante="linea" data-comentario
                value={comentario} onChange={(e) => setComentario(e.target.value)} placeholder="Ej. En la foto el área de cajas no se ve limpia." />
              <span className="mt-1.5 block text-[12.5px] font-normal text-slate-600">«Regresar para corregir» se activa al escribir el comentario.</span>
            </label>
          ) : null}
        </div>
      </SeccionFicha>
    </div>
  );
}
