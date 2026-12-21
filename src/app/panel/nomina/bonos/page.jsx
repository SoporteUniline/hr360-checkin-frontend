"use client";

// Nómina → Bonos y descuentos: catálogo y a quién se le aplica cada uno. Clic en el renglón → su detalle.
// (01/12/2026, homologación: docs/estandar-listas.md) Las 4 tarjetas de números pasaron a una ResumenFranja (Bonos /
// Descuentos / Inactivos filtran; «Para todos» y «Condicionados» van en la leyenda), los sugeridos a una fila sin
// tarjeta y la tabla es la del estándar con la BarraTabla arriba y «Ver» en la columna de acciones.
// (19/12/2026, revisión de módulos) Buscador por nombre (sin importar acentos) en la fila de filtros, como las otras listas.
// (19/12/2026, INC-NOMINA-BONOS-001) Descuentos con condición de asistencia (configuración anterior): ya no se aplican
// solos; aviso arriba y «Revisar» en su estado hasta que RH les cambie la forma o los desactive.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Plus } from "lucide-react";
import axios from "@/lib/axios";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { FILA_FILTROS } from "@/components/tabla/estandar/estilos";
import { Buscador, FilaFiltros } from "@/components/tabla/estandar/Filtros";
import { Chip, SelectorEmpresa, useEmpresaNomina } from "@/components/nomina/comun";
import { ModuloNomina, Tabla, FilaEnlace, CeldaEnlace, CeldaAcciones, Cargando, ErrorCarga, Vacio, usePaginacion } from "@/components/nomina/ModuloNomina";
import FormConcepto, { CONDICION, FORMA, VACIO } from "@/components/nomina/FormConcepto";
import { dinero } from "@/lib/nomina/nomina.mjs";
import { textoSatConcepto } from "@/lib/nomina/formal.mjs";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";

const get = (url) => axios.get(url).then((r) => r.data);
const sinAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const FILTRA = { bono: (c) => c.activo && c.tipo !== "descuento", descuento: (c) => c.activo && c.tipo === "descuento", inactivo: (c) => !c.activo };
const SUGERIDOS = [
  { nombre: "Bono de puntualidad", tipo: "percepcion", forma: "condicionado", condicion: "sin_retardos" },
  { nombre: "Bono de asistencia", tipo: "percepcion", forma: "condicionado", condicion: "sin_faltas" },
  { nombre: "Bono de productividad", tipo: "percepcion", forma: "manual" },
  { nombre: "Despensa", tipo: "percepcion", forma: "fijo" },
];

