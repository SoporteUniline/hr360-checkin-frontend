"use client";

// Correos y reuniones (Super Admin › Ventas). (15/12/2026, maqueta «mockup-reuniones» aprobada por el dueño;
// docs/correos-reuniones.md) Invitar a reunión (Demo, Seguimiento, Capacitación u Otra, con invitación .ics para el
// calendario) o mandar solo un correo con documentos, a prospectos del CRM o a cualquier correo. Sale por Gmail desde la
// cuenta del sistema (copia en «Enviados» y las respuestas llegan ahí). A la derecha, «Así le llega»: el correo armado por
// el servidor con la MISMA función que el envío. «Enviados» muestra el historial. Desde la ficha del prospecto,
// «Invitar a reunión» abre esta pantalla con ?prospecto=<id> ya elegido.
// Estándar de editar (docs/estandar-editar.md): PaginaFormulario + EncabezadoFormulario + secciones planas con campos en
// línea de 36 px y 13 px + barra de acciones abajo.
// Texto al cambiar de tipo: si no lo has editado se reescribe con la plantilla; si lo editaste, pregunta antes.
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  BarraAccionesFormulario, CampoFormulario, CLASE_TEXTO_LARGO_LINEA, EncabezadoFormulario, Nota, PaginaFormulario, RENGLON_COMPLETO, SeccionFormulario,
} from "@/components/formulario";
import { PestanasFicha } from "@/components/ficha/estandar/Ficha";
import { Pestanas, Formato } from "@/components/tabla/estandar/Segmentado";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { lector, pedir } from "@/lib/ventas/api";
import {
  DURACIONES, HORAS, MODOS, TIPOS, agregarDestinatario, cuerpoVistaPrevia, duracionLegible, erroresFormulario, estadoInicial, formularioEnvio, plantilla,
  resumenBarra, textosAlCambiar,
} from "@/lib/correosReuniones/reglas.mjs";
import Destinatarios from "./Destinatarios";
import Adjuntos from "./Adjuntos";
import VistaPrevia from "./VistaPrevia";
import Enviados from "./Enviados";

const CASILLA = "mt-0.5 h-5 w-5 shrink-0 accent-brand";
const LUGARES = [{ id: "enlace", texto: "En línea" }, { id: "lugar", texto: "Presencial" }];
// Avisos arriba: abajo taparían la barra de Enviar (en celular ocupa todo el ancho).
const ARRIBA = { anchorOrigin: { vertical: "top", horizontal: "center" } };

export default function PaginaCorreosReuniones() {
  // useSearchParams pide un límite de Suspense en Next 15.
  return (
    <Suspense fallback={<p className="m-0 py-12 text-center text-[13px] text-slate-700" role="status">Cargando…</p>}>
      <CorreosReuniones />
    </Suspense>
  );
}

