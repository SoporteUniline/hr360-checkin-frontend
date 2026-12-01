"use client";

// Plan de acción de una medición de clima: cada acción con dimensión, responsable (ficha de empleado), fecha límite y
// estado. Desde la siguiente medición de la misma plantilla el servidor dice si su dimensión subió (no se guarda).
// API: POST /campanias/:id/acciones · PATCH /acciones/:id · DELETE /acciones/:id (empresa de la sesión).
// Las acciones agregadas desde «Plan de acción sugerido» (Adamia AI) llegan sin responsable ni fecha: se resaltan
// («Falta asignar…») y el botón dice «Asignar». Al guardar desde el diálogo se piden los dos.
// Homologación 01/12/2026: las acciones (antes tarjetas repetidas) son una tabla estándar con AccionesFila; el estado se
// cambia en la fila con un select de 32 px. El diálogo de agregar/editar no cambia.
import { useState } from "react";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import SelectorEmpleado from "@/components/nomina/SelectorEmpleado";
import { ESTADOS_ACCION, erroresAccion, fechaLarga, resumenPlan, textoSeguimiento } from "@/lib/clima/modelo.mjs";
import { faltaAsignar, porAsignar, textoFalta } from "@/lib/clima/sugerencias.mjs";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import { CELDA_ACCIONES, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TH, TH_ACCIONES, etiqueta } from "@/components/tabla/estandar/estilos";
import { BotonPanel as Boton, errorDe, ruta } from "./ui";

const hoyMx = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
const VACIA = { texto: "", dimension: "", id_responsable: "", fecha_limite: "", estado: "pendiente" };

function ChipDimension({ dim, atencion }) {
  if (!dim) return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[12px] font-semibold text-slate-700">General</span>;
  const fav = dim.favorabilidad?.favorable;
  return (
    <span
      className={`max-w-full truncate rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
        atencion ? "bg-[#FEF3C7] text-[#92400E]" : "bg-slate-100 text-slate-700"
      }`}
    >
      {dim.nombre}
      {fav !== null && fav !== undefined ? ` · ${fav} %` : ""}
    </span>
  );
}

