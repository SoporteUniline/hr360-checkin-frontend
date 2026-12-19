"use client";

// Detalle de un bono o descuento: sus datos y quién lo tiene. Se asigna o se quita a cada persona (o a todas
// las que se ven con el buscador) y se pone su valor propio; «Se lo ganan todos» lo aplica a toda la empresa.
// (01/12/2026, homologación: docs/estandar-fichas.md) Ficha del estándar: EncabezadoFicha con «Editar», FranjaDatos en
// lugar de las tarjetas, sección «Datos» (clave SAT) y sección «Personas» con filtros en una fila y la tabla del estándar.
// (01/12/2026, homologación de formularios, parte 2; docs/estandar-editar.md) Los cambios de «Personas» se guardan con la
// barra blanca del estándar (BarraAccionesFormulario) justo después de la tabla, no con la barra oscura flotante. «Editar»
// sigue en su ventana (FormConcepto).
// (19/12/2026, revisión de módulos) Cada dato una sola vez: el tipo y cómo se aplica en el subtítulo, el estado en la
// pastilla, valor / quién lo tiene en la franja y en «Datos» solo la clave SAT y en cuántas nóminas salió. «Eliminar»
// (con confirmación) solo si nunca salió en una nómina; si ya salió, se explica que solo se puede desactivar. El renglón
// cambiado se pinta completo (también la columna fija del nombre) y el valor propio lleva «$».
import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import useSWR, { useSWRConfig } from "swr";
import { useSnackbar } from "notistack";
import { Search } from "lucide-react";
import axios from "@/lib/axios";
import { BarraAccionesFormulario } from "@/components/formulario";
import { AvisoFicha, Campo, Campos, EncabezadoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { Formato } from "@/components/tabla/estandar/Segmentado";
import { BUSCADOR, BUSCADOR_ICONO, FILA, FILA_FILTROS, SECUNDARIO } from "@/components/tabla/estandar/estilos";
import { mensajeError } from "@/components/nomina/comun";
import { Cargando, CeldaNombre, ErrorCarga, Tabla } from "@/components/nomina/ModuloNomina";
import FormConcepto, { AVISO_REVISAR, CONDICION, FORMA } from "@/components/nomina/FormConcepto";
import { textoSatConcepto } from "@/lib/nomina/formal.mjs";
import { NombreEmpleado } from "@/components/empleado/FichaEmpleado";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { AVISO_IMPORTE, IMPORTE_MAX, dinero, importeMal } from "@/lib/nomina/nomina.mjs";

const get = (url) => axios.get(url).then((r) => r.data);
const sinAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const FILTROS = [{ id: "todos", texto: "Todas" }, { id: "si", texto: "Lo tienen" }, { id: "no", texto: "No lo tienen" }];

export default function DetalleBono() {
  const { id } = useParams();
  const router = useRouter();
  const { mutate: mutateGlobal } = useSWRConfig();
  const { enqueueSnackbar } = useSnackbar();
  const { data, error, mutate } = useSWR(`/checador/nomina/conceptos/${id}`, get);
  const [cambios, setCambios] = useState({}); // id_empleado → { lo_tiene, valor }
  const [buscar, setBuscar] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [editar, setEditar] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [borrar, setBorrar] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const c = data?.concepto;
  const personas = useMemo(() => (data?.personas ?? []).map((p) => ({ ...p, ...(cambios[p.id_empleado] ?? {}) })), [data, cambios]);
  const visibles = useMemo(() => {
    const q = sinAcentos(buscar.trim());
    return personas.filter((p) => (!q || sinAcentos(`${p.nombre} ${p.puesto ?? ""}`).includes(q)) && (filtro === "todos" || (filtro === "si") === p.lo_tiene));
  }, [personas, buscar, filtro]);

  if (error) return <div className="space-y-5"><ErrorCarga error={error} texto="No se pudo cargar el bono o descuento." /></div>;
  if (!data) return <div className="space-y-5"><Cargando /></div>;

  const original = new Map(data.personas.map((p) => [p.id_empleado, p]));
  const cambiar = (idEmp, campo, valor) => setCambios((prev) => {
    const base = { lo_tiene: original.get(idEmp).lo_tiene, valor: original.get(idEmp).valor, ...(prev[idEmp] ?? {}), [campo]: valor };
    const o = original.get(idEmp);
    const igual = base.lo_tiene === o.lo_tiene && String(base.valor ?? "") === String(o.valor ?? "");
    const { [idEmp]: _x, ...resto } = prev;
    return igual ? resto : { ...prev, [idEmp]: base };
  });
  const pendientes = Object.entries(cambios).map(([idEmp, x]) => ({ id_empleado: Number(idEmp), lo_tiene: x.lo_tiene, valor: x.valor === "" ? null : x.valor }));
  const guardar = async () => {
    if (pendientes.some((x) => x.lo_tiene && importeMal(x.valor))) return enqueueSnackbar(AVISO_IMPORTE, { variant: "error" });
    setGuardando(true);
    try {
      await axios.put(`/checador/nomina/conceptos/${id}/personas`, { cambios: pendientes });
      enqueueSnackbar(`Guardado para ${pendientes.length} ${pendientes.length === 1 ? "persona" : "personas"}. Se aplica al calcular o recalcular una nómina.`, { variant: "success" });
      setCambios({});
      await mutate();
    } catch (err) {
      enqueueSnackbar(mensajeError(err, "No se pudo guardar."), { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };
  const eliminar = async () => {
    setBorrando(true);
    try {
      await axios.delete(`/checador/nomina/conceptos/${id}`);
      enqueueSnackbar(`Se eliminó «${c.nombre}».`, { variant: "success" });
      // La lista no debe mostrarlo ni un instante: se vuelve a pedir antes de regresar.
      // (19/12/2026) Se quita de la lista en caché antes de volver a pedirla: sin esto se veía un instante (verify-bonos).
      await mutateGlobal((k) => typeof k === "string" && k.startsWith("/checador/nomina/conceptos?"),
        (d) => (d?.conceptos ? { ...d, conceptos: d.conceptos.filter((x) => x.id !== c.id) } : d), { revalidate: true });
      router.push("/panel/nomina/bonos");
    } catch (err) {
      enqueueSnackbar(mensajeError(err, "No se pudo eliminar."), { variant: "error" });
      setBorrar(false);
      await mutate();
    } finally {
      setBorrando(false);
    }
  };
  const usado = Number(data.usado_en_nominas ?? 0);
  const sePuedeEliminar = data.usado_en_nominas === 0;
  const tipoTexto = c.tipo === "descuento" ? "descuento" : "bono";
  const conTodos = personas.filter((p) => p.lo_tiene).length;
  const todos = Number(c.para_todos) === 1;

  return (
    <div className="space-y-5" data-estilo="adamia" data-ficha-bono>
      <EncabezadoFicha volver={{ href: "/panel/nomina/bonos", texto: "Bonos y descuentos" }} titulo={c.nombre}
        subtitulo={`${c.tipo === "descuento" ? "Descuento" : "Bono"} · ${FORMA[c.forma]}${c.forma === "condicionado" ? ` (${CONDICION[c.condicion]})` : ""}`}
        estado={c.revisar && c.activo ? { texto: "Revisar", tono: "aviso" } : c.activo ? { texto: "Activo", tono: "exito" } : { texto: "Inactivo", tono: "neutro" }}
        acciones={<>
          {sePuedeEliminar ? <BotonTexto accion="eliminar" onClick={() => setBorrar(true)} data-eliminar-bono /> : null}
          <BotonTexto accion="editar" variante="primario" onClick={() => setEditar({ ...c, valor: Number(c.valor), activo: Boolean(c.activo), para_todos: todos, condicion: c.condicion ?? "sin_faltas", clave_sat: c.clave_sat ?? "", trato_isr: c.trato_isr ?? "gravado" })} />
        </>} />

      {/* (19/12/2026, INC-NOMINA-BONOS-001) Descuento con condición de asistencia: ya no se aplica solo. */}
      {c.revisar ? <div data-aviso-revisar><AvisoFicha>{AVISO_REVISAR}</AvisoFicha></div> : null}

      <FranjaDatos datos={[
        { etiqueta: "Valor sugerido", valor: dinero(c.valor), destacado: true },
        { etiqueta: "Lo tienen", valor: `${conTodos} de ${personas.length}`, destacado: true },
        { etiqueta: "Quién", valor: todos ? "Todos (también quien entre después)" : "Asignado (solo a quien se le asigna)" },
      ]} />

      <SeccionFicha primera titulo="Datos">
        <Campos>
          {data.sat?.disponible ? <Campo etiqueta="Clave SAT" valor={textoSatConcepto(c, data.sat)} data-clave-sat-detalle /> : null}
          {data.usado_en_nominas != null ? (
            <Campo etiqueta="Nóminas donde salió" data-usado-en-nominas
              valor={usado ? `${usado} · ya no se puede eliminar; para que deje de aplicarse, desactívalo en «Editar»` : "Ninguna · si se creó por error, lo puedes eliminar"} />
          ) : null}
        </Campos>
        {todos ? <p className="mt-3 text-[13px] text-slate-600">Se lo ganan todos. Para que alguien no lo tenga, quítale la marca.</p> : null}
      </SeccionFicha>

      <SeccionFicha titulo="Personas" aria-label="Personas">
        <div className="space-y-3">
          <p className="text-[13px] text-slate-600">Cada persona puede tener su propio valor; si lo dejas vacío se usa el sugerido ({dinero(c.valor)}).</p>
          <div className={FILA_FILTROS}>
            <label className={BUSCADOR}>
              <Search className={BUSCADOR_ICONO} aria-hidden="true" />
              <input aria-label="Buscar persona" placeholder="Buscar persona o puesto" className="h-9 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-[13px] focus:border-[#2563eb] focus:outline-none" value={buscar} onChange={(e) => setBuscar(e.target.value)} />
            </label>
            <Formato opciones={FILTROS} valor={filtro} onElegir={setFiltro} etiqueta="Filtrar" />
            <BotonTexto disabled={!visibles.length} onClick={() => visibles.forEach((p) => cambiar(p.id_empleado, "lo_tiene", true))}>Marcar las {visibles.length}</BotonTexto>
            <BotonTexto disabled={!visibles.length} onClick={() => visibles.forEach((p) => cambiar(p.id_empleado, "lo_tiene", false))}>Quitar a las {visibles.length}</BotonTexto>
          </div>

          <Tabla etiqueta="Quién lo tiene" minimo={640} columnas={[{ titulo: "Persona" }, { titulo: "Puesto" }, { titulo: "Lo tiene", clase: "w-24" }, { titulo: "Valor propio", clase: "w-44" }]}
            vacio={visibles.length ? null : "Nadie coincide con la búsqueda."}>
            {visibles.map((p) => {
              const cambiado = Boolean(cambios[p.id_empleado]);
              return (
                <tr key={p.id_empleado} className={`${FILA} ${cambiado ? "bg-amber-50 [&>td]:!bg-amber-50" : ""}`} data-cambiado={cambiado || undefined}>
                  <CeldaNombre><NombreEmpleado id={p.id_empleado}>{p.nombre}</NombreEmpleado>{p.quitado && !cambiado ? <span className={`ml-1.5 font-normal ${SECUNDARIO}`}>· se le quitó</span> : null}</CeldaNombre>
                  <td>{p.puesto || <span className={SECUNDARIO}>—</span>}</td>
                  <td>
                    <input type="checkbox" className="size-4 accent-[#2563eb]" aria-label={`${p.nombre} lo tiene`} checked={p.lo_tiene} onChange={(e) => cambiar(p.id_empleado, "lo_tiene", e.target.checked)} />
                  </td>
                  <td className="!py-1.5">
                    <span className="relative block">
                      <span aria-hidden="true" className={`pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[13px] ${p.lo_tiene ? "text-slate-500" : "text-slate-300"}`}>$</span>
                      <input type="number" min="0" max={IMPORTE_MAX} step="0.01" inputMode="decimal" aria-label={`Valor propio de ${p.nombre}`} placeholder={`${Number(c.valor).toFixed(2)} sugerido`}
                        disabled={!p.lo_tiene} className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-5 pr-2 text-right text-[13px] disabled:bg-slate-50 disabled:text-slate-400"
                        value={p.valor ?? ""} onChange={(e) => cambiar(p.id_empleado, "valor", e.target.value)} />
                    </span>
                  </td>
                </tr>
              );
            })}
          </Tabla>
        </div>
      </SeccionFicha>

      {pendientes.length ? (
        <BarraAccionesFormulario etiqueta="Guardar los cambios de personas" className="!px-0"
          aviso={<span className="font-semibold text-amber-700">{pendientes.length} {pendientes.length === 1 ? "cambio" : "cambios"} sin guardar</span>}
          cancelar={{ texto: "Descartar", clave: "descartar", onClick: () => setCambios({}), deshabilitado: guardando }}
          principal={{ texto: guardando ? "Guardando…" : "Guardar cambios", onClick: guardar, cargando: guardando }} />
      ) : null}

      <AlertDialog open={borrar} onOpenChange={(a) => { if (!a && !borrando) setBorrar(false); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar el {tipoTexto} «{c.nombre}»?</AlertDialogTitle>
            <AlertDialogDescription>
              Nunca ha salido en una nómina. Se borra del catálogo{conTodos ? ` y se le quita a ${conTodos === 1 ? "la persona que lo tiene" : `las ${conTodos} personas que lo tienen`}` : ""}. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11" disabled={borrando}>Volver</AlertDialogCancel>
            <AlertDialogAction className="min-h-11 bg-red-600 hover:bg-red-700" disabled={borrando} onClick={(e) => { e.preventDefault(); eliminar(); }}>
              {borrando ? "Eliminando…" : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {editar ? <FormConcepto inicial={editar} idEmpresa={c.id_empresa} paraTodosDisponible={data.para_todos_disponible !== false} sat={data.sat ?? null} onCerrar={() => setEditar(null)} onGuardado={async () => { setEditar(null); await mutate(); }} /> : null}
    </div>
  );
}
