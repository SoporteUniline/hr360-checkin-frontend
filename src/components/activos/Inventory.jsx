"use client";
// Inventario de activos y uniformes. (01/12/2026, homologación; docs/homologacion.md)
//  - Lista: EncabezadoPagina → fila de filtros → TARJETA_TABLA con BarraTabla (Exportar, 10/50/100, «1–10 de N»),
//    una línea por artículo y AccionesFila (Ver · Editar) en la columna fija.
//  - Detalle: EncabezadoFicha → FranjaDatos → SeccionFicha + Campos; los movimientos (Entrada, Enviar a revisión,
//    Baja / ajuste, Trasladar, Archivar / Reactivar) van en «⋯» y abren el mismo diálogo de siempre.
//  - Alta / edición: EncabezadoFicha + secciones planas + BarraAccionesFormulario pegada abajo.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Archive,
  ArrowLeftRight,
  MinusCircle,
  PackagePlus,
  Plus,
  PlusCircle,
  RotateCcw,
  Wrench,
} from "lucide-react";
import { BotonTexto, AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  FILA,
  CELDA_NOMBRE,
  CELDA_ACCIONES,
  FILA_FILTROS,
  SECUNDARIO,
} from "@/components/tabla/estandar/estilos";
import {
  AvisoFicha,
  Campo,
  Campos,
  EncabezadoFicha,
  FranjaDatos,
  SeccionFicha,
} from "@/components/ficha/estandar/Ficha";
import BarraAccionesFormulario from "@/components/formulario/BarraAccionesFormulario";
import { useActivos } from "./ActivosProvider";
import { ProductPhoto, PhotoField } from "./ProductPhoto";
import { assigned } from "@/lib/activos/model.mjs";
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
  money,
  downloadCsv,
  dateLabel,
  useEnlace,
  SELECT_FILTRO_ACTIVOS,
} from "./ui";
const section = (type) => (type === "asset" ? "activos" : "uniformes");
const Vacio = () => <span className={SECUNDARIO}>—</span>;
// Estado del artículo (mismas reglas de siempre) como { tono, texto } para la etiqueta y la ficha.
const TONO_ESTADO = { gray: "neutro", amber: "aviso", green: "exito", blue: "info" };
function estadoProducto(p, state) {
  const tone = !p.active
    ? "gray"
    : p.repair
    ? "amber"
    : p.stock < p.minimum
    ? "amber"
    : p.stock
    ? "green"
    : "blue";
  const texto = !p.active
    ? "Archivado"
    : p.repair
    ? "En revisión"
    : p.stock < p.minimum
    ? "Existencia baja"
    : p.stock
    ? "Disponible"
    : assigned(state, p.id)
    ? "Asignado"
    : "Sin existencias";
  return { tone, tono: TONO_ESTADO[tone], texto };
}
function ProductStatus({ p, state }) {
  const e = estadoProducto(p, state);
  return <Badge tone={e.tone}>{e.texto}</Badge>;
}
export default function Inventory({ type }) {
  const { state } = useActivos();
  const enlace = useEnlace();
  const [q, setQ] = useState(""),
    [status, setStatus] = useState("active"),
    [category, setCategory] = useState("");
  const rows = state.products.filter(
    (p) =>
      p.type === type &&
      (!category || p.categoryId === category || p.category === category) &&
      (status === "all" ||
        (status === "active" && p.active) ||
        (status === "low" && p.active && p.stock < p.minimum)) &&
      matches(q, p.name, p.code, p.serial, p.variant, p.location)
  );
  const exportar = () =>
    downloadCsv(`${section(type)}.csv`, [
      [
        "Código",
        "Artículo",
        "Variante",
        "Serie",
        "Ubicación",
        "Disponible",
        "Asignado",
        "En revisión",
      ],
      ...rows.map((p) => [
        p.code,
        p.name,
        p.variant,
        p.serial,
        p.location,
        p.stock,
        assigned(state, p.id),
        p.repair,
      ]),
    ]);
  const hayFiltros = q || status !== "active" || category;
  return (
    <>
      <Heading
        title={type === "asset" ? "Activos" : "Uniformes"}
        subtitle={
          type === "asset"
            ? "Cada equipo identificado, con su responsable e historial."
            : "Control de prendas por talla, color, ubicación y cantidad."
        }
      >
        <BotonTexto
          variante="primario"
          Icono={Plus}
          href={enlace(`/${section(type)}/nuevo`)}
        >
          {type === "asset" ? "Registrar activo" : "Registrar uniforme"}
        </BotonTexto>
      </Heading>
      <div className={`${FILA_FILTROS} mb-4`}>
        <SearchBox
          value={q}
          onChange={setQ}
          placeholder="Buscar nombre, código, serie o talla…"
        />
        <Select
          aria-label="Estado del inventario"
          className={SELECT_FILTRO_ACTIVOS}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="active">Registros activos</option>
          <option value="all">Incluir archivados</option>
          {type === "uniform" && <option value="low">Existencias bajas</option>}
        </Select>
        <Select
          aria-label="Categoría del inventario"
          className={SELECT_FILTRO_ACTIVOS}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Todas las categorías</option>
          {state.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        {hayFiltros ? (
          <button
            type="button"
            className="h-9 rounded-xl px-3 text-[13px] font-semibold text-gray-500 hover:text-gray-900"
            onClick={() => {
              setQ("");
              setStatus("active");
              setCategory("");
            }}
          >
            Limpiar
          </button>
        ) : null}
      </div>
      <ListaTabla
        exportar={exportar}
        rows={rows}
        headers={
          type === "asset"
            ? ["Artículo", "Categoría", "Código", "Serie", "Marca y modelo", "Ubicación", "Disponible", "Asignado", "Estado", "Acciones"]
            : ["Artículo", "Categoría", "Código", "Talla", "Color", "Ubicación", "Disponible", "Asignado", "Estado", "Acciones"]
        }
        render={(p) => (
          <tr key={p.id} className={FILA}>
            <td className={CELDA_NOMBRE}>
              <span className="flex items-center gap-2.5">
                <ProductPhoto product={p} className="h-8 w-8" />
                <ResourceLink
                  to={`/${section(type)}/${p.id}`}
                  className="hover:text-[#2563eb] hover:underline"
                >
                  {p.name}
                </ResourceLink>
              </span>
            </td>
            <td>{p.category || <Vacio />}</td>
            <td>{p.code}</td>
            {type === "asset" ? (
              <>
                <td>{p.serial || <span className={SECUNDARIO}>Sin serie</span>}</td>
                <td>{p.variant || <Vacio />}</td>
              </>
            ) : (
              <>
                <td>{p.size || <Vacio />}</td>
                <td>{p.color || <Vacio />}</td>
              </>
            )}
            <td>{p.location || <Vacio />}</td>
            <td>{p.stock}</td>
            <td>{assigned(state, p.id)}</td>
            <td>
              <ProductStatus p={p} state={state} />
            </td>
            <td className={CELDA_ACCIONES}>
              <AccionesFila
                acciones={[
                  { accion: "ver", href: enlace(`/${section(type)}/${p.id}`) },
                  { accion: "editar", href: enlace(`/${section(type)}/${p.id}/editar`) },
                ]}
              />
            </td>
          </tr>
        )}
      />
    </>
  );
}

export function ProductForm({ type, id }) {
  const { state, execute, href } = useActivos();
  const enlace = useEnlace();
  const existing = state.products.find((p) => p.id === id);
  const router = useRouter();
  const [form, setForm] = useState(
    existing || {
      type,
      name: "",
      code: "",
      serial: "",
      variant: "",
      category: "",
      categoryId: "",
      locationId: state.locations[0]?.id || "",
      size: "",
      color: "",
      stock: 1,
      minimum: 0,
      cost: 0,
      renewalMonths: 0,
      returnable: true,
    }
  );
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  if (id && !existing) return <Empty>Artículo no encontrado.</Empty>;
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    const r = await execute("product.save", form);
    if (r) router.push(href(`/${section(type)}/${r.id}`));
    else setSaving(false);
  }
  const titulo = id
    ? "Editar artículo"
    : type === "asset"
    ? "Registrar activo"
    : "Registrar uniforme";
  return (
    <div data-formulario-activos className="space-y-5">
      <EncabezadoFicha
        volver={{
          href: enlace(`/${section(type)}`),
          texto: type === "asset" ? "Activos" : "Uniformes",
        }}
        migas={existing ? existing.name : "Nuevo"}
        titulo={titulo}
        subtitulo="Información del catálogo de la empresa."
      />
      {!state.locations.length && (
        <AvisoFicha
          accion={{
            href: enlace("/ubicaciones"),
            texto: "Registra una ubicación de inventario",
          }}
        >
          Primero registra una ubicación de inventario.
        </AvisoFicha>
      )}
      {existing && form.version !== existing.version && (
        <div role="alert">
          <AvisoFicha
            accion={{
              texto: "Cargar versión actual",
              onClick: () => setForm(existing),
            }}
          >
            Este artículo cambió desde que abriste el formulario. Carga la
            versión actual para revisar los cambios.
          </AvisoFicha>
        </div>
      )}
      <form onSubmit={submit}>
        <Panel title="Datos del artículo">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre">
              <Input
                required
                maxLength={120}
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
              />
            </Field>
            <Field label="Código único">
              <Input
                required
                maxLength={50}
                value={form.code}
                onChange={(e) => set("code", e.target.value)}
              />
            </Field>
            <Field label="Categoría">
              {state.catalogReady ? (
                <Select
                  required
                  value={form.categoryId || ""}
                  onChange={(e) => {
                    set("categoryId", e.target.value);
                    set(
                      "category",
                      state.categories.find((c) => c.id === e.target.value)
                        ?.name || ""
                    );
                  }}
                >
                  <option value="">Selecciona una categoría…</option>
                  {state.categories
                    .filter((c) => c.active || c.id === form.categoryId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {!c.active ? " (archivada)" : ""}
                      </option>
                    ))}
                </Select>
              ) : (
                <Input
                  required
                  value={form.category}
                  maxLength={100}
                  onChange={(e) => set("category", e.target.value)}
                />
              )}
              {state.catalogReady && (
                <ResourceLink
                  to="/categorias"
                  className="text-[12.5px] font-semibold text-[#2563eb] hover:underline"
                >
                  Administrar categorías
                </ResourceLink>
              )}
            </Field>
            <Field
              label={
                id
                  ? "Ubicación de referencia (usa Trasladar para mover stock)"
                  : "Ubicación"
              }
            >
              <Select
                disabled={!!id}
                value={form.locationId}
                onChange={(e) => set("locationId", e.target.value)}
              >
                <option value="">Selecciona una ubicación…</option>
                {state.locations
                  .filter((l) => l.active)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
              </Select>
            </Field>
            {type === "asset" ? (
              <>
                <Field label="Número de serie">
                  <Input
                    value={form.serial}
                    maxLength={100}
                    onChange={(e) => set("serial", e.target.value)}
                  />
                </Field>
                <Field label="Marca, modelo y características">
                  <Input
                    maxLength={150}
                    value={form.variant}
                    onChange={(e) => set("variant", e.target.value)}
                  />
                </Field>
              </>
            ) : (
              <>
                <Field label="Talla / variante">
                  <Input
                    required
                    value={form.size}
                    maxLength={25}
                    onChange={(e) => set("size", e.target.value)}
                  />
                </Field>
                <Field label="Color">
                  <Input
                    value={form.color}
                    maxLength={40}
                    onChange={(e) => set("color", e.target.value)}
                  />
                </Field>
                {!id && (
                  <Field label="Existencia inicial">
                    <Input
                      type="number"
                      min={1}
                      step={1}
                      required
                      value={form.stock}
                      onChange={(e) => set("stock", e.target.value)}
                    />
                  </Field>
                )}
                <Field label="Existencia mínima">
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    value={form.minimum}
                    onChange={(e) => set("minimum", e.target.value)}
                  />
                </Field>
                <Field
                  label="Reposición sugerida (meses)"
                  hint="0 = sin periodicidad"
                >
                  <Input
                    type="number"
                    min={0}
                    step={1}
                    value={form.renewalMonths}
                    onChange={(e) => set("renewalMonths", e.target.value)}
                  />
                </Field>
              </>
            )}
            <Field label="Costo unitario de referencia (MXN)">
              <Input
                type="number"
                min={0}
                step="0.01"
                value={form.cost}
                onChange={(e) => set("cost", e.target.value)}
              />
            </Field>
            <PhotoField
              form={form}
              onChange={(value) => set("photo", value)}
              onBusy={setPhotoBusy}
            />
            <label className="flex items-center gap-2 text-[13px] text-slate-700">
              <input
                type="checkbox"
                checked={form.returnable}
                onChange={(e) => set("returnable", e.target.checked)}
              />
              Requiere devolución
            </label>
          </div>
        </Panel>
        <BarraAccionesFormulario
          className="mt-6 px-0 lg:px-0"
          cancelar={{ onClick: () => router.push(enlace(`/${section(type)}`)) }}
          principal={{
            texto: "Guardar artículo",
            type: "submit",
            cargando: saving,
            deshabilitado: photoBusy,
          }}
        />
      </form>
    </div>
  );
}

