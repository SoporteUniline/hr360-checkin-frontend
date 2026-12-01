"use client";
import { useState } from "react";
import { useActivos } from "./ActivosProvider";
import { Heading, Panel, Field, Select, ListaTabla } from "./ui";
import { Plus } from "lucide-react";
import { BotonTexto, AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  FILA,
  CELDA_NOMBRE,
  CELDA_ACCIONES,
  SECUNDARIO,
} from "@/components/tabla/estandar/estilos";
// (01/12/2026, homologación) Lista estándar (BarraTabla arriba, AccionesFila) y el alta/edición en sección plana.
import { Input } from "@/components/ui/input";
export default function Locations() {
  const { state, execute, busy } = useActivos();
  const [form, setForm] = useState(null);
  async function save(e) {
    e.preventDefault();
    if (
      await execute("location.save", {
        ...form,
        branchId: form.branchId || undefined,
      })
    )
      setForm(null);
  }
  return (
    <>
      <Heading
        title="Ubicaciones de inventario"
        subtitle="Almacenes y puntos de entrega vinculados a las sucursales de la empresa."
      >
        <BotonTexto
          variante="primario"
          Icono={Plus}
          onClick={() => setForm({ name: "", branchId: "", description: "" })}
        >
          Agregar ubicación
        </BotonTexto>
      </Heading>
      {form && (
        <form onSubmit={save} className="mb-5">
          <Panel title={form.id ? "Editar ubicación" : "Nueva ubicación"}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre">
                <Input
                  required
                  maxLength={150}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>
              <Field label="Sucursal">
                <Select
                  value={form.branchId || ""}
                  onChange={(e) =>
                    setForm({ ...form, branchId: e.target.value })
                  }
                >
                  <option value="">Sin sucursal específica</option>
                  {state.branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Descripción">
                <Input
                  maxLength={1500}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </Field>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <BotonTexto variante="secundario" onClick={() => setForm(null)}>
                Cancelar
              </BotonTexto>
              <BotonTexto variante="primario" disabled={busy} type="submit">
                Guardar ubicación
              </BotonTexto>
            </div>
          </Panel>
        </form>
      )}
      <ListaTabla
        rows={state.locations}
        vacio="Registra tu primer almacén para comenzar a cargar inventario."
        headers={["Ubicación", "Sucursal", "Descripción", "Acciones"]}
        render={(l) => (
          <tr key={l.id} className={FILA}>
            <td className={CELDA_NOMBRE}>{l.name}</td>
            <td>
              {state.branches.find((b) => b.id === l.branchId)?.name || (
                <span className={SECUNDARIO}>—</span>
              )}
            </td>
            <td className="max-w-[360px] truncate" title={l.description || undefined}>
              {l.description || <span className={SECUNDARIO}>—</span>}
            </td>
            <td className={CELDA_ACCIONES}>
              <AccionesFila acciones={[{ accion: "editar", onClick: () => setForm(l) }]} />
            </td>
          </tr>
        )}
      />
    </>
  );
}
