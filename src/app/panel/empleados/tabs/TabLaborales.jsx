import { demoCompartida } from "@/lib/demo-compartida.mjs";
import { Fragment } from "react";
import { BriefcaseBusiness, ScanFace } from "lucide-react";
import SeccionFicha from "../formulario/SeccionFicha";
import CampoLista, { CampoCatalogo } from "../formulario/CampoLista";
import useSWR from "swr";
import { cargarListadoEmpleados, swr_config } from "@/lib/fetcher";
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import axios from "@/lib/axios";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FormLabelWithAsterisk } from "@/components/FormLabelWithAsterisk";
import { Switch } from "@/components/ui/switch";
import { useEffect, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import ModalArea from "@/components/ModalArea";
import { Button } from "@/components/ui/button";
import { useSnackbar } from "notistack";
import { compararNombres } from "@/lib/ordenEmpleados.mjs";

// Ficha en 5 pestañas: este componente pinta «Puesto y organización» (seccion="trabajo", pestaña Trabajo) o
// «Checador y acceso» (seccion="checador"). Los campos personalizados siguen en su clave «laborales».
// (29/11/2026, estilo ADAMIA) Tarjeta #F5F6FB con ícono (SeccionFicha); empresa, unidad de negocio, puesto, departamento y
// los tres responsables son LISTAS CON BUSCADOR, y los catálogos con «+ Crear» en ventana chica. Se guarda lo mismo que
// antes: el nombre de la unidad, el puesto y el departamento; el id de la empresa y de cada responsable.
export default function TabLaborales({ renderCampos = () => null, form, soloLectura, dataUser, editar, seccion = "todo", cambiarContrasena = null, sincronizarCampo }) {
  const ver = (s) => seccion === "todo" || seccion === s;
  const { enqueueSnackbar } = useSnackbar();
  const [areas, setAreas] = useState([]);
  // Arranca con lo que ya tiene el formulario (no con []), para no marcar «cambios sin guardar» al volver a
  // la pestaña mientras se consultan las áreas.
  const [areasAsignadas, setAreasAsignadas] = useState(() => form.getValues("areasAsignadas") || []);
  const [mostrarModalArea, setMostrarModalArea] = useState(false);
  const [guardandoArea, setGuardandoArea] = useState(false);
  const checarGPS = form.watch("checar_gps");
  const empleadoId = form.watch("id_empleado");
  const idEmpresa = form.watch("id_empresa");
  const idSucursal = form.watch("sucursal");

  const crearArea = async (formData) => {
    if (!formData?.nombre_area?.trim()) {
      alert("El nombre del área es requerido");
      return;
    }

    if ([formData.latitud, formData.longitud].some(value => value == null || value === "" || !Number.isFinite(Number(value)))) {
      alert("Debes seleccionar una ubicación en el mapa");
      return;
    }

    setGuardandoArea(true);
    try {
      const datos = {
        ...formData,
        id_empresa: idEmpresa,
        latitud: Number(formData.latitud),
        longitud: Number(formData.longitud),
      };

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/area_check2`,
        datos,
      );

      // 🔁 Actualiza la lista local de áreas
      setAreas((prev) => [...prev, {...datos, id_area: response.data.id}]);

      setMostrarModalArea(false);
    } catch (error) {
      console.log("Error creando área:", error);

      enqueueSnackbar(error?.response?.data?.error, {
        variant: "error",
      });
    } finally {
      setGuardandoArea(false);
    }
  };

  const toggleArea = (id_area) => {
    setAreasAsignadas((prev) =>
      prev.includes(id_area)
        ? prev.filter((id) => id !== id_area)
        : [...prev, id_area],
    );
  };

  useEffect(() => {
    if (demoCompartida || !checarGPS || !idEmpresa) return;

    const fetchAreas = async () => {
      try {
        const { data } = await axios.get(
          `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/area_check2`,
          {
            params: {
              id_empresa: idEmpresa,
              limit: 9999,
              page: 1,
            },
          },
        );
        setAreas(data.data);
      } catch (error) {
        console.error("Error al obtener áreas:", error);
      }
    };

    fetchAreas();
  }, [checarGPS, idEmpresa]);

  useEffect(() => {
    if (demoCompartida || !checarGPS || !empleadoId) return;

    const fetchAsignadas = async () => {
      try {
        const { data } = await axios.get(
          `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados/area_check/${empleadoId}/areas`,
        );
        const ids = data.map((a) => a.id_area);
        // Lo que dice el servidor es la base: cargarlo no es un cambio de la persona.
        sincronizarCampo?.("areasAsignadas", ids);
        setAreasAsignadas(ids);
      } catch (error) {
        console.error("Error al obtener áreas del empleado", error);
      }
    };

    fetchAsignadas();
  }, [checarGPS, empleadoId, sincronizarCampo]);

  useEffect(() => {
    form.setValue("areasAsignadas", areasAsignadas, { shouldDirty: true });
  }, [areasAsignadas]);

  const { data: empleados } = useSWR(
    idEmpresa
      ? `/checador/empleados?empresa=${idEmpresa}&page=1&limit=10000&estado=Activo`
      : null,
    cargarListadoEmpleados,
    swr_config,
  );

  const responsables = [
    {
      name: "id_jefe_inmediato",
      label: "Jefe inmediato",
    },
    {
      name: "id_autoriza_vacaciones",
      label: "Responsable de autorizar vacaciones",
    },
    {
      name: "id_autoriza_permisos",
      label: "Responsable de autorizar permisos",
    },
  ];

  const empresasOptions =
    dataUser?.empresas_detalle?.map((empresa) => ({
      value: String(empresa.id_empresa),
      label: empresa.nombre,
    })) || [];

  const opcionesEmpleados =
    empleados?.data?.map((emp) => ({
      value: emp.id_empleado,
      label: [emp.nombre, emp.apellido_paterno, emp.apellido_materno].filter(Boolean).join(" "),
      detalle: emp.puesto || null,
    })).sort((a, b) => compararNombres(a.label, b.label)) || []; // A→Z
  // Los ids se guardan como número, igual que con la lista anterior (Combobox).
  const comoId = (v) => (v === "" ? "" : Number(v));

  return (
    <section className="space-y-6">
      <SeccionFicha
        titulo={seccion === "checador" ? "Checador y acceso" : seccion === "trabajo" ? "Puesto y organización" : "Información laboral"}
        subtitulo={seccion === "checador" ? "Cómo checa y cómo entra a su app" : "Dónde trabaja, qué hace y quién lo autoriza"}
        icono={seccion === "checador" ? ScanFace : BriefcaseBusiness}>
        <div className="employee-fields">
          {/* (01/12/2026, homologación de formularios; docs/estandar-editar.md) 3 columnas sin renglones a medias.
              Trabajo: Empresa | Unidad de negocio | Departamento ; Puesto | Fecha de ingreso | Jefe inmediato ;
              Autoriza vacaciones | CC vacaciones (2) ; Autoriza permisos | CC permisos (2).
              Checador: Método de chequeo (2) | Cierre de turno ; Código de empleado | Contraseña | Confirmar (o la
              contraseña de la app, 2) ; Checar GPS | Asistencia automática (2) ; las áreas a lo ancho.
              (parte 3) Interruptores, contraseña de la app y áreas sin caja: renglones planos (etiqueta + ayuda + switch). */}
          {ver("trabajo") && (<>
          {renderCampos("inicio")}
          <CampoLista name="id_empresa" form={form} etiqueta="Empresa" obligatorio opciones={empresasOptions} vacio="Seleccionar empresa"
            buscar="Buscar empresa…" sinResultados="No hay empresas" disabled={soloLectura || editar}
            convertir={(val) => (val ? Number(val) : "")}
            alCambiar={() => {
              form.setValue("sucursal", "", { shouldDirty: true });
              form.setValue("departamento", "", { shouldDirty: true });
              form.setValue("id_jefe_inmediato", null, { shouldDirty: true });
              form.setValue("id_autoriza_vacaciones", null, { shouldDirty: true });
              form.setValue("id_autoriza_permisos", null, { shouldDirty: true });
            }} />
          {renderCampos("id_empresa")}

          <CampoCatalogo tipo="sucursal" name="sucursal" form={form} etiqueta="Unidad de negocio" obligatorio contexto={{ idEmpresa }}
            vacio={idEmpresa ? "Elige la unidad de negocio" : "Primero elige la empresa"} buscar="Buscar unidad de negocio…"
            disabled={!idEmpresa} soloLectura={soloLectura}
            alCambiar={() => form.setValue("departamento", "", { shouldDirty: true })} />
          {renderCampos("sucursal")}


          <CampoCatalogo tipo="departamento" name="departamento" form={form} etiqueta="Departamento" contexto={{ idEmpresa, idSucursal }}
            vacio={idSucursal ? "Elige el departamento" : "Primero elige la unidad de negocio"} buscar="Buscar departamento…" disabled={!idSucursal} soloLectura={soloLectura} />
          {renderCampos("departamento")}

          <CampoCatalogo tipo="puesto" name="puesto" form={form} etiqueta="Puesto" obligatorio contexto={{ idEmpresa }}
            vacio={idEmpresa ? "Elige el puesto" : "Primero elige la empresa"} buscar="Buscar puesto…" disabled={!idEmpresa} soloLectura={soloLectura} />
          {renderCampos("puesto")}

          {[
            {
              name: "fecha_ingreso",
              label: "Fecha de ingreso",
              type: "date",
              required: false,
            },
          ].map(({ name, label, type = "text", required = false }) => (
            <Fragment key={name}><FormField
              key={name}
              name={name}
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabelWithAsterisk required={required}>
                    {label}
                  </FormLabelWithAsterisk>
                  <FormControl>
                    <Input
                      type={type}
                      disabled={soloLectura}
                      {...field}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />{renderCampos(name)}</Fragment>
          ))}
          </>)}

          {ver("checador") && (<>
          <div className="sm:col-span-2">
            <FormField
              name="metodo_chequeo"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Método de chequeo</FormLabel>
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={soloLectura}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue
                          placeholder="Selecciona un método"
                          className="text-xs"
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="codigo">Código</SelectItem>
                      <SelectItem value="facial">Facial</SelectItem>
                      <SelectItem value="ambos">Ambos</SelectItem>
                      <SelectItem value="codigo_cara">Código y cara</SelectItem>
                    </SelectContent>
                  </Select>
                  <p data-chico className="m-0 text-[12.5px] text-slate-700">Selecciona cómo el empleado registrará su entrada/salida.</p>
                  {field.value === "codigo_cara" ? (
                    <p data-chico className="m-0 text-[12.5px] text-slate-700" data-ayuda-codigo-cara>
                      En el reloj escribe su código y la cámara confirma que es él. La cara sola no basta: es más rápido y más seguro.
                    </p>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {renderCampos("metodo_chequeo")}

          <div>
            <FormField
              control={form.control}
              name="cierre_turno"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cierre de turno</FormLabel>

                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={soloLectura}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un modo" />
                      </SelectTrigger>
                    </FormControl>

                    <SelectContent>
                      <SelectItem value="Automático">Automático</SelectItem>
                      <SelectItem value="Manual">Manual</SelectItem>
                    </SelectContent>
                  </Select>
                  <p data-chico className="m-0 text-[12.5px] text-slate-700">Define si el sistema cierra el turno automáticamente o si el empleado debe hacerlo manualmente.</p>

                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {renderCampos("cierre_turno")}


          {[{ name: "nip", label: "Código de empleado", required: false }].map(
            ({ name, label, type = "text", required = false }) => (
              <Fragment key={name}><div key={name}>
                <FormField
                  name={name}
                  control={form.control}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabelWithAsterisk required={required}>
                        {label}
                      </FormLabelWithAsterisk>
                      <FormControl>
                        <Input
                          type={type}
                          disabled={soloLectura}
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />{" "}
              </div>{renderCampos(name)}</Fragment>
            ),
          )}

          {cambiarContrasena ? (
            <div className="flex flex-wrap items-center justify-between gap-3 py-1 sm:col-span-2" data-renglon-plano="contrasena">
              <div>
                <p className="m-0 text-[13px] font-semibold text-slate-900">Contraseña de la app</p>
                <p data-chico className="m-0 text-[12.5px] text-slate-700">Entra a su app con su correo y esta contraseña.</p>
              </div>
              {cambiarContrasena}
            </div>
          ) : (<>
          <div>
            <FormField
              name="new_pass"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contraseña</FormLabel>
                  <FormControl>
                    <PasswordInput
                      placeholder="Nueva contraseña"
                      name="new_pass_laboral"
                      autoComplete="new-password"
                      {...field}
                      disabled={soloLectura}
                      value={field.value ?? ""}
                    />
                  </FormControl>
                  <FormDescription>
                    Deja vacío si no deseas cambiar la contraseña.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {renderCampos("new_pass")}

          <div>
            <FormField
              name="confirm_pass"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirmar contraseña</FormLabel>
                  <FormControl>
                    <PasswordInput
                      {...field}
                      value={field.value ?? ""}
                      placeholder="Repite la nueva contraseña"
                      autoComplete="new-password"
                      visibilityLabel="confirmación de contraseña"
                      disabled={soloLectura}
                    />
                  </FormControl>
                  <FormDescription>Repite la contraseña si ingresaste una nueva.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {renderCampos("confirm_pass")}
          </>)}


          </>)}

          {ver("trabajo") && (<>
          {responsables.filter((r) => r.name === "id_jefe_inmediato").map(({ name, label }) => (
            <Fragment key={name}><CampoLista name={name} form={form} etiqueta={label} opciones={opcionesEmpleados} vacio="Sin asignar"
              opcionVacia="Sin asignar" buscar="Buscar por nombre o puesto…" sinResultados="Nadie con ese nombre." disabled={soloLectura} convertir={comoId} />{renderCampos(name)}</Fragment>
          ))}
          {responsables.filter((r) => r.name === "id_autoriza_vacaciones").map(({ name, label }) => (
            <Fragment key={name}><CampoLista name={name} form={form} etiqueta={label} opciones={opcionesEmpleados} vacio="Sin asignar"
              opcionVacia="Sin asignar" buscar="Buscar por nombre o puesto…" sinResultados="Nadie con ese nombre." disabled={soloLectura} convertir={comoId} />{renderCampos(name)}</Fragment>
          ))}
          <FormField
            name="cc_vacaciones"
            control={form.control}
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>CC vacaciones (opcional)</FormLabel>
                <FormControl>
                  <Input
                    disabled={soloLectura}
                    placeholder="correo1@empresa.com, correo2@empresa.com"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("cc_vacaciones")}
          {responsables.filter((r) => r.name === "id_autoriza_permisos").map(({ name, label }) => (
            <Fragment key={name}><CampoLista name={name} form={form} etiqueta={label} opciones={opcionesEmpleados} vacio="Sin asignar"
              opcionVacia="Sin asignar" buscar="Buscar por nombre o puesto…" sinResultados="Nadie con ese nombre." disabled={soloLectura} convertir={comoId} />{renderCampos(name)}</Fragment>
          ))}
          <FormField
            name="cc_permisos"
            control={form.control}
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>CC permisos (opcional)</FormLabel>
                <FormControl>
                  <Input
                    disabled={soloLectura}
                    placeholder="correo1@empresa.com, correo2@empresa.com"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("cc_permisos")}
          </>)}

          {ver("checador") && (<>

          <FormField
            name="checar_gps"
            control={form.control}
            render={({ field }) => (
              <FormItem className="flex flex-row items-start justify-between gap-4 py-1" data-interruptor="checar_gps">
                <div className="space-y-0.5">
                  <FormLabel>Checar GPS</FormLabel>
                  <p data-chico className="m-0 text-[12.5px] text-slate-700">
                    Requerir ubicación GPS al checar entrada/salida
                  </p>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={soloLectura}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          {renderCampos("checar_gps")}

          <FormField
            name="enviar_asistencia_automatica"
            control={form.control}
            render={({ field }) => (
              <FormItem className="flex flex-row items-start justify-between gap-4 py-1 sm:col-span-2" data-interruptor="enviar_asistencia_automatica">
                <div className="space-y-0.5">
                  <FormLabel>
                    Asistencia Automática
                  </FormLabel>
                  <p data-chico className="m-0 text-[12.5px] text-slate-700">
                    El sistema generará los registros de entrada y salida
                    basados en su horario sin que el empleado tenga que checar
                    manualmente.
                  </p>
                </div>
                <FormControl>
                  <Switch
                    disabled={soloLectura}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          {renderCampos("enviar_asistencia_automatica")}

          {form.watch("checar_gps") && idEmpresa && (
            <div className="sm:col-span-3">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setMostrarModalArea(true)}
                type="button"
              >
                + Crear nueva área
              </Button>
            </div>
          )}

          {/* 🔹 Áreas permitidas (solo si usar_reloj_checador = true) */}
          {form.watch("checar_gps") && (
            <div className="sm:col-span-3">
              <div className="border-t border-slate-100 pt-4" data-areas-checar>
                <FormLabel className="mb-3 block">
                  Áreas donde el empleado puede checar
                </FormLabel>

                {areas.length === 0 ? (
                  <p className="m-0 text-[13px] text-slate-700">
                    No hay áreas registradas todavía. Crea una con «+ Crear nueva área».
                  </p>
                ) : (
                  <div className="employee-fields">
                    {areas.map((area, index) => {
                      const asignada = areasAsignadas.includes(area.id_area);
                      return (
                        <div
                          key={area.id_area ?? `area-temp-${index}`}
                          data-area-asignada={asignada ? "si" : "no"}
                          className="flex items-start justify-between gap-3 py-1"
                        >
                          <div className="min-w-0">
                            <p className="m-0 text-[13px] font-semibold text-slate-900">{area.nombre_area}</p>
                            <p data-chico className="m-0 text-[12.5px] text-slate-700">
                              {area.latitud}, {area.longitud}
                            </p>
                          </div>
                          {!soloLectura && (
                            <Checkbox
                              checked={asignada}
                              onCheckedChange={() => toggleArea(area.id_area)}
                              aria-label={`Puede checar en ${area.nombre_area}`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
          </>)}
        </div>
        {ver("trabajo") ? renderCampos("fin", true) : null}
      </SeccionFicha>
        <ModalArea
          isOpen={mostrarModalArea}
          onClose={() => setMostrarModalArea(false)}
          onSave={crearArea}
          initialData={null}
          loading={guardandoArea}
        />
    </section>
  );
}
