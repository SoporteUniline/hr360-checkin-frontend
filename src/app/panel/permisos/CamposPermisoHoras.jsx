"use client";

// Campos del permiso por horas: tipo, horas y si se repone o se rebaja. Es de un solo día; horas en HH:mm.
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TIPOS_HORAS, TRATAMIENTOS } from "@/lib/asistencia/permisoHoras.mjs";
import { HORAS } from "@/lib/asistencia/tiposGoce.mjs";
import SelectConIconos from "@/components/ui/SelectConIconos";
import { ICONO_HORAS, ICONO_TIPO_HORAS } from "@/components/asistencia/iconosAsistencia";
import { claseControl } from "@/components/formulario/CampoFormulario";
import { AYUDA, CAMPO, ETIQUETA } from "@/components/formulario/estandar";

const opcion = (activa) =>
  `flex-1 rounded-lg border px-3 py-2 text-left text-sm transition ${
    activa ? "border-blue-600 bg-blue-50 font-semibold text-blue-900" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
  }`;
// grande (28/11/2026, página de Permiso; docs/sistema-diseno.md): letra de 16/17 px, opciones de 48 px, texto secundario
// #4B5563 y la opción elegida con el color de «seleccionado» del sistema (no un fondo decorativo).
const opcionGrande = (activa) =>
  `min-h-12 flex-1 rounded-boton border px-4 py-2.5 text-left text-cuerpo transition-colors ${
    activa ? "border-2 border-brand bg-seleccion font-semibold text-seleccion-texto" : "border-borde-campo bg-white text-texto-boton hover:border-brand"
  }`;
const opcionCaja = (activa) =>
  `min-h-9 flex-1 rounded-xl border px-3 py-2 text-left text-[13px] transition-colors ${
    activa ? "border-[#2563eb] bg-blue-50 font-semibold text-slate-900 ring-2 ring-[#2563eb]/20" : "border-slate-200 bg-white text-slate-900 hover:border-slate-300"
  }`;
const ESTILO = {
  normal: { caja: "space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4", etiqueta: "text-sm font-medium text-gray-700", ayuda: "text-xs text-slate-500", ayudaOpcion: "block text-xs font-normal text-slate-500", opcion },
  grande: { caja: "space-y-5", etiqueta: "text-etiqueta font-semibold text-texto-apagado", ayuda: "m-0 text-ayuda text-texto-secundario", ayudaOpcion: "block text-ayuda font-normal text-texto-secundario", opcion: opcionGrande },
  // (28/11/2026, estilo ADAMIA, página de Permiso) Campos EN LÍNEA (solo línea abajo) como los de CampoFormulario.
  linea: { caja: "flex flex-col gap-5", etiqueta: "text-etiqueta font-semibold text-texto-apagado", ayuda: "m-0 text-ayuda text-texto-secundario", ayudaOpcion: "block text-ayuda font-normal text-texto-secundario", opcion: opcionGrande },
  // (01/12/2026, estándar de editar; docs/estandar-editar.md) Campos «en línea» de 36 px como CampoFormulario, etiqueta
  // del estándar (13 px negritas slate-900) arriba y ayuda de 12.5 px slate-700.
  estandar: { caja: "contents", etiqueta: ETIQUETA, ayuda: AYUDA, ayudaOpcion: "block text-[12.5px] font-normal text-slate-700", opcion: opcionCaja },
};

