"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { BotonTexto, AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  FILA,
  CELDA_NOMBRE,
  CELDA_ACCIONES,
  FILA_FILTROS,
  SECUNDARIO,
} from "@/components/tabla/estandar/estilos";
import { Input } from "@/components/ui/input";
import { useActivos } from "./ActivosProvider";
import {
  Heading,
  Panel,
  ListaTabla,
  Field,
  Textarea,
  Badge,
  Empty,
  SearchBox,
  matches,
} from "./ui";
// (01/12/2026, homologación) Lista estándar (BarraTabla arriba, AccionesFila) y el alta/edición en sección plana.
// `type`: el tipo de las categorías (Ajustes lo manda desde ?tipo=; por defecto, activos).
export default function Categories({ type }) {
  const { state, execute, resourceType } = useActivos();
  const tipo = type ?? resourceType ?? "asset";
  const categorias = (state.categories || []).filter((c) => c.type === tipo);
  const [form, setForm] = useState(null),
    [q, setQ] = useState("");
  const title =
    tipo === "uniform"
      ? "Categorías de uniformes"
      : "Categorías de activos";
  async function save(e) {
    e.preventDefault();
    if (await execute("category.save", { ...form, type: tipo }))
      setForm(null);
  }
  return (
    <>
      <Heading
        title={title}
        subtitle="Organiza tu catálogo con categorías propias de la empresa."
      >
        <BotonTexto
          variante="primario"
          Icono={Plus}
          disabled={!state.catalogReady}
          onClick={() => setForm({ name: "", description: "", active: true })}
        >
          Agregar categoría
        </BotonTexto>
      </Heading>
      {!state.catalogReady ? (
        <Panel>
          <Empty>
            El catálogo de categorías está pendiente de activación. Los
            artículos existentes conservan su categoría.
          </Empty>
        </Panel>
      ) : (
        <>
          {form && (
            <form onSubmit={save} className="mb-5">
              <Panel title={form.id ? "Editar categoría" : "Nueva categoría"}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Nombre">
                    <Input
                      required
                      maxLength={100}
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Descripción">
                    <Textarea
                      maxLength={500}
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                    />
                  </Field>
                  <label className="flex items-center gap-2 text-[13px] text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) =>
                        setForm({ ...form, active: e.target.checked })
                      }
                    />
                    Disponible para nuevos artículos
                  </label>
                </div>
                <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                  <BotonTexto variante="secundario" onClick={() => setForm(null)}>
                    Cancelar
                  </BotonTexto>
                  <BotonTexto variante="primario" type="submit">
                    Guardar categoría
                  </BotonTexto>
                </div>
              </Panel>
            </form>
          )}
          <div className={`${FILA_FILTROS} mb-4`}>
            <SearchBox
              value={q}
              onChange={setQ}
              placeholder="Buscar categoría…"
            />
          </div>
          <ListaTabla
            rows={categorias.filter((c) => matches(q, c.name, c.description))}
            vacio={
              categorias.length
                ? undefined
                : "Agrega tu primera categoría para organizar el inventario."
            }
            headers={["Categoría", "Descripción", "Artículos", "Estado", "Acciones"]}
            render={(c) => (
              <tr key={c.id} className={FILA}>
                <td className={CELDA_NOMBRE}>{c.name}</td>
                <td className="max-w-[360px] truncate" title={c.description || undefined}>
                  {c.description || <span className={SECUNDARIO}>—</span>}
                </td>
                <td>
                  {state.products.filter((p) => p.categoryId === c.id).length}
                </td>
                <td>
                  <Badge tone={c.active ? "green" : "gray"}>
                    {c.active ? "Activa" : "Archivada"}
                  </Badge>
                </td>
                <td className={CELDA_ACCIONES}>
                  <AccionesFila
                    acciones={[{ accion: "editar", onClick: () => setForm({ ...c }) }]}
                  />
                </td>
              </tr>
            )}
          />
        </>
      )}
    </>
  );
}
