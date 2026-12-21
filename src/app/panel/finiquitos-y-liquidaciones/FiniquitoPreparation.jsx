"use client";

// Preparar finiquito (paso 1 de 2: después se revisa y firma en FiniquitoViewDialog).
// (01/12/2026, propuesta de homologación; docs/estandar-editar.md y docs/estandar-fichas.md) Antes: tarjetas con números
// «01 / 02», campos de 15–16 px y una tarjeta de resumen a la derecha. Ahora:
//   encabezado como EncabezadoFicha («← Volver a finiquitos / Nuevo», título y pasos) → secciones planas (SeccionFicha,
//   título 15 px) con campos de 36 px y etiquetas de 13 px → a la derecha (abajo en pantallas medianas) el resumen plano:
//   FranjaDatos (empleado, tipo, fecha de baja), el desglose en tabla estándar (FiniquitoResumen) y avisos en
//   AvisoFicha → barra de acciones pegada abajo con BotonTexto (Cancelar · Volver a calcular · Calcular / Guardar).
// Mismos campos, nombres accesibles, valores, avisos y acciones (onCalculate / onSave / onBack): solo cambia cómo se ven.
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  Loader2,
  RotateCcw,
  UserRound,
} from "lucide-react";
import { Combobox } from "@/components/Combobox";
import { CLASE_CONTROL, CLASE_TEXTO_LARGO } from "@/components/formulario";
import { AvisoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { etiqueta } from "@/components/tabla/estandar/estilos";
import { cn } from "@/lib/utils";
import FiniquitoResumen from "./FiniquitoResumen";
import dayjs from "dayjs";
import {
  AVISO_VERSION_ANTERIOR,
  TIPOS_TERMINACION,
  ZONAS_SALARIO_MINIMO,
  incluye20Dias,
  tipoTerminacion,
} from "@/lib/calculos/calculosLft.mjs";

// Medidas del estándar de editar: etiqueta 13 px slate-500 arriba, campo de 36 px, ayuda 12.5 px debajo.
const CAMPO = "flex min-w-0 flex-col gap-1.5";
const ETIQUETA = "text-[13px] text-slate-500";
const AYUDA = "m-0 text-[12.5px] text-slate-500";
const GRILLA = "grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-2";
// Combobox (botón de Radix) con la medida de un campo.
const COMBO =
  "[&_button]:h-9 [&_button]:w-full [&_button]:rounded-xl [&_button]:border-slate-200 [&_button]:text-[13px] [&_button]:font-normal";

function Field({
  label,
  name,
  values,
  onChange,
  type = "number",
  hint,
  step = "0.5",
  min,
}) {
  return (
    <label className={CAMPO}>
      <span className={ETIQUETA}>{label}</span>
      <input
        name={name}
        aria-label={label}
        type={type}
        min={min ?? (type === "number" ? "0" : undefined)}
        step={type === "number" ? step : undefined}
        value={values[name]}
        onChange={(event) => onChange(name, event.target.value)}
        className={cn(CLASE_CONTROL, type === "number" && "tabular-nums")}
      />
      {hint && <small data-chico className={AYUDA}>{hint}</small>}
    </label>
  );
}

export default function FiniquitoPreparation({
  values,
  onChange,
  unidadOptions,
  onUnidadChange,
  empSearch,
  onSearch,
  openSuggestions,
  onOpenSuggestions,
  suggestions,
  suggestionsLoading,
  onPickEmpleado,
  empleado,
  resultado,
  guardable,
  loading,
  employeeLoading,
  editingId,
  onBack,
  onCalculate,
  onSave,
  onDescontarPrestamo,
  correccion = null,
}) {
  const busy = loading || employeeLoading;
  // (19/12/2026, regla de trazabilidad) Corregir un finiquito ya PAGADO pide motivo y confirmación; queda en su historial.
  const faltaCorreccion = !!correccion?.activa && (!correccion.motivo.trim() || !correccion.confirmar);
  const field = (name, label, props = {}) => (
    <Field
      name={name}
      aria-label={label}
      label={label}
      values={values}
      onChange={onChange}
      {...props}
    />
  );
  const estado = guardable
    ? { tono: "exito", texto: "Calculado" }
    : resultado
    ? { tono: "aviso", texto: "Requiere recalcular" }
    : { tono: "neutro", texto: "Por calcular" };

  return (
    // Hoja blanca de orilla a orilla del panel (como PaginaFormulario: anula el relleno de 20 px a los lados).
    <div className="-mx-5 space-y-5 bg-white px-4 pt-5 text-[13px] text-slate-700 lg:px-10" data-preparar-finiquito>
      {/* Encabezado (como EncabezadoFicha): ruta con «volver», título, ayuda y los dos pasos. */}
      <header className="space-y-4">
        <nav className="flex flex-wrap items-center gap-1.5 text-[13px] text-slate-500" aria-label="Ruta">
          <button
            type="button"
            onClick={onBack}
            disabled={busy}
            className="inline-flex items-center gap-1.5 font-semibold text-[#2563eb] hover:underline disabled:opacity-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver a finiquitos
          </button>
          <span className="truncate">/ {editingId ? `#${editingId}` : "Nuevo"}</span>
        </nav>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h2 className="m-0 font-titulo text-[22px] font-bold leading-tight tracking-tight text-[#0b1437] sm:text-[28px]">
              {editingId
                ? `Editar finiquito #${editingId}`
                : "Preparar finiquito"}
            </h2>
            <p className="mt-1 text-[13px] text-slate-500">
              Revisa los datos, calcula el importe y continúa con la firma.
            </p>
          </div>
          <ol className="m-0 flex list-none items-center gap-2 p-0 text-[13px]" aria-label="Progreso">
            <li aria-current="step" className="inline-flex items-center gap-1.5 font-semibold text-[#2563eb]">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-[#2563eb] text-[12px] text-white">1</span> Preparar
            </li>
            <li aria-hidden="true" className="h-px w-6 bg-slate-300" />
            <li className="inline-flex items-center gap-1.5 text-slate-500">
              <span className="grid h-5 w-5 place-items-center rounded-full border border-slate-300 text-[12px]">2</span> Revisar y firmar
            </li>
          </ol>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,1fr)_520px]">
        <fieldset disabled={busy} className="m-0 min-w-0 space-y-5 border-0 p-0">
          <SeccionFicha
            primera
            titulo="Empleado y baja"
            subtitulo="Selecciona a quién corresponde el documento."
          >
            <div className={GRILLA}>
              <div className={CAMPO}>
                <label htmlFor="finiquito-unidad" className={ETIQUETA}>Unidad de negocio</label>
                <div className={COMBO}>
                  <Combobox
                    name="finiquito-unidad"
                    disabled={!!editingId || busy}
                    options={unidadOptions}
                    value={values.unidadCalculo}
                    onChange={onUnidadChange}
                    placeholder="Selecciona una unidad"
                  />
                </div>
              </div>
              <div className={cn(CAMPO, "relative")}>
                <label htmlFor="finiquito-empleado" className={ETIQUETA}>Empleado</label>
                <input
                  id="finiquito-empleado"
                  className={CLASE_CONTROL}
                  placeholder={
                    values.unidadCalculo
                      ? "Buscar empleado…"
                      : "Selecciona una unidad primero"
                  }
                  value={empSearch}
                  disabled={!values.unidadCalculo || !!editingId}
                  autoComplete="off"
                  aria-controls="finiquito-sugerencias"
                  onChange={(e) => onSearch(e.target.value)}
                  onFocus={() => onOpenSuggestions(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") onOpenSuggestions(false);
                  }}
                  onBlur={(e) => {
                    if (
                      !e.currentTarget.parentElement.contains(e.relatedTarget)
                    )
                      onOpenSuggestions(false);
                  }}
                />
                {openSuggestions && values.unidadCalculo && (
                  <div
                    id="finiquito-sugerencias"
                    className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 text-[13px] shadow-[0_12px_32px_rgba(15,23,42,0.16)]"
                  >
                    {suggestionsLoading ? (
                      <p className="m-0 px-3 py-2 text-slate-500">Buscando empleados…</p>
                    ) : suggestions.length ? (
                      suggestions.map((emp) => (
                        <button
                          type="button"
                          key={emp.id_empleado || emp.id}
                          onClick={() => onPickEmpleado(emp)}
                          className="block w-full rounded-lg px-3 py-2 text-left text-slate-800 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
                        >
                          {emp.nombre_completo}
                        </button>
                      ))
                    ) : (
                      <p className="m-0 px-3 py-2 text-slate-500">No se encontraron empleados.</p>
                    )}
                  </div>
                )}
              </div>
              {field("fechaBaja", "Fecha de baja", {
                type: "date",
                min: empleado?.fecha_ingreso
                  ? dayjs(empleado.fecha_ingreso).format("YYYY-MM-DD")
                  : undefined,
              })}
              <label className={CAMPO}>
                <span className={ETIQUETA}>Tipo de terminación</span>
                <select
                  aria-label="Tipo de terminación"
                  className={CLASE_CONTROL}
                  value={values.tipoTerminacion}
                  onChange={(e) => onChange("tipoTerminacion", e.target.value)}
                >
                  {!tipoTerminacion(values.tipoTerminacion) && (
                    <option value={values.tipoTerminacion} disabled>
                      {values.tipoTerminacion || "Elige el tipo"}
                    </option>
                  )}
                  {TIPOS_TERMINACION.map((t) => (
                    <option key={t.valor} value={t.valor}>
                      {t.etiqueta}
                    </option>
                  ))}
                </select>
                <small data-chico className={AYUDA}>
                  {tipoTerminacion(values.tipoTerminacion)?.ayuda ||
                    "Elige un tipo de la lista para calcular."}
                </small>
              </label>
              {empleado && (
                <p className="col-span-full m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-600" data-empleado-elegido>
                  <UserRound className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <strong className="font-semibold text-slate-800">{empleado.nombre_completo}</strong>
                  <span>
                    Ingreso:{" "}
                    {empleado.fecha_ingreso
                      ? dayjs(empleado.fecha_ingreso).format("DD/MM/YYYY")
                      : "—"}
                    {empleado.departamento
                      ? ` · ${empleado.departamento}`
                      : ""}
                  </span>
                </p>
              )}
              <label className={cn(CAMPO, "col-span-full")}>
                <span className={ETIQUETA}>
                  Motivo de baja <small className="text-[12.5px] text-slate-500">Opcional</small>
                </span>
                <textarea
                  className={cn(CLASE_CONTROL, CLASE_TEXTO_LARGO, "min-h-[72px]")}
                  value={values.motivoBaja}
                  rows={2}
                  placeholder="Agrega el motivo que aparecerá en el documento."
                  onChange={(e) => onChange("motivoBaja", e.target.value)}
                />
              </label>
            </div>
          </SeccionFicha>

          <SeccionFicha
            titulo="Datos para el cálculo"
            subtitulo="Revisa los valores precargados del empleado."
          >
            {employeeLoading ? (
              <p className="m-0 inline-flex items-center gap-2 text-slate-500">
                <Loader2 size={16} className="animate-spin" /> Cargando salario
                y prestaciones…
              </p>
            ) : !values.idEmpleado ? (
              <p className="m-0 rounded-xl border border-dashed border-slate-200 px-4 py-3 text-slate-500">
                Selecciona un empleado para revisar su salario y prestaciones.
              </p>
            ) : (
              <div className="space-y-4">
                <div className={GRILLA}>
                  {field("salarioDiario", "Salario diario", {
                    step: "0.01",
                    hint: empleado?.salario_texto
                      ? `${empleado.salario_texto}. Cámbialo solo si es otro.`
                      : "Salario del empleado (mensual ÷ 30, quincenal ÷ 15, semanal ÷ 7).",
                  })}
                  {field("diasSalarioPendiente", "Días de salario pendientes")}
                </div>
                <details className="border-t border-slate-100 pt-3">
                  <summary className="flex min-h-9 cursor-pointer items-center text-[13px] font-semibold text-[#2563eb]">
                    Ajustes de vacaciones y aguinaldo
                  </summary>
                  <p className="mb-3 mt-1 text-[13px] text-slate-500">
                    Modifica estos valores cuando corresponda. El cálculo
                    proporcional se aplica al calcular.
                  </p>
                  <div className={GRILLA}>
                    {field("diasNoTrabajados", "Faltas a descontar del aguinaldo", {
                      step: "1",
                      hint: "Faltas del 1 de enero (o del ingreso) a la baja. Pon 0 si no se descuentan.",
                    })}
                    {field("diasAguinaldo", "Días de aguinaldo anual", {
                      hint: "Mínimo de ley: 15",
                    })}
                    {field(
                      "diasVacAnteriores",
                      "Vacaciones pendientes de años anteriores",
                      { hint: "Saldo de Vacaciones: cargados − tomados" }
                    )}
                    {field("diasVacLeyActual", "Días de vacaciones del año en curso", {
                      step: "1",
                      hint: "Por ley según la antigüedad (12 el primer año); si la empresa da más, se usa lo de la empresa.",
                    })}
                    {field(
                      "diasVacYaGozadas",
                      "Vacaciones ya gozadas este año"
                    )}
                    {field("primaVacacional", "Prima vacacional (%)", {
                      hint: "Mínimo de ley: 25 %",
                    })}
                    <label className={CAMPO}>
                      <span className={ETIQUETA}>Zona del salario mínimo</span>
                      <select
                        aria-label="Zona del salario mínimo"
                        className={CLASE_CONTROL}
                        value={values.zonaSalarioMinimo}
                        onChange={(e) =>
                          onChange("zonaSalarioMinimo", e.target.value)
                        }
                      >
                        {ZONAS_SALARIO_MINIMO.map((z) => (
                          <option key={z.valor} value={z.valor}>
                            {z.etiqueta}
                          </option>
                        ))}
                      </select>
                      <small data-chico className={AYUDA}>Para el tope de la prima de antigüedad (2 salarios mínimos).</small>
                    </label>
                    {field("gratificacion", "Gratificación adicional pactada", {
                      step: "0.01",
                      hint: "Opcional (p. ej. en mutuo acuerdo). Importe en MXN.",
                    })}
                  </div>
                </details>
                {incluye20Dias(values.tipoTerminacion) && (
                  <div className="space-y-1 border-t border-slate-100 pt-3">
                    <label className="inline-flex min-h-9 cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#2563eb]"
                        checked={!!values.incluir20Dias}
                        onChange={(e) =>
                          onChange("incluir20Dias", e.target.checked)
                        }
                      />
                      <span>Incluir 20 días por año (art. 50)</span>
                    </label>
                    <p className="m-0 text-[13px] text-slate-500">
                      Se pagan 20 días de salario integrado por cada año de
                      servicio cuando el patrón se niega a reinstalar (art. 49)
                      o en la rescisión por causa del patrón (art. 52). Quítalo
                      si no corresponde a tu caso.
                    </p>
                  </div>
                )}
              </div>
            )}
          </SeccionFicha>
        </fieldset>

        {/* Resumen plano (sin tarjeta): a la derecha en escritorio ancho, pegado arriba al desplazar; abajo en lo demás. */}
        <aside
          className="min-w-0 space-y-4 border-t border-slate-100 pt-5 xl:sticky xl:top-4 xl:self-start xl:border-l xl:border-t-0 xl:pl-8 xl:pt-0"
          aria-label="Resumen del finiquito"
        >
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="m-0 text-[15px] font-bold text-slate-900">Resumen</h3>
            <span className={cn(etiqueta(estado.tono), "gap-1")}>
              {guardable ? <Check size={13} aria-hidden="true" /> : null}
              {estado.texto}
            </span>
          </div>
          <FranjaDatos
            datos={[
              { etiqueta: "Empleado", valor: empleado?.nombre_completo || "Sin empleado seleccionado" },
              { etiqueta: "Tipo", valor: values.tipoCalculo === "liquidacion" ? "Liquidación" : "Finiquito" },
              {
                etiqueta: "Fecha de baja",
                valor: values.fechaBaja
                  ? dayjs(values.fechaBaja).format("DD/MM/YYYY")
                  : "Sin fecha",
              },
            ]}
          />
          {resultado?.calculado_version_anterior && (
            <AvisoFicha>{AVISO_VERSION_ANTERIOR}</AvisoFicha>
          )}
          <FiniquitoResumen data={guardable ? resultado : null} onDescontarPrestamo={onDescontarPrestamo} ocupado={busy} />
          {correccion?.activa && (
            <section data-correccion-pagado className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-[13px] text-amber-900">
              <p className="font-semibold">Este finiquito ya está pagado</p>
              <p>La corrección queda en su historial con lo que había antes, lo que quedó, tu nombre y el motivo.</p>
              <label htmlFor="motivo-correccion" className="block font-medium">Motivo de la corrección</label>
              <textarea
                id="motivo-correccion"
                maxLength={300}
                rows={2}
                value={correccion.motivo}
                onChange={(e) => correccion.onMotivo(e.target.value)}
                className="w-full rounded-md border border-amber-300 bg-white p-2 text-[16px] text-slate-900 sm:text-[13px]"
                placeholder="Ej.: faltaban 3 días de salario"
              />
              <label className="flex min-h-[44px] items-center gap-2">
                <input
                  type="checkbox"
                  id="confirmar-correccion"
                  checked={correccion.confirmar}
                  onChange={(e) => correccion.onConfirmar(e.target.checked)}
                  className="h-4 w-4"
                />
                Confirmo que quiero corregir un finiquito ya pagado.
              </label>
            </section>
          )}
        </aside>
      </div>

      {/* Barra de acciones pegada abajo (como BarraAccionesFormulario): aviso a la izquierda, botones de 36 px a la derecha. */}
      <div
        role="toolbar"
        aria-label="Acciones del finiquito"
        data-barra-formulario
        className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white px-4 py-3 lg:-mx-10 lg:flex-nowrap lg:px-10"
      >
        <div data-chico data-aviso-barra className="w-full min-w-0 text-[12.5px] text-slate-500 lg:mr-auto lg:w-auto">
          {!guardable ? (
            <span className="text-amber-700">
              {resultado
                ? "Cambiaste los datos. Vuelve a calcular para actualizar el importe."
                : "Calcula para revisar los conceptos y el total."}{" "}
            </span>
          ) : null}
          <span>Al guardar podrás solicitar la firma y descargar el documento.</span>
        </div>
        <div className="flex w-full flex-wrap items-center justify-end gap-2 lg:w-auto lg:flex-nowrap">
          <BotonTexto variante="secundario" Icono={false} onClick={onBack} disabled={busy} data-accion="cancelar">
            Cancelar
          </BotonTexto>
          {guardable && (
            <BotonTexto variante="secundario" Icono={RotateCcw} disabled={busy} onClick={onCalculate} data-accion="recalcular">
              {resultado?.calculado_version_anterior
                ? "Recalcular con las reglas vigentes"
                : "Volver a calcular"}
            </BotonTexto>
          )}
          <BotonTexto
            variante="primario"
            Icono={busy ? Loader2 : guardable ? ArrowRight : Calculator}
            onClick={guardable ? onSave : onCalculate}
            disabled={busy || !values.idEmpleado || (guardable && faltaCorreccion)}
            data-accion={guardable ? "guardar" : "calcular"}
            aria-busy={busy || undefined}
            className={cn("max-lg:flex-1", busy && "[&_svg]:animate-spin")}
          >
            {loading
              ? "Procesando…"
              : guardable
              ? "Guardar y continuar"
              : "Calcular finiquito"}
          </BotonTexto>
        </div>
      </div>
    </div>
  );
}
