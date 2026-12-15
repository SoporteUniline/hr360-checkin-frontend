"use client";
// Ajustes → Módulos. RH / dueño prende o apaga lo que su empresa usa dentro
// de lo que tiene contratado; lo base aparece fijo («Incluido siempre»); lo que no tiene, con candado y Contratar.
// Apagar pide confirmación: se oculta para todos y no se borra nada. El servidor valida todo (empresa de la sesión).
// (01/12/2026, homologación: docs/homologacion.md) A todo el ancho, secciones planas (título 15 px) y cada módulo como un
// renglón de ajuste (nombre 13 px seminegrita, descripción 13 px) separado por una línea fina, sin tarjetas; interruptor y
// «Contratar» de 36 px; el error en AvisoFicha. La ventana de «¿Apagar…?» se queda como estaba.
import { useState } from "react";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { Lock, MessageCircle, CheckCircle2 } from "lucide-react";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import axios from "@/lib/axios";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import { SelectorEmpresa, useEmpresaNomina } from "@/components/nomina/comun";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { enlaceWhatsApp } from "@/lib/popups/reglas.mjs";
import { ORIGEN, seccionesModulos, textoContratar } from "@/lib/modulos/menu.mjs";
import { refrescarModulos } from "./useModulos";

const get = (url) => axios.get(url).then((r) => r.data);
const errorDe = (e, porDefecto) => e?.response?.data?.error || porDefecto;
const renglon = "flex min-w-0 flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between";

