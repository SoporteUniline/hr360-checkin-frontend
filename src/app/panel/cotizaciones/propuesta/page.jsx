"use client";

// Propuesta ADAMIA (Super Admin › Ventas › Cotizaciones). (15/12/2026, maqueta «PropuestaAdamia» + «PresentacionAdamia»
// aprobadas por el dueño; docs/propuesta-adamia.md) Después de la reunión de presentación: correo de agradecimiento con
// el costo mensual (precios de la lista VIGENTE), la cotización en PDF y la presentación «ADAMIA» de 11 láminas en PDF y
// en PowerPoint, generadas aquí en el navegador. A la derecha, «Así le llega»: el correo armado por el SERVIDOR con la
// misma función que el envío. El servidor recalcula el total; si cambió, no manda nada (409) y aquí se recargan precios.
// Estándar de editar (docs/estandar-editar.md): PaginaFormulario + EncabezadoFormulario + secciones planas con campos en
// línea + barra de acciones abajo.
// (15/12/2026, maqueta «PropuestaCelular» aprobada) En celular (< 768 px) se pinta PropuestaCelular («Datos | Así le
// llega», barra fija con el total y «⋯»); el escritorio queda igual. Las acciones son las MISMAS funciones de aquí.
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  BarraAccionesFormulario, CampoFormulario, CLASE_TEXTO_LARGO_LINEA, EncabezadoFormulario, Nota, PaginaFormulario, SeccionFormulario,
} from "@/components/formulario";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { lector, pedir } from "@/lib/ventas/api";
import { totalBytes } from "@/lib/correosReuniones/reglas.mjs";
import {
  TOPE_BYTES, TOPE_EXTRAS, asuntoInicial, calcularPropuesta, cotizacionParaPdf, cuerpoVistaPrevia, datosPresentacion, dinero, erroresPropuesta,
  estadoInicial, formularioPropuesta, mensajeInicial, nombresAdjuntos, resumenBarra,
} from "@/lib/propuesta/calculo.mjs";
import Adjuntos from "../../../dashboard/correos-reuniones/Adjuntos";
import VistaPrevia from "../../../dashboard/correos-reuniones/VistaPrevia";
import { useBajoMd } from "@/hooks/use-mobile";
import SelectorTipo, { TIPOS_COTIZACION } from "../SelectorTipo";
import ParaQuien from "./ParaQuien";
import Empleados from "./Empleados";
import PropuestaCelular from "./PropuestaCelular";

// Avisos arriba: abajo taparían la barra de Enviar (en celular ocupa todo el ancho).
const ARRIBA = { anchorOrigin: { vertical: "top", horizontal: "center" } };
const RUTA = "/checador/cotizaciones/propuesta";
// En celular los campos van en otro orden (empleados, empresa, nombre…): el foco va al primero que falta de arriba abajo.
const ORDEN_CELULAR = ["activos", "archivados", "empresa", "nombre", "correo", "asunto", "mensaje", "adjuntos"];