// Validación del formulario (mensajes para el usuario). Devuelve [] si todo está bien.
// conTipo: el tipo del catálogo ya dice qué parte del día abarca y qué pasa con las horas (tipos de registro con goce).
export function erroresPermisoHoras(form, { conTipo = false } = {}) {
  const errs = [];
  if (!form.fecha_inicio) errs.push("Indica el día del permiso.");
  if (!form.tipo_horas) errs.push("Elige el tipo de permiso por horas.");
  if (!conTipo && !form.tratamiento) errs.push("Elige si el tiempo se repone o se rebaja.");
  if (form.tipo_horas && form.tipo_horas !== "llega_tarde" && !form.hora_inicio) errs.push("Indica desde qué hora.");
  if (form.tipo_horas && form.tipo_horas !== "sale_antes" && !form.hora_fin) errs.push("Indica hasta qué hora.");
  if (form.tipo_horas === "sale_regresa" && form.hora_inicio && form.hora_fin && form.hora_fin <= form.hora_inicio) {
    errs.push("La hora de regreso debe ser después de la de salida.");
  }
  return errs;
}

// Lo que se manda al backend.
export function datosPermisoHoras(form) {
  return {
    modalidad: "horas",
    tipo_horas: form.tipo_horas,
    tratamiento: form.tratamiento,
    hora_inicio: form.tipo_horas === "llega_tarde" ? null : form.hora_inicio,
    hora_fin: form.tipo_horas === "sale_antes" ? null : form.hora_fin,
    fecha_inicio: form.fecha_inicio,
    fecha_fin: form.fecha_inicio,
  };
}

