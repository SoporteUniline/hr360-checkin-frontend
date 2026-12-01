"use client";

// Cumplimiento del expediente de la empresa (28/11/2026): porcentaje general, quién está más incompleto, filtros y
// descarga en Excel o CSV (queda en la bitácora). Cada persona abre su expediente por etapas.
// Backend: /checador/expediente/empresa/:id/cumplimiento (hr360-checkin-backend/docs/expediente-ley.md).
// (01/12/2026) Rediseño al estándar de listas (docs/estandar-listas.md, referencia visual: Asistencias): encabezado con
// las descargas, franja de indicadores, una fila de filtros sin etiquetas y tabla de una línea por persona con la
// paginación arriba (en el navegador, sobre la lista cargada). (01/12/2026, estándar de acciones) La última columna,
// fija a la derecha, lleva AccionesFila: «Ver expediente» y «Descargar ZIP» (el mismo ZIP del expediente de la persona).
import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { FileSpreadsheet, FileText, RotateCcw, Search } from "lucide-react";
import { expedienteApi } from "@/lib/expedienteApi";
import { consultaTablero, fechaMx, leerErrorBlob, mensajeError, nombreDescarga, tonoPorcentaje } from "@/lib/expediente/presentacion.mjs";
import { useEmpresaNomina } from "@/components/nomina/comun";
import { EncabezadoPagina } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, FILA_FILTROS,
  SECUNDARIO, SELECT_FILTRO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";

const FILTROS_INICIALES = { estado: "activos", departamento: "", sucursal: "", q: "", incompletos: false };
const TODOS = "__todos";
const COLOR_BARRA = { verde: "bg-green-500", ambar: "bg-amber-500", rojo: "bg-red-500" };
const COLOR_TEXTO = { verde: "text-green-700", ambar: "text-amber-700", rojo: "text-red-700" };

// Aviso compacto (errores y avisos de categoría del backend).
function AvisoTablero({ titulo, children }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">
      {titulo ? <b className="font-semibold">{titulo}: </b> : null}{children}
    </div>
  );
}

// «Falta: CURP, NSS» y «Vencido: …» en una sola línea (la celda se recorta; el título lo muestra completo).
function queFalta(p) {
  const partes = [];
  if (p.faltan_nombres?.length) partes.push(`Falta: ${p.faltan_nombres.join(", ")}`);
  if (p.vencidos_nombres?.length) partes.push(`Vencido: ${p.vencidos_nombres.join(", ")}`);
  return partes;
}

function FilaPersona({ p, idEmpresa, onZip, zipOcupado, zipDeshabilitado }) {
  const tono = tonoPorcentaje(p.porcentaje);
  const href = `/panel/expediente/${p.id_empleado}?empresa=${idEmpresa}`;
  const falta = queFalta(p);
  return (
    <tr className={FILA} data-persona={p.id_empleado}>
      <td className={CELDA_NOMBRE}>
        <Link href={href} className="text-slate-800 underline-offset-4 hover:text-[#1d4ed8] hover:underline">{p.nombre}</Link>
        {p.activo ? null : <span className={`ml-2 ${etiqueta("neutro")}`}>Baja {fechaMx(p.fecha_baja) || "sin fecha"}</span>}
      </td>
      <td>{p.puesto || <span className={VACIO}>—</span>}</td>
      <td>{p.departamento || <span className={VACIO}>—</span>}</td>
      <td>{p.sucursal || <span className={VACIO}>—</span>}</td>
      <td>
        <div className="flex items-center gap-2" title={`${p.porcentaje} % de lo que exige la ley`}>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            <div className={`h-full rounded-full ${COLOR_BARRA[tono]}`} style={{ width: `${Math.max(0, Math.min(100, Number(p.porcentaje) || 0))}%` }} />
          </div>
          <span className={`font-semibold ${COLOR_TEXTO[tono]}`}>{p.porcentaje} %</span>
        </div>
      </td>
      <td>{p.total ? `${p.cumplidos} de ${p.total}` : <span className={SECUNDARIO}>Nada aplica</span>}</td>
      <td className={p.faltan > 0 ? "font-semibold text-amber-700" : SECUNDARIO}>{p.faltan}</td>
      <td className={p.vencidos > 0 ? "font-semibold text-red-700" : SECUNDARIO}>{p.vencidos}</td>
      <td className="max-w-[280px] truncate" title={falta.join("\n") || undefined} data-que-falta>
        {falta.length ? falta.join(" · ") : <span className={VACIO}>—</span>}
      </td>
      <td className={CELDA_ACCIONES}>
        <AccionesFila acciones={[
          { accion: "ver", href, etiqueta: `Ver expediente de ${p.nombre}` },
          { accion: "descargar", etiqueta: zipOcupado ? "Preparando el ZIP…" : `Descargar ZIP de ${p.nombre}`, disabled: zipDeshabilitado, onClick: () => onZip(p) },
        ]} />
      </td>
    </tr>
  );
}

