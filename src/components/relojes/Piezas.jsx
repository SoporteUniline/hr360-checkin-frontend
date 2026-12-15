"use client";
// Piezas compartidas de los relojes checadores (01/12/2026): valor con «Copiar», etiqueta del último evento y la ventana
// que muestra UNA vez el usuario y la contraseña de un reloj Hikvision. Reglas y textos: src/lib/relojes/relojes.mjs.
import { useState } from "react";
import { enqueueSnackbar } from "notistack";
import axios from "@/lib/axios";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Check, Copy } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BotonTexto, BOTON_ICONO, TONO_ICONO } from "@/components/tabla/estandar/Acciones";
import { etiqueta } from "@/components/tabla/estandar/estilos";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { CONFIRMAR_SINCRONIZAR, destinoServidor, fechaHoraDe, resultadoUltimo, resumenSincronizacion, valoresConfiguracion } from "@/lib/relojes/relojes.mjs";

export async function copiarTexto(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    enqueueSnackbar("No se pudo copiar; selecciónalo y cópialo a mano.", { variant: "warning" });
    return false;
  }
}

/** Botón de ícono «Copiar» (32 px) que cambia a ✓ un momento. */
export function BotonCopiar({ texto, nombre }) {
  const [listo, setListo] = useState(false);
  const copiar = async () => {
    if (await copiarTexto(texto)) {
      setListo(true);
      setTimeout(() => setListo(false), 1600);
    }
  };
  const etiquetaBoton = listo ? `${nombre} copiado` : `Copiar ${nombre.toLowerCase()}`;
  return (
    <button type="button" data-tamano="icon" onClick={copiar} title={etiquetaBoton} aria-label={etiquetaBoton} className={`${BOTON_ICONO} ${TONO_ICONO.azul}`}>
      {listo ? <Check strokeWidth={1.9} /> : <Copy strokeWidth={1.9} />}
    </button>
  );
}

/**
 * Lista de valores para escribir en el reloj: etiqueta a la izquierda, valor en monoespaciado y «Copiar».
 * valores: [{ clave, etiqueta, valor, copiable }]; un valor null se muestra como `faltante`.
 */
export function ValoresReloj({ valores, faltante = "—", ...resto }) {
  return (
    <dl className="m-0 divide-y divide-slate-100 rounded-xl border border-slate-200" {...resto}>
      {valores.map((v) => (
        <div key={v.clave} data-valor={v.clave} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
          <dt className="w-full text-[13px] font-semibold text-slate-900 sm:w-48 sm:shrink-0">{v.etiqueta}</dt>
          <dd className="m-0 flex min-w-0 flex-1 items-center justify-between gap-2">
            {v.valor == null
              ? <span className="text-[13px] text-slate-500">{faltante}</span>
              : <span className={`min-w-0 break-all text-[13px] text-slate-900 ${v.copiable ? "font-mono" : ""}`}>{v.valor}</span>}
            {v.copiable && v.valor != null ? <BotonCopiar texto={v.valor} nombre={v.etiqueta} /> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** «01 dic 2026, 10:32» y una etiqueta (Registrada / Código de empleado no encontrado / Nunca ha llegado…). */
export function UltimoEvento({ reloj }) {
  const r = resultadoUltimo(reloj);
  const fecha = fechaHoraDe(reloj.ultimo_evento);
  return (
    <span className="inline-flex items-center gap-2" data-ultimo-evento title={r.ayuda ?? undefined}>
      {fecha ? <span>{fecha}</span> : null}
      <span className={etiqueta(r.tono)} data-resultado={r.tono}>{r.texto}</span>
    </span>
  );
}

/**
 * Ventana con el usuario y la contraseña recién generados de un reloj Hikvision y los demás valores de HTTP Listening.
 * La contraseña solo vive en el estado de quien la abre: el servidor no la vuelve a dar.
 */
export function VentanaCredenciales({ datos, alCerrar }) {
  const destino = destinoServidor(process.env.NEXT_PUBLIC_RUTA_BACKEND);
  const valores = datos ? valoresConfiguracion("hikvision", destino, datos) : [];
  return (
    <Dialog open={Boolean(datos)} onOpenChange={(a) => { if (!a) alCerrar(); }}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Credenciales de «{datos?.nombre || datos?.serie}»</DialogTitle>
          <DialogDescription>Escríbelas en el reloj, en HTTP Listening. Las anteriores dejan de funcionar.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3" data-credenciales>
          <AvisoFicha>Guarda la contraseña ahora: ADAMIA no la vuelve a mostrar. Si la pierdes, genera unas nuevas.</AvisoFicha>
          <ValoresReloj valores={valores} />
        </div>
        <DialogFooter>
          <BotonTexto variante="primario" Icono={false} onClick={alCerrar}>Ya las escribí</BotonTexto>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * (02/12/2026) «Enviar empleados al reloj» (ZKTeco): POST /checador/empleados/sincronizar-empresa/:idEmpresa, con
 * confirmación. El servidor encola el alta (DATA UPDATE USERINFO) de las personas activas con código y sin Asistencia
 * Automática en TODOS los ZKTeco activos de la empresa. Lo usan el detalle del reloj y el paso 4 del asistente.
 * Devuelve { pedir(idEmpresa), enviando, resultado: { texto, datos } | null, ventana }.
 */
export function useEnviarEmpleados(alTerminar) {
  const [empresa, setEmpresa] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const enviar = async () => {
    const id = empresa;
    setEmpresa(null);
    setEnviando(true);
    try {
      const { data } = await axios.post(`/checador/empleados/sincronizar-empresa/${id}`, {});
      const texto = resumenSincronizacion(data?.resultado);
      setResultado({ texto, datos: data?.resultado ?? null });
      enqueueSnackbar(texto, { variant: "success" });
      await alTerminar?.(data?.resultado);
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.error || e?.response?.data?.mensaje || "No se pudieron enviar los empleados al reloj.", { variant: "error" });
    } finally {
      setEnviando(false);
    }
  };
  const ventana = (
    <AlertDialog open={Boolean(empresa)} onOpenChange={(a) => { if (!a) setEmpresa(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Enviar los empleados a los relojes?</AlertDialogTitle>
          <AlertDialogDescription data-confirmar-envio>{CONFIRMAR_SINCRONIZAR}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={enviar}>Enviar empleados</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
  return { pedir: (idEmpresa) => setEmpresa(idEmpresa), enviando, resultado, ventana };
}
