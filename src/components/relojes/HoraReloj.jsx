"use client";
// (10/12/2026) «Hora del reloj» de los ZKTeco: aviso y ventana «Cambiar» (LOCAL o UTC8). Textos y reglas en
// src/lib/relojes/relojes.mjs (MODOS_HORA, datoHoraReloj, avisoHoraReloj). El servidor lo detecta solo con la primera
// checada; aquí se corrige a mano. Solo cambia cómo se leen las checadas que lleguen desde ahora.
import { useState } from "react";
import useSWR from "swr";
import { Clock } from "lucide-react";
import { enqueueSnackbar } from "notistack";
import axios from "@/lib/axios";
import { cn } from "@/lib/utils";
import { VentanaChica } from "@/components/formulario";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { MARCAS, MODOS_HORA, avisoHoraReloj } from "@/lib/relojes/relojes.mjs";

/** { abrir(modoInicial?), ventana }: la ventana «¿Qué hora trae este reloj?». */
export function useCambiarHora({ id, hora, alGuardar }) {
  const [abierta, setAbierta] = useState(false);
  const [modo, setModo] = useState(hora?.modo ?? "LOCAL");
  const [guardando, setGuardando] = useState(false);
  const abrir = (inicial) => { setModo(inicial ?? hora?.modo ?? "LOCAL"); setAbierta(true); };
  const guardar = async () => {
    setGuardando(true);
    try {
      await axios.put(`${MARCAS.zkteco.api}/${id}/modo-hora`, { modo });
      enqueueSnackbar("Listo: las checadas que lleguen desde ahora se leen con esa hora.", { variant: "success" });
      setAbierta(false);
      await alGuardar?.();
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.error || "No se pudo cambiar la hora del reloj.", { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };
  const ventana = (
    <VentanaChica abierta={abierta} alCambiar={setAbierta} titulo="¿Qué hora trae este reloj?"
      descripcion="Revisa la hora que muestra la pantalla del reloj y compárala con tu celular."
      alGuardar={guardar} guardando={guardando} deshabilitado={modo === hora?.modo}>
      <div className="flex flex-col gap-2" role="radiogroup" aria-label="Hora del reloj" data-ventana-hora>
        {Object.entries(MODOS_HORA).map(([clave, m]) => (
          <label key={clave} data-modo={clave}
            className={cn("flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3", modo === clave ? "border-[#2563eb] bg-seleccion" : "border-slate-200 hover:bg-slate-50")}>
            <input type="radio" name="modo-hora" value={clave} checked={modo === clave} onChange={() => setModo(clave)} className="mt-0.5 size-4 accent-[#2563eb]" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[13px] font-semibold text-slate-900">{m.titulo} <span className="font-normal text-slate-500">({m.corto})</span></span>
              <span className="text-[13px] text-slate-700">{m.ayuda(hora?.zona_nombre)}</span>
            </span>
          </label>
        ))}
        <p className="m-0 text-[13px] text-slate-700">Las checadas que ya llegaron con la hora equivocada se corrigen a mano en Incidencias.</p>
      </div>
    </VentanaChica>
  );
  return { abrir, ventana };
}

/** Aviso de la hora del reloj (nada si cuadra). Con `alCambiar(modo)` ofrece corregirlo. */
export function AvisoHora({ hora, alCambiar }) {
  const a = avisoHoraReloj(hora);
  if (!a) return null;
  return (
    <div className="flex flex-col items-start gap-2" data-aviso-hora={hora.estado}>
      <AvisoFicha tono={a.tono === "error" ? "error" : undefined}>{a.texto}</AvisoFicha>
      {a.modo_sugerido && alCambiar ? (
        <BotonTexto Icono={Clock} onClick={() => alCambiar(a.modo_sugerido)}>{`Cambiar a «${MODOS_HORA[a.modo_sugerido].corto}»`}</BotonTexto>
      ) : null}
    </div>
  );
}

/**
 * (10/12/2026) Paso «Probar» del asistente: cuando llega la checada de prueba de un ZKTeco, dice si la hora cuadra.
 * Con la primera checada el servidor ya dejó el modo que le toca; si no cuadra, el aviso dice qué hacer.
 */
export function HoraEnPrueba({ id }) {
  const url = id ? `${MARCAS.zkteco.api}/${id}/detalle` : null;
  const { data, mutate } = useSWR(url, (u) => axios.get(u).then((r) => r.data), { revalidateOnFocus: false, shouldRetryOnError: false });
  const cambio = useCambiarHora({ id, hora: data?.hora, alGuardar: () => mutate() });
  const hora = data?.hora;
  if (!hora || hora.estado === "sin_checadas") return null;
  return (
    <div data-hora-prueba={hora.estado}>
      {hora.estado === "correcta" ? (
        <p className="m-0 flex items-start gap-2 text-[13px] text-slate-700">
          <Clock className="mt-0.5 size-4 shrink-0 text-green-700" aria-hidden="true" />
          <span><b className="text-green-700">Hora correcta.</b> {hora.modo === "LOCAL" ? `El reloj trae la hora de ${hora.zona_nombre} y ADAMIA la toma tal cual (Local).` : "El reloj trae la hora de China y ADAMIA la convierte (UTC+8)."} Puedes cambiarlo después en la ficha del reloj.</span>
        </p>
      ) : <AvisoHora hora={hora} alCambiar={cambio.abrir} />}
      {cambio.ventana}
    </div>
  );
}
