"use client";

// Ficha del empleado → Nómina (R1): medio de pago (D-1) y bonos/descuentos asignados (D-6).
// El medio de pago se guarda con la ficha; los bonos tienen su propio botón (otra tabla).
import { claseControl } from "@/components/formulario/CampoFormulario";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { AVISO_IMPORTE, IMPORTE_MAX, dinero, importeMal } from "@/lib/nomina/nomina.mjs";

// (01/12/2026, estándar de editar; docs/estandar-editar.md) Campo «en línea» de 36 px, como los demás de la ficha.
const campo = claseControl(null, "", "linea");

export function MedioPago({ form, soloLectura }) {
  const medio = form.watch("medio_pago") ?? "";
  const error = form.formState.errors?.monto_transferencia?.message;
  return (
    // (01/12/2026, homologación de formularios) 3 columnas como el resto de la ficha: Medio de pago | Monto por
    // transferencia (2) si es mixto; si no, junto al medio va qué significa, para no dejar el renglón a medias.
    <div className="grid gap-x-6 gap-y-5 md:grid-cols-3" data-medio-pago>
      <label className="grid content-start gap-1 text-etiqueta font-semibold text-texto-apagado">
        Medio de pago
        <select className={campo} disabled={soloLectura} {...form.register("medio_pago")}>
          <option value="">Sin definir</option>
          <option value="Transferencia">Transferencia</option>
          <option value="Efectivo">Efectivo</option>
          <option value="Mixto">Mixto (parte transferencia, parte efectivo)</option>
        </select>
      </label>
      {medio === "Mixto" ? (
        <label className="grid content-start gap-1 text-etiqueta font-semibold text-texto-apagado md:col-span-2">
          Monto por transferencia ($)
          <input type="number" min="0" step="0.01" inputMode="decimal" className={claseControl(error, "", "linea")} data-variante="linea" aria-invalid={error ? true : undefined} disabled={soloLectura} {...form.register("monto_transferencia")} />
          <span data-chico className="text-ayuda font-normal text-texto-secundario">El resto del neto se paga en efectivo. Se puede cambiar en cada nómina.</span>
          {error ? <span role="alert" data-chico className="text-ayuda font-medium text-peligro-texto">{error}</span> : null}
        </label>
      ) : (
        <p data-chico className="m-0 self-end pb-2 text-[12.5px] text-slate-700 md:col-span-2" data-ayuda-medio>
          {medio === "Transferencia" ? "Se deposita completo en la cuenta de «Cuentas bancarias»."
            : medio === "Efectivo" ? "Se paga completo en efectivo."
              : "Transferencia, efectivo o mixto (parte transferencia, parte efectivo)."}
        </p>
      )}
    </div>
  );
}

export function BonosEmpleado({ idEmpleado, soloLectura }) {
  const { enqueueSnackbar } = useSnackbar();
  const [lista, setLista] = useState(null);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!idEmpleado) return;
    axios.get(`/checador/nomina/empleados/${idEmpleado}/conceptos`)
      .then((r) => setLista(r.data.conceptos.map((c) => ({ ...c, asignado: Boolean(Number(c.asignado)), valor: c.valor ?? "" }))))
      .catch((e) => setError(e?.response?.data?.error || "No se pudieron cargar los bonos."));
  }, [idEmpleado]);

  if (!idEmpleado) return <p className="text-cuerpo text-texto-secundario">Guarda al empleado para asignarle bonos y descuentos.</p>;
  if (error) return <p className="text-cuerpo text-texto-secundario">{error}</p>;
  if (!lista) return <p className="text-cuerpo text-texto-secundario">Cargando bonos…</p>;
  if (!lista.length) return <p className="text-cuerpo text-texto-secundario">Aún no hay bonos ni descuentos. <Link className="font-semibold text-brand hover:underline" href="/panel/nomina/ajustes">Créalos aquí</Link>.</p>;

  const guardar = async () => {
    if (lista.some((c) => c.asignado && importeMal(c.valor))) return enqueueSnackbar(AVISO_IMPORTE, { variant: "error" });
    setGuardando(true);
    try {
      await axios.put(`/checador/nomina/empleados/${idEmpleado}/conceptos`, { conceptos: lista.map((c) => ({ id_concepto: c.id_concepto, asignado: c.asignado, valor: c.valor === "" ? null : Number(c.valor) })) });
      enqueueSnackbar("Bonos y descuentos guardados.", { variant: "success" });
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.error || "No se pudieron guardar.", { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="grid gap-2">
      {lista.map((c, i) => (
        <div key={c.id_concepto} className="flex flex-wrap items-center gap-3 rounded-lg border border-borde bg-white p-2.5 text-cuerpo">
          <label className="flex flex-1 items-center gap-2">
            <input type="checkbox" disabled={soloLectura} checked={c.asignado} onChange={(e) => setLista(lista.map((x, j) => (j === i ? { ...x, asignado: e.target.checked } : x)))} />
            <span className="font-semibold">{c.nombre}</span>
            <span data-chico className="text-[15px] text-texto-secundario">{c.tipo === "descuento" ? "descuento" : "bono"} · {c.forma === "condicionado" ? "si cumple la asistencia" : c.forma === "manual" ? "a mano" : "fijo"}</span>
          </label>
          <input aria-label={`Valor de ${c.nombre}`} type="number" min="0" max={IMPORTE_MAX} step="0.01" disabled={soloLectura || !c.asignado} data-compacto className="h-10 w-32 rounded-none border-0 border-b border-borde-campo bg-transparent px-1 text-right text-campo focus:border-brand focus:outline-none" placeholder={dinero(c.valor_catalogo)} value={c.valor} onChange={(e) => setLista(lista.map((x, j) => (j === i ? { ...x, valor: e.target.value } : x)))} />
        </div>
      ))}
      {!soloLectura ? <Button type="button" variant="outline" className="justify-self-start" disabled={guardando} onClick={guardar}>{guardando ? "Guardando…" : "Guardar bonos y descuentos"}</Button> : null}
      <p data-chico className="text-ayuda text-texto-secundario">Si dejas el valor vacío, se usa el del catálogo.</p>
    </div>
  );
}
