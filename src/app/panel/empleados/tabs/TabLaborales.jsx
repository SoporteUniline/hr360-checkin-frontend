import { demoCompartida } from "@/lib/demo-compartida.mjs";
import { Fragment } from "react";
import { ScanFace } from "lucide-react";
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
import { Combobox } from "@/components/Combobox";
import { useEmpresaDependencias } from "@/hooks/useEmpresaDependencias";
import { CreatableCombobox } from "@/components/CreatableCombobox";

// Ficha en 5 pestañas: este componente pinta «Puesto y organización» (seccion="trabajo", pestaña Trabajo) o
// «Checador y acceso» (seccion="checador"). Los campos personalizados siguen en su clave «laborales».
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

  const { sucursales, departamentos, loadingSucursales, loadingDepartamentos } =
    useEmpresaDependencias(form, idEmpresa, idSucursal);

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
      label: `${emp.nombre} ${emp.apellido_paterno} ${emp.apellido_materno} (${emp.puesto})`,
    })) || [];

  return (
    <section className="space-y-6">
      {/* Información laboral */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="rounded-lg bg-brand p-3 shadow-md">
            {seccion === "checador" ? <ScanFace className="w-6 h-6 text-white" /> : <svg
              className="w-6 h-6 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>}
          </div>
          <h3 className="text-xl font-bold text-gray-900">
            {seccion === "checador" ? "Checador y acceso" : seccion === "trabajo" ? "Puesto y organización" : "Información laboral"}
          </h3>
        </div>
        <div className="employee-fields">
          {ver("trabajo") && (<>
          {renderCampos("inicio")}
          <FormField
            name="id_empresa"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabelWithAsterisk required>Empresa</FormLabelWithAsterisk>
                <FormControl>
                  <Combobox
                    options={empresasOptions}
                    value={field.value ? String(field.value) : ""}
                    placeholder="Seleccionar empresa"
                    emptyText="No hay empresas"
                    disabled={soloLectura || editar}
                    onChange={(val) => {
                      if (soloLectura || editar) return;

                      const parsed = val ? Number(val) : "";
                      field.onChange(parsed);

                      form.setValue("sucursal", "", { shouldDirty: true });
                      form.setValue("departamento", "", { shouldDirty: true });
                      form.setValue("id_jefe_inmediato", null, { shouldDirty: true });
                      form.setValue("id_autoriza_vacaciones", null, { shouldDirty: true });
                      form.setValue("id_autoriza_permisos", null, { shouldDirty: true });
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("id_empresa")}

          <FormField
            name="sucursal"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabelWithAsterisk required>
                  Unidad de negocio
                </FormLabelWithAsterisk>

                <CreatableCombobox
                  disabled={soloLectura || !idEmpresa}
                  value={field.value ?? ""} // 🔥 STRING
                  compareBy="label" // 🔥 LABEL
                  placeholder="Seleccionar o crear sucursal"
                  searchPlaceholder="Buscar sucursal..."
                  fetchOptions={async (q) => {
                    const { data } = await axios.get(
                      `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/sucursales`,
                      { params: { id_empresa: idEmpresa, nombre: q } },
                    );
                    return data.sucursales;
                  }}
                  createOption={async (nombre) => {
                    const { data } = await axios.post(
                      `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/sucursales`,
                      { nombre, id_empresa: idEmpresa },
                    );
                    return data;
                  }}
                  getOptionLabel={(o) => o.nombre}
                  getOptionValue={(o) => o.nombre} // 🔥 CLAVE
                  onChange={(nombre) => {
                    field.onChange(nombre);
                    form.setValue("departamento", "", { shouldDirty: true });
                  }}
                  onCreated={(nuevo) => {
                    field.onChange(nuevo.nombre);
                  }}
                />

                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("sucursal")}

          <FormField
            name="puesto"
            control={form.control}
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabelWithAsterisk required>Puesto</FormLabelWithAsterisk>

                <FormControl>
                  <CreatableCombobox
                    value={field.value ?? ""}
                    compareBy="label"
                    disabled={soloLectura || !idEmpresa}
                    placeholder="Selecciona o crea un puesto..."
                    searchPlaceholder="Buscar puesto..."
                    fetchOptions={(q) =>
                      axios
                        .get(
                          `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/puestos`,
                          {
                            params: { id_empresa: idEmpresa, nombre: q },
                          },
                        )
                        .then((r) => r.data.puestos || [])
                    }
                    createOption={(nombre) =>
                      axios
                        .post(
                          `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/puestos`,
                          {
                            nombre,
                            id_empresa: idEmpresa,
                          },
                        )
                        .then((r) => r.data)
                    }
                    getOptionLabel={(o) => o.nombre_puesto || o.nombre}
                    getOptionValue={(o) => o.nombre_puesto || o.nombre}
                    onChange={(nombre) => field.onChange(nombre)}
                    onCreated={(nuevo) =>
                      field.onChange(nuevo.nombre_puesto || nuevo.nombre)
                    }
                  />
                </FormControl>

                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("puesto")}

          <FormField
            name="departamento"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Departamento</FormLabel>

                <CreatableCombobox
                  disabled={soloLectura || !idSucursal}
                  value={field.value ?? ""}
                  compareBy="label"
                  placeholder="Seleccionar o crear departamento"
                  searchPlaceholder="Buscar departamento..."
                  fetchOptions={async (q) => {
                    if (!idSucursal) return [];

                    const { data } = await axios.get(
                      `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/departamentos`,
                      {
                        params: {
                          id_sucursal: idSucursal,
                          id_empresa: idEmpresa,
                          nombre: q,
                        },
                      },
                    );
                    return data.departamentos;
                  }}
                  createOption={async (nombre) => {
                    const { data } = await axios.post(
                      `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/departamentos`,
                      {
                        nombre,
                        id_empresa: idEmpresa,
                        id_sucursal: idSucursal,
                      },
                    );
                    return data;
                  }}
                  getOptionLabel={(o) => o.nombre}
                  getOptionValue={(o) => o.nombre} // 🔥 CLAVE
                  onChange={(nombre) => field.onChange(nombre)}
                  onCreated={(nuevo) => field.onChange(nuevo.nombre)}
                />

                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("departamento")}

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
          <div className="col-span-1 sm:col-span-2">
            <FormField
              name="metodo_chequeo"
              control={form.control}
              render={({ field }) => (
                <FormItem className="flex flex-col gap-1 rounded-lg border p-4">
                  <FormLabel className="text-base">Método de chequeo</FormLabel>
                  <div className="text-sm text-muted-foreground mb-2">
                    Selecciona cómo el empleado registrará su entrada/salida
                  </div>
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
                  {field.value === "codigo_cara" ? (
                    <p className="text-sm text-muted-foreground" data-ayuda-codigo-cara>
                      En el reloj escribe su código y la cámara confirma que es él. La cara sola no basta: es más rápido y más seguro.
                    </p>
                  ) : null}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {renderCampos("metodo_chequeo")}

          <div className="col-span-1 sm:col-span-2">
            <FormField
              control={form.control}
              name="cierre_turno"
              render={({ field }) => (
                <FormItem className="flex flex-col gap-1 rounded-lg border p-4">
                  <FormLabel className="text-base">Cierre de turno</FormLabel>

                  <div className="text-sm text-muted-foreground mb-2">
                    Define si el sistema cierra el turno automáticamente o si el
                    empleado debe hacerlo manualmente
                  </div>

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

                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {renderCampos("cierre_turno")}


          {cambiarContrasena ? (
            <div className="col-span-1 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 sm:col-span-2">
              <div>
                <p className="text-base font-medium">Contraseña de la app</p>
                <p className="text-sm text-muted-foreground">Entra a su app con su correo y esta contraseña.</p>
              </div>
              {cambiarContrasena}
            </div>
          ) : (<>
          <div className="col-span-1 sm:col-span-2">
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

          <div className="col-span-1 sm:col-span-2">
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

          </>)}

          {ver("trabajo") && (<>
          {responsables.map(({ name, label }) => (
            <Fragment key={name}><FormField
              key={name}
              name={name}
              control={form.control}
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>{label}</FormLabel>
                  <FormControl>
                    <Combobox
                      name={name}
                      options={opcionesEmpleados}
                      value={field.value}
                      onChange={(val) => field.onChange(val)}
                      placeholder="Buscar empleado..."
                      emptyText="No se encontraron empleados"
                      disabled={soloLectura}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />{renderCampos(name)}</Fragment>
          ))}

          <FormField
            name="cc_vacaciones"
            control={form.control}
            render={({ field }) => (
              <FormItem>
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

          <FormField
            name="cc_permisos"
            control={form.control}
            render={({ field }) => (
              <FormItem>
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
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Checar GPS</FormLabel>
                  <div className="text-sm text-muted-foreground">
                    Requerir ubicación GPS al checar entrada/salida
                  </div>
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
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 shadow-sm">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">
                    Asistencia Automática
                  </FormLabel>
                  <div className="text-sm text-muted-foreground">
                    El sistema generará los registros de entrada y salida
                    basados en su horario sin que el empleado tenga que checar
                    manualmente.
                  </div>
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
            <Button
              size="sm"
              onClick={() => setMostrarModalArea(true)}
              type="button"
              className="col-span-1 sm:col-span-2"
            >
              + Crear nueva área
            </Button>
          )}

          {/* 🔹 Áreas permitidas (solo si usar_reloj_checador = true) */}
          {form.watch("checar_gps") && (
            <div className="col-span-1 sm:col-span-2">
              <div className="border rounded-xl p-4 bg-slate-50 shadow-sm">
                <FormLabel className="text-base font-semibold block mb-3">
                  Áreas donde el empleado puede checar
                </FormLabel>

                {areas.length === 0 ? (
                  <p className="text-gray-500 italic text-sm">
                    ⚠️ No hay áreas registradas todavía. Crea una en el sistema.
                  </p>
                ) : (
                  <div className="employee-fields">
                    {areas.map((area, index) => {
                      const asignada = areasAsignadas.includes(area.id_area);
                      return (
                        <div
                          key={area.id_area ?? `area-temp-${index}`}
                          className={`border rounded-lg p-3 flex items-center justify-between ${
                            asignada
                              ? "bg-blue-50 border-blue-300"
                              : "bg-white border-gray-200"
                          }`}
                        >
                          <div>
                            <p className="font-medium">{area.nombre_area}</p>
                            <p className="text-xs text-gray-500">
                              {area.latitud}, {area.longitud}
                            </p>
                          </div>
                          {!soloLectura && (
                            <Checkbox
                              checked={asignada}
                              onCheckedChange={() => toggleArea(area.id_area)}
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
        <ModalArea
          isOpen={mostrarModalArea}
          onClose={() => setMostrarModalArea(false)}
          onSave={crearArea}
          initialData={null}
          loading={guardandoArea}
        />
      </div>
    </section>
  );
}
