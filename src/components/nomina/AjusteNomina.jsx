"use client";

// (05/12/2026) Ajuste de una nómina ya autorizada (pagada): «Carlos trae el 04/12 la incapacidad del 17/11, cuando la
// quincena del 16 al 30 ya se pagó». El recibo firmado no se reescribe y la asistencia de esas fechas sigue cerrada: se
// dice qué fue ese día, ADAMIA calcula la diferencia con el mismo motor de la nómina y la pone como «Ajuste: …» en la
// siguiente nómina de la persona (backend: POST /checador/nomina/ajustes/calcular, /ajustes, /ajustes/:id/cancelar).
// AvisoAjustes: en la nómina pagada, la nota de cada ajuste («Ajustada en la nómina … (+$X)», quién y cuándo).
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { mensajeError } from "./comun";
import { dinero, fechaCorta } from "@/lib/nomina/nomina.mjs";
import { opcionesAjuste, textoAjuste, textoDestinoAjuste } from "@/lib/nomina/ajustes.mjs";

export function DialogoAjuste({ periodo, idEmpleado, nombre, fecha, estadoDia, alCerrar, alCreado }) {
  const { enqueueSnackbar } = useSnackbar();
  const opciones = useMemo(() => opcionesAjuste(estadoDia), [estadoDia]);
  const [elegida, setElegida] = useState(opciones[0]?.id ?? "");
  const [motivo, setMotivo] = useState("");
  const [calculo, setCalculo] = useState(null); // { importe, concepto, destino } | { error }
  const [guardando, setGuardando] = useState(false);
  const opcion = opciones.find((o) => o.id === elegida) ?? null;

  useEffect(() => {
    if (!opcion) return undefined;
    let vivo = true;
    setCalculo(null);
    axios.post("/checador/nomina/ajustes/calcular", { id_periodo: periodo.id, id_empleado: idEmpleado, fecha, cambio: opcion.cambio, tipo_nombre: opcion.tipo })
      .then((r) => { if (vivo) setCalculo(r.data); })
      .catch((e) => { if (vivo) setCalculo({ error: mensajeError(e, "No se pudo calcular el ajuste.") }); });
    return () => { vivo = false; };
  }, [opcion, periodo.id, idEmpleado, fecha]);

  const aplicar = async () => {
    setGuardando(true);
    try {
      await axios.post("/checador/nomina/ajustes", { id_periodo: periodo.id, id_empleado: idEmpleado, fecha, cambio: opcion.cambio, tipo_nombre: opcion.tipo, motivo });
      enqueueSnackbar(`Ajuste guardado: ${textoAjuste(calculo.importe)} en ${calculo.destino}.`, { variant: "success" });
      alCreado?.();
      alCerrar();
    } catch (e) {
      enqueueSnackbar(mensajeError(e, "No se pudo guardar el ajuste."), { variant: "error" });
      setGuardando(false);
    }
  };

  return (
    <Dialog open onOpenChange={(v) => !v && alCerrar()}>
      <DialogContent className="sm:max-w-[520px]" data-dialogo-ajuste>
        <DialogHeader>
          <DialogTitle>Ajustar en la siguiente nómina</DialogTitle>
          <DialogDescription>{nombre} · {fechaCorta(fecha)}. Esta nómina ya se autorizó: el recibo firmado no cambia y la diferencia se paga (o se descuenta) en su siguiente nómina {String(periodo.periodicidad).toLowerCase()}.</DialogDescription>
        </DialogHeader>
        {opciones.length ? (
          <div className="grid gap-3 text-[13px]">
            <fieldset className="m-0 grid gap-1.5 border-0 p-0">
              <legend className="mb-1 text-[13px] font-semibold text-slate-900">¿Qué fue ese día?</legend>
              {opciones.map((o) => (
                <label key={o.id} className="flex min-h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-slate-900">
                  <input type="radio" name="ajuste-opcion" value={o.id} checked={elegida === o.id} onChange={() => setElegida(o.id)} data-opcion-ajuste={o.id} />
                  {o.texto}
                </label>
              ))}
            </fieldset>
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-blue-900" aria-live="polite" data-calculo-ajuste>
              {!calculo ? "Calculando con el mismo cálculo de la nómina…" : calculo.error ? <span className="text-red-800">{calculo.error}</span>
                : <><b>{textoAjuste(calculo.importe)}</b> en {calculo.destino} como «Ajuste: {calculo.concepto}».</>}
            </div>
            <label className="grid gap-1 font-semibold text-slate-900">
              Motivo (opcional)
              <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={300} placeholder="Trajo la incapacidad del IMSS"
                className="min-h-16 rounded-lg border border-slate-300 p-2 text-[13px] font-normal" />
            </label>
          </div>
        ) : (
          <p className="text-[13px] text-slate-700">Ese día no se puede ajustar.</p>
        )}
        <DialogFooter>
          <BotonTexto Icono={false} onClick={alCerrar}>Cancelar</BotonTexto>
          <BotonTexto variante="primario" Icono={false} disabled={guardando || !calculo || calculo.error || !calculo.importe} onClick={aplicar} data-aplicar-ajuste>
            {guardando ? "Guardando…" : "Aplicar ajuste"}
          </BotonTexto>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AvisoAjustes({ ajustes = [], alCambiar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [ocupado, setOcupado] = useState(null);
  if (!ajustes.length) return null;
  const cancelar = async (a) => {
    setOcupado(a.id);
    try {
      await axios.post(`/checador/nomina/ajustes/${a.id}/cancelar`, {});
      enqueueSnackbar("Ajuste cancelado.", { variant: "success" });
      alCambiar?.();
    } catch (e) {
      enqueueSnackbar(mensajeError(e, "No se pudo cancelar el ajuste."), { variant: "error" });
    } finally {
      setOcupado(null);
    }
  };
  return (
    <div role="status" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[13px] text-slate-800" data-aviso="ajustes">
      <p className="m-0 font-bold text-slate-900">Ajustes después de pagada ({ajustes.length})</p>
      <ul className="m-0 mt-1 list-none divide-y divide-slate-100 p-0">
        {ajustes.map((a) => (
          <li key={a.id} className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4" data-ajuste={a.id} data-estado-ajuste={a.estado}>
            <span className="min-w-0">
              <b>{a.nombre}</b> · {a.concepto} · <b className={a.importe < 0 ? "text-red-700" : "text-green-700"}>{a.importe < 0 ? "−" : "+"}{dinero(Math.abs(a.importe_aplicado ?? a.importe))}</b>
              <span className="block text-[12.5px] text-slate-700">
                {textoDestinoAjuste(a)}
                {a.destino ? <> · <Link href={`/panel/nomina/${a.destino.id}`} className="font-semibold text-[#2563eb] hover:underline">Abrir nómina</Link></> : null}
                {a.creado_por_nombre ? ` · Lo registró ${a.creado_por_nombre} el ${fechaCorta(a.creado_en)}` : ""}{a.motivo ? ` · ${a.motivo}` : ""}
              </span>
            </span>
            {a.estado === "pendiente" ? (
              <BotonTexto Icono={false} variante="peligro" className="!h-8 shrink-0" disabled={ocupado === a.id} onClick={() => cancelar(a)} data-cancelar-ajuste={a.id}>Cancelar ajuste</BotonTexto>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