export function ProductDetail({ id }) {
  const { state, execute } = useActivos();
  const enlace = useEnlace();
  const p = state.products.find((p) => p.id === id);
  const [dialog, setDialog] = useState(""),
    [qty, setQty] = useState(1),
    [note, setNote] = useState(""),
    [location, setLocation] = useState(state.locations[0]?.id || ""),
    [source, setSource] = useState(p?.locationId || "");
  if (!p) return <Empty>Artículo no encontrado.</Empty>;
  const assignments = state.deliveries
    .filter((d) => d.status === "confirmed")
    .flatMap((d) =>
      d.lines
        .filter((l) => l.productId === p.id && l.qty > l.returned + l.lost)
        .map((l) => ({ d, l }))
    );
  const movements = state.movements.filter((m) => m.productId === p.id);
  const estado = estadoProducto(p, state);
  const asignado = assigned(state, p.id);
  function open(type) {
    setDialog(type);
    if (type === "traslado")
      setLocation(
        state.locations.find((l) => l.active && l.id !== source)?.id || ""
      );
    setNote("");
    setQty(1);
  }
  async function submit(e) {
    e.preventDefault();
    let result;
    if (dialog === "archive")
      result = await execute("product.archive", { id: p.id });
    else if (dialog === "maintenance")
      result = await execute("maintenance.open", {
        productId: p.id,
        qty,
        reason: note,
        locationId: source,
      });
    else
      result = await execute("stock.move", {
        id: p.id,
        operation: dialog,
        qty,
        note,
        locationId: source,
        destinationId: location,
      });
    if (result) setDialog("");
  }
  // Movimientos del artículo: los mismos botones de antes, ahora en «⋯» con las mismas condiciones.
  const menu = [
    {
      accion: "entrada",
      etiqueta: "Entrada",
      Icono: PlusCircle,
      onClick: () => open("entrada"),
      oculto: !(p.active && p.type === "uniform"),
    },
    {
      accion: "revision",
      etiqueta: "Enviar a revisión",
      Icono: Wrench,
      onClick: () => open("maintenance"),
      disabled: !p.stock,
      oculto: !p.active,
    },
    {
      accion: "ajuste",
      etiqueta: "Baja / ajuste",
      Icono: MinusCircle,
      onClick: () => open("ajuste"),
      disabled: !p.stock,
      oculto: !p.active,
    },
    {
      accion: "traslado",
      etiqueta: "Trasladar",
      Icono: ArrowLeftRight,
      onClick: () => open("traslado"),
      disabled: !p.stock,
      oculto: !p.active,
    },
    {
      accion: p.active ? "archivar" : "reactivar",
      etiqueta: p.active ? "Archivar" : "Reactivar",
      Icono: p.active ? Archive : RotateCcw,
      tono: p.active ? "azul" : "verde",
      onClick: () => open("archive"),
      disabled: !!p.stock || !!p.repair || !!asignado,
    },
  ];
  return (
    <div data-ficha-activo className="space-y-5">
      <EncabezadoFicha
        volver={{
          href: enlace(`/${section(p.type)}`),
          texto: p.type === "asset" ? "Activos" : "Uniformes",
        }}
        titulo={p.name}
        subtitulo={[p.code, p.variant].filter(Boolean).join(" · ")}
        estado={{ tono: estado.tono, texto: estado.texto }}
        acciones={
          <>
            <BotonTexto
              accion="editar"
              variante="primario"
              href={enlace(`/${section(p.type)}/${p.id}/editar`)}
            />
            <BotonTexto
              Icono={PackagePlus}
              href={enlace(`/entregas/nueva?articulo=${p.id}`)}
            >
              Entregar
            </BotonTexto>
          </>
        }
        menu={menu}
      />
      <FranjaDatos
        datos={[
          { etiqueta: "Disponible", valor: p.stock, destacado: true, dato: "disponible" },
          { etiqueta: "Asignado", valor: asignado, destacado: true, dato: "asignado" },
          { etiqueta: "En revisión", valor: p.repair, destacado: true, dato: "revision" },
          { etiqueta: "Ubicación", valor: p.location },
          { etiqueta: "Categoría", valor: p.category },
        ]}
      />
      <SeccionFicha
        primera
        titulo="Ficha del artículo"
        hrefEditar={enlace(`/${section(p.type)}/${p.id}/editar`)}
      >
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <ProductPhoto product={p} className="h-32 w-32" />
          <div className="min-w-0 flex-1">
            <Campos>
              <Campo etiqueta="Categoría" valor={p.category} />
              <Campo etiqueta="Ubicación" valor={p.location} />
              <Campo etiqueta="Serie" valor={p.serial || "No aplica"} />
              <Campo etiqueta="Disponible" valor={p.stock} />
              <Campo etiqueta="Asignado" valor={asignado} />
              <Campo etiqueta="En revisión" valor={p.repair} />
              <Campo etiqueta="Bajas registradas" valor={p.retired} />
              <Campo etiqueta="Costo de referencia" valor={money(p.cost)} />
              <Campo
                etiqueta="Devolución"
                valor={p.returnable ? "Requerida" : "No requerida"}
              />
              <Campo etiqueta="Mínimo" valor={p.minimum} />
              <Campo
                etiqueta="Reposición"
                valor={
                  p.renewalMonths
                    ? `${p.renewalMonths} meses`
                    : "Sin periodicidad"
                }
              />
            </Campos>
          </div>
        </div>
      </SeccionFicha>
      <SeccionFicha titulo="Asignaciones actuales">
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <Table headers={["Empleado", "Cantidad", "Resguardo"]}>
            {assignments.map(({ d, l }) => (
              <tr key={l.id} className={FILA}>
                <td className={CELDA_NOMBRE}>
                  <ResourceLink
                    to={`/empleados/${d.employeeId}`}
                    className="text-[#2563eb] hover:underline"
                  >
                    {d.employee.name}
                  </ResourceLink>
                </td>
                <td>{l.qty - l.returned - l.lost}</td>
                <td>
                  <ResourceLink
                    to={`/resguardos/${d.id}`}
                    className="text-[#2563eb] hover:underline"
                  >
                    {d.folio}
                  </ResourceLink>
                </td>
              </tr>
            ))}
          </Table>
          {!assignments.length && <Empty>Sin asignaciones pendientes.</Empty>}
        </div>
      </SeccionFicha>
      <SeccionFicha titulo="Existencias por ubicación">
        <div className="overflow-hidden rounded-xl border border-slate-200">
          <Table headers={["Ubicación", "Disponible", "En revisión", "Bajas"]}>
            {state.balances
              .filter((b) => b.productId === p.id)
              .map((b) => (
                <tr key={b.id} className={FILA}>
                  <td className={CELDA_NOMBRE}>
                    {state.locations.find((l) => l.id === b.locationId)?.name}
                  </td>
                  <td>{b.stock}</td>
                  <td>{b.repair}</td>
                  <td>{b.retired}</td>
                </tr>
              ))}
          </Table>
        </div>
      </SeccionFicha>
      <SeccionFicha titulo="Historial del artículo">
        <ListaTabla
          acciones={false}
          rows={movements}
          headers={["Fecha", "Movimiento", "Cantidad", "Responsable", "Nota"]}
          render={(m) => (
            <tr key={m.id} className={FILA}>
              <td>{dateLabel(m.date)}</td>
              <td>{m.type}</td>
              <td>{m.qty}</td>
              <td>{m.actor}</td>
              <td className="max-w-[360px] truncate" title={m.note || undefined}>
                {m.note || <Vacio />}
              </td>
            </tr>
          )}
        />
      </SeccionFicha>
      <Dialog open={!!dialog} onOpenChange={(v) => !v && setDialog("")}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {
                {
                  entrada: "Registrar entrada",
                  ajuste: "Baja de existencias",
                  traslado: "Trasladar existencias",
                  maintenance: "Enviar a revisión",
                  archive: p.active
                    ? "Archivar artículo"
                    : "Reactivar artículo",
                }[dialog]
              }
            </DialogTitle>
            <DialogDescription>
              {p.name} · {p.code}. Movimiento de inventario.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            {dialog !== "archive" && (
              <Field label="Ubicación de origen">
                <Select
                  required
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                >
                  <option value="">Selecciona…</option>
                  {state.locations
                    .filter((l) => l.active)
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} ·{" "}
                        {state.balances.find(
                          (b) => b.productId === p.id && b.locationId === l.id
                        )?.stock || 0}{" "}
                        disponibles
                      </option>
                    ))}
                </Select>
              </Field>
            )}
            {dialog !== "archive" && (
              <Field label="Cantidad">
                <Input
                  required
                  type="number"
                  min={1}
                  max={
                    dialog === "entrada"
                      ? undefined
                      : state.balances.find(
                          (b) => b.productId === p.id && b.locationId === source
                        )?.stock || 0
                  }
                  step={1}
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                />
              </Field>
            )}
            {dialog === "traslado" && (
              <Field label="Ubicación de destino">
                <Select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                >
                  <option value="">Selecciona…</option>
                  {state.locations
                    .filter((l) => l.active && l.id !== source)
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                </Select>
              </Field>
            )}
            {dialog !== "archive" && (
              <Field label="Motivo / referencia">
                <Textarea
                  required
                  maxLength={1000}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </Field>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialog("")}
              >
                Cancelar
              </Button>
              <Button type="submit">Confirmar movimiento</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
