"use client";

// Nómina sin timbrado R1: lista de periodos y alta de una nómina nueva. Backend: /checador/nomina
// (hr360-checkin-backend/docs/nomina-r1.md). RH calcula y envía; el dueño autoriza.
// (01/12/2026, homologación: docs/estandar-listas.md) Las 4 tarjetas de números pasaron a una ResumenFranja (sus
// segmentos filtran por estado; «Última autorizada» va en la leyenda) y la tabla es la del estándar con la BarraTabla
// arriba y «Ver» en la columna de acciones.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { Plus } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { Chip, SelectorEmpresa, mensajeError, useEmpresaNomina } from "@/components/nomina/comun";
import { ModuloNomina, Tabla, FilaEnlace, CeldaEnlace, CeldaAcciones, Cargando, ErrorCarga, Vacio, usePaginacion } from "@/components/nomina/ModuloNomina";
import { ESTADOS, PERIODICIDADES, dinero, fechaCorta, periodoSugerido } from "@/lib/nomina/nomina.mjs";
import AvisoSueldosPorRevisar from "@/components/nomina/AvisoSueldosPorRevisar";

const get = (url) => axios.get(url).then((r) => r.data);
const COLOR = { por_autorizar: "#f59e0b", borrador: "#94a3b8", autorizado: "#16a34a", cancelado: "#ef4444" };
const SEGMENTOS = [["por_autorizar", "Por autorizar"], ["borrador", "En borrador"], ["autorizado", "Autorizadas"], ["cancelado", "Canceladas"]];
const hoy = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());