export default function BonosNomina() {
  const router = useRouter();
  const empresa = useEmpresaNomina();
  const { data, error, isLoading, mutate } = useSWR(empresa.idEmpresa ? `/checador/nomina/conceptos?empresa=${empresa.idEmpresa}` : null, get);
  const [form, setForm] = useState(null);
  const conceptos = useMemo(() => data?.conceptos ?? [], [data]);
  // Filtro desde la franja: bonos activos, descuentos activos o inactivos.
  const [filtro, setFiltro] = useState("");
  const [buscar, setBuscar] = useState("");
  const lista = useMemo(() => {
    const q = sinAcentos(buscar.trim());
    return conceptos.filter((c) => (!filtro || FILTRA[filtro](c)) && (!q || sinAcentos(c.nombre).includes(q)));
  }, [conceptos, filtro, buscar]);
  const pag = usePaginacion(lista);
  const faltantes = SUGERIDOS.filter((s) => !conceptos.some((c) => c.nombre.toLowerCase() === s.nombre.toLowerCase()));
  const porRevisar = conceptos.filter((c) => c.revisar && c.activo);
  const quien = (c) => (Number(c.para_todos) ? "Todos" : Number(c.asignados) ? `${c.asignados} ${Number(c.asignados) === 1 ? "persona" : "personas"}` : "Nadie aún");

  return (
    <ModuloNomina acciones={<><SelectorEmpresa {...empresa} /><BotonTexto variante="primario" Icono={Plus} onClick={() => setForm({ ...VACIO })} disabled={!empresa.idEmpresa}>Nuevo bono o descuento</BotonTexto></>}>
      {error ? <ErrorCarga error={error} texto="No se pudo cargar el catálogo." /> : isLoading || !empresa.idEmpresa ? <Cargando /> : (
        <>
          <ResumenFranja cifra={conceptos.length} etiqueta={<>Bonos y<br />descuentos</>}
            segmentos={[
              ...[["bono", "Bonos activos", "#16a34a"], ["descuento", "Descuentos activos", "#ef4444"], ["inactivo", "Inactivos", "#94a3b8"]].map(([id, label, color]) => ({
                id, label, color, n: conceptos.filter(FILTRA[id]).length, activo: filtro === id, onClick: () => setFiltro(filtro === id ? "" : id),
              })),
              { id: "todos", label: "Para todos", color: "#2563eb", enBarra: false, n: conceptos.filter((c) => c.activo && Number(c.para_todos)).length },
              { id: "condicionado", label: "Condicionados a asistencia", color: "#f59e0b", enBarra: false, n: conceptos.filter((c) => c.activo && c.forma === "condicionado" && c.tipo !== "descuento").length },
            ]}>
            <button type="button" onClick={() => setFiltro("")} aria-pressed={!filtro} data-franja-todos
              className={`inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors ${!filtro ? "text-brand shadow-[0_1.5px_0_0_#2563eb]" : "text-gray-600 hover:text-gray-900"}`}>
              Todos <b className="font-bold tabular-nums text-gray-900">{conceptos.length}</b>
            </button>
          </ResumenFranja>
          {porRevisar.length ? (
            <div data-aviso-revisar>
              <AvisoFicha>
                <b>{porRevisar.length === 1 ? "1 descuento por revisar:" : `${porRevisar.length} descuentos por revisar:`}</b> {porRevisar.map((c) => `«${c.nombre}»`).join(", ")} {porRevisar.length === 1 ? "depende" : "dependen"} de la asistencia y ya no se {porRevisar.length === 1 ? "aplica" : "aplican"} en las nóminas: las condiciones de asistencia son solo para bonos. Ábrelo y elige «Fijo cada periodo» o «A mano en cada nómina», o desactívalo.
              </AvisoFicha>
            </div>
          ) : null}
          {faltantes.length ? (
            <div className={FILA_FILTROS} data-sugeridos>
              <span className="text-[13px] font-semibold text-slate-600">Sugeridos:</span>
              {faltantes.map((s) => <BotonTexto key={s.nombre} Icono={Plus} onClick={() => setForm({ ...VACIO, ...s })}>{s.nombre}</BotonTexto>)}
            </div>
          ) : null}
          {conceptos.length === 0 ? (
            <Vacio titulo="Aún no hay bonos ni descuentos." texto="Crea los de tu empresa (puntualidad, asistencia, despensa…) y asígnalos a quien corresponda o a todos." />
          ) : (
            <>
            <FilaFiltros etiqueta="Buscar bonos y descuentos">
              <Buscador valor={buscar} alCambiar={setBuscar} placeholder="Buscar por nombre" etiqueta="Buscar bono o descuento" data-buscar-bonos />
            </FilaFiltros>
            <Tabla etiqueta="Bonos y descuentos" acciones minimo={data?.sat?.disponible ? 980 : 800} vacio={lista.length ? null : "No hay bonos ni descuentos con este filtro o búsqueda."}
              barra={<BarraTabla page={pag.page} limit={pag.limit} total={pag.total} onPageChange={pag.onPageChange} onLimitChange={pag.onLimitChange} />}
              columnas={[{ titulo: "Concepto" }, { titulo: "Tipo" }, { titulo: "Cómo se aplica" }, { titulo: "Valor" }, ...(data?.sat?.disponible ? [{ titulo: "Clave SAT" }] : []), { titulo: "Quién lo tiene" }, { titulo: "Estado" }]}>
              {pag.visibles.map((c) => {
                const href = `/panel/nomina/bonos/${c.id}`;
                return (
                  <FilaEnlace key={c.id} href={href} etiqueta={c.nombre}>
                    <CeldaEnlace href={href}>{c.nombre}</CeldaEnlace>
                    <td>{c.tipo === "descuento" ? <Chip tono="rojo">Descuento</Chip> : <Chip tono="verde">Bono</Chip>}</td>
                    <td>{FORMA[c.forma]}{c.forma === "condicionado" ? ` (${CONDICION[c.condicion]})` : ""}</td>
                    <td>{dinero(c.valor)}</td>
                    {data?.sat?.disponible ? <td data-clave-sat={c.id}>{textoSatConcepto(c, data.sat)}</td> : null}
                    <td>{Number(c.para_todos) ? <Chip tono="azul">Todos</Chip> : quien(c)}</td>
                    <td>{c.revisar && c.activo ? <span data-revisar={c.id}><Chip tono="ambar">Revisar</Chip></span> : c.activo ? <Chip tono="verde">Activo</Chip> : <Chip>Inactivo</Chip>}</td>
                    <CeldaAcciones acciones={[{ accion: "ver", etiqueta: "Ver bono o descuento", href }]} />
                  </FilaEnlace>
                );
              })}
            </Tabla>
            </>
          )}
        </>
      )}
      {form ? (
        <FormConcepto inicial={form} idEmpresa={empresa.idEmpresa} paraTodosDisponible={data?.para_todos_disponible !== false} sat={data?.sat ?? null}
          onCerrar={() => setForm(null)} onGuardado={async (id) => { setForm(null); await mutate(); router.push(`/panel/nomina/bonos/${id}`); }} />
      ) : null}
    </ModuloNomina>
  );
}
