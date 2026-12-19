"use client";

// Nómina → Préstamos (R2). RH o el dueño aprueba lo que piden los empleados (D-9), registra préstamos y abonos en
// efectivo. El descuento sale solo en cada nómina cuando la persona ya firmó su acuerdo. Clic en el renglón → su detalle.
// (27/11/2026) «Registrar préstamo» abre su página (/panel/nomina/prestamos/nuevo), ya no una ventana.
// (01/12/2026, homologación: docs/estandar-listas.md) Las tarjetas de números y las píldoras de filtro pasaron a una
// ResumenFranja (Por aprobar / Por firmar / Vigentes / Pagados filtran; «Todos» y «Por cobrar» en la leyenda). La tabla
// es la del estándar: una línea por préstamo (folio y motivo en columnas propias), BarraTabla arriba y «Ver» a la derecha.
// (19/12/2026, revisión de módulos) Buscador por persona, folio o motivo; Rechazados y Cancelados en la franja; lo que no
// se entregó (por aprobar, rechazado) no muestra saldo ni avance como deuda.
import { useMemo, useState } from "react";
import useSWR from "swr";
import { Plus } from "lucide-react";
import axios from "@/lib/axios";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { SECUNDARIO } from "@/components/tabla/estandar/estilos";
import { Buscador, FilaFiltros } from "@/components/tabla/estandar/Filtros";
import { Chip, SelectorEmpresa, useEmpresaNomina } from "@/components/nomina/comun";
import { ModuloNomina, Tabla, FilaEnlace, CeldaNombre, CeldaAcciones, Cargando, ErrorCarga, Vacio, usePaginacion } from "@/components/nomina/ModuloNomina";
import { NombreEmpleado } from "@/components/empleado/FichaEmpleado";
import { PRESTAMO, avancePrestamo, dinero } from "@/lib/nomina/nomina.mjs";

