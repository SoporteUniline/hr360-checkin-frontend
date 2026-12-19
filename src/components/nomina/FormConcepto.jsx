"use client";

// Formulario de un bono o descuento (crear / editar). Se usa en la lista, en su detalle y desde el recibo de una nómina.
// (28/11/2026, H-06) Clave SAT del complemento de nómina 1.2 (lista con buscador: catálogo del SAT) y, si es bono, si es
// gravado o exento según la ley. Por omisión: «038 Otros ingresos por salarios», gravado. Solo cuenta en la nómina formal.
import { useState } from "react";
import ListaConBuscador from "@/components/formulario/ListaConBuscador";
import { cuerpoConcepto, opcionesSat } from "@/lib/nomina/formal.mjs";
import axios from "@/lib/axios";
import { IMPORTE_MAX } from "@/lib/nomina/nomina.mjs";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { mensajeError } from "./comun";

export const FORMA = { fijo: "Fijo cada periodo", condicionado: "Si cumple la asistencia", manual: "A mano en cada nómina" };
// (19/12/2026, INC-NOMINA-BONOS-001) Las condiciones de asistencia son solo para bonos (el servidor también lo exige).
export const FORMA_DESCUENTO = { fijo: FORMA.fijo, manual: FORMA.manual };
export const AVISO_REVISAR = "Este descuento depende de la asistencia y ya no se aplica en las nóminas: las condiciones de asistencia son solo para bonos. El tiempo no trabajado ya se descuenta en el sueldo y cobrar por faltar es una multa (art. 107 LFT). Cámbialo a «Fijo cada periodo» o «A mano en cada nómina», o desactívalo.";
export const CONDICION = { sin_faltas: "sin faltas", sin_retardos: "sin retardos", ambas: "sin faltas ni retardos" };
export const VACIO = { nombre: "", tipo: "percepcion", forma: "fijo", condicion: "sin_faltas", valor: "", activo: true, para_todos: false, clave_sat: "", trato_isr: "gravado" };
const campo = "min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-base";

