"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { CheckCircle2, MessageSquareReply, Plus } from "lucide-react";
import { BotonTexto, BotonAccion, AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  FILA,
  CELDA_NOMBRE,
  CELDA_ACCIONES,
  FILA_FILTROS,
  SECUNDARIO,
} from "@/components/tabla/estandar/estilos";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import BarraAccionesFormulario from "@/components/formulario/BarraAccionesFormulario";
import { useActivos } from "./ActivosProvider";
import {
  Heading,
  Panel,
  Field,
  Select,
  Textarea,
  Table,
  Badge,
  ResourceLink,
  SearchBox,
  matches,
  ListaTabla,
  dateLabel,
  money,
  downloadCsv,
  SELECT_FILTRO_ACTIVOS,
} from "./ui";
import { ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";
// (01/12/2026, homologación; docs/homologacion.md) Historial, Revisión, Paquetes y Solicitudes como listas estándar:
// filtros en una fila, TARJETA_TABLA con BarraTabla arriba (Exportar en Historial), una línea por registro y las
// acciones de siempre (Concluir, Editar, Atender) en AccionesFila. Los diálogos no cambian.
export function Movements() {
  const { state } = useActivos();
  const [q, setQ] = useState(""),
    [type, setType] = useState("");
  const rows = state.movements.filter(
    (m) =>
      (!type || m.type === type) &&
      matches(q, m.productName, m.employeeName, m.actor, m.note)
  );
  return (
    <>
      <Heading
        title="Movimientos"
        subtitle="Historial de entradas, entregas, devoluciones, ajustes y responsables."
      />
      <div className={`${FILA_FILTROS} mb-4`}>
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Buscar artículo, persona o referencia…"
        />
        <Select
          aria-label="Tipo de movimiento"
          className={SELECT_FILTRO_ACTIVOS}
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">Todos los movimientos</option>
          {[...new Set(state.movements.map((m) => m.type))].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </Select>
      </div>
      <ListaTabla
        acciones={false}
        exportar={() =>
          downloadCsv("movimientos.csv", [
            [
              "Fecha",
              "Movimiento",
              "Artículo",
              "Cantidad",
              "Empleado",
              "Responsable",
              "Motivo",
            ],
            ...rows.map((m) => [
              m.date,
              m.type,
              m.productName,
              m.qty,
              m.employeeName,
              m.actor,
              m.note,
            ]),
          ])
        }
        rows={rows}
        headers={[
          "Fecha",
          "Movimiento",
          "Artículo",
          "Empleado",
          "Cantidad",
          "Responsable",
          "Motivo",
        ]}
        render={(m) => (
          <tr key={m.id} className={FILA}>
            <td>{dateLabel(m.date)}</td>
            <td>
              <Badge tone={m.type === "Devolución" ? "green" : "blue"}>
                {m.type}
              </Badge>
            </td>
            <td className="font-semibold text-slate-800">{m.productName}</td>
            <td>{m.employeeName || <span className={SECUNDARIO}>Almacén</span>}</td>
            <td>{m.qty}</td>
            <td>{m.actor}</td>
            <td className="max-w-[320px] truncate" title={m.note || undefined}>
              {m.note || <span className={SECUNDARIO}>—</span>}
            </td>
          </tr>
        )}
      />
    </>
  );
}

export function Maintenance() {
  const { state, execute } = useActivos();
  const [q, setQ] = useState(""),
    [modal, setModal] = useState(null),
    [form, setForm] = useState({});
  const product = (id) => state.products.find((p) => p.id === id);
  const rows = state.maintenance.filter((m) =>
    matches(q, product(m.productId)?.name, m.reason, m.supplier)
  );
  const set = (k, v) => setForm({ ...form, [k]: v });
  async function submit(e) {
    e.preventDefault();
    const result = await execute(
      modal === "new" ? "maintenance.open" : "maintenance.close",
      modal === "new" ? form : { ...form, id: modal }
    );
    if (result) setModal(null);
  }
  return (
    <>
      <Heading
        title="Revisión y mantenimiento"
        subtitle="Equipos fuera de disponibilidad hasta concluir su revisión."
      >
        <BotonTexto
          variante="primario"
          Icono={Plus}
          onClick={() => {
            setForm({
              productId:
                state.products.find((p) => p.active && p.stock > 0)?.id || "",
              qty: 1,
              reason: "",
              supplier: "",
              due: "",
            });
            setModal("new");
          }}
        >
          Registrar mantenimiento
        </BotonTexto>
      </Heading>
      <div className={`${FILA_FILTROS} mb-4`}>
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Buscar equipo, motivo o proveedor…"
        />
      </div>
      <ListaTabla
        rows={rows}
        headers={[
          "Artículo",
          "Código",
          "Motivo",
          "Proveedor",
          "Ingreso",
          "Previsto",
          "Cantidad",
          "Estado",
          "Costo",
          "Resolución",
          "Acciones",
        ]}
        render={(m) => (
          <tr key={m.id} className={FILA}>
            <td className={CELDA_NOMBRE}>{product(m.productId)?.name}</td>
            <td>{product(m.productId)?.code}</td>
            <td className="max-w-[260px] truncate" title={m.reason || undefined}>
              {m.reason}
            </td>
            <td>{m.supplier || <span className={SECUNDARIO}>—</span>}</td>
            <td>{dateLabel(m.date)}</td>
            <td>{dateLabel(m.due)}</td>
            <td>{m.qty}</td>
            <td>
              <Badge
                tone={
                  m.status === "open"
                    ? "amber"
                    : m.status === "repaired"
                    ? "green"
                    : "gray"
                }
              >
                {m.status === "open"
                  ? "En revisión"
                  : m.status === "repaired"
                  ? "Reparado"
                  : "Baja definitiva"}
              </Badge>
            </td>
            <td>{money(m.cost)}</td>
            <td className="max-w-[260px] truncate" title={m.resolution || undefined}>
              {m.resolution || <span className={SECUNDARIO}>—</span>}
            </td>
            <td className={CELDA_ACCIONES}>
              <AccionesFila
                acciones={[
                  {
                    accion: "concluir",
                    etiqueta: "Concluir",
                    Icono: CheckCircle2,
                    oculto: m.status !== "open",
                    onClick: () => {
                      setForm({ outcome: "repaired", cost: 0, note: "" });
                      setModal(m.id);
                    },
                  },
                ]}
              />
            </td>
          </tr>
        )}
      />
      <Dialog open={!!modal} onOpenChange={(v) => !v && setModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {modal === "new"
                ? "Registrar mantenimiento"
                : "Concluir revisión"}
            </DialogTitle>
            <DialogDescription>
              La disponibilidad se actualiza con el resultado registrado.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            {modal === "new" ? (
              <>
                <Field label="Artículo disponible">
                  <Select
                    required
                    value={form.productId}
                    onChange={(e) => set("productId", e.target.value)}
                  >
                    <option value="">Selecciona…</option>
                    {state.products
                      .filter((p) => p.active && p.stock > 0)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} · {p.code}
                        </option>
                      ))}
                  </Select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Cantidad">
                    <Input
                      required
                      type="number"
                      min={1}
                      max={product(form.productId)?.stock}
                      step={1}
                      value={form.qty}
                      onChange={(e) => set("qty", e.target.value)}
                    />
                  </Field>
                  <Field label="Regreso previsto">
                    <Input
                      type="date"
                      value={form.due}
                      onChange={(e) => set("due", e.target.value)}
                    />
                  </Field>
                </div>
                <Field label="Proveedor o responsable">
                  <Input
                    value={form.supplier}
                    maxLength={100}
                    onChange={(e) => set("supplier", e.target.value)}
                  />
                </Field>
                <Field label="Motivo">
                  <Textarea
                    required
                    value={form.reason}
                    maxLength={1000}
                    onChange={(e) => set("reason", e.target.value)}
                  />
                </Field>
              </>
            ) : (
              <>
                <Field label="Resultado">
                  <Select
                    value={form.outcome}
                    onChange={(e) => set("outcome", e.target.value)}
                  >
                    <option value="repaired">Reparado → disponible</option>
                    <option value="retired">
                      No reparable → baja definitiva
                    </option>
                  </Select>
                </Field>
                <Field label="Costo (MXN)">
                  <Input
                    required
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.cost}
                    onChange={(e) => set("cost", e.target.value)}
                  />
                </Field>
                <Field label="Trabajo realizado / motivo">
                  <Textarea
                    required
                    value={form.note}
                    maxLength={1000}
                    onChange={(e) => set("note", e.target.value)}
                  />
                </Field>
              </>
            )}
            <Button className="w-full" type="submit">
              Guardar resultado
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function Kits() {
  const { state, execute } = useActivos();
  const [editing, setEditing] = useState(null),
    [form, setForm] = useState({ name: "", role: "", lines: [] }),
    [productId, setProductId] = useState("");
  function open(kit) {
    setForm(
      kit ? JSON.parse(JSON.stringify(kit)) : { name: "", role: "", lines: [] }
    );
    setEditing(kit?.id || "new");
  }
  async function save(e) {
    e.preventDefault();
    if (await execute("kit.save", form)) setEditing(null);
  }
  return (
    <>
      <Heading
        title="Paquetes por puesto"
        subtitle="Define dotaciones reutilizables; revisa talla y disponibilidad en cada entrega."
      >
        <BotonTexto variante="primario" Icono={Plus} onClick={() => open(null)}>
          Crear paquete
        </BotonTexto>
      </Heading>
      {!!state.mixedKits?.length && (
        <div className="mb-5">
          <AvisoFicha>
            <b className="font-semibold">Paquetes mixtos anteriores.</b> Estos
            paquetes conservan equipos y uniformes. Crea una dotación separada
            en cada módulo para nuevas entregas:{" "}
            {state.mixedKits.map((k) => k.name).join(", ")}.
          </AvisoFicha>
        </div>
      )}
      {editing ? (
        <form onSubmit={save} className="space-y-6">
          <Panel title={editing === "new" ? "Nuevo paquete" : "Editar paquete"}>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nombre">
                <Input
                  required
                  value={form.name}
                  maxLength={120}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </Field>
              <Field label="Puesto">
                <Select
                  value={form.roleId || ""}
                  onChange={(e) =>
                    setForm({ ...form, roleId: e.target.value || undefined })
                  }
                >
                  <option value="">Todos los puestos</option>
                  {state.roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Table headers={["Artículo", "Variante", "Cantidad", "Acción"]}>
              {form.lines.map((l, n) => (
                <tr key={l.productId}>
                  <td className="font-semibold text-slate-800">
                    {state.products.find((p) => p.id === l.productId)?.name}
                  </td>
                  <td>
                    {state.products.find((p) => p.id === l.productId)?.variant}
                  </td>
                  <td>
                    <Input
                      aria-label="Cantidad del paquete"
                      className="h-9 w-20 rounded-xl border-slate-200 shadow-none md:text-[13px]"
                      type="number"
                      min={1}
                      step={1}
                      required
                      value={l.qty}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          lines: form.lines.map((a, i) =>
                            i === n ? { ...a, qty: Number(e.target.value) } : a
                          ),
                        })
                      }
                    />
                  </td>
                  <td>
                    <BotonAccion
                      accion="eliminar"
                      etiqueta="Quitar"
                      onClick={() =>
                        setForm({
                          ...form,
                          lines: form.lines.filter((_, i) => i !== n),
                        })
                      }
                    />
                  </td>
                </tr>
              ))}
            </Table>
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-48 flex-1 sm:max-w-md">
                <Field label="Agregar artículo">
                  <Select
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                  >
                    <option value="">Selecciona…</option>
                    {state.products
                      .filter(
                        (p) =>
                          p.active &&
                          !form.lines.some((l) => l.productId === p.id)
                      )
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} · {p.variant}
                        </option>
                      ))}
                  </Select>
                </Field>
              </div>
              <BotonTexto
                variante="secundario"
                Icono={Plus}
                disabled={!productId}
                onClick={() => {
                  setForm({
                    ...form,
                    lines: [...form.lines, { productId, qty: 1 }],
                  });
                  setProductId("");
                }}
              >
                Agregar
              </BotonTexto>
            </div>
          </Panel>
          <BarraAccionesFormulario
            className="px-0 lg:px-0"
            cancelar={{ onClick: () => setEditing(null) }}
            principal={{ texto: "Guardar paquete", type: "submit" }}
          />
        </form>
      ) : (
        <ListaTabla
          rows={state.kits}
          vacio="No hay paquetes registrados."
          headers={["Paquete", "Puesto", "Artículos", "Acciones"]}
          render={(k) => {
            const articulos = k.lines
              .map(
                (l) =>
                  `${l.qty} × ${
                    state.products.find((p) => p.id === l.productId)?.name ?? ""
                  }`
              )
              .join(", ");
            return (
              <tr key={k.id} className={FILA}>
                <td className={CELDA_NOMBRE}>{k.name}</td>
                <td>{k.role || <span className={SECUNDARIO}>Todos los puestos</span>}</td>
                <td className="max-w-[420px] truncate" title={articulos}>
                  {articulos || <span className={SECUNDARIO}>—</span>}
                </td>
                <td className={CELDA_ACCIONES}>
                  <AccionesFila acciones={[{ accion: "editar", onClick: () => open(k) }]} />
                </td>
              </tr>
            );
          }}
        />
      )}
    </>
  );
}