export function Interruptor({ encendido, alCambiar, deshabilitado, etiqueta }) {
  return (
    <button
      type="button" role="switch" aria-checked={encendido} aria-label={etiqueta} disabled={deshabilitado} onClick={alCambiar}
      className="inline-flex h-9 shrink-0 items-center gap-2 self-start rounded-full px-1 text-[13px] font-semibold text-slate-700 disabled:opacity-60 sm:self-center"
    >
      <span className={`relative inline-flex h-6 w-10 items-center rounded-full transition-colors ${encendido ? "bg-[#2563EB]" : "bg-slate-300"}`}>
        <span className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${encendido ? "translate-x-5" : "translate-x-1"}`} />
      </span>
      <span className="w-16 text-left">{encendido ? "Activo" : "Apagado"}</span>
    </button>
  );
}

function Tarjeta({ m, children }) {
  return (
    <li className={renglon} data-modulo={m.clave}>
      <div className="min-w-0">
        <h3 className="m-0 break-words text-[13px] font-bold text-slate-900">{m.nombre}</h3>
        <p className="m-0 mt-0.5 break-words text-[13px] text-slate-600">{m.descripcion}</p>
        {/* Base y sin derecho ya lo dicen a la derecha («Incluido siempre», candado). */}
        {!m.base && m.derecho ? <p data-chico className="m-0 mt-1 text-[12px] font-medium text-slate-500">{ORIGEN[m.origen] ?? ""}{m.origen === "extra" && m.nota ? ` · ${m.nota}` : ""}</p> : null}
      </div>
      {children}
    </li>
  );
}

export default function ModulosEmpresa() {
  const { enqueueSnackbar } = useSnackbar();
  const empresa = useEmpresaNomina();
  const nombreEmpresa = empresa.empresas.find((e) => e.id === empresa.idEmpresa)?.nombre;
  const llave = empresa.idEmpresa ? `/checador/modulos?empresa=${empresa.idEmpresa}` : null;
  const { data, error, isLoading, mutate } = useSWR(llave, get, { revalidateOnFocus: false, shouldRetryOnError: false });
  const [apagar, setApagar] = useState(null);
  const [guardando, setGuardando] = useState(null);

  const cambiar = async (m, activo) => {
    setGuardando(m.clave);
    try {
      const r = await axios.put(`/checador/modulos/${m.clave}`, { empresa: empresa.idEmpresa, activo });
      await mutate(r.data, { revalidate: false });
      await refrescarModulos();
      enqueueSnackbar(activo ? `${m.nombre} quedó activo.` : `${m.nombre} quedó apagado. No se borró nada.`, { variant: "success" });
    } catch (e) {
      enqueueSnackbar(errorDe(e, "No se pudo cambiar el módulo. Intenta de nuevo."), { variant: "error" });
    } finally {
      setGuardando(null);
    }
  };

  const s = seccionesModulos(data?.modulos ?? []);
  return (
    <div className="w-full space-y-5 p-1 text-[13px] text-slate-700" data-vista="modulos">
      <EncabezadoPagina titulo="Módulos" subtitulo="Prende o apaga lo que usa tu empresa. Apagar no borra nada." acciones={<SelectorEmpresa {...empresa} />} />
      {error ? <AvisoFicha tono="error">{errorDe(error, "No se pudieron cargar los módulos.")}</AvisoFicha> : null}
      {isLoading || !data ? (!error ? <p role="status" className="m-0 text-[13px] text-slate-500">Cargando módulos…</p> : null) : (
        <>
          <section aria-labelledby="mod-tuyos">
            <h2 id="mod-tuyos" className="m-0 text-[15px] font-bold text-slate-900">Tus módulos</h2>
            <ul className="mt-1 divide-y divide-slate-100">
              {s.conDerecho.map((m) => (
                <Tarjeta key={m.clave} m={m}>
                  <Interruptor
                    encendido={m.activo} etiqueta={`${m.nombre}: ${m.activo ? "activo" : "apagado"}`} deshabilitado={guardando === m.clave}
                    alCambiar={() => (m.activo ? setApagar(m) : cambiar(m, true))}
                  />
                </Tarjeta>
              ))}
            </ul>
          </section>
          <section aria-labelledby="mod-base" className="border-t border-slate-100 pt-5">
            <h2 id="mod-base" className="m-0 text-[15px] font-bold text-slate-900">Base de ADAMIA</h2>
            <ul className="mt-1 divide-y divide-slate-100">
              {s.base.map((m) => (
                <Tarjeta key={m.clave} m={m}>
                  <span className="inline-flex h-9 shrink-0 items-center gap-1.5 self-start text-[13px] font-semibold text-emerald-700 sm:self-center"><CheckCircle2 className="size-4" aria-hidden="true" />Incluido siempre</span>
                </Tarjeta>
              ))}
            </ul>
          </section>
          {s.sinDerecho.length ? (
            <section aria-labelledby="mod-contratar" className="border-t border-slate-100 pt-5">
              <h2 id="mod-contratar" className="m-0 text-[15px] font-bold text-slate-900">Disponibles para contratar</h2>
              <ul className="mt-1 divide-y divide-slate-100">
                {s.sinDerecho.map((m) => (
                  <Tarjeta key={m.clave} m={m}>
                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-slate-500"><Lock className="size-4" aria-hidden="true" />No incluido en tu plan</span>
                      <a href={enlaceWhatsApp(textoContratar(m.nombre, nombreEmpresa))} target="_blank" rel="noopener noreferrer"
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-[13px] font-semibold text-white hover:bg-emerald-700 [&_svg]:size-4">
                        <MessageCircle aria-hidden="true" />Contratar
                      </a>
                    </div>
                  </Tarjeta>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
      <AlertDialog open={Boolean(apagar)} onOpenChange={(abierto) => { if (!abierto) setApagar(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Apagar {apagar?.nombre}?</AlertDialogTitle>
            <AlertDialogDescription>
              Se ocultará para todos (RH y empleados) y no se borra nada. Puedes volver a prenderlo cuando quieras y todo seguirá ahí.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11">Cancelar</AlertDialogCancel>
            <AlertDialogAction className="min-h-11 bg-red-600 hover:bg-red-700" onClick={() => { const m = apagar; setApagar(null); cambiar(m, false); }}>Apagar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