const get = (url) => axios.get(url).then((r) => r.data);
const FILTROS = [["solicitado", "Por aprobar", "#f59e0b"], ["por_firmar", "Por firmar", "#0ea5e9"], ["vigente", "Vigentes", "#16a34a"], ["liquidado", "Pagados", "#94a3b8"], ["rechazado", "Rechazados", "#ef4444"], ["cancelado", "Cancelados", "#64748b"]];
// Solo estos tienen dinero entregado (o por entregar al firmar): los demás no se muestran como deuda.
const CON_SALDO = new Set(["por_firmar", "vigente", "liquidado", "cancelado"]);
const sinAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function PrestamosPage() {
  const empresa = useEmpresaNomina();
  const [filtro, setFiltro] = useState("");
  const [buscar, setBuscar] = useState("");
  const { data, error, isLoading } = useSWR(empresa.idEmpresa ? `/checador/nomina/prestamos?empresa=${empresa.idEmpresa}` : null, get);
  const todos = useMemo(() => data?.prestamos ?? [], [data]);
  const lista = useMemo(() => {
    const q = sinAcentos(buscar.trim());
    return todos.filter((p) => (!filtro || p.estado === filtro) && (!q || sinAcentos(`${p.empleado} P-${p.id} ${p.motivo ?? ""}`).includes(q)));
  }, [todos, filtro, buscar]);
  const pag = usePaginacion(lista);
  const cuenta = (e) => todos.filter((p) => p.estado === e).length;
  const porCobrar = todos.filter((p) => ["vigente", "por_firmar"].includes(p.estado)).reduce((t, p) => t + Number(p.saldo), 0);

  return (
    <ModuloNomina acciones={<><SelectorEmpresa {...empresa} /><BotonTexto variante="primario" Icono={Plus} href={empresa.idEmpresa ? `/panel/nomina/prestamos/nuevo?empresa=${empresa.idEmpresa}` : undefined} disabled={!empresa.idEmpresa}>Registrar préstamo</BotonTexto></>}>
      {error ? <ErrorCarga error={error} texto="No se pudieron cargar los préstamos." /> : isLoading || !empresa.idEmpresa ? <Cargando /> : (
        <>
          <ResumenFranja cifra={todos.length} etiqueta={<>Préstamos<br />registrados</>} titulo="«Por aprobar»: pedidos desde Mi espacio. «Por firmar»: aún no se descuentan."
            segmentos={FILTROS.map(([id, label, color]) => ({ id, label, color, n: cuenta(id), activo: filtro === id, onClick: () => setFiltro(filtro === id ? "" : id) }))}>
            <button type="button" onClick={() => setFiltro("")} aria-pressed={!filtro} data-franja-todos
              className={`inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors ${!filtro ? "text-brand shadow-[0_1.5px_0_0_#2563eb]" : "text-gray-600 hover:text-gray-900"}`}>
              Todos <b className="font-bold tabular-nums text-gray-900">{todos.length}</b>
            </button>
            <span className="inline-flex items-center gap-1.5 px-1 text-xs font-semibold text-gray-600" data-por-cobrar>
              Por cobrar <b className="font-bold tabular-nums text-[#2563eb]">{dinero(porCobrar)}</b>
            </span>
          </ResumenFranja>
          {todos.length === 0 ? (
            <Vacio titulo="Aún no hay préstamos." texto="Las personas pueden pedirlos desde Mi espacio, o regístralos tú." />
          ) : (
            <>
            <FilaFiltros etiqueta="Buscar préstamos">
              <Buscador valor={buscar} alCambiar={setBuscar} placeholder="Buscar por persona, folio o motivo" etiqueta="Buscar préstamo" data-buscar-prestamos />
            </FilaFiltros>
            <Tabla etiqueta="Préstamos" acciones minimo={1000} vacio={lista.length ? null : buscar.trim() ? "Ningún préstamo coincide con la búsqueda." : "No hay préstamos en este estado."}
              barra={<BarraTabla page={pag.page} limit={pag.limit} total={pag.total} onPageChange={pag.onPageChange} onLimitChange={pag.onLimitChange} />}
              columnas={[{ titulo: "Persona" }, { titulo: "Folio" }, { titulo: "Motivo" }, { titulo: "Prestado" }, { titulo: "Abono por nómina" }, { titulo: "Saldo" }, { titulo: "Avance" }, { titulo: "Estado" }]}>
              {pag.visibles.map((p) => {
                const e = PRESTAMO[p.estado] ?? PRESTAMO.solicitado;
                const av = avancePrestamo(p);
                const conSaldo = CON_SALDO.has(p.estado);
                const href = `/panel/nomina/prestamos/${p.id}`;
                return (
                  <FilaEnlace key={p.id} href={href} etiqueta={`Préstamo de ${p.empleado}`} data-prestamo={p.id}>
                    <CeldaNombre><NombreEmpleado id={p.id_empleado}>{p.empleado}</NombreEmpleado></CeldaNombre>
                    <td>P-{p.id}</td>
                    <td className="max-w-[220px] truncate" title={p.motivo || undefined}>{p.motivo || <span className={SECUNDARIO}>—</span>}</td>
                    <td>{dinero(p.monto)}</td>
                    <td>{dinero(p.abono)}</td>
                    <td className="font-semibold text-slate-800" data-saldo>{conSaldo ? dinero(p.saldo) : <span className={SECUNDARIO}>—</span>}</td>
                    <td>
                      {conSaldo ? (
                        <span className="flex items-center gap-2">
                          <span className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100"><span className="block h-full bg-[#2563eb]" style={{ width: `${av.porcentaje}%` }} /></span>
                          <span className={SECUNDARIO}>{av.porcentaje} %</span>
                        </span>
                      ) : <span className={SECUNDARIO}>—</span>}
                    </td>
                    <td><Chip tono={e.tono}>{e.texto}</Chip></td>
                    <CeldaAcciones acciones={[{ accion: "ver", etiqueta: "Ver préstamo", href }]} />
                  </FilaEnlace>
                );
              })}
            </Tabla>
            </>
          )}
        </>
      )}
    </ModuloNomina>
  );
}