export function Requests() {
  const { state, execute, self, resourceType } = useActivos();
  const [dialog, setDialog] = useState(null),
    [form, setForm] = useState({});
  async function submit(e) {
    e.preventDefault();
    if (
      await execute(dialog === "new" ? "request.create" : "request.resolve", {
        ...form,
        ...(dialog !== "new" ? { id: dialog, resolution: form.note } : {}),
      })
    )
      setDialog(null);
  }
  return (
    <>
      <Heading
        title="Solicitudes e incidencias"
        subtitle="Fallas, cambios de talla y reposiciones con seguimiento de RH."
      >
        <BotonTexto
          variante="primario"
          Icono={Plus}
          onClick={() => {
            setForm({
              employeeId: self ? state.employeeId : state.employees[0]?.id,
              kind:
                resourceType === "uniform"
                  ? "Cambio de talla"
                  : "Falla de equipo",
              note: "",
            });
            setDialog("new");
          }}
        >
          Registrar solicitud
        </BotonTexto>
      </Heading>
      <ListaTabla
        rows={state.requests}
        headers={[
          "Empleado",
          "Fecha",
          "Tipo",
          "Solicitud",
          "Estado",
          "Respuesta",
          "Acciones",
        ]}
        render={(r) => (
          <tr key={r.id} className={FILA}>
            <td className={CELDA_NOMBRE}>
              <ResourceLink
                to={`/empleados/${r.employeeId}`}
                className="text-[#2563eb] hover:underline"
              >
                {state.employees.find((e) => e.id === r.employeeId)?.name}
              </ResourceLink>
            </td>
            <td>{dateLabel(r.date)}</td>
            <td>{r.kind}</td>
            <td className="max-w-[300px] truncate" title={r.note || undefined}>
              {r.note}
            </td>
            <td>
              <Badge tone={r.status === "pending" ? "amber" : "green"}>
                {r.status === "pending" ? "Pendiente" : "Atendida"}
              </Badge>
            </td>
            <td className="max-w-[300px] truncate" title={r.resolution || undefined}>
              {r.resolution || <span className={SECUNDARIO}>—</span>}
            </td>
            <td className={CELDA_ACCIONES}>
              <AccionesFila
                acciones={[
                  {
                    accion: "atender",
                    etiqueta: "Atender",
                    Icono: MessageSquareReply,
                    oculto: !(r.status === "pending" && !self),
                    onClick: () => {
                      setForm({ note: "" });
                      setDialog(r.id);
                    },
                  },
                ]}
              />
            </td>
          </tr>
        )}
      />
      <Dialog open={!!dialog} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog === "new"
                ? "Solicitud del empleado"
                : "Responder solicitud"}
            </DialogTitle>
            <DialogDescription>
              La solicitud no modifica existencias. Registra la entrega o
              devolución correspondiente cuando ocurra.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={submit}>
            {dialog === "new" && (
              <>
                <Field label="Empleado">
                  <Select
                    value={form.employeeId}
                    onChange={(e) =>
                      setForm({ ...form, employeeId: e.target.value })
                    }
                  >
                    {ordenarEmpleados(state.employees, (e) => e.name).map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Tipo">
                  <Select
                    value={form.kind}
                    onChange={(e) => setForm({ ...form, kind: e.target.value })}
                  >
                    {[
                      "Falla de equipo",
                      "Cambio de talla",
                      "Reposición",
                      "Otro",
                    ]
                      .filter(
                        (t) =>
                          !resourceType ||
                          t === "Otro" ||
                          (resourceType === "uniform"
                            ? t !== "Falla de equipo"
                            : t === "Falla de equipo")
                      )
                      .map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                  </Select>
                </Field>
              </>
            )}
            <Field
              label={
                dialog === "new" ? "Descripción" : "Respuesta / resolución"
              }
            >
              <Textarea
                required
                maxLength={1500}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </Field>
            <Button className="w-full" type="submit">
              Guardar
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
