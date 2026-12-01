"use client";

// (29/11/2026, estilo ADAMIA) Sección plana (SeccionFicha), el turno con lista con buscador (es un catálogo) y los
// totales como datos. (01/12/2026, parte 2 de la homologación) Sin cajas con borde adentro. La lógica no cambia.
import { Clock } from "lucide-react";
import { ListaConBuscador, claseControl, Dato } from "@/components/formulario";
import { AYUDA, AVISO, CAMPO, ETIQUETA } from "@/components/formulario/estandar";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { cn } from "@/lib/utils";
import SeccionFicha from "../formulario/SeccionFicha";
import { useEffect, useState } from "react";
import axios from "@/lib/axios";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/context/AuthContext";
import AvisoLimiteLegal from "@/components/asistencia/AvisoLimiteLegal";

const DIAS_SEMANA = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];


// El turno asignado se pide UNA vez por ficha abierta: la pestaña se desmonta al cambiar y, si se volviera a pedir,
// pisaría el turno que RH eligió sin guardar.
const turnoYaCargado = new WeakMap(); // form.control → id del empleado cuyo turno ya se cargó

export default function TabJornada({ renderCampos = () => null, form, soloLectura, empleadoId, sincronizarCampo }) {
  const [diasSeleccionados, setDiasSeleccionados] = useState([]);
  const [entradaComun, setEntradaComun] = useState("");
  const [salidaComun, setSalidaComun] = useState("");
  const [salidaComidaComun, setSalidaComidaComun] = useState("");
  const [regresoComidaComun, setRegresoComidaComun] = useState("");
  const [hrsSemana, setHrsSemana] = useState(0);
  const [turnos, setTurnos] = useState([]);
  const [cargandoTurnos, setCargandoTurnos] = useState(false);
  const [cargandoTurnoEmpleado, setCargandoTurnoEmpleado] = useState(false);

  const tipoHorario = form.watch("tipo_horario") || "personalizado";
  const idTurno = form.watch("id_turno");
  const idEmpresa = form.watch("id_empresa");
  const horarios = form.watch("horarios") || [];
  const { errors, isSubmitted } = form.formState;

  // function calcularHoras(inicio, fin) {
  //   if (!inicio || !fin) return 0;

  //   const [hi, mi] = inicio.split(":").map(Number);
  //   const [hf, mf] = fin.split(":").map(Number);

  //   const start = hi * 60 + mi;
  //   const end = hf * 60 + mf;

  //   const diff = end - start;
  //   return diff > 0 ? +(diff / 60).toFixed(2) : 0;
  // }

  function calcularHoras(inicio, fin) {
    if (!inicio || !fin) return 0;

    const [hi, mi] = inicio.split(":").map(Number);
    const [hf, mf] = fin.split(":").map(Number);

    let start = hi * 60 + mi;
    let end = hf * 60 + mf;

    if (end < start) {
      end += 24 * 60;
    }

    const diff = end - start;
    return +(diff / 60).toFixed(2);
  }

  useEffect(() => {
    let totalHoras = 0;
    let totalComidas = 0;

    for (const h of horarios) {
      const entrada = h.entrada;
      const salida = h.salida;
      const salidaComida = h.salida_comida;
      const regresoComida = h.regreso_comida;

      const horasComida = calcularHoras(salidaComida, regresoComida);
      const horasTotales = calcularHoras(entrada, salida) - horasComida;

      if (!isNaN(horasTotales)) totalHoras += horasTotales;
      if (!isNaN(horasComida)) totalComidas += horasComida;
    }

    // Calculamos promedio
    const diasValidos = horarios.filter((h) => h.entrada && h.salida).length;
    const promedioHoras = diasValidos
      ? +(totalHoras / diasValidos).toFixed(2)
      : 0;
    const promedioComidas = diasValidos
      ? +(totalComidas / diasValidos).toFixed(2)
      : 0;

    setHrsSemana(+totalHoras.toFixed(2));

    form.setValue("hrs_por_dia", promedioHoras, { shouldValidate: true });
    form.setValue("hrs_de_comida", promedioComidas, { shouldValidate: true });
  }, [horarios, form]);

  const toggleDiaSeleccionado = (dia) => {
    setDiasSeleccionados((prev) =>
      prev.includes(dia) ? prev.filter((d) => d !== dia) : [...prev, dia],
    );
  };

  const aplicarHorarioComun = () => {
    const actualizados = horarios.map((h) => {
      if (diasSeleccionados.includes(h.dia)) {
        return {
          ...h,
          entrada: entradaComun,
          salida_comida: salidaComidaComun,
          regreso_comida: regresoComidaComun,
          salida: salidaComun,
        };
      }
      return h;
    });

    // Actualiza los horarios en el formulario
    form.setValue("horarios", actualizados, { shouldValidate: true, shouldDirty: true });

    // 🔄 Limpiar campos comunes
    setEntradaComun("");
    setSalidaComun("");
    setSalidaComidaComun("");
    setRegresoComidaComun("");

    // 🔄 Limpiar días seleccionados
    setDiasSeleccionados([]);
  };

  const actualizarHorario = (dia, campo, valor) => {
    const actualizados = horarios.map((h) =>
      h.dia === dia ? { ...h, [campo]: valor } : h,
    );
    form.setValue("horarios", actualizados, { shouldValidate: true, shouldDirty: true });
  };

  useEffect(() => {
    if (!idEmpresa) {
      setTurnos([]);
      return;
    }

    let cancelado = false;

    const cargarTurnos = async () => {
      try {
        setCargandoTurnos(true);

        const { data } = await axios.get(
          `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/turnos`,
          {
            params: {
              id_empresa: idEmpresa,
              page: 1,
              limit: 100,
            },
          },
        );

        if (!cancelado) {
          setTurnos(
            (data?.turnos || []).filter((turno) =>
              Boolean(Number(turno.activo)),
            ),
          );
        }
      } catch (error) {
        console.error("Error cargando turnos:", error);

        if (!cancelado) {
          setTurnos([]);
        }
      } finally {
        if (!cancelado) {
          setCargandoTurnos(false);
        }
      }
    };

    cargarTurnos();

    return () => {
      cancelado = true;
    };
  }, [idEmpresa]);

  useEffect(() => {
    if (!empleadoId) return;
    if (turnoYaCargado.get(form.control) === empleadoId) return;

    // Si el usuario ya cambió manualmente el tipo de horario
    // durante esta edición, no pisamos su selección.
    const tipoModificado =
      form.formState.dirtyFields?.tipo_horario ||
      form.formState.dirtyFields?.id_turno;

    if (tipoModificado) return;

    let cancelado = false;

    // El turno que ya tiene asignado viene del servidor: es la base de la ficha, no un cambio sin guardar.
    const fijarTurno = (tipo, idTurno) => {
      turnoYaCargado.set(form.control, empleadoId);
      if (sincronizarCampo) {
        sincronizarCampo("tipo_horario", tipo);
        sincronizarCampo("id_turno", idTurno);
        return;
      }
      form.setValue("tipo_horario", tipo, { shouldDirty: false, shouldValidate: false });
      form.setValue("id_turno", idTurno, { shouldDirty: false, shouldValidate: false });
    };

    const cargarTurnoEmpleado = async () => {
      try {
        setCargandoTurnoEmpleado(true);

        const { data } = await axios.get(
          `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados/${empleadoId}/turno`,
        );

        if (cancelado) return;

        // Soporta tanto:
        // { id_turno: 1, ... }
        // como:
        // { turno: { id_turno: 1, ... } }
        const turno = data?.turno || data;
        const turnoId = turno?.id_turno;

        if (turnoId) {
          fijarTurno("turno", String(turnoId));
        } else {
          fijarTurno("personalizado", null);
        }
      } catch (error) {
        if (cancelado) return;

        if (error?.response?.status === 404) {
          fijarTurno("personalizado", null);
        } else {
          console.error("Error cargando turno del empleado:", error);
        }
      } finally {
        if (!cancelado) {
          setCargandoTurnoEmpleado(false);
        }
      }
    };

    cargarTurnoEmpleado();

    return () => {
      cancelado = true;
    };
  }, [empleadoId, form, sincronizarCampo]);

  const seleccionarTurno = async (valor) => {
    try {
      form.setValue("id_turno", valor, {
        shouldDirty: true,
        shouldValidate: true,
      });

      const { data } = await axios.get(
        `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/turnos/${valor}`,
      );

      const horariosTurno = DIAS_SEMANA.map((dia) => {
        const horario = data?.dias?.find((item) => item.dia === dia);

        return {
          dia,
          entrada: horario?.entrada?.slice(0, 5) || "",
          salida_comida: horario?.salida_comida?.slice(0, 5) || "",
          regreso_comida: horario?.regreso_comida?.slice(0, 5) || "",
          salida: horario?.salida?.slice(0, 5) || "",
        };
      });

      form.setValue("horarios", horariosTurno, {
        shouldDirty: true,
        shouldValidate: true,
      });
    } catch (error) {
      console.error("Error cargando horario del turno:", error);
    }
  };

  // Campo de hora «en línea» (Input de shadcn: dentro de la ficha toma la variante «linea» de VarianteControl).
  const campoHora = (id, etiqueta, valor, alCambiar) => (
    <div className={CAMPO}>
      <label htmlFor={id} className={ETIQUETA}>{etiqueta}</label>
      <Input id={id} type="time" value={valor} onChange={(e) => alCambiar(e.target.value)} disabled={soloLectura} />
    </div>
  );

  return (
    <section className="space-y-6">
      {/* (01/12/2026, homologación de formularios, parte 2; docs/estandar-editar.md) Sin cajas con borde adentro de la
          sección: «Tipo de jornada» es el control segmentado del estándar (como «Duración» del permiso), el turno y
          «Autorizar horas extra» van en el mismo renglón de 3 columnas; «Asignar horario a varios días» es una
          subsección plana (días, 4 horas y «Aplicar» en un renglón); la tabla lleva el encabezado del estándar y el
          resumen va como datos. La lógica (turno, horarios, horas) no cambia. */}
      <SeccionFicha titulo="Jornada laboral" subtitulo="Define los horarios de trabajo semanales" icono={Clock}>
        <div className="space-y-6">
          {renderCampos("inicio", true)}

          <div className="employee-fields employee-fields-three" data-jornada-tipo>
            <div className={CAMPO}>
              <span className={ETIQUETA} id="ficha-tipo-jornada">Tipo de jornada</span>
              <div className="flex w-full gap-1 rounded-xl bg-slate-100 p-1" role="radiogroup" aria-labelledby="ficha-tipo-jornada" data-tipo-jornada>
                {[
                  ["turno", "Turno existente"],
                  ["personalizado", "Horario personalizado"],
                ].map(([valor, texto]) => (
                  <button
                    key={valor}
                    type="button"
                    role="radio"
                    aria-checked={tipoHorario === valor}
                    disabled={soloLectura}
                    onClick={() => {
                      form.setValue("tipo_horario", valor, { shouldDirty: true });
                      if (valor === "personalizado") form.setValue("id_turno", null, { shouldDirty: true });
                    }}
                    className={cn(
                      "min-h-7 flex-auto rounded-lg px-2.5 py-1 text-[13px] leading-tight transition-colors disabled:cursor-not-allowed",
                      tipoHorario === valor
                        ? "bg-white font-semibold text-slate-900 shadow-[0_1px_2px_rgba(11,16,51,0.08)]"
                        : "font-medium text-slate-700 hover:text-slate-900",
                    )}
                  >
                    {texto}
                  </button>
                ))}
              </div>
              <p className={AYUDA} data-chico>
                {tipoHorario === "turno"
                  ? "Utiliza un horario previamente configurado."
                  : "Configura días y horarios específicos para este empleado."}
              </p>
            </div>

            {tipoHorario === "turno" ? (
              <div className={CAMPO}>
                <label htmlFor="ficha-turno" className={ETIQUETA}>Turno</label>
                <ListaConBuscador
                  id="ficha-turno"
                  data-variante="linea"
                  className={claseControl(null, "", "linea")}
                  opciones={turnos.map((turno) => ({ value: String(turno.id_turno), label: turno.nombre }))}
                  valor={idTurno ? String(idTurno) : ""}
                  onCambio={seleccionarTurno}
                  vacio={cargandoTurnos ? "Cargando turnos..." : "Selecciona un turno"}
                  buscar="Buscar turno…"
                  sinResultados="No hay turnos con ese nombre."
                  cargando={cargandoTurnos}
                  disabled={
                    soloLectura ||
                    cargandoTurnos ||
                    cargandoTurnoEmpleado ||
                    !idEmpresa
                  }
                />
                {!cargandoTurnos && turnos.length === 0 && (
                  <p className={AVISO} data-chico>
                    No hay turnos activos registrados para esta empresa.
                  </p>
                )}
              </div>
            ) : (
              <Dato etiqueta="Turno" ayuda="El horario de cada día se captura abajo.">Sin turno</Dato>
            )}

            <FormField
              name="autoriza_horas_extra"
              control={form.control}
              render={({ field }) => (
                <FormItem className={CAMPO} data-horas-extra>
                  <FormLabel>Autorizar horas extra (reporte)</FormLabel>
                  <div className="flex min-h-9 items-center gap-2.5">
                    <FormControl>
                      <Switch
                        disabled={soloLectura}
                        checked={!!field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <span className="text-[13px] text-slate-900">{field.value ? "Sí" : "No"}</span>
                  </div>
                  <p className={AYUDA} data-chico>
                    Si está activo, este empleado acumula horas extra en el
                    reporte de horas trabajadas.
                  </p>
                </FormItem>
              )}
            />
          </div>
          {renderCampos("autoriza_horas_extra", true)}
          {renderCampos("tipo_horario", true)}

          <AvisoLimiteLegal horarios={horarios} />

          {isSubmitted && errors.horarios && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5">
              <p className="m-0 text-[13px] font-medium text-red-900">
                {errors.horarios.message}
              </p>
            </div>
          )}

          {tipoHorario === "personalizado" && (
            <div className="space-y-3 border-t border-slate-100 pt-5" data-asignar-horario>
              <div>
                <h3 className="m-0 text-[13px] font-bold text-slate-900">Asignar horario a varios días</h3>
                <p className={AYUDA} data-chico>Elige los días, escribe las horas y aplícalas a todos a la vez.</p>
              </div>

              {/* Días seleccionables */}
              <div className="flex flex-wrap gap-2" role="group" aria-label="Días a los que se aplica">
                {DIAS_SEMANA.map((dia) => (
                  <label
                    key={dia}
                    className={cn(
                      "inline-flex h-8 min-w-12 cursor-pointer items-center justify-center rounded-full border px-3 text-[13px] font-semibold transition-colors",
                      diasSeleccionados.includes(dia)
                        ? "border-[#2563eb] bg-[#2563eb] text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                    )}
                  >
                    <input
                      type="checkbox"
                      value={dia}
                      checked={diasSeleccionados.includes(dia)}
                      onChange={() => toggleDiaSeleccionado(dia)}
                      disabled={soloLectura}
                      className="hidden"
                    />
                    {dia.slice(0, 3)}
                  </label>
                ))}
              </div>

              {/* Horario común (4 horas) y «Aplicar» en un renglón */}
              <div className="grid grid-cols-2 items-end gap-x-6 gap-y-4 md:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
                {campoHora("comun-entrada", "Entrada", entradaComun, setEntradaComun)}
                {campoHora("comun-salida-comida", "Salida comida", salidaComidaComun, setSalidaComidaComun)}
                {campoHora("comun-regreso-comida", "Regreso comida", regresoComidaComun, setRegresoComidaComun)}
                {campoHora("comun-salida", "Salida", salidaComun, setSalidaComun)}
                <BotonTexto
                  Icono={false}
                  onClick={aplicarHorarioComun}
                  disabled={soloLectura || diasSeleccionados.length === 0}
                  className="col-span-2 md:col-span-1"
                >
                  Aplicar horario a días seleccionados
                </BotonTexto>
              </div>
            </div>
          )}

          <div className="space-y-3 border-t border-slate-100 pt-5" data-horarios-dia>
            <h3 className="m-0 text-[13px] font-bold text-slate-900">Horarios por día</h3>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left">
                    <th className="h-10 px-3 font-semibold text-slate-700">Día</th>
                    <th className="h-10 px-3 font-semibold text-slate-700">Entrada</th>
                    <th className="h-10 px-3 font-semibold text-slate-700">Salida comida</th>
                    <th className="h-10 px-3 font-semibold text-slate-700">Regreso comida</th>
                    <th className="h-10 px-3 font-semibold text-slate-700">Salida</th>
                  </tr>
                </thead>
                <tbody>
                  {horarios.map((h, index) => (
                    <tr key={`${h.dia}-${index}`} className="border-b border-slate-100">
                      <td className="px-3 py-1.5 font-semibold text-slate-900">{h.dia}</td>
                      {["entrada", "salida_comida", "regreso_comida", "salida"].map((campo) => (
                        <td key={campo} className="px-3 py-1.5">
                          <Input
                            type="time"
                            aria-label={`${h.dia}: ${campo.replace("_", " ")}`}
                            value={h[campo] || ""}
                            onChange={(e) => actualizarHorario(h.dia, campo, e.target.value)}
                            disabled={soloLectura || tipoHorario === "turno"}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {renderCampos("horarios", true)}

          {/* Resumen calculado (no se edita): datos de 13 px, sin recuadro. */}
          <div className="employee-fields employee-fields-three" data-resumen-jornada>
            <FormField
              name="hrs_por_dia"
              control={form.control}
              render={({ field }) => (
                <Dato etiqueta="Promedio de horas por día">
                  <span data-dato-calculado className="font-semibold tabular-nums">{field.value ?? "0.00"} hrs</span>
                </Dato>
              )}
            />
            <FormField
              name="hrs_de_comida"
              control={form.control}
              render={({ field }) => (
                <Dato etiqueta="Horas de comida por día">
                  <span data-dato-calculado className="font-semibold tabular-nums">{field.value ?? "0.00"} hrs</span>
                </Dato>
              )}
            />
            <Dato etiqueta="Horas totales por semana">
              <span data-dato-calculado className="font-semibold tabular-nums">{hrsSemana} hrs</span>
            </Dato>
          </div>
          {renderCampos("hrs_por_dia", true)}
          {renderCampos("hrs_de_comida", true)}
          {renderCampos("hrs_semana", true)}
          {renderCampos("fin", true)}
        </div>
      </SeccionFicha>
    </section>
  );
}
