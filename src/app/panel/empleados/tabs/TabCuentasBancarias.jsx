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
import { useEffect, useState } from "react";
import { Landmark } from "lucide-react";
import SeccionFicha from "../formulario/SeccionFicha";
import CampoLista from "../formulario/CampoLista";

// (29/11/2026, estilo ADAMIA) Tarjeta #F5F6FB con ícono (SeccionFicha), campos en grilla y el banco con lista con buscador
// (son 8 opciones: más de 7). Se guarda lo mismo que antes (el nombre del banco, u «Otro» + el nombre escrito).
const BANCOS = ["BBVA", "Banorte", "Santander", "HSBC", "Scotiabank", "Citibanamex", "Banco Azteca", "Otro"].map((b) => ({ value: b, label: b }));

export default function TabCuentasBancarias({ renderCampos = () => null, form, soloLectura }) {
  const [bancoEsOtro, setBancoEsOtro] = useState(false);

  useEffect(() => {
    // Verificar valor inicial al montar el componente
    const valorInicial = form.getValues("banco");
    setBancoEsOtro(valorInicial === "Otro");

    // Escuchar cambios posteriores en el campo 'banco'
    const subscription = form.watch((values) => {
      setBancoEsOtro(values.banco === "Otro");
    });

    return () => subscription.unsubscribe?.();
  }, [form]);

  return (
    <section className="space-y-6">
      <SeccionFicha titulo="Cuentas bancarias" subtitulo="Información para depósitos" icono={Landmark}>
        <div className="employee-fields">
      {/* Tipo de cuenta */}
      {renderCampos("inicio", true)}
      <FormField
        name="tipo_cuenta"
        control={form.control}
        render={({ field }) => (
          <FormItem>
            <FormLabel>Tipo de cuenta</FormLabel>
            <Select
              onValueChange={field.onChange}
              value={field.value}
              disabled={soloLectura}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona el tipo" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="Cuenta">Cuenta</SelectItem>
                <SelectItem value="CLABE">CLABE</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
          {renderCampos("tipo_cuenta", true)}

      {/* Banco */}
      <CampoLista name="banco" form={form} etiqueta="Banco" opciones={BANCOS} vacio="Selecciona un banco" buscar="Buscar banco…" disabled={soloLectura} />
          {renderCampos("banco", true)}

      {/* Campo para escribir otro banco si elige "Otro" */}
      {bancoEsOtro && (
        <FormField
          name="otro_banco"
          control={form.control}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre del banco</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  disabled={soloLectura}
                  placeholder="Especifica el banco"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}
          {renderCampos("otro_banco", true)}

      {/* Número de cuenta o CLABE */}
      <FormField
        name="numero_cuenta"
        control={form.control}
        render={({ field }) => (
          // (01/12/2026, homologación de formularios) Tipo | Banco | Número; con «Otro» banco, Tipo | Banco | Nombre del
          // banco y el número a lo ancho (sin renglón a medias).
          <FormItem className={bancoEsOtro ? "sm:col-span-3" : ""}>
            <FormLabel>
              {form.watch("tipo_cuenta") === "CLABE"
                ? "CLABE interbancaria (18 dígitos)"
                : "Número de cuenta"}
            </FormLabel>
            <FormControl>
              <Input
                {...field}
                type="text"
                inputMode="numeric"
                maxLength={18}
                placeholder={
                  form.watch("tipo_cuenta") === "CLABE"
                    ? "Ej. 012345678901234567"
                    : "Ej. 1234567890"
                }
                value={field.value ?? ""}
                onChange={field.onChange}
                disabled={soloLectura}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
          {renderCampos("numero_cuenta", true)}
          {renderCampos("fin", true)}
        </div>
      </SeccionFicha>
    </section>
  );
}
