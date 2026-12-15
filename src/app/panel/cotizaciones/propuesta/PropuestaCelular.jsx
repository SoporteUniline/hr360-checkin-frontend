"use client";

// «Propuesta ADAMIA» en celular (< 768 px). (15/12/2026, maqueta «PropuestaCelular» aprobada por el dueño;
// docs/propuesta-adamia.md) En escritorio la pantalla no cambia: page.jsx pinta esto solo bajo md.
//  - Arriba «‹ Propuesta ADAMIA» y el conmutador «Datos | Así le llega» (la vista previa del SERVIDOR, a lo ancho).
//  - Datos, en el orden en que se cotiza con el pulgar: Sus empleados (− / + de 48 px), Para quién, El correo (Asunto y
//    Mensaje en renglones cortos; «Editar» los despliega ahí mismo) y Lo que se adjunta (Ver / Agregar).
//  - Barra FIJA abajo (respeta la zona segura): el total al mes en grande, «⋯» y «Enviar propuesta». «⋯» abre una hoja
//    con Ver presentación, Descargar PowerPoint, Enviarme una prueba, Cambiar a cotización libre y Cancelar.
// No tiene lógica propia de envío: todas las acciones llegan de page.jsx (las mismas que usa el escritorio).
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Ellipsis } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { CampoFormulario, CLASE_TEXTO_LARGO_LINEA } from "@/components/formulario";
import { Pestanas } from "@/components/tabla/estandar/Segmentado";
import { TOPE_EXTRAS, dinero, primerNombre } from "@/lib/propuesta/calculo.mjs";
import Adjuntos from "../../../dashboard/correos-reuniones/Adjuntos";
import VistaPrevia from "../../../dashboard/correos-reuniones/VistaPrevia";
import ParaQuien from "./ParaQuien";
import { EmpleadosCelular } from "./Empleados";

export const VISTAS_CELULAR = [{ id: "datos", texto: "Datos" }, { id: "asi", texto: "Así le llega" }];
const ENLACE = "-mr-2 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg px-2 text-[15px] font-semibold text-[#1d4ed8] active:bg-slate-100 disabled:text-slate-500";
const OCUPADO = { ver: "Preparando la presentación…", cotizacion: "Preparando la cotización…", pptx: "Preparando el PowerPoint…", prueba: "Enviando la prueba…", enviar: "Enviando la propuesta…" };

function Seccion({ titulo, children, ...resto }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col" {...resto}>
      <h2 id={id} className="m-0 mb-1.5 mt-5 font-titulo text-[17px] font-bold text-slate-900">{titulo}</h2>
      {children}
    </section>
  );
}

/** Renglón corto: título, una línea de detalle y una acción a la derecha (Ver / Editar / Agregar). */
function Renglon({ titulo, detalle, error = null, accion, children = null, ...resto }) {
  return (
    <div className="border-b border-slate-200" {...resto}>
      <div className="flex min-h-14 items-center justify-between gap-3 py-2">
        <div className="min-w-0">
          <p className="m-0 text-[15px] font-semibold text-slate-900">{titulo}</p>
          {error ? <p className="m-0 text-[14px] font-medium text-red-600">{error}</p> : detalle ? <p className="m-0 truncate text-[13px] text-slate-700">{detalle}</p> : null}
        </div>
        {accion}
      </div>
      {children}
    </div>
  );
}

/** Asunto o Mensaje: renglón corto; «Editar» despliega el campo ahí mismo (sin ventana: el teclado no tapa nada). */
function RenglonEditable({ id, titulo, detalle, error, abierto, onAbrir, campo }) {
  const idPanel = `${id}-panel`;
  return (
    <Renglon titulo={titulo} detalle={abierto ? null : detalle} error={abierto ? null : error} data-editar={id}
      accion={(
        <button type="button" className={ENLACE} aria-expanded={abierto} aria-controls={idPanel} onClick={() => onAbrir(!abierto)}
          aria-label={abierto ? `Listo con ${titulo.toLowerCase()}` : `Editar ${titulo.toLowerCase()}`} data-accion={`editar-${titulo.toLowerCase()}`}>
          {abierto ? "Listo" : "Editar"}
        </button>
      )}>
      {/* La etiqueta del campo queda para el lector de pantalla: el renglón ya dice qué es. */}
      {abierto ? <div id={idPanel} className="pb-3 [&_label]:sr-only">{campo}</div> : null}
    </Renglon>
  );
}