function Confirmar({ abierta, titulo, descripcion, textoSi, textoNo = "Cancelar", alSi, alNo }) {
  return (
    <AlertDialog open={abierta} onOpenChange={(v) => { if (!v) alNo(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={alNo} data-accion="no">{textoNo}</AlertDialogCancel>
          <AlertDialogAction onClick={alSi} data-accion="si">{textoSi}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CorreosReuniones() {
  const router = useRouter();
  const params = useSearchParams();
  const vista = params.get("vista") === "enviados" ? "enviados" : "nuevo";
  const prospectoInicial = Number(params.get("prospecto")) || null;
  const { data: config } = useSWR("/checador/correos-reuniones/config", lector, { revalidateOnFocus: false });
  const firma = config?.mi_nombre ?? "";
  const [e, setE] = useState(() => estadoInicial());
  const [errores, setErrores] = useState({});
  const [pregunta, setPregunta] = useState(null); // plantilla nueva por confirmar (el texto ya estaba editado)
  const [confirmarEnvio, setConfirmarEnvio] = useState(false);
  const [enviando, setEnviando] = useState(null); // "prueba" | "enviar"

  // Al llegar el nombre de quien envía: la firma de la plantilla (solo si el texto no se ha tocado).
  useEffect(() => {
    if (!firma) return;
    setE((x) => {
      const sinFirma = plantilla(x.modo, x.tipo, "");
      return x.asunto === sinFirma.asunto && x.mensaje === sinFirma.mensaje ? { ...x, ...plantilla(x.modo, x.tipo, firma) } : x;
    });
  }, [firma]);

  // Desde la ficha del prospecto: ?prospecto=<id> ya elegido.
  useEffect(() => {
    if (!prospectoInicial) return;
    let vivo = true;
    pedir(`/checador/correos-reuniones/prospectos?id=${prospectoInicial}`).then((r) => {
      const p = r.prospectos?.[0];
      if (!vivo || !p) return;
      if (!p.correo) { setErrores((x) => ({ ...x, destinatarios: `${p.empresa || p.nombre || "Ese prospecto"} no tiene correo. Agrégalo en su ficha.` })); return; }
      setE((x) => {
        const r2 = agregarDestinatario(x.destinatarios, { ...p, prospecto_id: p.id });
        if (r2.error) setErrores((y) => ({ ...y, destinatarios: r2.error }));
        return { ...x, destinatarios: r2.lista };
      });
    }).catch(() => {});
    return () => { vivo = false; };
  }, [prospectoInicial]);

  const set = (k) => (v) => {
    const valor = v?.target ? (v.target.type === "checkbox" ? v.target.checked : v.target.value) : v;
    setE((x) => ({ ...x, [k]: valor }));
    setErrores((x) => ({ ...x, [k]: undefined }));
  };
  const cambiarTextos = (siguiente) => {
    const nueva = plantilla(siguiente.modo, siguiente.tipo, firma);
    const r = textosAlCambiar({ asunto: e.asunto, mensaje: e.mensaje }, plantilla(e.modo, e.tipo, firma), nueva);
    setE((x) => ({ ...x, ...siguiente, asunto: r.asunto, mensaje: r.mensaje }));
    setPregunta(r.pregunta ? { ...nueva, nombre: siguiente.modo === "correo" ? "Solo correo con documentos" : TIPOS.find((t) => t.id === siguiente.tipo)?.texto } : null);
  };
  const cambiarVista = (v) => router.replace(v === "enviados" ? "/dashboard/correos-reuniones?vista=enviados" : "/dashboard/correos-reuniones");

  const cuerpo = useMemo(() => cuerpoVistaPrevia(e), [e]);
  const reunion = e.modo === "reunion";

  const enviar = async (tipo) => {
    const errs = erroresFormulario(e, { conDestinatarios: tipo === "enviar" });
    setErrores(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`cr-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    if (tipo === "enviar" && !confirmarEnvio) { setConfirmarEnvio(true); return; }
    setConfirmarEnvio(false);
    setEnviando(tipo);
    try {
      const r = await pedir(`/checador/correos-reuniones/${tipo}`, { metodo: "POST", formulario: formularioEnvio(e) });
      if (tipo === "prueba") enqueueSnackbar(`Prueba enviada a ${r.correo}. Revisa tu bandeja.`, { variant: "success", ...ARRIBA });
      else {
        enqueueSnackbar(r.fallidos ? `Se enviaron ${r.enviados} de ${r.enviados + r.fallidos}. Revisa en «Enviados» cuál falló.` : `${reunion ? "Invitación enviada" : "Correo enviado"} a ${r.enviados} ${r.enviados === 1 ? "persona" : "personas"}.`, { variant: r.fallidos ? "warning" : "success", ...ARRIBA });
        setE((x) => ({ ...estadoInicial(), ...plantilla(x.modo, x.tipo, firma), modo: x.modo, tipo: x.tipo }));
        setErrores({});
        cambiarVista("enviados");
      }
    } catch (err) {
      if (err.datos?.campo) setErrores({ [err.datos.campo]: err.message });
      enqueueSnackbar(err.message, { variant: "error", ...ARRIBA });
    } finally {
      setEnviando(null);
    }
  };

  const titulo = vista === "enviados" ? "Enviados" : reunion ? "Invitar a reunión" : "Enviar correo con documentos";
  const remitente = config?.remitente ?? null;
  const subtitulo = remitente
    ? `Sale de ${remitente} (Gmail): queda la copia en «Enviados» y las respuestas llegan a ese correo.`
    : "Sale por Gmail desde la cuenta del sistema: queda la copia en «Enviados» y las respuestas llegan ahí.";
  const nErrores = Object.values(errores).filter(Boolean).length;

  return (
    <PaginaFormulario data-pagina="correos-reuniones" data-modo={e.modo}
      encabezado={(
        <EncabezadoFormulario volver={{ href: "/dashboard/prospectos", texto: "Prospectos" }} migas="Correos y reuniones" titulo={titulo} subtitulo={subtitulo}
          acciones={vista === "nuevo" ? (
            // En celular el selector ocupa todo el ancho y cada opción puede ir en dos renglones (sin salirse de la pantalla).
            <div className="w-full lg:w-auto [&_[role=tablist]]:flex [&_[role=tablist]]:w-full [&_[role=tab]]:flex-1 max-lg:[&_[role=tab]]:whitespace-normal max-lg:[&_[role=tab]]:px-2 max-lg:[&_[role=tab]]:leading-tight">
              <Pestanas etiqueta="Qué vas a mandar" opciones={MODOS} valor={e.modo} onElegir={(modo) => modo !== e.modo && cambiarTextos({ modo, tipo: e.tipo })} />
            </div>
          ) : null}>
          <PestanasFicha etiqueta="Correos y reuniones" valor={vista} onElegir={cambiarVista}
            pestanas={[{ id: "nuevo", texto: "Nuevo envío" }, { id: "enviados", texto: "Enviados" }]} />
        </EncabezadoFormulario>
      )}
      barra={vista === "nuevo" ? (
        <BarraAccionesFormulario
          cancelar={{ onClick: () => router.push("/dashboard/prospectos") }}
          extra={(
            <BotonTexto variante="secundario" Icono={false} onClick={() => enviar("prueba")} disabled={Boolean(enviando)} data-accion="prueba"
              title={config?.mi_correo ? `Se manda solo a ${config.mi_correo}` : undefined}>
              {enviando === "prueba" ? "Enviando prueba…" : "Enviarme una prueba"}
            </BotonTexto>
          )}
          principal={{ texto: reunion ? "Enviar invitación" : "Enviar correo", clave: "enviar", onClick: () => enviar("enviar"), cargando: enviando === "enviar" }}
          aviso={nErrores
            ? <span className="font-medium text-red-600">{`Faltan o hay que corregir ${nErrores} ${nErrores === 1 ? "dato" : "datos"}`}</span>
            : <span data-resumen-envio>{resumenBarra(e.destinatarios, e.archivos)}</span>} />
      ) : null}>
      {config && !config.gmail_listo ? <Nota tono="error" role="alert">Falta configurar la cuenta de Gmail del sistema (GMAIL_USER y GMAIL_PASS en el servidor). Hasta entonces no se puede enviar ni probar.</Nota> : null}
      {config?.aviso_migracion ? <Nota tono="aviso" role="status">{`${config.aviso_migracion} Puedes ver la vista previa y mandarte una prueba; para enviar y ver «Enviados» hace falta la migración.`}</Nota> : null}

      {vista === "enviados" ? <Enviados /> : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-9">
          <form onSubmit={(ev) => ev.preventDefault()} noValidate className="flex min-w-0 flex-col gap-6" aria-label="Correo">
            <SeccionFormulario titulo="Para quién" descripcion="Si eliges prospectos del CRM, el envío queda anotado en su ficha. Cada quien recibe su propio correo: nadie ve a los demás." columnas={1}>
              <Destinatarios lista={e.destinatarios} onCambiar={(l) => { setE((x) => ({ ...x, destinatarios: l })); setErrores((x) => ({ ...x, destinatarios: undefined })); }}
                error={errores.destinatarios} onError={(m) => setErrores((x) => ({ ...x, destinatarios: m || undefined }))} />
            </SeccionFormulario>

            {reunion ? (
              <SeccionFormulario titulo="La reunión" columnas={3} data-seccion="reunion">
                <div className={`${RENGLON_COMPLETO} flex flex-wrap gap-2`} role="group" aria-label="Tipo de reunión">
                  {TIPOS.map((t) => (
                    <button key={t.id} type="button" aria-pressed={e.tipo === t.id} data-tipo={t.id} onClick={() => t.id !== e.tipo && cambiarTextos({ modo: e.modo, tipo: t.id })}
                      className={`h-9 rounded-full px-4 text-[13px] font-semibold transition-colors ${e.tipo === t.id ? "border-2 border-brand bg-brand/10 text-[#1d4ed8]" : "border border-slate-300 bg-white text-slate-900 hover:border-slate-400"}`}>
                      {t.texto}
                    </button>
                  ))}
                </div>
                <CampoFormulario id="cr-fecha" etiqueta="Fecha" obligatorio error={errores.fecha || null}>
                  {(c) => <input {...c} type="date" value={e.fecha} onChange={set("fecha")} />}
                </CampoFormulario>
                <CampoFormulario id="cr-hora" etiqueta="Hora (CDMX)" obligatorio error={errores.hora || null}>
                  {(c) => <select {...c} value={e.hora} onChange={set("hora")}>{HORAS.map((h) => <option key={h.valor} value={h.valor}>{h.texto}</option>)}</select>}
                </CampoFormulario>
                <CampoFormulario id="cr-minutos" etiqueta="Duración">
                  {(c) => <select {...c} value={e.minutos} onChange={(v) => set("minutos")(Number(v.target.value))}>{DURACIONES.map((m) => <option key={m} value={m}>{duracionLegible(m)}</option>)}</select>}
                </CampoFormulario>
                <div className={`${RENGLON_COMPLETO} flex flex-col gap-3`}>
                  <Formato etiqueta="Dónde" opciones={LUGARES} valor={e.donde} onElegir={(d) => { set("donde")(d); setErrores((x) => ({ ...x, enlace: undefined, lugar: undefined })); }} />
                  {e.donde === "enlace" ? (
                    <CampoFormulario id="cr-enlace" etiqueta="Enlace de la reunión (Zoom, Meet o Teams)" obligatorio error={errores.enlace || null} ayuda="Pégalo completo, empieza con https://">
                      {(c) => <input {...c} type="url" inputMode="url" value={e.enlace} onChange={set("enlace")} placeholder="https://meet.google.com/…" maxLength={500} />}
                    </CampoFormulario>
                  ) : (
                    <CampoFormulario id="cr-lugar" etiqueta="Lugar" obligatorio error={errores.lugar || null}>
                      {(c) => <input {...c} value={e.lugar} onChange={set("lugar")} placeholder="Calle, número, colonia y ciudad" maxLength={300} />}
                    </CampoFormulario>
                  )}
                </div>
                <label className={`${RENGLON_COMPLETO} flex items-start gap-2.5 text-[13px] text-slate-900`} htmlFor="cr-calendario">
                  <input id="cr-calendario" type="checkbox" className={CASILLA} checked={e.calendario} onChange={set("calendario")} />
                  <span><b className="font-semibold">Agregar a su calendario</b> (invitación .ics: Google, Outlook o iPhone, con recordatorio 30 minutos antes)</span>
                </label>
              </SeccionFormulario>
            ) : null}

            <SeccionFormulario titulo="El correo" columnas={1}>
              <CampoFormulario id="cr-asunto" etiqueta="Asunto" obligatorio error={errores.asunto || null}>
                {(c) => <input {...c} value={e.asunto} onChange={set("asunto")} maxLength={200} />}
              </CampoFormulario>
              <CampoFormulario id="cr-mensaje" etiqueta="Mensaje" obligatorio error={errores.mensaje || null}
                ayuda={`Escribe a tu gusto. {nombre} se cambia por el nombre de cada persona.${reunion ? " Los datos de la reunión se agregan solos." : ""}`}>
                {(c) => <textarea {...c} className={`${c.className} ${CLASE_TEXTO_LARGO_LINEA}`} style={{ minHeight: 168 }} value={e.mensaje} onChange={set("mensaje")} maxLength={5000} />}
              </CampoFormulario>
              <Adjuntos archivos={e.archivos} onCambiar={(a) => { setE((x) => ({ ...x, archivos: a })); setErrores((x) => ({ ...x, adjuntos: undefined })); }} error={errores.adjuntos} />
            </SeccionFormulario>
          </form>

          <div className="min-w-0 lg:sticky lg:top-4 lg:self-start">
            <VistaPrevia cuerpo={cuerpo} remitente={remitente} />
          </div>
        </div>
      )}

      <Confirmar abierta={Boolean(pregunta)} titulo={`¿Usar la plantilla de «${pregunta?.nombre ?? ""}»?`}
        descripcion="Ya cambiaste el asunto o el mensaje. Si usas la plantilla, se reemplaza lo que escribiste."
        textoSi="Usar la plantilla" textoNo="Conservar mi texto"
        alSi={() => { setE((x) => ({ ...x, asunto: pregunta.asunto, mensaje: pregunta.mensaje })); setPregunta(null); }} alNo={() => setPregunta(null)} />
      <Confirmar abierta={confirmarEnvio} titulo={reunion ? "¿Enviar la invitación?" : "¿Enviar el correo?"}
        descripcion={`Se manda un correo a cada una de ${e.destinatarios.length === 1 ? "1 persona" : `${e.destinatarios.length} personas`}: ${e.destinatarios.map((d) => d.correo).join(", ")}.`}
        textoSi={reunion ? "Sí, enviar invitación" : "Sí, enviar correo"} alSi={() => enviar("enviar")} alNo={() => setConfirmarEnvio(false)} />
    </PaginaFormulario>
  );
}
