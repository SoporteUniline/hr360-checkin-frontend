"use client";

// «Contratar», compartido por Reclutamiento y el chat de WhatsApp. La contratación la hace el servidor en una
// transacción (crea o enlaza la ficha, ocupa un lugar y cierra la vacante al llenarse).
import { useState } from "react";
import { UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { aCuerpoContratacion, dividirNombre } from "@/lib/reclutamiento/adaptador.mjs";
import { Field } from "./RecruitmentUI";
import AvisoExEmpleado from "./AvisoExEmpleado";
import s from "./reclutamiento.module.css";

export const CHECKLIST = [
  ["data", "Datos del candidato revisados"],
  ["offer", "Oferta aceptada"],
  ["documents", "Documentación verificada"],
];

// actions: { savePreparation(id, patch), hire(id, cuerpo) → {ok, errors, message, result}, changeStage(id, stage) }.
// branches: sucursales [{id, name}]. vacancy: { unlimited, remaining } para avisar si ya no hay lugares.
// Reclutamiento le pasa las acciones de su contexto; el chat de WhatsApp, las de useAccionesPostulacion.
// bloqueo (18/12/2026): texto cuando faltan documentos obligatorios por aprobar (pestaña Documentos); atenúa «Contratar».
export default function HiringForm({ person, branches, vacancy, actions, onHired, compact = false, bloqueo = "" }) {
  const { savePreparation, hire, changeStage } = actions;
  const names = dividirNombre(person.name);
  const [form, setForm] = useState(() => ({
    startDate: person.hiring.startDate,
    branchId: person.hiring.branchId || vacancy?.branchId || "",
    checklist: person.hiring.checklist,
    ...names,
    email: person.email,
    phone: person.phone,
  }));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  // Ex empleado de baja (409 EX_EMPLEADO): RH elige reactivar o crear ficha nueva (D-006).
  const [exEmpleado, setExEmpleado] = useState(null);
  const recontratacion = form.recontratacion || "";
  const hasOffer = person.stage === "offer";
  const full = vacancy && !vacancy.unlimited && vacancy.remaining === 0;
  const patch = (value, persist) => {
    setForm((current) => ({ ...current, ...value }));
    setErrors({});
    setMessage("");
    // Fecha, sucursal y lista se guardan al momento: cualquiera del equipo ve la preparación.
    if (persist) savePreparation(person.id, persist);
  };
  const ready =
    form.startDate &&
    form.branchId &&
    form.firstName.trim() &&
    form.lastName.trim() &&
    CHECKLIST.every(([id]) => form.checklist.includes(id));
  const submit = async () => {
    if (exEmpleado && !recontratacion) {
      setMessage("Elige si reactivas su ficha o creas una nueva.");
      return;
    }
    setBusy(true);
    const r = await hire(person.id, aCuerpoContratacion(form));
    setBusy(false);
    if (r.ok) onHired?.(r.result);
    else if (r.codigo === "EX_EMPLEADO" && r.exEmpleado) {
      // El aviso ya lo explica: no se repite el texto del servidor.
      setExEmpleado(r.exEmpleado);
      setErrors({});
      setMessage("");
    } else {
      setErrors(r.errors || {});
      setMessage(r.message);
    }
  };
  const reactivar = exEmpleado && recontratacion === "reactivar";
  const textoBoton = !exEmpleado
    ? "Completar contratación"
    : reactivar
    ? "Reactivar y contratar"
    : recontratacion === "nuevo"
    ? "Crear ficha y contratar"
    : "Elige una opción";
  return (
    <div className={s.stack}>
      <div className={s.formHint} hidden={compact}>
        <strong>Prepara su llegada al equipo</strong>
        <p>
          Al completar la contratación se crea su ficha de empleado con estos datos y se ocupa un
          lugar de la vacante. Si ya tiene ficha en tu empresa (por correo o teléfono), se usa esa; si
          está de baja, te preguntamos si la reactivas o creas una nueva.
        </p>
      </div>
      {full && (
        <p className={s.error} role="alert">
          Ya se ocuparon todos los lugares de esta vacante. Edita la vacante y aumenta los lugares
          para contratar a alguien más.
        </p>
      )}
      {!hasOffer && (
        <div className={s.between}>
          <p className={s.muted}>Primero confirma que la persona está en Oferta.</p>
          <Button variant="outline" onClick={() => changeStage(person.id, "offer")}>
            Mover a Oferta
          </Button>
        </div>
      )}
      <div className={s.formGrid}>
        <Field label="Fecha de ingreso *" error={errors.startDate}>
          {(props) => (
            <input
              {...props}
              type="date"
              value={form.startDate}
              onChange={(event) =>
                patch({ startDate: event.target.value }, { fecha_ingreso: event.target.value })
              }
            />
          )}
        </Field>
        <Field
          label="Sucursal de alta *"
          error={errors.branchId}
          hint={branches.length ? undefined : "Da de alta tus sucursales en Catálogos."}
        >
          {(props) => (
            <select
              {...props}
              value={form.branchId}
              onChange={(event) =>
                patch(
                  { branchId: event.target.value },
                  { id_sucursal: event.target.value ? Number(event.target.value) : null }
                )
              }
            >
              <option value="">Selecciona una sucursal</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Nombre(s) *" error={errors.firstName}>
          {(props) => (
            <input
              {...props}
              value={form.firstName}
              maxLength={60}
              autoComplete="off"
              onChange={(event) => patch({ firstName: event.target.value })}
            />
          )}
        </Field>
        <Field label="Apellido paterno *" error={errors.lastName}>
          {(props) => (
            <input
              {...props}
              value={form.lastName}
              maxLength={60}
              autoComplete="off"
              onChange={(event) => patch({ lastName: event.target.value })}
            />
          )}
        </Field>
        <Field label="Apellido materno" error={errors.secondLastName}>
          {(props) => (
            <input
              {...props}
              value={form.secondLastName}
              maxLength={60}
              autoComplete="off"
              onChange={(event) => patch({ secondLastName: event.target.value })}
            />
          )}
        </Field>
        <Field
          label="Correo del empleado"
          error={errors.email}
          hint={
            exEmpleado && recontratacion === "nuevo"
              ? "Ya lo usa su ficha anterior: cámbialo o déjalo vacío."
              : "Opcional. Debe ser distinto de una cuenta de usuario de ADAMIA."
          }
        >
          {(props) => (
            <input
              {...props}
              type="email"
              inputMode="email"
              value={form.email}
              maxLength={150}
              onChange={(event) => patch({ email: event.target.value })}
            />
          )}
        </Field>
        <Field label="Teléfono" error={errors.phone}>
          {(props) => (
            <input
              {...props}
              type="tel"
              inputMode="tel"
              value={form.phone}
              maxLength={20}
              onChange={(event) => patch({ phone: event.target.value })}
            />
          )}
        </Field>
      </div>
      <div className={s.stack} style={{ gap: 12 }}>
        {CHECKLIST.map(([id, label]) => (
          <label className={s.check} key={id}>
            <input
              type="checkbox"
              checked={form.checklist.includes(id)}
              onChange={(event) => {
                const checklist = event.target.checked
                  ? [...form.checklist, id]
                  : form.checklist.filter((item) => item !== id);
                patch({ checklist }, { checklist });
              }}
            />
            {label}
          </label>
        ))}
      </div>
      {exEmpleado && (
        <AvisoExEmpleado
          exEmpleado={exEmpleado}
          valor={recontratacion}
          onElegir={(valor) => patch({ recontratacion: valor })}
        />
      )}
      {message && (
        <p className={s.error} role="alert">
          {message}
        </p>
      )}
      {bloqueo ? (
        <p className={s.small} role="status" data-bloqueo-contratar="">
          {bloqueo}
        </p>
      ) : null}
      <div className={s.between}>
        <span className={s.small}>La fecha, la sucursal y la lista se guardan al cambiarlas.</span>
        <Button
          className={reactivar ? s.reactivar : s.primary}
          disabled={!ready || !hasOffer || full || busy || Boolean(bloqueo)}
          loading={busy}
          onClick={submit}
        >
          <UserCheck size={15} />
          {textoBoton}
        </Button>
      </div>
    </div>
  );
}