function Formulario({ idEmpresa, idCampania, dimensiones, accion, abierto, alCerrar, alGuardar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [datos, setDatos] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [confirmarBorrar, setConfirmarBorrar] = useState(false);
  if (abierto && !datos) {
    setDatos(
      accion
        ? {
            texto: accion.texto,
            dimension: accion.dimension ?? "",
            id_responsable: accion.responsable?.id ? String(accion.responsable.id) : "",
            fecha_limite: accion.fecha_limite ?? "",
            estado: accion.estado,
          }
        : { ...VACIA }
    );
  }
  const cerrar = () => {
    setDatos(null);
    setErrores({});
    setConfirmarBorrar(false);
    alCerrar();
  };
  const cambiar = (k, v) => setDatos((d) => ({ ...d, [k]: v }));
  const guardar = async (e) => {
    e.preventDefault();
    const errs = erroresAccion(datos);
    setErrores(errs);
    if (Object.keys(errs).length) return;
    setGuardando(true);
    try {
      const cuerpo = {
        texto: datos.texto.trim(),
        dimension: datos.dimension || null,
        id_responsable: Number(datos.id_responsable),
        fecha_limite: datos.fecha_limite,
        estado: datos.estado,
      };
      if (accion) await axios.patch(ruta(`/acciones/${accion.id}`, idEmpresa), { ...cuerpo, revision: accion.revision });
      else await axios.post(ruta(`/campanias/${idCampania}/acciones`, idEmpresa), cuerpo);
      enqueueSnackbar(accion ? "Acción actualizada." : "Acción agregada al plan.", { variant: "success" });
      await alGuardar();
      cerrar();
    } catch (err) {
      enqueueSnackbar(errorDe(err), { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };
  const borrar = async () => {
    setGuardando(true);
    try {
      await axios.delete(ruta(`/acciones/${accion.id}`, idEmpresa));
      enqueueSnackbar("Acción eliminada del plan.", { variant: "success" });
      await alGuardar();
      cerrar();
    } catch (err) {
      enqueueSnackbar(errorDe(err), { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };
  const campo = "mt-1 min-h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-[13px] focus:border-brand focus:outline-none";
  return (
    <Dialog open={abierto} onOpenChange={(v) => (v ? null : cerrar())}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{accion ? "Editar acción" : "Agregar acción"}</DialogTitle>
          <DialogDescription>
            {accion && faltaAsignar(accion).length ? `${textoFalta(accion)}: elige quién responde y para cuándo.` : "Qué se va a hacer, quién responde y para cuándo."}
          </DialogDescription>
        </DialogHeader>
        {datos ? (
          <form id="form-accion" onSubmit={guardar} noValidate className="grid gap-3 text-[13px]">
            <label className="font-medium text-slate-800">
              Acción
              <textarea
                className={`${campo} min-h-20 py-2`}
                maxLength={300}
                value={datos.texto}
                aria-invalid={Boolean(errores.texto)}
                aria-describedby={errores.texto ? "err-texto" : undefined}
                onChange={(e) => cambiar("texto", e.target.value)}
                placeholder="Ej. Plática 1 a 1 de plan de carrera con cada persona"
              />
              {errores.texto ? (
                <span id="err-texto" className="mt-1 block text-[13px] text-red-700">
                  {errores.texto}
                </span>
              ) : null}
            </label>
            <label className="font-medium text-slate-800">
              Dimensión
              <select className={campo} value={datos.dimension} onChange={(e) => cambiar("dimension", e.target.value)}>
                <option value="">General (sin dimensión)</option>
                {dimensiones.map((d) => (
                  <option key={d.clave} value={d.clave}>
                    {d.nombre}
                    {d.favorabilidad ? ` · ${d.favorabilidad.favorable} % favorable` : ""}
                  </option>
                ))}
              </select>
            </label>
            <div>
              <SelectorEmpleado
                idEmpresa={idEmpresa}
                value={datos.id_responsable}
                onChange={(v) => cambiar("id_responsable", v)}
                etiqueta="Responsable"
                requerido
              />
              {errores.id_responsable ? <span className="mt-1 block text-[13px] text-red-700">{errores.id_responsable}</span> : null}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="font-medium text-slate-800">
                Fecha límite
                <input
                  type="date"
                  className={campo}
                  min={accion ? undefined : hoyMx()}
                  value={datos.fecha_limite}
                  aria-invalid={Boolean(errores.fecha_limite)}
                  onChange={(e) => cambiar("fecha_limite", e.target.value)}
                />
                {errores.fecha_limite ? <span className="mt-1 block text-[13px] text-red-700">{errores.fecha_limite}</span> : null}
              </label>
              <label className="font-medium text-slate-800">
                Estado
                <select className={campo} value={datos.estado} onChange={(e) => cambiar("estado", e.target.value)}>
                  {Object.entries(ESTADOS_ACCION).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.texto}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </form>
        ) : null}
        <DialogFooter className="flex-wrap gap-2 sm:justify-between">
          {accion ? (
            confirmarBorrar ? (
              <Boton variante="peligro" onClick={borrar} disabled={guardando}>
                Sí, eliminar
              </Boton>
            ) : (
              <Boton variante="peligro" onClick={() => setConfirmarBorrar(true)} disabled={guardando}>
                Eliminar
              </Boton>
            )
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Boton onClick={cerrar}>
              Cancelar
            </Boton>
            <Boton variante="primario" type="submit" form="form-accion" disabled={guardando}>
              {guardando ? "Guardando…" : accion ? "Guardar cambios" : "Agregar al plan"}
            </Boton>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Accion({ a, dimensiones, atencion, onEditar, onEstado, cambiando }) {
  const dim = dimensiones.find((d) => d.clave === a.dimension) ?? null;
  const seg = textoSeguimiento(a, dim?.nombre);
  const falta = faltaAsignar(a);
  const sinResp = falta.includes("responsable");
  const sinFecha = falta.includes("fecha límite");
  const corto = a.texto.slice(0, 40);
  return (
    <tr className={`${FILA} ${falta.length ? "bg-amber-50/40" : ""}`} data-accion-plan={a.id}>
      <td className="max-w-[340px] !whitespace-normal font-semibold text-slate-800">
        <span className="break-words">{a.texto}</span>
        {a.equipo ? <span className="font-normal text-violet-800"> · Plan del equipo de {a.equipo.nombre ?? "un jefe"}</span> : null}
        {falta.length ? <span className={`${etiqueta("aviso")} ml-2 align-middle`}>⚠ {textoFalta(a)}</span> : null}
      </td>
      <td>
        <ChipDimension dim={dim} atencion={atencion.has(a.dimension)} />
      </td>
      <td className={sinResp ? "font-semibold text-[#92400E]" : ""}>{a.responsable?.nombre ?? "Por asignar"}</td>
      <td className={sinFecha ? "font-semibold text-[#92400E]" : ""}>{sinFecha ? "Por asignar" : fechaLarga(a.fecha_limite)}</td>
      <td>
        <select
          aria-label={`Estado de «${corto}»`}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[13px] font-semibold text-slate-700"
          value={a.estado}
          disabled={cambiando}
          onChange={(e) => onEstado(a, e.target.value)}
        >
          {Object.entries(ESTADOS_ACCION).map(([k, v]) => (
            <option key={k} value={k}>
              {v.texto}
            </option>
          ))}
        </select>
      </td>
      <td>
        <span style={{ color: seg.tono }}>{seg.texto}</span>
      </td>
      <td className={CELDA_ACCIONES}>
        <AccionesFila
          acciones={[
            falta.length
              ? { accion: "asignar", etiqueta: "Asignar", onClick: () => onEditar(a), "aria-label": `Asignar «${corto}»` }
              : { accion: "editar", onClick: () => onEditar(a), "aria-label": `Editar «${corto}»` },
          ]}
        />
      </td>
    </tr>
  );
}

export default function PlanAccion({ idEmpresa, idCampania, plan, dimensiones, atencion = [], conIa = false, alCambiar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [editando, setEditando] = useState(undefined); // undefined: cerrado · null: nueva · objeto: editar
  const [cambiando, setCambiando] = useState(false);
  const acciones = plan?.acciones ?? [];
  const previas = plan?.anterior?.acciones ?? [];
  const enAtencion = new Set(atencion.map((d) => d.clave));
  const estado = async (a, nuevo) => {
    setCambiando(true);
    try {
      await axios.patch(ruta(`/acciones/${a.id}`, idEmpresa), { estado: nuevo, revision: a.revision });
      await alCambiar();
    } catch (e) {
      enqueueSnackbar(errorDe(e), { variant: "error" });
    } finally {
      setCambiando(false);
    }
  };
  return (
    <section aria-labelledby="titulo-plan" className="min-w-0 border-t border-slate-100 pt-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="titulo-plan" className="text-[15px] font-bold text-slate-900">
          Plan de acción
        </h2>
        <span className="text-[13px] text-slate-600">
          {resumenPlan(acciones)}
          {porAsignar(acciones) ? <span className="ml-2 font-semibold text-[#92400E]">{porAsignar(acciones)} por asignar</span> : null}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {conIa ? (
            <a
              href="#adamia-plan"
              className="inline-flex h-9 items-center justify-center rounded-xl border border-[#C4B5FD] bg-[#F5F3FF] px-3.5 text-[13px] font-semibold text-[#5B21B6] hover:bg-violet-100"
            >
              Sugerir acciones con Adamia AI
            </a>
          ) : null}
          <Boton variante="primario" onClick={() => setEditando(null)}>
            + Agregar acción
          </Boton>
        </div>
      </div>
      {acciones.length ? (
        <div className={`${DESPLAZA_TABLA} mt-3 rounded-xl border border-slate-200`}>
          <table className="w-full min-w-[860px]">
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th scope="col" className={TH}>Acción</th>
                <th scope="col" className={TH}>Dimensión</th>
                <th scope="col" className={TH}>Responsable</th>
                <th scope="col" className={TH}>Fecha límite</th>
                <th scope="col" className={TH}>Estado</th>
                <th scope="col" className={TH}>Seguimiento</th>
                <th scope="col" className={TH_ACCIONES}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {acciones.map((a) => (
                <Accion key={a.id} a={a} dimensiones={dimensiones} atencion={enAtencion} onEditar={setEditando} onEstado={estado} cambiando={cambiando} />
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-2 text-[13px] text-slate-600">
          Aún no hay acciones. Elige lo que pide atención, quién responde y para cuándo; en la próxima encuesta verás si subió.
        </p>
      )}
      {previas.length ? (
        <div className="mt-4 border-t border-slate-100 pt-3">
          <h3 className="text-[13px] font-bold text-slate-600">Plan de «{plan.anterior.nombre}»</h3>
          <ul className="mt-2 space-y-2">
            {previas.map((a) => {
              const dim = dimensiones.find((d) => d.clave === a.dimension);
              const seg = textoSeguimiento(a, dim?.nombre);
              return (
                <li key={a.id} className="text-[13px]">
                  <span className="font-semibold text-slate-900">{a.texto}</span>{" "}
                  <span className="text-slate-600">· {ESTADOS_ACCION[a.estado]?.texto}</span>
                  <span className="block" style={{ color: seg.tono }}>
                    {seg.texto}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      <Formulario
        idEmpresa={idEmpresa}
        idCampania={idCampania}
        dimensiones={dimensiones}
        accion={editando || null}
        abierto={editando !== undefined}
        alCerrar={() => setEditando(undefined)}
        alGuardar={alCambiar}
      />
    </section>
  );
}