export default function PropuestaCelular({
  e, errores, calculo, precios, onCambiar, avisos, remitente, cuerpo, nombres, ocupado, nErrores,
  vista, onVista, editando, onEditar, acciones,
}) {
  const [hoja, setHoja] = useState(false);
  // Al tocar «Editar», el foco entra al campo en cuanto ya está pintado.
  const enfocarEn = useRef(null);
  useEffect(() => {
    if (enfocarEn.current && editando[enfocarEn.current]) document.getElementById(`pa-${enfocarEn.current}`)?.focus();
    enfocarEn.current = null;
  }, [editando]);
  const abrirEdicion = (clave, si) => {
    enfocarEn.current = si ? clave : null;
    onEditar(clave, si);
  };
  const desdeHoja = (fn) => () => { setHoja(false); fn(); };
  const saludo = e.mensaje.replace(/\{nombre\}/g, primerNombre(e.nombre) || "{nombre}").replace(/\s+/g, " ").trim();
  const estado = nErrores
    ? <span className="font-medium text-red-600">{`Faltan o hay que corregir ${nErrores} ${nErrores === 1 ? "dato" : "datos"}`}</span>
    : ocupado ? OCUPADO[ocupado] : calculo ? `Total al mes · ${calculo.conIva ? "IVA incluido" : "más IVA"}` : "Cargando la lista de precios…";
  const OPCIONES = [
    { clave: "ver-presentacion", texto: "Ver presentación (PDF)", onClick: acciones.verPresentacion, deshabilitada: !calculo },
    { clave: "descargar-pptx", texto: "Descargar PowerPoint", onClick: acciones.descargarPptx, deshabilitada: !calculo },
    { clave: "prueba", texto: "Enviarme una prueba", onClick: acciones.prueba },
    { clave: "cotizacion-libre", texto: "Cambiar a cotización libre", onClick: acciones.cotizacionLibre },
  ];

  return (
    <div className="flex flex-col [&_p[data-chico]]:text-[13px]" data-celular>
      <header className="-ml-2 flex items-center gap-1" data-encabezado-celular>
        <Link href="/dashboard/cotizaciones" aria-label="Volver a Cotizaciones" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#1d4ed8] active:bg-slate-100">
          <ChevronLeft className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
        </Link>
        <h1 className="m-0 min-w-0 font-titulo text-[21px] font-bold leading-tight text-slate-900">Propuesta ADAMIA</h1>
      </header>
      <div className="mt-2 [&_[role=tab]]:min-h-11 [&_[role=tab]]:flex-1 [&_[role=tab]]:text-[15px] [&_[role=tablist]]:flex [&_[role=tablist]]:w-full" data-conmutador>
        <Pestanas etiqueta="Qué ver" opciones={VISTAS_CELULAR} valor={vista} onElegir={onVista} />
      </div>

      {avisos}

      {vista === "asi" ? (
        <div role="tabpanel" aria-label="Así le llega" className="mt-4" data-panel="asi">
          <VistaPrevia cuerpo={cuerpo} remitente={remitente} ruta="/checador/cotizaciones/propuesta/vista-previa" vacio="Escribe su correo" />
        </div>
      ) : (
        <form role="tabpanel" aria-label="Datos" onSubmit={(ev) => ev.preventDefault()} noValidate className="flex min-w-0 flex-col" data-panel="datos">
          <Seccion titulo="Sus empleados" data-seccion="empleados">
            <EmpleadosCelular e={e} calculo={calculo} precios={precios} errores={errores} onCambiar={onCambiar} />
          </Seccion>

          <Seccion titulo="Para quién" data-seccion="para">
            <div className="flex flex-col gap-4 [&_label]:text-[14px]">
              <ParaQuien e={e} errores={errores} onCambiar={onCambiar} celular />
            </div>
          </Seccion>

          <Seccion titulo="El correo" data-seccion="correo">
            <RenglonEditable id="pa-asunto" titulo="Asunto" detalle={e.asunto || "Sin asunto"} error={errores.asunto} abierto={Boolean(editando.asunto)}
              onAbrir={(si) => abrirEdicion("asunto", si)}
              campo={(
                <CampoFormulario id="pa-asunto" etiqueta="Asunto" obligatorio error={errores.asunto || null}>
                  {(c) => <input {...c} className={`${c.className} !h-12 !text-[16px]`} value={e.asunto} maxLength={200} onChange={(ev) => onCambiar({ asunto: ev.target.value, asuntoEditado: true })} />}
                </CampoFormulario>
              )} />
            <RenglonEditable id="pa-mensaje" titulo="Mensaje" detalle={`${e.mensajeEditado ? "Cambiado por ti." : "Ya viene escrito."} «${saludo}»`} error={errores.mensaje}
              abierto={Boolean(editando.mensaje)} onAbrir={(si) => abrirEdicion("mensaje", si)}
              campo={(
                <CampoFormulario id="pa-mensaje" etiqueta="Mensaje" obligatorio error={errores.mensaje || null}
                  ayuda="{nombre} se cambia por su nombre. El costo, la propuesta de valor, el botón y la lista de adjuntos se agregan solos.">
                  {(c) => <textarea {...c} className={`${c.className} ${CLASE_TEXTO_LARGO_LINEA} !text-[16px]`} style={{ minHeight: 220 }} value={e.mensaje} maxLength={5000}
                    onChange={(ev) => onCambiar({ mensaje: ev.target.value, mensajeEditado: true })} />}
                </CampoFormulario>
              )} />
          </Seccion>

          <Seccion titulo="Lo que se adjunta" data-seccion="adjuntos">
            <Renglon titulo="Cotización · PDF" detalle="Con estos números" data-adjunto-automatico={nombres.cotizacion}
              accion={(
                <button type="button" className={ENLACE} onClick={acciones.verCotizacion} disabled={Boolean(ocupado) || !calculo}
                  aria-label="Ver la cotización en PDF" data-accion="ver-cotizacion">{ocupado === "cotizacion" ? "Preparando…" : "Ver"}</button>
              )} />
            <Renglon titulo="Presentación · PDF y PowerPoint" detalle="11 láminas para su junta" data-adjunto-automatico={nombres.presentacion}
              accion={(
                <button type="button" className={ENLACE} onClick={acciones.verPresentacion} disabled={Boolean(ocupado) || !calculo}
                  aria-label="Ver la presentación en PDF" data-accion="ver-presentacion-renglon">{ocupado === "ver" ? "Preparando…" : "Ver"}</button>
              )} />
            <Adjuntos id="pa-adjuntos" etiqueta="Otros documentos" renglon tope={TOPE_EXTRAS} archivos={e.archivos} error={errores.adjuntos}
              ayudaVacia="Opcional · hasta 20 MB" onCambiar={(a) => onCambiar({ archivos: a, adjuntos: undefined })} />
            <p className="m-0 py-3 text-[13px] leading-normal text-slate-700">
              Siempre van: tu costo mensual, la propuesta de valor y el botón «Quiero empezar con ADAMIA».
            </p>
          </Seccion>
        </form>
      )}

      {/* Lo que mide la barra fija: así no tapa lo último de la página. */}
      <div aria-hidden="true" className="h-32 shrink-0" />

      <div role="region" aria-label="Total y envío" data-barra-celular
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="mb-2.5 flex items-baseline justify-between gap-3">
          <span className="min-w-0 text-[14px] text-slate-700" role="status" aria-live="polite" data-estado-barra>{estado}</span>
          <span className="shrink-0 font-titulo text-[24px] font-bold tabular-nums text-slate-900" data-total>{calculo ? dinero(calculo.total) : "…"}</span>
        </div>
        <div className="flex gap-2.5">
          <Button type="button" variant="outline" className="h-12 w-14 px-0 lg:px-0" aria-label="Más acciones" aria-haspopup="dialog" aria-expanded={hoja}
            onClick={() => setHoja(true)} data-accion="mas">
            <Ellipsis className="size-6" strokeWidth={2.2} aria-hidden="true" />
          </Button>
          <Button type="button" className="h-12 flex-1 text-[16px]" onClick={acciones.enviar} disabled={Boolean(ocupado) && ocupado !== "enviar"}
            loading={ocupado === "enviar"} aria-busy={ocupado === "enviar" || undefined} data-accion="enviar">
            Enviar propuesta
          </Button>
        </div>
      </div>

      <Sheet open={hoja} onOpenChange={setHoja}>
        <SheetContent side="bottom" menu aria-describedby={undefined} data-hoja-acciones
          className="rounded-t-[20px] px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-2.5 [&>[data-slot=sheet-cerrar]]:hidden">
          <SheetTitle className="sr-only">Más acciones</SheetTitle>
          <div aria-hidden="true" className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300" />
          <div className="flex flex-col" role="group" aria-label="Más acciones">
            {OPCIONES.map((o) => (
              <button key={o.clave} type="button" onClick={desdeHoja(o.onClick)} disabled={o.deshabilitada || Boolean(ocupado)} data-accion={o.clave}
                className="flex min-h-[52px] items-center border-b border-slate-200 text-left text-[16px] font-semibold text-slate-900 active:bg-slate-50 disabled:text-slate-500">
                {o.texto}
              </button>
            ))}
            <button type="button" onClick={() => setHoja(false)} data-accion="cerrar-hoja"
              className="flex min-h-[52px] items-center text-left text-[16px] font-semibold text-slate-700 active:bg-slate-50">Cancelar</button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