export default function NominaPage() {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const empresa = useEmpresaNomina();
  const { data, error, isLoading } = useSWR(empresa.idEmpresa ? `/checador/nomina/periodos?empresa=${empresa.idEmpresa}` : null, get);
  const [nuevo, setNuevo] = useState(null);
  const [creando, setCreando] = useState(false);
  // (27/11/2026) Personas con el sueldo de la ficha distinto al de su contrato vigente: la nómina no se crea.
  const [porRevisar, setPorRevisar] = useState([]);
  const periodos = useMemo(() => data?.periodos ?? [], [data]);
  // Filtro por estado desde la franja (en el navegador; la lista ya viene completa).
  const [estado, setEstado] = useState("");
  const lista = useMemo(() => (estado ? periodos.filter((p) => p.estado === estado) : periodos), [periodos, estado]);
  const pag = usePaginacion(lista);

  const abrirNuevo = () => { setPorRevisar([]); setNuevo({ periodicidad: "Semanal", ...periodoSugerido("Semanal", hoy()) }); };
  const crear = async (e) => {
    e.preventDefault();
    setCreando(true);
    try {
      const r = await axios.post("/checador/nomina/periodos", { id_empresa: empresa.idEmpresa, periodicidad: nuevo.periodicidad, fecha_inicio: nuevo.inicio, fecha_fin: nuevo.fin });
      // (04/12/2026) Si alguien de la empresa no entró, se avisa: el detalle dice quién y por qué.
      const fuera = r.data.fuera_del_periodo?.length ?? 0;
      if (fuera) enqueueSnackbar(`Nómina creada. ${fuera === 1 ? "No entró 1 persona" : `No entraron ${fuera} personas`}: revisa quién y por qué en el aviso.`, { variant: "warning" });
      router.push(`/panel/nomina/${r.data.id}`);
    } catch (err) {
      if (err?.response?.data?.codigo === "SUELDOS_POR_REVISAR") setPorRevisar(err.response.data.personas ?? []);
      else enqueueSnackbar(mensajeError(err, "No se pudo crear la nómina."), { variant: "error" });
      setCreando(false);
    }
  };

  return (
    <ModuloNomina acciones={<><SelectorEmpresa {...empresa} /><BotonTexto variante="primario" Icono={Plus} onClick={abrirNuevo} disabled={!empresa.idEmpresa}>Nueva nómina</BotonTexto></>}>
      {error ? (
        <ErrorCarga error={error} texto="No se pudieron cargar las nóminas." />
      ) : isLoading || !empresa.idEmpresa ? (
        <Cargando />
      ) : periodos.length === 0 ? (
        <Vacio titulo="Aún no hay nóminas." texto="Crea la primera: ADAMIA calcula días, horas extra, bonos y descuentos con la asistencia y tú revisas antes de autorizar.">
          <BotonTexto variante="primario" Icono={Plus} onClick={abrirNuevo}>Nueva nómina</BotonTexto>
        </Vacio>
      ) : (
        <>
          <ResumenFranja cifra={periodos.length} etiqueta={<>Nóminas<br />registradas</>}
            segmentos={SEGMENTOS.map(([id, label]) => ({ id, label, n: periodos.filter((p) => p.estado === id).length, color: COLOR[id], activo: estado === id, onClick: () => setEstado(estado === id ? "" : id) }))}>
            <button type="button" onClick={() => setEstado("")} aria-pressed={!estado} data-franja-todos
              className={`inline-flex items-center gap-1.5 rounded-md px-1 text-xs font-semibold transition-colors ${!estado ? "text-brand shadow-[0_1.5px_0_0_#2563eb]" : "text-gray-600 hover:text-gray-900"}`}>
              Todas <b className="font-bold tabular-nums text-gray-900">{periodos.length}</b>
            </button>
            <span className="inline-flex items-center gap-1.5 px-1 text-xs font-semibold text-gray-600" data-ultima-autorizada>
              Última autorizada <b className="font-bold tabular-nums text-[#2563eb]">{(() => { const u = periodos.find((p) => p.estado === "autorizado"); return u ? dinero(u.total_neto) : "—"; })()}</b>
            </span>
          </ResumenFranja>
          <Tabla etiqueta="Nóminas" acciones minimo={900} vacio={lista.length ? null : "No hay nóminas en este estado."}
            barra={<BarraTabla page={pag.page} limit={pag.limit} total={pag.total} onPageChange={pag.onPageChange} onLimitChange={pag.onLimitChange} />}
            columnas={[{ titulo: "Periodo" }, { titulo: "Pago" }, { titulo: "Estado" }, { titulo: "Personas" }, { titulo: "Neto" }, { titulo: "Transferencias" }, { titulo: "Efectivo" }]}>
            {pag.visibles.map((p) => {
              const e = ESTADOS[p.estado] ?? ESTADOS.borrador;
              const href = `/panel/nomina/${p.id}`;
              const periodo = `${fechaCorta(p.fecha_inicio)} – ${fechaCorta(p.fecha_fin)}`;
              return (
                <FilaEnlace key={p.id} href={href} etiqueta={`Nómina ${periodo}`} data-periodo={p.id}>
                  <CeldaEnlace href={href}>{periodo}</CeldaEnlace>
                  <td>{p.periodicidad}</td>
                  <td><Chip tono={e.tono}>{e.texto}</Chip></td>
                  <td>{p.empleados}</td>
                  <td className="font-semibold text-slate-800">{dinero(p.total_neto)}</td>
                  <td>{dinero(p.total_transferencia)}</td>
                  <td>{dinero(p.total_efectivo)}</td>
                  <CeldaAcciones acciones={[{ accion: "ver", etiqueta: "Ver nómina", href }]} />
                </FilaEnlace>
              );
            })}
          </Tabla>
        </>
      )}

      <Dialog open={Boolean(nuevo)} onOpenChange={(v) => !v && setNuevo(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Nueva nómina</DialogTitle></DialogHeader>
          {nuevo ? (
            <form onSubmit={crear} className="grid gap-4">
              <label className="grid gap-1.5 text-sm font-medium">
                Periodicidad
                <select className="h-10 rounded-lg border border-gray-300 px-2" value={nuevo.periodicidad} onChange={(e) => { setPorRevisar([]); setNuevo({ periodicidad: e.target.value, ...periodoSugerido(e.target.value, hoy()) }); }}>
                  {PERIODICIDADES.map((p) => <option key={p}>{p}</option>)}
                </select>
                <span className="text-xs font-normal text-gray-500">Entran las personas con este periodo de pago en su ficha.</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1.5 text-sm font-medium">Del<input type="date" required className="h-10 rounded-lg border border-gray-300 px-2" value={nuevo.inicio} onChange={(e) => setNuevo({ ...nuevo, inicio: e.target.value })} /></label>
                <label className="grid gap-1.5 text-sm font-medium">Al<input type="date" required className="h-10 rounded-lg border border-gray-300 px-2" value={nuevo.fin} min={nuevo.inicio} onChange={(e) => setNuevo({ ...nuevo, fin: e.target.value })} /></label>
              </div>
              <AvisoSueldosPorRevisar personas={porRevisar} accion="crear" />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setNuevo(null)}>Cancelar</Button>
                <Button type="submit" disabled={creando}>{creando ? "Calculando…" : "Crear y calcular"}</Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </ModuloNomina>
  );
}
