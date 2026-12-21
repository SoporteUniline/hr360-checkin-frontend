"use client";

// Panel para revisar y editar un recibo (solo en borrador). Cada importe sugerido se puede cambiar con un motivo
// y volver al sugerido (D-3); se agregan bonos/descuentos del catálogo o renglones a mano; el reparto
// transferencia/efectivo se edita para esta nómina (D-1).
import { NombreEmpleado } from "@/components/empleado/FichaEmpleado";
import { useEffect, useState } from "react";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Chip, descargar, mensajeError } from "./comun";
import { AVISO_IMPORTE, IMPORTE_MAX, dinero, importeMal } from "@/lib/nomina/nomina.mjs";
import AsistenciaRecibo from "./AsistenciaRecibo";
import DiasDelRecibo from "./DiasDelRecibo";
import FormConcepto, { VACIO } from "./FormConcepto";
import DesgloseFiscal from "./DesgloseFiscal";
import { esFiscal } from "@/lib/nomina/formal.mjs";
import { Plus } from "lucide-react";

const get = (url) => axios.get(url).then((r) => r.data);
const plural = (n, palabra) => `${Number(n) || 0} ${palabra}${Number(n) === 1 ? "" : "s"}`;

function Seccion({ titulo, children, extra }) {
  return (
    <section className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-slate-500">{titulo}</h3>
        {extra}
      </div>
      {children}
    </section>
  );
}

