import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { FormLabelWithAsterisk } from "@/components/FormLabelWithAsterisk";
import { Banknote, Wallet } from "lucide-react";
import SeccionFicha from "../formulario/SeccionFicha";
import { BonosEmpleado, MedioPago } from "./PagoNominaEmpleado";
import { useModulosActivos } from "@/components/modulos/useModulos";
import Link from "next/link";
import useSWR from "swr";
import { contratosApi } from "@/lib/contratosApi";

const POR_PERIODO = { Mensual: "al mes", Quincenal: "a la quincena", Catorcenal: "a la catorcena", Semanal: "a la semana", Diario: "al día", "Por hora": "por hora" };
const pesos = (n) => `$${Number(n || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// (27/11/2026, decisión del dueño) El sueldo vive en el contrato vigente: con contrato, la ficha lo muestra de solo
// lectura con liga al contrato (se cambia con un convenio). Sin contrato vigente, la nómina usa el de la ficha
// (marcado) y se ofrece crear el contrato con ese sueldo.
// (29/11/2026, estilo ADAMIA) Dos tarjetas #F5F6FB con ícono (SeccionFicha); los avisos con los colores de estado
// (azul información, ámbar aviso) y sin cuadros de colores propios. Los campos y lo que se guarda no cambian.
function SueldoDelContrato({ salario }) {
  return (
    <div className="rounded-xl border border-blue-200 bg-estado-info px-4 py-2.5 text-[13px] text-blue-900 sm:col-span-3" data-sueldo-contrato>
      <p className="m-0 font-semibold">Sueldo del contrato {salario.folio ?? "vigente"}</p>
      <p className="m-0 mt-1 text-[13px] font-semibold tabular-nums text-slate-900">{pesos(salario.salario)} <span className="font-normal text-slate-500">{POR_PERIODO[salario.periodicidad] ?? ""}</span></p>
      <p className="m-0 mt-1">Es el sueldo que usan la nómina, los finiquitos y los aguinaldos. Para cambiarlo, haz un convenio en el contrato.</p>
      {salario.id_contrato ? (
        <Link href={`/panel/contratos/${salario.id_contrato}`} className="mt-2 inline-flex min-h-12 items-center font-semibold text-brand underline lg:min-h-0">Ver contrato</Link>
      ) : null}
    </div>
  );
}

function SinContratoVigente({ form, empleadoId }) {
  const q = new URLSearchParams({ empleado: String(empleadoId) });
  if (form.getValues("id_empresa")) q.set("empresa", String(form.getValues("id_empresa")));
  if (form.getValues("sueldo")) q.set("sueldo", String(form.getValues("sueldo")));
  if (form.getValues("periodo_pago")) q.set("periodicidad", String(form.getValues("periodo_pago")));
  return (
    <div className="rounded-xl border border-amber-200 bg-estado-aviso px-4 py-2.5 text-[13px] text-amber-900 sm:col-span-3" data-sin-contrato>
      <p className="m-0 font-semibold">Sin contrato vigente</p>
      <p className="m-0 mt-1">Mientras no tenga contrato, la nómina, los finiquitos y los aguinaldos usan el sueldo de esta ficha (marcado «sin contrato vigente»).</p>
      <Link href={`/panel/contratos/nuevo?${q}`} className="mt-2 inline-flex min-h-12 items-center font-semibold text-estado-aviso-texto underline lg:min-h-0">Crear contrato con este sueldo</Link>
    </div>
  );
}

export default function TabNomina({ renderCampos = () => null, form, soloLectura, empleadoId = null }) {
  const { data: salario } = useSWR(empleadoId ? ["salario-vigente", empleadoId] : null, () => contratosApi.salario(empleadoId), { revalidateOnFocus: false, shouldRetryOnError: false });
  const conContrato = salario?.origen === "contrato";
  const periodoPago = form.watch("periodo_pago");
  // Bonos y descuentos son del módulo de Nómina: con Nómina apagado no se muestran (el sueldo sí, es de la ficha).
  const { activos } = useModulosActivos();
  const conNomina = !activos || activos.has("nomina");

  const sueldoLabel =
    {
      Diario: "Sueldo diario ($)",
      Semanal: "Sueldo semanal ($)",
      Catorcenal: "Sueldo catorcenal ($)",
      Quincenal: "Sueldo quincenal ($)",
      Mensual: "Sueldo mensual ($)",
      "Por hora": "Sueldo por hora ($)",
    }[periodoPago] || "Sueldo ($)";

  // (01/12/2026, homologación de formularios; docs/estandar-editar.md) 3 columnas sin renglones a medias:
  //   Forma de pago | Forma de cálculo | Periodo de pago                       (sin sueldo ni porcentaje)
  //   Forma de pago | Forma de cálculo (2) ; Periodo de pago | Sueldo (2)      (uno de los dos)
  //   Forma de pago | Forma de cálculo (2) ; Periodo de pago | Sueldo | %      (los dos)
  // Periodo y sueldo quedan lado a lado; los avisos del contrato, a lo ancho.
  const formaCalculo = form.watch("forma_calculo");
  const verSueldo = !conContrato && ["$", "Ambos"].includes(formaCalculo);
  const verPorcentaje = ["%", "Ambos"].includes(formaCalculo);
  const camposSueldo = verSueldo || verPorcentaje;
  return (
    <section className="space-y-6">
      <SeccionFicha titulo="Datos de nómina" subtitulo="Configura la información salarial" icono={Banknote}>
        <div className="employee-fields">
          {renderCampos("inicio", true)}

          <FormField
            name="forma_pago"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabelWithAsterisk required={true}>
                  Forma de pago
                </FormLabelWithAsterisk>
                <Select
                  onValueChange={field.onChange}
                  value={field.value !== "" ? field.value : "sin-seleccion"}
                  disabled={soloLectura}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona la forma de pago" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="sin-seleccion">
                      Selecciona una forma de pago
                    </SelectItem>
                    {["Fijo", "Comisiones", "Fijo + Comisiones"].map((op) => (
                      <SelectItem key={op} value={op}>
                        {op}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("forma_pago", true)}

          <FormField
            name="forma_calculo"
            control={form.control}
            render={({ field }) => (
              <FormItem className={camposSueldo ? "sm:col-span-2" : ""}>
                <FormLabelWithAsterisk required={true}>
                  Forma de cálculo
                </FormLabelWithAsterisk>
                <Select
                  onValueChange={field.onChange}
                  value={field.value !== "" ? field.value : "sin-seleccion"}
                  disabled={soloLectura}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona la forma de cálculo" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="sin-seleccion">
                      Selecciona una forma de cálculo
                    </SelectItem>
                    {["$", "%", "Ambos"].map((op) => (
                      <SelectItem key={op} value={op}>
                        {op}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("forma_calculo", true)}
          <FormField
            name="periodo_pago"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabelWithAsterisk required={true}>
                  Periodo de pago
                </FormLabelWithAsterisk>
                <Select
                  onValueChange={field.onChange}
                  value={field.value !== "" ? field.value : "sin-seleccion"}
                  disabled={soloLectura}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un periodo" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="sin-seleccion">
                      Selecciona un periodo
                    </SelectItem>
                    {[
                      "Diario",
                      "Semanal",
                      "Catorcenal",
                      "Quincenal",
                      "Mensual",
                      "Por hora",
                    ].map((op) => (
                      <SelectItem key={op} value={op}>
                        {op}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("periodo_pago", true)}

          {verSueldo && (
            <FormField
              name="sueldo"
              control={form.control}
              render={({ field }) => (
                <FormItem className={verPorcentaje ? "" : "sm:col-span-2"}>
                  <FormLabel>{sueldoLabel}</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      disabled={soloLectura}
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        field.onChange(value ? parseFloat(value) : null);
                        if (form.getValues("forma_calculo") === "$") {
                          form.setValue("porcentaje", null, { shouldDirty: true });
                        }
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          {renderCampos("sueldo", true)}

          {verPorcentaje && (
            <FormField
              name="porcentaje"
              control={form.control}
              render={({ field }) => (
                <FormItem className={verSueldo ? "" : "sm:col-span-2"}>
                  <FormLabel>Porcentaje (%)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      disabled={soloLectura}
                      {...field}
                      value={field.value ?? ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        field.onChange(value ? parseFloat(value) : null);
                        if (form.getValues("forma_calculo") === "%") {
                          form.setValue("sueldo", null, { shouldDirty: true });
                        }
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          {renderCampos("porcentaje", true)}
          {conContrato ? <SueldoDelContrato salario={salario} /> : null}
          {!conContrato && empleadoId && salario ? <SinContratoVigente form={form} empleadoId={empleadoId} /> : null}
          {renderCampos("fin", true)}
        </div>
      </SeccionFicha>
      {/* Nómina R1: cómo se le paga y qué bonos o descuentos tiene. */}
      <SeccionFicha titulo="Pago en la nómina" subtitulo="Cómo recibe su pago y sus bonos o descuentos de cada periodo" icono={Wallet}>
        <MedioPago form={form} soloLectura={soloLectura} />
        {conNomina ? (
          <>
            <h3 className="mb-2 mt-6 text-cuerpo font-bold text-navy">Bonos y descuentos</h3>
            <BonosEmpleado idEmpleado={form.watch("id_empleado")} soloLectura={soloLectura} />
          </>
        ) : null}
      </SeccionFicha>
    </section>
  );
}
