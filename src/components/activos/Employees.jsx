"use client";
import { useState } from "react";
import { resourceHref } from "@/lib/activos/module.mjs";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ArrowLeftRight, PackagePlus, Plus, Ruler, Undo2 } from "lucide-react";
import { BotonTexto, AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  FILA,
  CELDA_NOMBRE,
  CELDA_ACCIONES,
  FILA_FILTROS,
  SECUNDARIO,
} from "@/components/tabla/estandar/estilos";
import { EncabezadoFicha, FranjaDatos } from "@/components/ficha/estandar/Ficha";
import { ActivosProvider, useActivos } from "./ActivosProvider";
import {
  companiesFor,
  employeeLines,
  outstanding,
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
// (01/12/2026, homologación; docs/homologacion.md) Personas: lista estándar (BarraTabla arriba, una línea por persona,
// «Abrir» en AccionesFila) y la persona como ficha (EncabezadoFicha → FranjaDatos → secciones planas con tablas).
const iniciales = (nombre = "") =>
  nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

export default function Employees() {
  const { state, resourceType } = useActivos();
  const enlace = useEnlace();
  const [q, setQ] = useState("");
  const rows = state.employees.filter((e) =>
    matches(q, e.name, e.role, e.department)
  );
  return (
    <>
      <Heading
        title="Personas"
        subtitle="Qué tiene cada empleado. Abre a la persona para entregar, recibir o ver sus resguardos."
      ></Heading>
      <div className={`${FILA_FILTROS} mb-4`}>
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Buscar empleado o puesto…"
        />
      </div>
      <ListaTabla
        rows={rows}
        headers={[
          "Empleado",
          "Estado",
          "Puesto",
          "Departamento",
          "Artículos a su cargo",
          "Acciones",
        ]}
        render={(e) => (
          <tr key={e.id} className={FILA}>
            <td className={CELDA_NOMBRE}>
              <ResourceLink
                to={`/empleados/${e.id}`}
                className="hover:text-[#2563eb] hover:underline"
              >
                {e.name}
              </ResourceLink>
            </td>
            <td>
              <Badge tone="gray">{e.active ? "Activo" : "Inactivo"}</Badge>
            </td>
            <td>{e.role || <span className={SECUNDARIO}>—</span>}</td>
            <td>{e.department || <span className={SECUNDARIO}>—</span>}</td>
            <td>
              {employeeLines(state, e.id, resourceType).reduce(
                (n, l) => n + l.pending,
                0
              )}
            </td>
            <td className={CELDA_ACCIONES}>
              <AccionesFila
                acciones={[
                  {
                    accion: "ver",
                    etiqueta: "Abrir",
                    href: enlace(`/empleados/${e.id}`),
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

function renewal(line) {
  if (!line.snapshot.renewalMonths) return "Sin periodicidad";
  const d = new Date(line.delivery.date + "T12:00:00");
  d.setMonth(d.getMonth() + line.snapshot.renewalMonths);
  return dateLabel(d.toISOString().slice(0, 10));
}
export function EmployeeResources({ employeeId, type, showHistory = true }) {
  const { state, execute, company, self } = useActivos();
  const router = useRouter();
  const [exchange, setExchange] = useState(null),
    [form, setForm] = useState({});
  const lines = employeeLines(state, employeeId, type);
  const active = lines.filter((l) => l.pending > 0);
  async function submit(e) {
    e.preventDefault();
    const r = await execute("uniform.exchange", {
      ...form,
      deliveryId: exchange.delivery.id,
      lineId: exchange.id,
    });
    if (r) {
      setExchange(null);
      router.push(resourceHref(type, `/resguardos/${r.id}`, company.id, self));
    }
  }
  return (
    <>
      <Panel
        title={type === "asset" ? "Activos asignados" : "Uniformes entregados"}
        actions={
          <Badge tone="gray">
            {active.reduce((n, l) => n + l.pending, 0)} unidades
          </Badge>
        }
      >
        <Table
          acciones={type !== "asset"}
          headers={
            type === "asset"
              ? [
                  "Equipo",
                  "Código",
                  "Serie",
                  "Entrega",
                  "A su cargo",
                  "Devolución",
                  "Resguardo",
                ]
              : [
                  "Prenda",
                  "Variante",
                  "Código",
                  "Entrega",
                  "Cantidad vigente",
                  "Reposición sugerida",
                  "Resguardo",
                  "Acciones",
                ]
          }
        >
          {active.map((l) => (
            <tr key={l.id} className={FILA}>
              <td className={CELDA_NOMBRE}>{l.snapshot.name}</td>
              {type === "asset" ? (
                <>
                  <td>{l.snapshot.code}</td>
                  <td>{l.snapshot.serial || <span className={SECUNDARIO}>—</span>}</td>
                </>
              ) : (
                <>
                  <td>{l.snapshot.variant || <span className={SECUNDARIO}>—</span>}</td>
                  <td>{l.snapshot.code}</td>
                </>
              )}
              <td>{dateLabel(l.delivery.date)}</td>
              <td>{l.pending}</td>
              <td>
                {type === "asset"
                  ? l.snapshot.returnable
                    ? l.delivery.due
                      ? dateLabel(l.delivery.due)
                      : "Al terminar la asignación"
                    : "No requerida"
                  : renewal(l)}
              </td>
              <td>
                <ResourceLink
                  to={`/resguardos/${l.delivery.id}`}
                  className="text-[#2563eb] hover:underline"
                >
                  {l.delivery.folio}
                </ResourceLink>
              </td>
              {type !== "asset" && (
                <td className={CELDA_ACCIONES}>
                  <AccionesFila
                    acciones={[
                      {
                        accion: "cambiar-talla",
                        etiqueta: "Cambiar talla",
                        Icono: ArrowLeftRight,
                        oculto: !(!self && l.snapshot.returnable),
                        onClick: () => {
                          setExchange(l);
                          setForm({
                            productId: "",
                            qty: 1,
                            condition: "good",
                            note: "",
                          });
                        },
                      },
                    ]}
                  />
                </td>
              )}
            </tr>
          ))}
        </Table>
        {!active.length && (
          <Empty>
            Sin{" "}
            {type === "asset" ? "activos asignados" : "uniformes entregados"} en
            el inventario de la empresa.
          </Empty>
        )}
      </Panel>
      {showHistory && !!lines.length && (
        <details className="mt-4 border-t border-slate-100 pt-4">
          <summary className="cursor-pointer text-[13px] font-semibold text-slate-700">
            Historial de entregas y devoluciones
          </summary>
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
            <Table
              headers={["Artículo", "Entregado", "Devuelto", "Pérdida", "Fecha"]}
            >
              {lines.map((l) => (
                <tr key={l.id} className={FILA}>
                  <td className={CELDA_NOMBRE}>{l.snapshot.name}</td>
                  <td>{l.qty}</td>
                  <td>{l.returned}</td>
                  <td>{l.lost}</td>
                  <td>{dateLabel(l.delivery.date)}</td>
                </tr>
              ))}
            </Table>
          </div>
        </details>
      )}
      <Dialog open={!!exchange} onOpenChange={(v) => !v && setExchange(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cambio de talla</DialogTitle>
            <DialogDescription>
              La recepción de la prenda anterior y la entrega de la nueva se
              registran juntas.
            </DialogDescription>
          </DialogHeader>
          {exchange && (
            <form onSubmit={submit} className="space-y-4">
              <p className="text-sm">
                Recibir: {exchange.snapshot.name} · {exchange.snapshot.variant}
              </p>
              <Field label="Nueva prenda / variante disponible">
                <Select
                  required
                  value={form.productId}
                  onChange={(e) =>
                    setForm({ ...form, productId: e.target.value })
                  }
                >
                  <option value="">Selecciona…</option>
                  {state.products
                    .filter(
                      (p) =>
                        p.type === "uniform" &&
                        p.active &&
                        p.stock > 0 &&
                        p.id !== exchange.productId
                    )
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {p.variant} ({p.stock})
                      </option>
                    ))}
                </Select>
              </Field>
              <Field label="Cantidad">
                <Input
                  type="number"
                  min={1}
                  max={exchange.pending}
                  step={1}
                  required
                  value={form.qty}
                  onChange={(e) =>
                    setForm({ ...form, qty: Number(e.target.value) })
                  }
                />
              </Field>
              <Field label="Condición de la prenda recibida">
                <Select
                  value={form.condition}
                  onChange={(e) =>
                    setForm({ ...form, condition: e.target.value })
                  }
                >
                  <option value="good">Buen estado → disponible</option>
                  <option value="review">Requiere revisión</option>
                </Select>
              </Field>
              <Field label="Motivo">
                <Textarea
                  required
                  maxLength={1000}
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                />
              </Field>
              <Button className="w-full" type="submit">
                Confirmar cambio
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function EmployeeDetail({ id }) {
  const { state, execute, resourceType } = useActivos();
  const enlace = useEnlace();
  const employee = state.employees.find((e) => e.id === id);
  const [editing, setEditing] = useState(false),
    [form, setForm] = useState(employee || {});
  if (!employee) return <Empty>Empleado no encontrado en esta empresa.</Empty>;
  return (
    <div data-ficha-persona className="space-y-5">
      <EncabezadoFicha
        volver={{ href: enlace("/empleados"), texto: "Personas" }}
        titulo={employee.name}
        iniciales={iniciales(employee.name)}
        estado={{
          tono: employee.active ? "exito" : "neutro",
          texto: employee.active ? "Activo" : "Inactivo",
        }}
        subtitulo={`${employee.role} · ${employee.department} · Recursos del empleado`}
        acciones={
          <>
            <BotonTexto Icono={Undo2} href={enlace(`/devoluciones?empleado=${id}`)}>
              Recibir devolución
            </BotonTexto>
            <BotonTexto
              variante="primario"
              Icono={PackagePlus}
              href={enlace(`/entregas/nueva?empleado=${id}`, resourceType)}
            >
              Entregar
            </BotonTexto>
          </>
        }
        menu={[
          {
            accion: "tallas",
            etiqueta: "Tallas del empleado",
            Icono: Ruler,
            onClick: () => {
              setForm(employee);
              setEditing(true);
            },
          },
        ]}
      />
      <FranjaDatos
        datos={[
          { etiqueta: "Puesto", valor: employee.role },
          { etiqueta: "Departamento", valor: employee.department },
          { etiqueta: "Sucursal", valor: employee.branch },
          {
            etiqueta: "Tallas",
            valor: [employee.size, employee.pantsSize, employee.shoeSize]
              .filter(Boolean)
              .join(" · ") || null,
            onClick: () => {
              setForm(employee);
              setEditing(true);
            },
          },
          {
            etiqueta: "Artículos a su cargo",
            valor: employeeLines(state, id, resourceType).reduce(
              (n, l) => n + l.pending,
              0
            ),
            destacado: true,
            dato: "a-su-cargo",
          },
        ]}
      />
      <div className="space-y-8">
        {resourceType !== "uniform" && (
          <EmployeeResources employeeId={id} type="asset" />
        )}
        {resourceType !== "asset" && (
          <EmployeeResources employeeId={id} type="uniform" />
        )}
      </div>
      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tallas del empleado</DialogTitle>
            <DialogDescription>
              Tallas registradas para preparar sus entregas.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await execute("employee.sizes", form)) setEditing(false);
            }}
            className="space-y-4"
          >
            <Field label="Talla de uniforme">
              <Input
                value={form.size}
                maxLength={25}
                onChange={(e) => setForm({ ...form, size: e.target.value })}
              />
            </Field>
            <Field label="Talla de pantalón">
              <Input
                value={form.pantsSize || ""}
                maxLength={30}
                onChange={(e) =>
                  setForm({ ...form, pantsSize: e.target.value })
                }
              />
            </Field>
            <Field label="Sistema de calzado">
              <Select
                value={form.shoeSystem || ""}
                onChange={(e) =>
                  setForm({ ...form, shoeSystem: e.target.value })
                }
              >
                <option value="">Sin especificar</option>
                {["MX", "US", "EU", "CM"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </Select>
            </Field>
            <Field label="Calzado">
              <Input
                value={form.shoeSize}
                maxLength={25}
                onChange={(e) => setForm({ ...form, shoeSize: e.target.value })}
              />
            </Field>
            <Button type="submit">Guardar tallas</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Consulta las mismas asignaciones que el módulo de RH.
export function ExpedienteResources({ employee, companyId, type }) {
  const { dataUser } = useAuth();
  const companies = companiesFor(dataUser);
  const resolved = employee?.id_empresa || companyId;
  const company = companies.find((c) => c.id === String(resolved));
  const scope =
    company?.id || (companies.length === 1 ? companies[0].id : null);
  if (!scope)
    return (
      <Empty>
        Selecciona una unidad de negocio para consultar los recursos de esta
        persona.
      </Empty>
    );
  return (
    <ActivosProvider fixedCompany={scope} compact>
      <ExpedienteInner employee={employee} type={type} />
    </ActivosProvider>
  );
}
function ExpedienteInner({ employee, type }) {
  const enlace = useEnlace();
  const id = employee?.id_empleado ? String(employee.id_empleado) : null;
  if (!id) return <Empty>No se pudo identificar al empleado.</Empty>;
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-[13px] text-slate-500">
          Entregas e historial del empleado en esta empresa.
        </p>
        <BotonTexto Icono={Plus} href={enlace(`/entregas/nueva?empleado=${id}`, type)}>
          Nueva entrega
        </BotonTexto>
      </div>
      <EmployeeResources employeeId={id} type={type} />
    </>
  );
}