// Se monta al abrir ({form ? <FormConcepto inicial={form} … /> : null}); onGuardado(id) tras guardar.
export default function FormConcepto({ inicial, idEmpresa, paraTodosDisponible = true, sat = null, onCerrar, onGuardado }) {
  const [form, setForm] = useState(inicial);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  // El menú de la lista con buscador se dibuja DENTRO de la ventana (si no, la ventana le quita el foco al buscador).
  const [contenedor, setContenedor] = useState(null);
  const f = form ?? VACIO;
  const formas = f.tipo === "descuento" ? FORMA_DESCUENTO : FORMA;
  // Un descuento condicionado (configuración anterior) no tiene forma válida: hay que elegirla, nunca se cambia sola.
  const revisar = inicial?.tipo === "descuento" && inicial?.forma === "condicionado";

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError("");
    const cuerpo = cuerpoConcepto(f, { idEmpresa, paraTodos: paraTodosDisponible, sat });
    try {
      const r = f.id ? await axios.put(`/checador/nomina/conceptos/${f.id}`, cuerpo) : await axios.post("/checador/nomina/conceptos", cuerpo);
      await onGuardado(f.id ?? r.data.id, cuerpo);
    } catch (err) {
      setError(mensajeError(err, "No se pudo guardar."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onCerrar()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{f.id ? "Editar bono o descuento" : "Nuevo bono o descuento"}</DialogTitle>
          <DialogDescription>El valor es una sugerencia: cada persona puede tener el suyo y se ajusta en cada nómina.</DialogDescription>
        </DialogHeader>
        <form onSubmit={guardar} className="grid gap-3 text-sm">
          <label className="grid gap-1 font-medium">Nombre<input required maxLength={80} className={campo} value={f.nombre} onChange={(e) => setForm({ ...f, nombre: e.target.value })} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1 font-medium">Tipo<select className={campo} value={f.tipo} onChange={(e) => setForm({ ...f, tipo: e.target.value, clave_sat: "", ...(e.target.value === "descuento" && f.forma === "condicionado" ? { forma: "" } : {}) })}><option value="percepcion">Bono (se suma)</option><option value="descuento">Descuento (se resta)</option></select></label>
            <label className="grid gap-1 font-medium">Valor ($)<input type="number" min="0" max={IMPORTE_MAX} step="0.01" inputMode="decimal" className={campo} value={f.valor} onChange={(e) => setForm({ ...f, valor: e.target.value })} /></label>
          </div>
          {revisar ? <p role="alert" className="rounded-lg bg-amber-50 p-3 text-[13px] text-amber-800" data-aviso-revisar-form>{AVISO_REVISAR}</p> : null}
          <label className="grid gap-1 font-medium">Cómo se aplica<select required className={campo} value={formas[f.forma] ? f.forma : ""} onChange={(e) => setForm({ ...f, forma: e.target.value })} data-forma>
            {formas[f.forma] ? null : <option value="" disabled>Elige cómo se aplica</option>}
            {Object.entries(formas).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          {f.tipo === "descuento" ? <span className="text-xs font-normal text-slate-500">Las condiciones de asistencia son solo para bonos: las faltas ya se descuentan en el sueldo.</span> : null}</label>
          {f.forma === "condicionado" && f.tipo !== "descuento" ? (
            <label className="grid gap-1 font-medium">Se paga si…<select className={campo} value={f.condicion} onChange={(e) => setForm({ ...f, condicion: e.target.value })}>{Object.entries(CONDICION).map(([k, v]) => <option key={k} value={k}>No tuvo… {v}</option>)}</select></label>
          ) : null}
          {sat?.disponible ? (
            <div ref={setContenedor} className="grid gap-3 rounded-xl border border-slate-200 p-3" data-sat-concepto>
              <div className="grid gap-1">
                <label htmlFor="concepto-clave-sat" className="font-medium">Clave SAT (complemento de nómina)</label>
                <ListaConBuscador contenedor={contenedor} id="concepto-clave-sat" className={`${campo} w-full`} opciones={opcionesSat(sat, f.tipo)} valor={f.clave_sat ?? ""}
                  onCambio={(v) => setForm({ ...f, clave_sat: v })} vacio={`${sat.por_omision?.[f.tipo === "descuento" ? "descuento" : "percepcion"]} · ${f.tipo === "descuento" ? "Otros" : "Otros ingresos por salarios"} (por omisión)`}
                  opcionVacia="Usar la de omisión" buscar="Buscar clave o nombre…" />
              </div>
              {f.tipo !== "descuento" ? (
                <label className="grid gap-1 font-medium">Para el ISR
                  <select className={campo} value={f.trato_isr ?? "gravado"} onChange={(e) => setForm({ ...f, trato_isr: e.target.value })}>
                    <option value="gravado">Gravado (por omisión)</option>
                    <option value="exento">Exento según la ley</option>
                  </select>
                </label>
              ) : null}
              <span className="text-xs text-slate-500">{f.trato_isr === "exento" && f.tipo !== "descuento" ? "Márcalo exento solo si tu contador lo confirma: ADAMIA no calcula el límite de ley de ese concepto y el recibo lo avisa." : "Solo cuenta si la empresa maneja nómina formal. La necesitará el timbrado."}</span>
            </div>
          ) : null}
          <label className={`flex items-start gap-2.5 rounded-xl border p-3 ${f.para_todos ? "border-brand bg-blue-50" : "border-slate-200"} ${paraTodosDisponible ? "" : "opacity-60"}`}>
            <input type="checkbox" className="mt-0.5 size-4 accent-[#2563eb]" disabled={!paraTodosDisponible} checked={Boolean(f.para_todos)} onChange={(e) => setForm({ ...f, para_todos: e.target.checked })} />
            <span><b className="block">Se lo ganan todos</b><span className="text-xs text-slate-500">{paraTodosDisponible ? "Aplica a todas las personas de la empresa, también a las que entren después. A alguien en particular se le puede quitar." : "Falta correr la migración 20261122_nomina_bonos_todos.sql."}</span></span>
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[#2563eb]" checked={Boolean(f.activo)} onChange={(e) => setForm({ ...f, activo: e.target.checked })} /> Activo</label>
          {error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-700">{error}</p> : null}
          <DialogFooter><Button type="button" variant="outline" onClick={onCerrar}>Cancelar</Button><Button type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
