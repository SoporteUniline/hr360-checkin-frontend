// (29/11/2026, estilo ADAMIA) La pestaña Personal en una tarjeta #F5F6FB con ícono (SeccionFicha) y el estado civil con
// lista con buscador y «+ Crear» en ventana chica (CampoCatalogo). Los campos, validaciones y lo que se guarda no cambian.
import { Fragment } from "react";
import { User } from "lucide-react";
import SeccionFicha from "../formulario/SeccionFicha";
import { CampoCatalogo } from "../formulario/CampoLista";
import { FormLabelWithAsterisk } from "@/components/FormLabelWithAsterisk";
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

export default function TabPersonales({ renderCampos = () => null, form, soloLectura, foto = null }) {
  const idEmpresa = form.watch("id_empresa");
  return (
    <section className="space-y-6">
      <SeccionFicha titulo="Información personal" subtitulo="Nombre, contacto y datos fiscales" icono={User}>
        {/* (29/11/2026) En la página, la foto va aquí (en la ficha flotante sigue en el encabezado). */}
        {foto ? (
          <div className="mb-5 flex items-center gap-4" data-foto-ficha>
            {foto}
            <p className="m-0 text-cuerpo text-texto-secundario">Foto de perfil: se ve en la ficha y en la credencial. Tócala para cambiarla.</p>
          </div>
        ) : null}
        <div className="employee-fields">
          {renderCampos("inicio")}
          {/* (01/12/2026, homologación de formularios; docs/estandar-editar.md) 3 columnas por significado, sin renglones a
              medias: Nombre | Apellido paterno | Apellido materno ; Fecha de nacimiento | Sexo | Estado civil ;
              CURP | RFC | NSS ; Teléfono | Correo | Correo de notificaciones ; Dirección a lo ancho. */}
          <FormField
            name="nombre"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabelWithAsterisk required>
                  Nombre(s)
                </FormLabelWithAsterisk>

                <FormControl>
                  <Input
                    {...field}
                    disabled={soloLectura}
                    placeholder="Ingrese el nombre del empleado"
                    className="h-12 text-base font-medium"
                    value={field.value ?? ""}
                  />
                </FormControl>

                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("nombre")}

          {[
            {
              name: "apellido_paterno",
              label: "Apellido Paterno",
              required: true,
            },
            {
              name: "apellido_materno",
              label: "Apellido Materno",
              required: true,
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
          {[
            {
              name: "fecha_nacimiento",
              label: "Fecha de nacimiento",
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
          <FormField
            name="sexo"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-sm font-medium text-gray-700">
                  Sexo
                </FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value ? String(field.value) : "sin-seleccion"}
                  disabled={soloLectura}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona el sexo" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="sin-seleccion">
                      Selecciona una opción
                    </SelectItem>
                    <SelectItem value="Masculino">Masculino</SelectItem>
                    <SelectItem value="Femenino">Femenino</SelectItem>
                    <SelectItem value="Otro">Otro</SelectItem>
                    {/* Dato guardado con otro texto (p. ej. «F»): se muestra tal cual para no perderlo. */}
                    {field.value && !["sin-seleccion", "Masculino", "Femenino", "Otro"].includes(field.value) ? (
                      <SelectItem value={String(field.value)}>{String(field.value)}</SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("sexo")}

          <CampoCatalogo tipo="estado_civil" name="estado_civil" form={form} etiqueta="Estado civil" contexto={{ idEmpresa }}
            vacio={idEmpresa ? "Elige el estado civil" : "Primero elige la empresa"} buscar="Buscar estado civil…" disabled={!idEmpresa} soloLectura={soloLectura} />
          {renderCampos("estado_civil")}

          <FormField
            name="curp"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>CURP</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    disabled={soloLectura}
                    maxLength={18}
                    className="uppercase"
                    placeholder="Ej. GOLA850705HDFRRN09"
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("curp")}
          <FormField
            name="rfc"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>RFC</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    disabled={soloLectura}
                    maxLength={13}
                    className="uppercase"
                    placeholder="Ej. GOLA8507052A1"
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("rfc")}

          <FormField
            name="nss"
            control={form.control}
            render={({ field }) => (
              <FormItem>
                <FormLabel>NSS</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    disabled={soloLectura}
                    maxLength={11}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("nss")}
          {/* CURP, RFC y NSS van solo aquí (no en «Documentos oficiales»); los campos personalizados de aquella
              sección se muestran aquí. */}
          {renderCampos("documento_curp")}
          {renderCampos("documento_rfc")}
          {renderCampos("documento_nss")}

          {[
            { name: "telefono", label: "Teléfono", required: false },
            { name: "correo", label: "Correo", type: "email", required: true },
            {
              name: "correo_notificaciones",
              label: "Correo Notificaciones",
              type: "email",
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
          <FormField
            name="direccion"
            control={form.control}
            render={({ field }) => (
              <FormItem className="sm:col-span-3">
                <FormLabel className="text-sm font-medium text-gray-700">
                  Dirección
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    disabled={soloLectura}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {renderCampos("direccion")}
        </div>
        <div className="employee-fields mt-5 empty:hidden">{renderCampos("fin")}</div>
      </SeccionFicha>
    </section>
  );
}