// tipoFijo: la parte del día la fija el tipo del catálogo (no se elige aquí).
// horas: { valor, bloqueado, onChange } → «Horas no trabajadas» (se reponen / se descuentan / se pagan) en lugar de
// «se repone / se rebaja»; null = no se muestra (el empleado no lo decide).
// grande: con las medidas del sistema de diseño (página de Permiso, dentro de data-formulario-grande). Solo cambia el dibujo.
// variante «linea» (estilo ADAMIA): día, horas y desplegables en línea, en una grilla de hasta 3 columnas. errores: los
// campos a marcar en rojo ({ dia, tipo, desde, hasta }: true).
// variante «estandar» (01/12/2026, estándar de editar): campos «en línea» con la etiqueta arriba y SIN grilla propia
// (display: contents): caen en la grilla de 3 columnas de quien lo usa («Cuándo» de la página de Permiso).
export default function CamposPermisoHoras({ form, setForm, tipoFijo = false, horas, sinTratamiento = false, grande = false, variante = null, errores = {} }) {
  const set = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e?.target ? e.target.value : e }));
  if (variante === "linea" || variante === "estandar") return <HorasEnLinea variante={variante} form={form} set={set} tipoFijo={tipoFijo} horas={horas} sinTratamiento={sinTratamiento} errores={errores} />;
  const e = grande ? ESTILO.grande : ESTILO.normal;
  const chico = grande ? "" : undefined;
  return (
    <div className={e.caja} data-permiso-horas>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={grande ? "permiso-dia" : undefined} className={e.etiqueta}>Día</Label>
          <Input id={grande ? "permiso-dia" : undefined} type="date" value={form.fecha_inicio} onChange={set("fecha_inicio")} className="bg-white" />
        </div>
        {tipoFijo ? null : <div className="space-y-2">
          <Label className={e.etiqueta}>Tipo</Label>
          <SelectConIconos aria="Tipo de permiso por horas" valor={form.tipo_horas} onCambio={set("tipo_horas")} placeholder="Seleccionar…" grande={grande}
            opciones={TIPOS_HORAS.map((t) => ({ valor: t.valor, texto: t.texto, ...ICONO_TIPO_HORAS[t.valor] }))} />
        </div>}
      </div>

      {form.tipo_horas && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {form.tipo_horas !== "llega_tarde" && (
            <div className="space-y-2">
              <Label className={e.etiqueta}>{form.tipo_horas === "sale_antes" ? "Sale desde las" : "Sale a las"}</Label>
              <Input type="time" aria-label="Desde qué hora" value={form.hora_inicio} onChange={set("hora_inicio")} className="bg-white" />
            </div>
          )}
          {form.tipo_horas !== "sale_antes" && (
            <div className="space-y-2">
              <Label className={e.etiqueta}>{form.tipo_horas === "llega_tarde" ? "Puede llegar hasta las" : "Regresa a las"}</Label>
              <Input type="time" aria-label="Hasta qué hora" value={form.hora_fin} onChange={set("hora_fin")} className="bg-white" />
            </div>
          )}
        </div>
      )}

      {horas ? (
        <div className="space-y-2">
          <Label htmlFor="horas-no-trabajadas" className={e.etiqueta}>Horas no trabajadas</Label>
          <SelectConIconos id="horas-no-trabajadas" aria="Horas no trabajadas" valor={horas.valor} disabled={horas.bloqueado} grande={grande}
            onCambio={(v) => horas.onChange(v)} opciones={HORAS.map(([v, t]) => ({ valor: v, texto: t, ...ICONO_HORAS[v] }))} />
          {horas.bloqueado ? <p data-chico={chico} className={e.ayuda}>🔒 Lo fija el tipo de registro.</p> : null}
        </div>
      ) : sinTratamiento ? null : (
      <div className="space-y-2">
          <Label className={e.etiqueta}>¿Cómo se cubre el tiempo?</Label>
          <div className="flex flex-col gap-2 sm:flex-row" role="radiogroup" aria-label="Cómo se cubre el tiempo">
            {TRATAMIENTOS.map((t) => (
              <button key={t.valor} type="button" role="radio" aria-checked={form.tratamiento === t.valor}
                onClick={() => set("tratamiento")(t.valor)} className={e.opcion(form.tratamiento === t.valor)}>
                <span className="block">{t.texto}</span>
                <span data-chico={chico} className={e.ayudaOpcion}>{t.ayuda}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <p data-chico={chico} className={e.ayuda}>
        Se cuenta lo que realmente faltó según sus checadas, sin pasar del permiso. Lo que pase del permiso cuenta como retardo normal.
      </p>
    </div>
  );
}

// Mismos campos, en línea (página de Permiso). Mismos valores y validaciones: solo cambia el dibujo.
function HorasEnLinea({ variante = "linea", form, set, tipoFijo, horas, sinTratamiento, errores }) {
  const enCaja = variante === "estandar";
  const e = enCaja ? ESTILO.estandar : ESTILO.linea;
  const v = enCaja ? "estandar" : "linea";
  const dv = "linea";
  const campo = (id, etiqueta, control) => (
    <div className={enCaja ? CAMPO : "flex min-w-0 flex-col gap-1"} data-campo={id}>
      <label htmlFor={id} className={e.etiqueta}>{etiqueta}<span className={enCaja ? "text-red-600" : "text-peligro-texto"} aria-hidden="true"> *</span></label>
      {control}
    </div>
  );
  const horasNodo = horas && enCaja ? <CampoHorasNoTrabajadas horas={horas} /> : horas ? (
      <div className="flex min-w-0 flex-col gap-1">
        <label htmlFor="horas-no-trabajadas" className={e.etiqueta}>Horas no trabajadas</label>
        <SelectConIconos id="horas-no-trabajadas" aria="Horas no trabajadas" valor={horas.valor} disabled={horas.bloqueado} variante={v}
          onCambio={(v) => horas.onChange(v)} opciones={HORAS.map(([v, t]) => ({ valor: v, texto: t, ...ICONO_HORAS[v] }))} />
        {horas.bloqueado ? <p data-chico className={e.ayuda}>Lo fija el tipo de registro.</p> : null}
      </div>
    ) : null;
  return (
    <div className={e.caja} data-permiso-horas data-variante-horas={v}>
      <div className={enCaja ? "contents" : "grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-3"}>
        {campo("permiso-dia", "Día", <input id="permiso-dia" type="date" data-variante={dv} aria-invalid={errores.dia || undefined}
          className={claseControl(errores.dia ? "error" : null, "", "linea")} value={form.fecha_inicio} onChange={set("fecha_inicio")} />)}
        {tipoFijo ? null : campo("permiso-tipo-horas", "Tipo", (
          <SelectConIconos id="permiso-tipo-horas" aria="Tipo de permiso por horas" valor={form.tipo_horas} onCambio={set("tipo_horas")} placeholder="Elige…" variante={v}
            error={Boolean(errores.tipo)} opciones={TIPOS_HORAS.map((t) => ({ valor: t.valor, texto: t.texto, ...ICONO_TIPO_HORAS[t.valor] }))} />
        ))}
        {/* «estandar»: «Horas no trabajadas» en el renglón de Duración y Día; Sale y Regresa en el siguiente. */}
        {enCaja ? horasNodo : null}
        {form.tipo_horas && form.tipo_horas !== "llega_tarde" ? campo("permiso-hora-desde", form.tipo_horas === "sale_antes" ? "Sale desde las" : "Sale a las", (
          <input id="permiso-hora-desde" type="time" aria-label="Desde qué hora" data-variante={dv} aria-invalid={errores.desde || undefined}
            className={claseControl(errores.desde ? "error" : null, "", "linea")} value={form.hora_inicio} onChange={set("hora_inicio")} />
        )) : null}
        {form.tipo_horas && form.tipo_horas !== "sale_antes" ? campo("permiso-hora-hasta", form.tipo_horas === "llega_tarde" ? "Puede llegar hasta las" : "Regresa a las", (
          <input id="permiso-hora-hasta" type="time" aria-label="Hasta qué hora" data-variante={dv} aria-invalid={errores.hasta || undefined}
            className={claseControl(errores.hasta ? "error" : null, "", "linea")} value={form.hora_fin} onChange={set("hora_fin")} />
        )) : null}
        {enCaja ? null : horasNodo}
      </div>
      {!horas && !sinTratamiento ? (
        <div className={enCaja ? "order-last col-span-full flex flex-col gap-2" : "flex flex-col gap-2"}>
          <span className={e.etiqueta}>¿Cómo se cubre el tiempo?<span className={enCaja ? "text-red-600" : "text-peligro-texto"} aria-hidden="true"> *</span></span>
          <div className="flex flex-col gap-2 sm:flex-row" role="radiogroup" aria-label="Cómo se cubre el tiempo">
            {TRATAMIENTOS.map((t, i) => (
              <button key={t.valor} id={i === 0 ? "permiso-tratamiento" : undefined} type="button" role="radio" aria-checked={form.tratamiento === t.valor}
                onClick={() => set("tratamiento")(t.valor)} className={e.opcion(form.tratamiento === t.valor)}>
                <span className="block">{t.texto}</span>
                <span data-chico className={e.ayudaOpcion}>{t.ayuda}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <p data-chico className={enCaja ? `${e.ayuda} order-last col-span-full` : e.ayuda}>
        Se cuenta lo que realmente faltó según sus checadas, sin pasar del permiso. Lo que pase del permiso cuenta como retardo normal.
      </p>
    </div>
  );
}

/**
 * «Horas no trabajadas» suelto (01/12/2026, página de Permiso): el mismo desplegable que va en CamposPermisoHoras con
 * `horas`, con la etiqueta arriba y el campo «en línea» (variante «estandar»). horas: { valor, bloqueado, onChange }.
 */
export function CampoHorasNoTrabajadas({ horas }) {
  if (!horas) return null;
  return (
    <div className={CAMPO} data-campo="horas-no-trabajadas">
      <label htmlFor="horas-no-trabajadas" className={ETIQUETA}>Horas no trabajadas</label>
      <SelectConIconos id="horas-no-trabajadas" aria="Horas no trabajadas" valor={horas.valor} disabled={horas.bloqueado} variante="estandar"
        onCambio={(v) => horas.onChange(v)} opciones={HORAS.map(([v, t]) => ({ valor: v, texto: t, ...ICONO_HORAS[v] }))} />
      {horas.bloqueado ? <p data-chico className={AYUDA}>Lo fija el tipo de registro.</p> : null}
    </div>
  );
}
