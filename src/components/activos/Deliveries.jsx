"use client";
// Entregas, resguardos y devoluciones. (01/12/2026, homologación; docs/homologacion.md)
//  - Lista (Entregas / Resguardos): EncabezadoPagina → filtro → TARJETA_TABLA con BarraTabla arriba, una línea por
//    entrega y «Ver resguardo» en AccionesFila.
//  - Nueva entrega y Recibir devolución: EncabezadoFicha + secciones planas + BarraAccionesFormulario pegada abajo
//    (el resumen que iba en el panel lateral pasa al aviso de la barra).
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Plus, Undo2 } from "lucide-react";
import { useSnackbar } from "notistack";
import { BotonTexto, BotonAccion, AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  FILA,
  CELDA_NOMBRE,
  CELDA_ACCIONES,
  FILA_FILTROS,
  SECUNDARIO,
} from "@/components/tabla/estandar/estilos";
import { EncabezadoFicha } from "@/components/ficha/estandar/Ficha";
import BarraAccionesFormulario from "@/components/formulario/BarraAccionesFormulario";
import { useActivos } from "./ActivosProvider";
import {
  kitLines,
  employeeLines,
  outstanding,
  today,
} from "@/lib/activos/model.mjs";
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
  Empty,
  dateLabel,
  useEnlace,
} from "./ui";
import { ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";
// Campo dentro de una celda de tabla (36 px, 13 px).
const CAMPO_CELDA = "h-9 rounded-xl border-slate-200 shadow-none md:text-[13px]";
export function DeliveryStatus({ d }) {
  return (
    <Badge
      tone={
        d.status === "cancelled"
          ? "gray"
          : d.acknowledgement === "accepted"
          ? "green"
          : "amber"
      }
    >
      {d.status === "cancelled"
        ? "Revertida"
        : d.acknowledgement === "accepted"
        ? "Recibido"
        : d.acknowledgement === "difference"
        ? "Con diferencia"
        : "Pendiente de acuse"}
    </Badge>
  );
}
export default function Deliveries({ receipts = false }) {
  const { state } = useActivos();
  const enlace = useEnlace();
  const [q, setQ] = useState("");
  const rows = state.deliveries.filter((d) =>
    matches(q, d.folio, d.employee.name, d.employee.role)
  );
  return (
    <>
      <Heading
        title={receipts ? "Resguardos" : "Entregas"}
        subtitle="Cada entrega conserva sus artículos, responsable y acuse."
      >
        <BotonTexto Icono={Undo2} href={enlace("/devoluciones")}>
          Registrar devolución
        </BotonTexto>
        <BotonTexto
          variante="primario"
          Icono={Plus}
          href={enlace("/entregas/nueva")}
        >
          Nueva entrega
        </BotonTexto>
      </Heading>
      <div className={`${FILA_FILTROS} mb-4`}>
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Buscar folio, empleado o puesto…"
        />
      </div>
      <ListaTabla
        rows={rows}
        headers={[
          "Folio",
          "Fecha",
          "Empleado",
          "Puesto",
          "Unidades",
          "Por devolver",
          "Estado",
          "Acciones",
        ]}
        render={(d) => (
          <tr key={d.id} className={FILA}>
            <td className={CELDA_NOMBRE}>
              <ResourceLink
                to={`/resguardos/${d.id}`}
                className="hover:text-[#2563eb] hover:underline"
              >
                {d.folio}
              </ResourceLink>
            </td>
            <td>{dateLabel(d.date)}</td>
            <td>
              <ResourceLink
                to={`/empleados/${d.employeeId}`}
                className="text-[#2563eb] hover:underline"
              >
                {d.employee.name}
              </ResourceLink>
            </td>
            <td>{d.employee.role || <span className={SECUNDARIO}>—</span>}</td>
            <td>{d.lines.reduce((n, l) => n + l.qty, 0)}</td>
            <td>
              {d.status === "cancelled"
                ? 0
                : d.lines
                    .filter((l) => l.snapshot.returnable)
                    .reduce((n, l) => n + outstanding(l), 0)}
            </td>
            <td>
              <DeliveryStatus d={d} />
            </td>
            <td className={CELDA_ACCIONES}>
              <AccionesFila
                acciones={[
                  {
                    accion: "ver",
                    etiqueta: "Ver resguardo",
                    href: enlace(`/resguardos/${d.id}`),
                  },
                ]}
              />
            </td>
          </tr>
        )}
      />
    </>
  );
}

export function DeliveryForm() {
  const { state, execute, href, resourceType } = useActivos();
  const enlace = useEnlace();
  const search = useSearchParams(),
    router = useRouter(),
    { enqueueSnackbar } = useSnackbar();
  const [employeeId, setEmployeeId] = useState(
    search.get("empleado") || state.employees.find((e) => e.active)?.id || ""
  );
  const [lines, setLines] = useState(() => {
    const p = state.products.find(
      (p) => p.id === search.get("articulo") && p.stock > 0 && p.active
    );
    return p ? [{ productId: p.id, qty: 1 }] : [];
  });
  const [productId, setProductId] = useState(""),
    [kit, setKit] = useState(state.kits[0]?.id || ""),
    [mode, setMode] = useState("Asignación"),
    [due, setDue] = useState(""),
    [note, setNote] = useState(""),
    [saving, setSaving] = useState(false);
  const employee = state.employees.find((e) => e.id === employeeId);
  const available = state.products.filter(
    (p) => p.active && p.stock > 0 && !lines.some((l) => l.productId === p.id)
  );
  function add() {
    const id = productId || available[0]?.id;
    if (id && available.some((p) => p.id === id)) {
      setLines([...lines, { productId: id, qty: 1 }]);
      setProductId("");
    }
  }
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    const r = await execute("delivery.create", {
      employeeId,
      mode,
      due,
      note,
      lines,
    });
    if (r) router.push(href(`/resguardos/${r.id}`));
    else setSaving(false);
  }
  const unidades = lines.reduce((s, l) => s + (Number(l.qty) || 0), 0);
  return (
    <div data-formulario-activos className="space-y-5">
      <EncabezadoFicha
        volver={{ href: enlace("/entregas"), texto: "Entregas" }}
        migas="Nueva"
        titulo="Nueva entrega"
        subtitulo={
          resourceType === "uniform"
            ? "Entrega de prendas, tallas y cantidades al empleado."
            : resourceType === "asset"
            ? "Asignación de equipos y herramientas a su responsable."
            : "Equipos y prendas para el empleado, en una sola entrega."
        }
      />
      <form onSubmit={submit} className="space-y-6">
        <Panel title="1. Empleado y modalidad">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Empleado">
              <Select
                required
                value={employeeId}
                onChange={(e) => {
                  setEmployeeId(e.target.value);
                  setLines([]);
                }}
              >
                <option value="">Selecciona…</option>
                {ordenarEmpleados(state.employees, (e) => e.name)
                  .filter((e) => e.active)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                      {!e.active ? " · Inactivo" : ""}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Modalidad">
              <Select value={mode} onChange={(e) => setMode(e.target.value)}>
                <option>Asignación</option>
                <option>Préstamo</option>
              </Select>
            </Field>
            {mode === "Préstamo" && (
              <Field label="Fecha prevista de devolución">
                <Input
                  type="date"
                  min={today()}
                  required
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                />
              </Field>
            )}
            <p className="text-[13px] text-slate-500 sm:col-span-2 lg:col-span-3">
              {employee?.role} · {employee?.department} · Talla{" "}
              {employee?.size || "por confirmar"}
            </p>
          </div>
        </Panel>
        <Panel title="2. Artículos a entregar">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-40 flex-1 sm:max-w-sm">
              <Field label="Paquete por puesto">
                <Select value={kit} onChange={(e) => setKit(e.target.value)}>
                  {state.kits.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <BotonTexto
              variante="secundario"
              disabled={!kit || !employee}
              onClick={() => {
                const list = kitLines(state, kit, employeeId);
                setLines(list);
                enqueueSnackbar(
                  list.length
                    ? "Se agregaron solo los artículos disponibles que le faltan. Revisa cantidades y tallas."
                    : "El empleado ya tiene la dotación o no hay existencias disponibles.",
                  { variant: "info" }
                );
              }}
            >
              Cargar paquete
            </BotonTexto>
          </div>
          <Table
            headers={[
              "Artículo",
              "Código",
              "Devolución",
              "Origen / disponible",
              "Cantidad",
              "Quitar",
            ]}
          >
            {lines.map((l, n) => {
              const p = state.products.find((p) => p.id === l.productId);
              return (
                <tr key={l.productId}>
                  <td className="font-semibold text-slate-800">
                    {p.name}
                    {p.variant ? (
                      <span className={`font-normal ${SECUNDARIO}`}>
                        {" "}
                        · {p.variant}
                      </span>
                    ) : null}
                  </td>
                  <td>{p.code}</td>
                  <td>{p.returnable ? "Retornable" : "Sin devolución"}</td>
                  <td>
                    <Select
                      aria-label={`Ubicación de ${p.name}`}
                      className="min-w-[200px]"
                      value={l.locationId || ""}
                      onChange={(e) =>
                        setLines(
                          lines.map((a, i) =>
                            i === n
                              ? {
                                  ...a,
                                  locationId: e.target.value || undefined,
                                }
                              : a
                          )
                        )
                      }
                    >
                      <option value="">Seleccionar automáticamente</option>
                      {state.balances
                        .filter((b) => b.productId === p.id && b.stock > 0)
                        .map((b) => (
                          <option key={b.id} value={b.locationId}>
                            {
                              state.locations.find(
                                (v) => v.id === b.locationId
                              )?.name
                            }{" "}
                            · {b.stock}
                          </option>
                        ))}
                    </Select>
                  </td>
                  <td>
                    <Input
                      aria-label={`Cantidad de ${p.name}`}
                      className={`${CAMPO_CELDA} w-20`}
                      required
                      type="number"
                      min={1}
                      step={1}
                      max={p.stock}
                      readOnly={p.type === "asset"}
                      value={l.qty}
                      onChange={(e) =>
                        setLines(
                          lines.map((a, i) =>
                            i === n ? { ...a, qty: Number(e.target.value) } : a
                          )
                        )
                      }
                    />
                  </td>
                  <td>
                    <BotonAccion
                      accion="eliminar"
                      etiqueta={`Quitar ${p.name}`}
                      onClick={() => setLines(lines.filter((_, i) => i !== n))}
                    />
                  </td>
                </tr>
              );
            })}
          </Table>
          {!lines.length && (
            <Empty>Agrega artículos o carga un paquete del puesto.</Empty>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-40 flex-1 sm:max-w-md">
              <Field label="Agregar artículo disponible">
                <Select
                  value={productId || available[0]?.id || ""}
                  onChange={(e) => setProductId(e.target.value)}
                >
                  {!available.length && (
                    <option value="">Sin artículos disponibles</option>
                  )}
                  {available.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.variant} · {p.code}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <BotonTexto
              variante="secundario"
              Icono={Plus}
              disabled={!available.length}
              onClick={add}
            >
              Agregar
            </BotonTexto>
          </div>
        </Panel>
        <Panel title="3. Condición de entrega">
          <Field label="Observaciones y accesorios">
            <Textarea
              maxLength={1500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ej. Sin golpes. Cargador registrado como artículo independiente."
            />
          </Field>
        </Panel>
        {/* Resumen (antes panel lateral): unidades, empleado y qué pasa al confirmar. */}
        <BarraAccionesFormulario
          className="px-0 lg:px-0"
          aviso={
            <span data-resumen-entrega>
              <b className="font-semibold text-slate-800">
                {unidades} unidades
              </b>{" "}
              · {employee?.name || "Selecciona empleado"}
              {employee?.role ? ` (${employee.role})` : ""} · Al confirmar se
              descontará la existencia y se generará el resguardo.
            </span>
          }
          cancelar={{ onClick: () => router.push(enlace("/entregas")) }}
          principal={{
            texto: "Confirmar entrega",
            type: "submit",
            cargando: saving,
            deshabilitado: !lines.length || !employee,
          }}
        />
      </form>
    </div>
  );
}

export function ReturnForm() {
  const { state, execute } = useActivos();
  const enlace = useEnlace();
  const search = useSearchParams();
  const [employeeId, setEmployeeId] = useState(
    search.get("empleado") || state.employees.find((e) => e.active)?.id || ""
  );
  const [selected, setSelected] = useState({}),
    [note, setNote] = useState("");
  const rows = employeeLines(state, employeeId).filter(
    (l) => l.pending > 0 && l.snapshot.returnable
  );
  function change(id, key, value) {
    setSelected((prev) => ({
      ...prev,
      [id]: { qty: 0, condition: "good", ...prev[id], [key]: value },
    }));
  }
  async function submit(e) {
    e.preventDefault();
    const lines = rows
      .filter((l) => Number(selected[l.id]?.qty) > 0)
      .map((l) => ({
        deliveryId: l.delivery.id,
        lineId: l.id,
        ...selected[l.id],
        qty: Number(selected[l.id].qty),
      }));
    if (await execute("delivery.return", { employeeId, lines, note })) {
      setSelected({});
      setNote("");
    }
  }
  return (
    <div data-formulario-activos className="space-y-5">
      <EncabezadoFicha
        volver={{ href: enlace("/empleados"), texto: "Personas" }}
        migas="Recibir devolución"
        titulo="Devoluciones y recepción"
        subtitulo="Recibe todo o una parte; el resto permanece a cargo del empleado."
      />
      <form onSubmit={submit} className="space-y-6">
        <Panel title="Seleccionar empleado">
          <div className="max-w-lg">
            <Field label="Empleado">
              <Select
                value={employeeId}
                onChange={(e) => {
                  setEmployeeId(e.target.value);
                  setSelected({});
                  setNote("");
                }}
              >
                {ordenarEmpleados(state.employees, (e) => e.name).map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Table
            headers={[
              "Artículo",
              "Resguardo",
              "Devolución",
              "Pendiente",
              "Recibir / resolver",
              "Resultado",
            ]}
          >
            {rows.map((l) => (
              <tr key={l.id}>
                <td className="font-semibold text-slate-800">
                  {l.snapshot.name}
                  {l.snapshot.variant ? (
                    <span className={`font-normal ${SECUNDARIO}`}>
                      {" "}
                      · {l.snapshot.variant}
                    </span>
                  ) : null}
                </td>
                <td>{l.delivery.folio}</td>
                <td>
                  {l.delivery.due ? (
                    <Badge tone={l.delivery.due < today() ? "amber" : "gray"}>
                      Devolución: {dateLabel(l.delivery.due)}
                    </Badge>
                  ) : (
                    <span className={SECUNDARIO}>—</span>
                  )}
                </td>
                <td>{l.pending}</td>
                <td>
                  <Input
                    className={`${CAMPO_CELDA} w-24`}
                    aria-label={`Recibir ${l.snapshot.name}`}
                    type="number"
                    min={0}
                    step={1}
                    max={l.pending}
                    value={selected[l.id]?.qty || 0}
                    onChange={(e) => change(l.id, "qty", e.target.value)}
                  />
                </td>
                <td>
                  <Select
                    aria-label={`Condición de ${l.snapshot.name}`}
                    className="min-w-[220px]"
                    value={selected[l.id]?.condition || "good"}
                    onChange={(e) => change(l.id, "condition", e.target.value)}
                  >
                    <option value="good">Buen estado → disponible</option>
                    <option value="review">Requiere revisión</option>
                    <option value="lost">Pérdida → baja</option>
                  </Select>
                </td>
              </tr>
            ))}
          </Table>
          {!rows.length && (
            <Empty>No tiene artículos retornables pendientes.</Empty>
          )}
        </Panel>
        <Panel title="Observaciones">
          <Field
            label="Observaciones"
            hint="Obligatorio para daños o pérdida. No se realizan descuentos automáticos."
          >
            <Textarea
              maxLength={1500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
        </Panel>
        <BarraAccionesFormulario
          className="px-0 lg:px-0"
          aviso="Las unidades que requieren revisión no estarán disponibles para otra entrega."
          principal={{
            texto: "Confirmar recepción",
            clave: "confirmar-recepcion",
            type: "submit",
            deshabilitado: !rows.some((l) => Number(selected[l.id]?.qty) > 0),
          }}
        />
      </form>
    </div>
  );
}