export default function TableroCumplimiento() {
  const { enqueueSnackbar } = useSnackbar();
  const { empresas, idEmpresa, setIdEmpresa } = useEmpresaNomina();
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [descargando, setDescargando] = useState(null);
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const consulta = consultaTablero(filtros);
  const { data, error } = useSWR(idEmpresa ? `/checador/expediente/empresa/${idEmpresa}/cumplimiento${consulta}` : null, () => expedienteApi.cumplimiento(idEmpresa, consulta), { keepPreviousData: true });
  const poner = (k, v) => { setFiltros((f) => ({ ...f, [k]: v })); setPagina(1); };
  const hayFiltros = Object.keys(FILTROS_INICIALES).some((k) => filtros[k] !== FILTROS_INICIALES[k]);

  const descargar = async (formato) => {
    setDescargando(formato);
    try {
      const r = await expedienteApi.exportarCumplimiento(idEmpresa, consulta, formato);
      const enlace = URL.createObjectURL(r.data);
      const a = document.createElement("a");
      a.href = enlace;
      a.download = nombreDescarga(r.headers?.["content-disposition"], `Cumplimiento-expediente.${formato}`);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(enlace), 60000);
      enqueueSnackbar(formato === "xlsx" ? "Excel descargado." : "CSV descargado.", { variant: "success" });
    } catch (err) {
      await leerErrorBlob(err);
      enqueueSnackbar(mensajeError(err, "No se pudo descargar."), { variant: "error" });
    } finally {
      setDescargando(null);
    }
  };

  // El mismo ZIP del expediente de la persona (exportar modo «expediente»); queda en la bitácora del backend.
  const descargarZip = async (p) => {
    setDescargando(`zip-${p.id_empleado}`);
    try {
      const r = await expedienteApi.exportar(p.id_empleado, idEmpresa, "expediente");
      const enlace = URL.createObjectURL(r.data);
      const a = document.createElement("a");
      a.href = enlace;
      a.download = nombreDescarga(r.headers?.["content-disposition"], "Expediente.zip");
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(enlace), 60000);
      enqueueSnackbar(`Expediente de ${p.nombre} descargado.`, { variant: "success" });
    } catch (err) {
      await leerErrorBlob(err);
      enqueueSnackbar(mensajeError(err, "No se pudo exportar el expediente."), { variant: "error" });
    } finally {
      setDescargando(null);
    }
  };

  const r = data?.resumen;
  // El orden viene del servidor (de la más incompleta a la más completa) y se respeta; aquí solo se pagina la lista cargada.
  const personas = useMemo(() => data?.personas ?? [], [data]);
  const totalPaginas = Math.max(1, Math.ceil(personas.length / porPagina));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = personas.slice((paginaActual - 1) * porPagina, paginaActual * porPagina);
  const sinMigracion = Boolean(data) && !data.migracion;
  const ayudaDescarga = sinMigracion ? "La descarga estará lista cuando soporte de ADAMIA termine de preparar la base de datos." : undefined;

  const segmentos = r ? [
    { id: "completas", label: "Completas", n: r.completos, color: "#22c55e" },
    { id: "faltantes", label: "Con faltantes", n: r.con_faltantes, color: "#f59e0b", activo: filtros.incompletos, onClick: () => poner("incompletos", !filtros.incompletos) },
    // Los vencidos ya cuentan dentro de «Con faltantes»: solo van en la leyenda y no filtran (el servidor no tiene ese filtro).
    { id: "vencidos", label: "Vencidos", n: r.vencidos, color: "#ef4444", enBarra: false,
      extra: r.por_vencer ? <span className="font-medium text-slate-400">· {r.por_vencer} por vencer</span> : null },
  ] : [];

  return (
    <div data-pagina="expediente-tablero" className="space-y-5">
      <EncabezadoPagina titulo="Expediente y cumplimiento" descripcion="Qué documentos exige la ley a cada persona, cuáles tiene y cuáles faltan."
        acciones={(
          <>
            {empresas.length > 1 ? (
              <Select value={idEmpresa ? String(idEmpresa) : undefined} onValueChange={(v) => { setIdEmpresa(Number(v)); setPagina(1); }}>
                <SelectTrigger className={SELECT_FILTRO} aria-label="Empresa"><SelectValue placeholder="Empresa" /></SelectTrigger>
                <SelectContent>{empresas.map((e) => <SelectItem key={e.id} value={String(e.id)}>{e.nombre}</SelectItem>)}</SelectContent>
              </Select>
            ) : null}
            <Button variant="outline" disabled={!data || sinMigracion || Boolean(descargando)} title={ayudaDescarga} onClick={() => descargar("xlsx")}>
              <FileSpreadsheet className="size-4" aria-hidden="true" />{descargando === "xlsx" ? "Preparando…" : "Descargar Excel"}
            </Button>
            <Button variant="outline" disabled={!data || sinMigracion || Boolean(descargando)} title={ayudaDescarga} onClick={() => descargar("csv")}>
              <FileText className="size-4" aria-hidden="true" />{descargando === "csv" ? "Preparando…" : "Descargar CSV"}
            </Button>
          </>
        )} />

      {error ? <AvisoTablero titulo="No se pudo cargar el cumplimiento">{mensajeError(error, "Intenta de nuevo.")}</AvisoTablero> : null}
      {(data?.avisos ?? []).map((a) => <AvisoTablero key={a.categoria} titulo={`Categoría «${a.categoria}»`}>{a.aviso}</AvisoTablero>)}
      {sinMigracion ? <p className={`text-[12px] ${SECUNDARIO}`}>{ayudaDescarga}</p> : null}

      <ResumenFranja cifra={r ? <span data-porcentaje-general>{r.porcentaje} %</span> : "—"} cargando={!data}
        etiqueta={<>Cumplimiento<br />general</>} titulo="Promedio de lo que exige la ley a cada persona" segmentos={segmentos}>
        <span className="inline-flex items-center gap-1.5 px-1 text-xs font-semibold text-gray-600" data-personas-total>
          Personas <b className="font-extrabold tabular-nums text-gray-900">{r ? r.personas : "—"}</b>
        </span>
      </ResumenFranja>

      <form className={FILA_FILTROS} onSubmit={(e) => e.preventDefault()} aria-label="Filtros">
        <Select value={filtros.estado} onValueChange={(v) => poner("estado", v)}>
          <SelectTrigger className={SELECT_FILTRO} aria-label="Quiénes"><SelectValue placeholder="Quiénes" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="activos">Activos</SelectItem><SelectItem value="bajas">Bajas</SelectItem><SelectItem value="todos">Todos</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filtros.departamento} onValueChange={(v) => poner("departamento", v === TODOS ? "" : v)}>
          <SelectTrigger className={SELECT_FILTRO} aria-label="Departamento"><SelectValue placeholder="Departamento" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todos los departamentos</SelectItem>
            {(data?.filtros?.departamentos ?? []).map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filtros.sucursal} onValueChange={(v) => poner("sucursal", v === TODOS ? "" : v)}>
          <SelectTrigger className={SELECT_FILTRO} aria-label="Sucursal"><SelectValue placeholder="Sucursal" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>Todas las sucursales</SelectItem>
            {(data?.filtros?.sucursales ?? []).map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className={BUSCADOR}>
          <Search className={BUSCADOR_ICONO} aria-hidden="true" />
          <Input type="search" aria-label="Buscar" placeholder="Nombre o número" className={BUSCADOR_CAMPO} value={filtros.q} onChange={(e) => poner("q", e.target.value)} />
        </div>
        <label data-solo-incompletos className={`inline-flex h-9 cursor-pointer select-none items-center gap-2 rounded-xl border px-3 text-[13px] font-semibold transition-colors ${
          filtros.incompletos ? "border-blue-200 bg-blue-50 text-[#1d4ed8]" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"}`}>
          <input type="checkbox" className="size-4 accent-[#2563EB]" checked={filtros.incompletos} onChange={(e) => poner("incompletos", e.target.checked)} />
          Solo incompletos
        </label>
        {hayFiltros ? (
          <Button type="button" variant="ghost" className={BOTON_LIMPIAR} onClick={() => { setFiltros(FILTROS_INICIALES); setPagina(1); }}>
            <RotateCcw className="size-4" aria-hidden="true" />Limpiar
          </Button>
        ) : null}
      </form>

      <div className={TARJETA_TABLA}>
        <BarraTabla page={paginaActual} limit={porPagina} total={personas.length} onPageChange={setPagina} onLimitChange={setPorPagina}
          izquierda={<span className={`text-[13px] ${SECUNDARIO}`}>De la más incompleta a la más completa</span>} />
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse" data-tabla-personas>
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th className={TH_NOMBRE}>Persona</th>
                <th className={TH}>Puesto</th>
                <th className={TH}>Departamento</th>
                <th className={TH}>Sucursal</th>
                <th className={TH}>Avance</th>
                <th className={TH}>De ley</th>
                <th className={TH}>Faltan</th>
                <th className={TH}>Vencidos</th>
                <th className={TH}>Qué falta</th>
                <th className={TH_ACCIONES}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {!data && !error ? <tr><td colSpan={10} className={SIN_DATOS} role="status">Cargando…</td></tr> : null}
              {data && personas.length === 0 ? <tr><td colSpan={10} className={SIN_DATOS}>Nadie con estos filtros.</td></tr> : null}
              {visibles.map((p) => <FilaPersona key={p.id_empleado} p={p} idEmpresa={idEmpresa} onZip={descargarZip}
                zipOcupado={descargando === `zip-${p.id_empleado}`} zipDeshabilitado={sinMigracion || Boolean(descargando)} />)}
            </tbody>
          </table>
        </div>
      </div>

      <p className={`text-[12px] ${SECUNDARIO}`}>
        Cuenta solo lo que exige la ley y aplica a cada persona (por ejemplo, el finiquito solo si está de baja). Los plazos marcados «por confirmar» se
        revisan con tu abogado. ADAMIA nunca pide pruebas de embarazo ni de VIH (art. 133 LFT).
      </p>
    </div>
  );
}
