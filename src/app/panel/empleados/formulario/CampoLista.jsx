"use client";

// Un campo de la ficha del empleado con LISTA CON BUSCADOR (29/11/2026, estilo ADAMIA; docs/sistema-diseno.md): toda
// lista de más de 7 opciones o que viene de un catálogo. Va con react-hook-form (FormField), así sigue en el mismo
// formulario, con la misma validación (schemaEmpleado) y el mismo valor que antes (el nombre o el id, según el campo).
// La etiqueta, el error (rojo, debajo) y el aria-* los ponen FormItem / FormControl / FormMessage como en los demás campos.
import { FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { FormLabelWithAsterisk } from "@/components/FormLabelWithAsterisk";
import { ListaConBuscador, claseControl } from "@/components/formulario";
import { useAuth } from "@/context/AuthContext";
import { CATALOGOS_EMPLEADO, puedeCrearEnCatalogo, useAbrirAlta, useCatalogoEmpleado } from "./catalogosEmpleado";

/**
 * name, form, etiqueta, obligatorio, opciones [{ value, label, detalle? }], vacio, buscar, opcionVacia, alCrear(texto),
 * sinResultados, cargando, disabled, className (del FormItem), alCambiar(valor) (después de field.onChange),
 * convertir(valor) (lo que se guarda en el formulario; por omisión el texto tal cual).
 */
export default function CampoLista({
  name, form, etiqueta, obligatorio = false, opciones, vacio, buscar, opcionVacia = null, alCrear = null, sinResultados,
  cargando = false, disabled = false, className = "", alCambiar = null, convertir = (v) => v,
}) {
  return (
    <FormField
      name={name}
      control={form.control}
      render={({ field, fieldState }) => (
        <FormItem className={className} data-campo-lista={name}>
          <FormLabelWithAsterisk required={obligatorio}>{etiqueta}</FormLabelWithAsterisk>
          <FormControl>
            <ListaConBuscador
              opciones={opciones}
              valor={field.value == null ? "" : String(field.value)}
              onCambio={(v) => { field.onChange(convertir(v)); alCambiar?.(v); }}
              vacio={vacio}
              buscar={buscar}
              opcionVacia={opcionVacia}
              alCrear={alCrear}
              sinResultados={sinResultados}
              cargando={cargando}
              disabled={disabled}
              name={name}
              data-variante="linea"
              className={claseControl(fieldState.error, "", "linea")}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

/**
 * Campo de un CATÁLOGO de la empresa (unidad de negocio, puesto, departamento, estado civil): lista con buscador y, si la
 * persona puede editar ese catálogo, «+ Crear "texto"» que abre la ventana chica. Guarda el NOMBRE, como antes.
 * contexto: { idEmpresa, idSucursal }. Sin empresa (o sin unidad, para departamentos) queda deshabilitado, como antes.
 */
export function CampoCatalogo({ tipo, name, form, etiqueta, obligatorio = false, contexto, vacio, buscar, disabled = false, soloLectura = false, className = "", alCambiar = null }) {
  const { permisosSesion } = useAuth() ?? {};
  const abrirAlta = useAbrirAlta();
  const { nombres, cargando } = useCatalogoEmpleado(tipo, contexto);
  const sePuede = Boolean(abrirAlta) && !soloLectura && puedeCrearEnCatalogo(tipo, permisosSesion);
  return (
    <CampoLista
      name={name}
      form={form}
      etiqueta={etiqueta}
      obligatorio={obligatorio}
      opciones={nombres.map((n) => ({ value: n, label: n }))}
      vacio={vacio}
      buscar={buscar}
      cargando={cargando}
      disabled={disabled || soloLectura}
      className={className}
      alCambiar={alCambiar}
      alCrear={sePuede ? (texto) => abrirAlta({ tipo, texto, campo: name }) : null}
      sinResultados={sePuede ? "No hay coincidencias" : `No está en el catálogo. Pide que lo den de alta en Catálogos › ${CATALOGOS_EMPLEADO[tipo].titulo.replace(/^Crear /, "")}.`}
    />
  );
}