export default function EditorRecibo({ recibo, periodo, editable, idEmpresa, alCambiar, alCerrar, onCorregir }) {
  const { enqueueSnackbar } = useSnackbar();
  const [cambios, setCambios] = useState({});
  const [agregar, setAgregar] = useState({ id_concepto: "", importe: "" });
  const [manual, setManual] = useState({ concepto: "", tipo: "percepcion", importe: "" });
  const [transferencia, setTransferencia] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [fijo, setFijo] = useState(true);
  const [nuevoConcepto, setNuevoConcepto] = useState(null);
  const catalogo = useSWR(editable && idEmpresa ? `/checador/nomina/conceptos?empresa=${idEmpresa}` : null, get);

  useEffect(() => {
    setCambios({});
    setTransferencia(recibo?.transferencia_editada ?? "");
  }, [recibo?.id, recibo?.transferencia_editada]);

  if (!recibo) return null;
  const d = recibo.datos ?? {};
  const enviar = async (cuerpo, ok) => {
    // (19/12/2026, INC-NOMINA-RECIBO-001) El mismo tope que el servidor, antes de enviar (el servidor guarda todo o nada).
    const importes = [...(cuerpo.lineas ?? []).filter((l) => !l.volver_al_sugerido).map((l) => l.importe), ...(cuerpo.agregar ?? []).map((a) => a.importe)];
    if (importes.some(importeMal)) {
      enqueueSnackbar(AVISO_IMPORTE, { variant: "error" });
      return false;
    }
    if (cuerpo.transferencia != null && importeMal(cuerpo.transferencia)) {
      enqueueSnackbar("Revisa el monto por transferencia: debe ser de $0 a $10,000,000.", { variant: "error" });
      return false;
    }
    setGuardando(true);
    try {
      await axios.put(`/checador/nomina/recibos/${recibo.id}`, { version: periodo.version, ...cuerpo });
      enqueueSnackbar(ok, { variant: "success" });
      setCambios({});
      await alCambiar();
      return true;
    } catch (e) {
      enqueueSnackbar(mensajeError(e, "No se pudo guardar."), { variant: "error" });
      if (["VERSION", "RENGLON"].includes(e?.response?.data?.codigo)) await alCambiar();
      return false;
    } finally {
      setGuardando(false);
    }
  };
  // Asignar o quitar el bono a esta persona para las próximas nóminas (su ficha), sin salir del recibo.
  const asignarPersona = async (idConcepto, loTiene) => {
    try {
      await axios.put(`/checador/nomina/conceptos/${idConcepto}/personas`, { cambios: [{ id_empleado: recibo.id_empleado, lo_tiene: loTiene }] });
      return true;
    } catch (e) {
      enqueueSnackbar(mensajeError(e, "No se pudo cambiar en su ficha."), { variant: "error" });
      return false;
    }
  };
  const agregarConcepto = async (idConcepto, importe) => {
    const ok = await enviar({ agregar: [{ id_concepto: Number(idConcepto), importe: Number(importe || 0) }] }, fijo ? "Agregado y asignado para las próximas nóminas." : "Agregado en esta nómina.");
    if (ok && fijo) await asignarPersona(idConcepto, true);
    return ok;
  };
  const quitarConcepto = async (l, paraSiempre) => {
    if (paraSiempre && !(await asignarPersona(l.id_concepto, false))) return;
    await enviar({ lineas: [{ clave: l.clave, importe: 0, motivo: paraSiempre ? "Se le quitó (también de su ficha)" : "Quitado en esta nómina" }] }, paraSiempre ? "Quitado de esta nómina y de su ficha." : "Quitado en esta nómina.");
  };
  const lineasCambiadas = Object.entries(cambios).map(([clave, c]) => ({ clave, importe: Number(c.importe), motivo: c.motivo }));
  const fila = (l) => {
    const c = cambios[l.clave];
    return (
      <li key={l.clave} className="px-3 py-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-medium text-slate-900">{l.concepto}{l.cantidad != null ? <span className="font-normal text-gray-500"> · {Number(l.cantidad)}</span> : null}</p>
            {l.nota ? <p className="text-xs text-amber-700">{l.nota}</p> : null}
            {Number(l.editado) ? <p className="text-xs text-gray-500">Editado{l.editado_por_nombre ? ` por ${l.editado_por_nombre}` : ""}{l.motivo ? `: ${l.motivo}` : ""} · sugerido {dinero(l.importe_sugerido)}</p> : null}
          </div>
          {/* (27/11/2026) Nómina formal: ISR e IMSS se calculan solos (no se editan a mano). */}
          {editable && !esFiscal(l.clave) ? (
            <input
              aria-label={`Importe de ${l.concepto}`}
              type="number" min="0" max={IMPORTE_MAX} step="0.01" inputMode="decimal"
              className="h-9 w-28 rounded-lg border border-gray-300 px-2 text-right tabular-nums"
              value={c ? c.importe : Number(l.importe)}
              onChange={(e) => setCambios({ ...cambios, [l.clave]: { importe: e.target.value, motivo: c?.motivo ?? "" } })}
            />
          ) : <b className="tabular-nums" data-importe-fijo={esFiscal(l.clave) ? l.clave : undefined}>{dinero(l.importe)}</b>}
        </div>
        {editable && esFiscal(l.clave) ? <p className="mt-1 text-xs text-gray-500">Se calcula solo con la nómina formal: cambia los renglones de los que sale.</p> : null}
        {c ? (
          <input className="mt-2 h-9 w-full rounded-lg border border-gray-300 px-2 text-sm" placeholder="Motivo del cambio (opcional)" value={c.motivo} onChange={(e) => setCambios({ ...cambios, [l.clave]: { ...c, motivo: e.target.value } })} />
        ) : null}
        {editable && Number(l.editado) && !c ? (
          <button type="button" className="mt-1 text-xs font-semibold text-[#2c56e8] hover:underline" onClick={() => enviar({ lineas: [{ clave: l.clave, importe: 0, volver_al_sugerido: true }] }, "Se regresó al importe sugerido.")}>Volver al sugerido</button>
        ) : null}
        {editable && l.origen === "manual" && !l.id_concepto ? (
          <button type="button" className="ml-3 mt-1 text-xs font-semibold text-red-700 hover:underline" onClick={() => enviar({ quitar: l.clave }, "Renglón quitado.")}>Quitar</button>
        ) : null}
        {editable && l.id_concepto && Number(l.importe) > 0 && !c ? (
          <span className="mt-1 flex flex-wrap gap-3">
            <button type="button" className="text-xs font-semibold text-red-700 hover:underline" onClick={() => quitarConcepto(l, false)}>Quitar en esta nómina</button>
            <button type="button" className="text-xs font-semibold text-red-700 hover:underline" onClick={() => quitarConcepto(l, true)}>Quitárselo para siempre</button>
          </span>
        ) : null}
      </li>
    );
  };
  const percepciones = recibo.lineas.filter((l) => l.tipo === "percepcion");
  const descuentos = recibo.lineas.filter((l) => l.tipo === "descuento");

  return (
    <Sheet open onOpenChange={(v) => !v && alCerrar()}>
      <SheetContent className="w-full gap-0 overflow-y-auto bg-white p-0 sm:max-w-[720px]">
        <SheetHeader className="border-b border-slate-200 px-6 py-4 text-left">
          <SheetTitle><NombreEmpleado id={recibo.id_empleado}>{d.empleado?.nombre ?? "Recibo"}</NombreEmpleado></SheetTitle>
          <p className="text-sm text-slate-500">{d.empleado?.puesto || recibo.puesto_actual ? `${d.empleado?.puesto || recibo.puesto_actual} · ` : ""}Pago {String(d.empleado?.periodo_pago ?? "").toLowerCase()} · {plural(d.resumen?.faltas, "falta")} · {plural(d.resumen?.retardos, "retardo")}</p>
          {/* (27/11/2026) De dónde salió el sueldo: el contrato vigente o, si no hay, la ficha (marcado). */}
          {d.empleado?.sueldo_texto ? (
            <p className={`text-sm ${d.empleado.origen_sueldo === "contrato" ? "text-slate-600" : "font-semibold text-amber-800"}`} data-origen-sueldo={d.empleado.origen_sueldo}>{d.empleado.sueldo_texto}</p>
          ) : null}
        </SheetHeader>
        <div className="grid gap-6 px-6 py-5 text-sm">
          {(d.alertas ?? []).length ? (
            <ul className="grid gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12.5px] text-amber-900">{d.alertas.map((a) => <li key={a}>⚠ {a}</li>)}</ul>
          ) : null}
          <Seccion titulo="Asistencia del periodo" extra={onCorregir ? <span className="text-[11px] text-slate-400">«Corregir» abre la ventana de Asistencias de ese día</span> : null}>
            <AsistenciaRecibo recibo={recibo} modo="compacto" onCorregir={onCorregir} />
          </Seccion>
          <Seccion titulo="Percepciones"><ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">{percepciones.map(fila)}</ul></Seccion>
          <Seccion titulo="Descuentos">{descuentos.length ? <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">{descuentos.map(fila)}</ul> : <p className="text-slate-500">Sin descuentos.</p>}</Seccion>
          {/* (05/12/2026) La tabla de días y la cuenta tal como salen en el recibo en PDF (datos.desglose_dias). */}
          <DiasDelRecibo recibo={recibo} />
          <DesgloseFiscal fiscal={d.fiscal} idEmpleado={recibo.id_empleado} />
          {editable && lineasCambiadas.length ? (
            <Button disabled={guardando} onClick={() => enviar({ lineas: lineasCambiadas }, "Cambios guardados.")}>Guardar cambios ({lineasCambiadas.length})</Button>
          ) : null}

          {editable ? (
            <section className="grid gap-2 rounded-xl border border-dashed border-slate-300 p-3.5">
              <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-slate-500">Agregar bono o descuento</h3>
              <div className="flex flex-wrap gap-2">
                <select aria-label="Bono o descuento del catálogo" className="h-9 flex-1 rounded-lg border border-gray-300 px-2" value={agregar.id_concepto} onChange={(e) => setAgregar({ ...agregar, id_concepto: e.target.value })}>
                  <option value="">Del catálogo…</option>
                  {(catalogo.data?.conceptos ?? []).filter((c) => c.activo).map((c) => <option key={c.id} value={c.id}>{c.nombre} ({c.tipo === "descuento" ? "descuento" : "bono"})</option>)}
                </select>
                <input aria-label="Importe" type="number" min="0" max={IMPORTE_MAX} step="0.01" className="h-9 w-28 rounded-lg border border-gray-300 px-2 text-right" placeholder="$" value={agregar.importe} onChange={(e) => setAgregar({ ...agregar, importe: e.target.value })} />
                <Button size="sm" variant="outline" disabled={!agregar.id_concepto || guardando} onClick={() => agregarConcepto(agregar.id_concepto, agregar.importe).then((ok) => ok && setAgregar({ id_concepto: "", importe: "" }))}>Agregar</Button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" className="size-4 accent-[#2563eb]" checked={fijo} onChange={(e) => setFijo(e.target.checked)} /> Dejárselo asignado para las próximas nóminas</label>
                <Button size="sm" variant="outline" disabled={guardando} onClick={() => setNuevoConcepto({ ...VACIO })}><Plus className="size-4" /> Crear uno nuevo</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <input aria-label="Concepto a mano" className="h-9 flex-1 rounded-lg border border-gray-300 px-2" placeholder="O escribe un concepto" value={manual.concepto} onChange={(e) => setManual({ ...manual, concepto: e.target.value })} />
                <select aria-label="Tipo" className="h-9 rounded-lg border border-gray-300 px-2" value={manual.tipo} onChange={(e) => setManual({ ...manual, tipo: e.target.value })}><option value="percepcion">Bono</option><option value="descuento">Descuento</option></select>
                <input aria-label="Importe a mano" type="number" min="0" max={IMPORTE_MAX} step="0.01" className="h-9 w-28 rounded-lg border border-gray-300 px-2 text-right" placeholder="$" value={manual.importe} onChange={(e) => setManual({ ...manual, importe: e.target.value })} />
                <Button size="sm" variant="outline" disabled={!manual.concepto.trim() || guardando} onClick={() => enviar({ agregar: [{ concepto: manual.concepto, tipo: manual.tipo, importe: Number(manual.importe || 0) }] }, "Renglón agregado.").then(() => setManual({ concepto: "", tipo: "percepcion", importe: "" }))}>Agregar</Button>
              </div>
            </section>
          ) : null}

          <section className="grid gap-1.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 tabular-nums">
            <p className="flex justify-between"><span>Percepciones</span><b>{dinero(recibo.total_percepciones)}</b></p>
            <p className="flex justify-between"><span>Descuentos</span><b>{dinero(recibo.total_descuentos)}</b></p>
            <p className="flex justify-between text-base"><span className="font-bold">Neto</span><b className="text-[#2c56e8]">{dinero(recibo.neto)}</b></p>
            <p className="flex justify-between text-gray-600"><span>Transferencia · Efectivo</span><span>{dinero(recibo.transferencia)} · {dinero(recibo.efectivo)}</span></p>
            <p className="text-xs text-gray-500">Medio de pago en su ficha: {d.empleado?.medio_pago ?? "sin definir"}{d.empleado?.medio_pago === "Mixto" ? ` (${dinero(d.empleado?.monto_transferencia)} por transferencia)` : ""}</p>
            {editable ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <label className="text-sm" htmlFor="transf">Transferencia en esta nómina</label>
                <input id="transf" type="number" min="0" max={IMPORTE_MAX} step="0.01" className="h-9 w-28 rounded-lg border border-gray-300 px-2 text-right" placeholder="como su ficha" value={transferencia} onChange={(e) => setTransferencia(e.target.value)} />
                <Button size="sm" variant="outline" disabled={guardando} onClick={() => enviar({ transferencia: transferencia === "" ? null : Number(transferencia) }, "Reparto actualizado.")}>Aplicar</Button>
              </div>
            ) : null}
          </section>

          {recibo.envio_estado ? <p className="text-xs text-gray-500">Envío: {recibo.envio_estado}{recibo.envio_error ? ` — ${recibo.envio_error}` : ""}</p> : null}
          <Button variant="outline" onClick={() => descargar(axios, `/checador/nomina/recibos/${recibo.id}/pdf`, `recibo-${recibo.id}.pdf`, true).catch(() => enqueueSnackbar("No se pudo abrir el PDF.", { variant: "error" }))}>Ver recibo en PDF</Button>
          {!editable && periodo.estado === "borrador" ? <Chip>Solo lectura</Chip> : null}
          {nuevoConcepto ? (
            <FormConcepto inicial={nuevoConcepto} idEmpresa={idEmpresa} paraTodosDisponible={catalogo.data?.para_todos_disponible !== false} sat={catalogo.data?.sat ?? null} onCerrar={() => setNuevoConcepto(null)}
              onGuardado={async (id, cuerpo) => { setNuevoConcepto(null); await catalogo.mutate(); await agregarConcepto(id, cuerpo.valor); }} />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