function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export default function PaginaPropuesta() {
  const router = useRouter();
  const { data: config, error: errorConfig, mutate: recargarConfig } = useSWR(`${RUTA}/config`, lector, { revalidateOnFocus: false });
  const { data: emisor } = useSWR("/checador/cotizaciones/config", lector, { revalidateOnFocus: false });
  const firma = config?.mi_nombre ?? "";
  const [e, setE] = useState(() => estadoInicial());
  const [errores, setErrores] = useState({});
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState(null); // "ver" | "prueba" | "enviar"
  const generados = useRef({ clave: null, promesa: null });
  const celular = useBajoMd();
  const [vistaCelular, setVistaCelular] = useState("datos"); // "datos" | "asi"
  const [editando, setEditando] = useState({}); // { asunto, mensaje }: renglones desplegados en celular
  // En celular el campo con error puede estar en la otra vista o plegado: se enfoca después de pintarlo.
  const focoPendiente = useRef(null);
  useEffect(() => {
    if (!focoPendiente.current) return;
    document.getElementById(`pa-${focoPendiente.current}`)?.focus();
    focoPendiente.current = null;
  });

  // La firma del mensaje (tu primer nombre) en cuanto llega, si el texto no se ha tocado.
  useEffect(() => {
    if (firma) setE((x) => (x.mensajeEditado ? x : { ...x, mensaje: mensajeInicial(firma) }));
  }, [firma]);

  const precios = errorConfig ? null : config?.precios;
  const calculo = useMemo(() => calcularPropuesta(e, precios), [e, precios]);

  const cambiar = (parcial) => {
    setE((x) => {
      const y = { ...x, ...parcial };
      // El asunto sigue a la empresa mientras no lo hayas cambiado.
      if ("empresa" in parcial && !x.asuntoEditado) y.asunto = asuntoInicial(y.empresa);
      return y;
    });
    setErrores((x) => {
      const y = { ...x };
      for (const k of Object.keys(parcial)) delete y[k];
      return y;
    });
  };

  const datos = calculo ? datosPresentacion({ e, calculo, vendedor: firma, correo: config?.remitente }) : null;
  const nombres = nombresAdjuntos(e.empresa);

  /** Los tres adjuntos automáticos. Se reusan mientras no cambie nada de lo que muestran. */
  const generar = () => {
    const cot = cotizacionParaPdf({ e, calculo, asesor: config?.mi_nombre });
    const clave = JSON.stringify({ datos, conceptos: cot.conceptos, cliente: cot.cliente, total: cot.total, emisor });
    if (generados.current.clave !== clave || !generados.current.promesa) {
      const titulo = nombres.presentacion.replace(/\.pdf$/, "");
      generados.current = {
        clave,
        promesa: import("@/lib/propuesta/generar").then(async (g) => {
          const [cotizacion, presentacion] = await Promise.all([
            g.generarCotizacion({ emisor, cotizacion: cot }),
            g.generarPresentacion(datos, { titulo, autor: firma || "ADAMIA", asunto: `Propuesta para ${e.empresa}` }),
          ]);
          return { cotizacion, presentacion: presentacion.pdf, pptx: presentacion.pptx, paginas: presentacion.paginas };
        }),
      };
      generados.current.promesa.catch(() => { generados.current = { clave: null, promesa: null }; });
    }
    return generados.current.promesa;
  };

  /** Abre un documento generado (la presentación o la cotización en PDF) en otra pestaña. */
  const verDocumento = async (cual) => {
    if (!calculo) return;
    // La ventana se abre YA (con el clic) para que el navegador no la bloquee; el PDF llega en cuanto está listo.
    const ventana = window.open("", "_blank");
    setOcupado(cual === "presentacion" ? "ver" : cual);
    try {
      const g = await generar();
      if (ventana && !ventana.closed) ventana.location.href = URL.createObjectURL(g[cual]);
      else descargar(g[cual], nombres[cual]);
    } catch (err) {
      ventana?.close();
      console.error(`[propuesta] ${cual}:`, err);
      enqueueSnackbar(`No se pudo generar la ${cual === "presentacion" ? "presentación" : "cotización"}. Vuelve a intentar.`, { variant: "error", ...ARRIBA });
    } finally {
      setOcupado(null);
    }
  };
  const verPresentacion = () => verDocumento("presentacion");

  /** El mismo .pptx que se adjunta (src/lib/propuesta/generar.jsx), para guardarlo en el teléfono o la computadora. */
  const descargarPptx = async () => {
    if (!calculo) return;
    setOcupado("pptx");
    try {
      const g = await generar();
      descargar(g.pptx, nombres.presentacion_pptx);
    } catch (err) {
      console.error("[propuesta] pptx:", err);
      enqueueSnackbar("No se pudo generar el PowerPoint. Vuelve a intentar.", { variant: "error", ...ARRIBA });
    } finally {
      setOcupado(null);
    }
  };

  const enviar = async (tipo) => {
    const errs = erroresPropuesta(e, { conCorreo: tipo === "enviar" });
    if (!calculo) errs.activos = "Falta la lista de precios.";
    setErrores(errs);
    if (Object.keys(errs).length) {
      if (celular) {
        focoPendiente.current = ORDEN_CELULAR.find((k) => errs[k]) || Object.keys(errs)[0];
        setVistaCelular("datos");
        setEditando((x) => ({ asunto: x.asunto || Boolean(errs.asunto), mensaje: x.mensaje || Boolean(errs.mensaje) }));
      } else document.getElementById(`pa-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    if (tipo === "enviar" && !confirmar) { setConfirmar(true); return; }
    setConfirmar(false);
    setOcupado(tipo);
    try {
      const g = await generar();
      const bytes = g.cotizacion.size + g.presentacion.size + g.pptx.size + totalBytes(e.archivos);
      if (bytes > TOPE_BYTES) {
        setErrores({ adjuntos: `Con la cotización y la presentación los adjuntos pasan de 20 MB (${(bytes / 1048576).toFixed(1)} MB). Quita algún documento.` });
        return;
      }
      const r = await pedir(`${RUTA}/${tipo}`, { metodo: "POST", formulario: formularioPropuesta(e, calculo, g) });
      if (tipo === "prueba") {
        enqueueSnackbar(`Prueba enviada a ${r.correo}. Revisa tu bandeja.`, { variant: "success", ...ARRIBA });
      } else {
        enqueueSnackbar(`Propuesta enviada a ${r.correo}${r.folio ? ` (folio ${r.folio})` : ""}.${r.en_crm ? " Quedó anotada en su ficha." : ""}`, { variant: "success", ...ARRIBA });
        router.push("/dashboard/cotizaciones");
      }
    } catch (err) {
      if (err.datos?.codigo === "PRECIOS_CAMBIARON") recargarConfig();
      if (err.datos?.campo) setErrores({ [err.datos.campo]: err.message });
      enqueueSnackbar(err.message || "No se pudo enviar.", { variant: "error", ...ARRIBA });
    } finally {
      setOcupado(null);
    }
  };

  const remitente = config?.remitente ?? null;
  const cuerpo = useMemo(() => cuerpoVistaPrevia(e), [e]);
  const nErrores = Object.values(errores).filter(Boolean).length;
  const ADJUNTOS = [
    [nombres.cotizacion, "con estos números"],
    [nombres.presentacion, "11 diapositivas para presentarla en una junta"],
    [nombres.presentacion_pptx, "la misma presentación para editarla en PowerPoint"],
  ];

  const avisos = (
    <>
      {config && !config.gmail_listo ? <Nota tono="error" role="alert">Falta configurar la cuenta de Gmail del sistema (GMAIL_USER y GMAIL_PASS en el servidor). Hasta entonces no se puede enviar ni probar.</Nota> : null}
      {config?.aviso_migracion ? <Nota tono="aviso" role="status">{`${config.aviso_migracion} Puedes ver la vista previa, la presentación y mandarte una prueba; para enviar hace falta la migración.`}</Nota> : null}
      {errorConfig ? <Nota tono="error" role="alert">{`No se pudo leer la configuración: ${errorConfig.message}`}</Nota> : null}
    </>
  );
  const confirmacion = (
    <AlertDialog open={confirmar} onOpenChange={(v) => { if (!v) setConfirmar(false); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Enviar la propuesta?</AlertDialogTitle>
          <AlertDialogDescription>
            {`Se manda a ${e.nombre} (${e.correo}) con la cotización, la presentación en PDF y en PowerPoint${e.archivos.length ? ` y ${e.archivos.length === 1 ? "1 documento más" : `${e.archivos.length} documentos más`}` : ""}. Total: ${calculo ? dinero(calculo.total) : "…"} al mes.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setConfirmar(false)} data-accion="no">Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => enviar("enviar")} data-accion="si">Sí, enviar propuesta</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  if (celular) {
    return (
      <PaginaFormulario data-pagina="propuesta-adamia" data-vista-celular={vistaCelular}>
        <PropuestaCelular e={e} errores={errores} calculo={calculo} precios={precios} onCambiar={cambiar} remitente={remitente} cuerpo={cuerpo}
          nombres={nombres} ocupado={ocupado} nErrores={nErrores} vista={vistaCelular} onVista={setVistaCelular}
          editando={editando} onEditar={(clave, si) => setEditando((x) => ({ ...x, [clave]: si }))}
          avisos={<div className="mt-3 flex flex-col gap-2 empty:hidden">{avisos}</div>}
          acciones={{
            enviar: () => enviar("enviar"), prueba: () => enviar("prueba"), verPresentacion, descargarPptx,
            verCotizacion: () => verDocumento("cotizacion"), cotizacionLibre: () => router.push(TIPOS_COTIZACION.find((t) => t.id === "libre").ruta),
          }} />
        {confirmacion}
      </PaginaFormulario>
    );
  }

  return (
    <PaginaFormulario data-pagina="propuesta-adamia"
      encabezado={(
        <EncabezadoFormulario volver={{ href: "/dashboard/cotizaciones", texto: "Cotizaciones" }} migas="Propuesta ADAMIA" titulo="Propuesta ADAMIA"
          subtitulo={`Después de la reunión de presentación: correo de agradecimiento + cotización con los precios vigentes + presentación «ADAMIA» para que la usen en sus juntas. Sale de ${remitente || "la cuenta de Gmail del sistema"}.`}
          acciones={<SelectorTipo valor="propuesta" />} />
      )}
      barra={(
        <BarraAccionesFormulario
          cancelar={{ onClick: () => router.push("/dashboard/cotizaciones") }}
          extra={(
            <>
              <BotonTexto variante="secundario" Icono={false} onClick={verPresentacion} disabled={Boolean(ocupado) || !calculo} data-accion="ver-presentacion">
                {ocupado === "ver" ? "Preparando…" : "Ver presentación"}
              </BotonTexto>
              <BotonTexto variante="secundario" Icono={false} onClick={() => enviar("prueba")} disabled={Boolean(ocupado)} data-accion="prueba"
                title={config?.mi_correo ? `Se manda solo a ${config.mi_correo}` : undefined}>
                {ocupado === "prueba" ? "Enviando prueba…" : "Enviarme una prueba"}
              </BotonTexto>
            </>
          )}
          principal={{ texto: "Enviar propuesta", clave: "enviar", onClick: () => enviar("enviar"), cargando: ocupado === "enviar", deshabilitado: Boolean(ocupado) && ocupado !== "enviar" }}
          aviso={nErrores
            ? <span className="font-medium text-red-600">{`Faltan o hay que corregir ${nErrores} ${nErrores === 1 ? "dato" : "datos"}`}</span>
            : <span data-resumen-envio>{resumenBarra(e, calculo)}</span>} />
      )}>
      {avisos}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-9">
        <form onSubmit={(ev) => ev.preventDefault()} noValidate className="flex min-w-0 flex-col gap-6" aria-label="Propuesta">
          <SeccionFormulario titulo="Para quién" columnas={3} data-seccion="para">
            <ParaQuien e={e} errores={errores} onCambiar={cambiar} />
          </SeccionFormulario>

          <SeccionFormulario titulo="Sus empleados" columnas={2} data-seccion="empleados">
            <Empleados e={e} calculo={calculo} precios={precios} errores={errores} onCambiar={cambiar} />
          </SeccionFormulario>

          <SeccionFormulario titulo="Lo que se adjunta" columnas={1} data-seccion="adjuntos">
            <ul className="m-0 flex list-none flex-col gap-2 p-0" aria-label="Adjuntos automáticos">
              {ADJUNTOS.map(([nombre, que]) => (
                <li key={nombre} data-adjunto-automatico={nombre} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-3 text-[13px]">
                  <span className="min-w-0"><b className="break-words font-semibold text-slate-900">{nombre}</b> <span className="text-slate-700">· {que}</span></span>
                  <span className="shrink-0 rounded-full bg-brand/10 px-2.5 py-0.5 text-[12px] font-semibold text-[#1e40af]">Automático</span>
                </li>
              ))}
            </ul>
            <Adjuntos id="pa-adjuntos" etiqueta="Otros documentos (opcional)" tope={TOPE_EXTRAS} archivos={e.archivos} error={errores.adjuntos}
              ayudaVacia={`Hasta ${TOPE_EXTRAS} documentos más: PDF, imágenes, Word, Excel, PowerPoint, texto o .zip. 20 MB en total con los automáticos.`}
              onCambiar={(a) => cambiar({ archivos: a, adjuntos: undefined })} />
          </SeccionFormulario>

          <SeccionFormulario titulo="El correo" columnas={1} data-seccion="correo">
            <CampoFormulario id="pa-asunto" etiqueta="Asunto" obligatorio error={errores.asunto || null}>
              {(c) => <input {...c} value={e.asunto} maxLength={200} onChange={(ev) => cambiar({ asunto: ev.target.value, asuntoEditado: true })} />}
            </CampoFormulario>
            <CampoFormulario id="pa-mensaje" etiqueta="Mensaje" obligatorio error={errores.mensaje || null}
              ayuda="Ya viene escrito; cámbialo a tu gusto. {nombre} se cambia por su nombre. El costo, la propuesta de valor, el botón «Quiero empezar con ADAMIA» y la lista de adjuntos se agregan solos y siempre van.">
              {(c) => <textarea {...c} className={`${c.className} ${CLASE_TEXTO_LARGO_LINEA}`} style={{ minHeight: 200 }} value={e.mensaje} maxLength={5000}
                onChange={(ev) => cambiar({ mensaje: ev.target.value, mensajeEditado: true })} />}
            </CampoFormulario>
          </SeccionFormulario>
        </form>

        <div className="min-w-0 lg:sticky lg:top-4 lg:self-start">
          <VistaPrevia cuerpo={cuerpo} remitente={remitente} ruta={`${RUTA}/vista-previa`} vacio="Escribe su correo" />
          {calculo ? <p className="m-0 mt-2 text-[13px] text-slate-700" data-total-resumen>{`Total al mes: ${dinero(calculo.total)} (${calculo.conIva ? "IVA incluido" : "más IVA"}).`}</p> : null}
        </div>
      </div>

      {confirmacion}
    </PaginaFormulario>
  );
}
