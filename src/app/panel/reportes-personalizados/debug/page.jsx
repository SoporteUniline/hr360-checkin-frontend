// debug/page.jsx
// Página de depuración para verificar que los campos del reporte personalizado
// se mapean correctamente contra datos reales del API.
// Accesible en: /panel/reportes-personalizados/debug
// NO incluir en sidebar ni en producción; es una herramienta de desarrollo.

"use client";

import { useState } from "react";
import axios from "@/lib/axios";
import {
  _transformarAsistencia,
  _transformarReloj,
} from "@/hooks/useReportePersonalizado";
import { EncabezadoPagina } from "@/components/formulario";
import { AvisoFicha, FranjaDatos } from "@/components/ficha/estandar/Ficha";
import {
  DESPLAZA_TABLA,
  FILA,
  FILA_ENCABEZADO,
  TARJETA_TABLA,
  TH,
  etiqueta,
} from "@/components/tabla/estandar/estilos";

// (01/12/2026, homologación; docs/homologacion.md) Encabezado estándar, formulario plano (campos y botón de 36 px,
// 13 px), resumen en FranjaDatos y las tablas de inspección con las clases de la tabla estándar.
const CAMPO = "h-9 w-full rounded-xl border border-gray-200 bg-white px-3 text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500";
const ETIQUETA_CAMPO = "mb-1 block text-[13px] font-semibold text-slate-500";
const chipFila = (activa) =>
  `h-8 rounded-full border px-3 text-[13px] font-semibold transition-colors ${
    activa ? "border-[#2563eb] bg-blue-50 text-[#1d4ed8]" : "border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
  }`;

// ─── Columnas a inspeccionar por fuente ──────────────────────────────────────

const CAMPOS_ASISTENCIA = [
  "nombre", "apellido_paterno", "apellido_materno", "nip", "departamento",
  "unidad_negocio", "fecha", "entrada", "salida", "hrs_debia", "hrs_trabajo",
  "diferencia_horas", "estadoAsistencia", "estado", "tipo_registro_nombre",
  "correccion", "autorizado_por", "hrs_extra", "forma_pago_extras",
  "extras_autorizadas_por", "hrs_comida", "goce_sueldo", "es_festivo",
  "es_domingo", "pago_triple", "prima_dominical", "porcentaje_dia_festivo",
  "notas", "notas_hrs_extra",
];

const CAMPOS_RELOJ = [
  "nombre_empleado", "nip", "empresa_nombre", "departamento", "fecha",
  "entrada", "salida", "entrada_corregida", "salida_corregida", "duracion",
  "estado", "tipo_cierre", "latitud_entrada", "longitud_entrada",
  "latitud_salida", "longitud_salida",
];

// Campos del API crudo que corresponden a cada campo del reporte (para mostrar raw)
const RAW_CAMPOS_ASISTENCIA = [
  "nombre", "apellido_paterno", "apellido_materno", "nip", "departamento",
  "empresa_nombre", "fecha", "entrada", "salida",
  "hora_entrada_programada", "hora_salida_programada",
  "estadoAsistencia", "estado", "tipo_registro_nombre",
  "correccion", "nombre_autorizador", "hrs_extra", "forma_pago_extras",
  "nombre_extra_autorizador", "hrs_comida", "goce_sueldo", "es_festivo",
  "es_domingo", "pago_triple", "prima_dominical", "porcentaje_dia_festivo",
  "notas", "notas_hrs_extra", "zona_horaria",
];

const RAW_CAMPOS_RELOJ = [
  "nombre", "apellido_paterno", "nombre_empresa", "departamento",
  "fecha", "entrada", "salida", "entrada_corregida", "salida_corregida",
  "estado", "tipo_cierre", "latitud_entrada", "longitud_entrada",
  "latitud_salida", "longitud_salida", "zona_horaria",
];

// ─── Helpers de presentación ──────────────────────────────────────────────────

function celda(val) {
  if (val === null || val === undefined) return { text: "null", clase: "text-slate-400 italic" };
  if (val === "") return { text: '""', clase: "text-slate-400 italic" };
  return { text: String(val), clase: "" };
}

function celdaTransformada(val) {
  if (val === "—") return { text: "—", clase: "text-slate-400" };
  return { text: String(val), clase: "text-green-700 font-medium" };
}

function detectarProblema(rawVal, transformado) {
  // Si hay dato crudo pero el campo transformado es "—", potencial pérdida
  if ((rawVal !== null && rawVal !== undefined && rawVal !== "") && transformado === "—") {
    return true;
  }
  return false;
}

// ─── Subcomponente: tabla de inspección de una fila ──────────────────────────

function TablaInspeccion({ raw, transformado, camposTransformados, camposRaw }) {
  return (
    <div className={TARJETA_TABLA}>
     <div className={DESPLAZA_TABLA}>
      <table className="w-full">
        <thead>
          <tr className={FILA_ENCABEZADO}>
            <th className={`${TH} w-48`}>Campo reporte</th>
            <th className={TH}>Dato crudo del API</th>
            <th className={TH}>Valor transformado</th>
            <th className={`${TH} w-24`}>Estado</th>
          </tr>
        </thead>
        <tbody>
          {camposTransformados.map((campo, i) => {
            const rawKey = camposRaw[i] ?? campo;
            const rawVal = raw[rawKey];
            const transVal = transformado[campo];
            const problema = detectarProblema(rawVal, transVal);
            const { text: rawText, clase: rawClase } = celda(rawVal);
            const { text: transText, clase: transClase } = celdaTransformada(transVal);
            return (
              <tr
                key={campo}
                className={`${FILA} ${problema ? "bg-red-50 hover:bg-red-50" : ""}`}
              >
                <td className="font-mono text-slate-700">{campo}</td>
                <td className={`font-mono ${rawClase}`}>{rawText}</td>
                <td className={`font-mono ${transClase}`}>{transText}</td>
                <td>
                  {problema ? (
                    <span className={etiqueta("error")}>Perdido</span>
                  ) : transVal !== "—" ? (
                    <span className={etiqueta("exito")}>OK</span>
                  ) : (
                    <span className={etiqueta("neutro")}>—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
     </div>
    </div>
  );
}

// ─── Componente principal ─────────────────────────────────────────────────────

export default function ReporteDebugPage() {
  const [empresa, setEmpresa] = useState("");
  const [fechaInicio, setFechaInicio] = useState("2026-06-14");
  const [fechaFin, setFechaFin] = useState("2026-06-14");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [resultAsistencia, setResultAsistencia] = useState(null);
  const [resultReloj, setResultReloj] = useState(null);
  const [filaActiva, setFilaActiva] = useState(0);

  async function inspeccionar() {
    if (!empresa) return;
    setLoading(true);
    setError(null);
    setResultAsistencia(null);
    setResultReloj(null);
    setFilaActiva(0);

    try {
      const [resAsistencia, resReloj] = await Promise.all([
        axios.get(
          `/checador/asistencias?empresa=${empresa}&fechaInicio=${fechaInicio}&fechaFin=${fechaFin}&page=1&limit=5`,
        ),
        axios.get(
          `/checador/reloj/asistencia?empresa=${empresa}&desde=${fechaInicio}&hasta=${fechaFin}&page=1&limit=5`,
        ),
      ]);

      const rawAsistencia = resAsistencia.data?.registros ?? resAsistencia.data?.data ?? [];
      const rawReloj = resReloj.data?.registros ?? resReloj.data?.data ?? [];

      setResultAsistencia({
        raw: rawAsistencia,
        transformado: rawAsistencia.map(_transformarAsistencia),
      });
      setResultReloj({
        raw: rawReloj,
        transformado: rawReloj.map(_transformarReloj),
      });
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || "Error al obtener datos");
    } finally {
      setLoading(false);
    }
  }

  const totalProblemasAsistencia =
    resultAsistencia?.raw.reduce((acc, raw, i) => {
      const trans = resultAsistencia.transformado[i];
      return (
        acc +
        CAMPOS_ASISTENCIA.filter((campo, ci) => {
          const rawKey = RAW_CAMPOS_ASISTENCIA[ci] ?? campo;
          return detectarProblema(raw[rawKey], trans[campo]);
        }).length
      );
    }, 0) ?? 0;

  const totalProblemasReloj =
    resultReloj?.raw.reduce((acc, raw, i) => {
      const trans = resultReloj.transformado[i];
      return (
        acc +
        CAMPOS_RELOJ.filter((campo, ci) => {
          const rawKey = RAW_CAMPOS_RELOJ[ci] ?? campo;
          return detectarProblema(raw[rawKey], trans[campo]);
        }).length
      );
    }, 0) ?? 0;

  return (
    <div className="space-y-5" data-vista="reportes-debug" data-estilo="estandar">
      <EncabezadoPagina
        titulo="Debug: Campos del Reporte"
        descripcion="Compara el dato crudo del API con el valor que muestra el reporte. Las filas en rojo indican pérdida de datos en la transformación."
        acciones={<span className={etiqueta("aviso")}>Solo desarrollo</span>}
      />

      {/* Formulario (plano, sin tarjeta) */}
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className={ETIQUETA_CAMPO}>
              ID Empresa <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={empresa}
              onChange={(e) => setEmpresa(e.target.value)}
              placeholder="Ej: 1"
              className={CAMPO}
            />
          </div>
          <div>
            <label className={ETIQUETA_CAMPO}>Fecha inicio</label>
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className={CAMPO}
            />
          </div>
          <div>
            <label className={ETIQUETA_CAMPO}>Fecha fin</label>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className={CAMPO}
            />
          </div>
        </div>
        <button
          onClick={inspeccionar}
          disabled={!empresa || loading}
          className="inline-flex h-9 items-center rounded-xl bg-[#2563eb] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1d4ed8] disabled:opacity-50"
        >
          {loading ? "Cargando..." : "Inspeccionar"}
        </button>
      </div>

      {error && (
        <AvisoFicha tono="error">{error}</AvisoFicha>
      )}

      {/* Resultados */}
      {(resultAsistencia || resultReloj) && (
        <div className="space-y-6">
          {/* Resumen global */}
          <FranjaDatos
            data-resumen-debug
            datos={[
              {
                etiqueta: "Asistencia",
                valor: (
                  <span className={totalProblemasAsistencia > 0 ? "text-red-600" : "text-green-700"}>
                    {resultAsistencia?.raw.length ?? 0} filas ·{" "}
                    {totalProblemasAsistencia > 0
                      ? `${totalProblemasAsistencia} campo(s) con posible pérdida`
                      : "Sin pérdida de datos detectada"}
                  </span>
                ),
              },
              {
                etiqueta: "Reloj Checador",
                valor: (
                  <span className={totalProblemasReloj > 0 ? "text-red-600" : "text-green-700"}>
                    {resultReloj?.raw.length ?? 0} filas ·{" "}
                    {totalProblemasReloj > 0
                      ? `${totalProblemasReloj} campo(s) con posible pérdida`
                      : "Sin pérdida de datos detectada"}
                  </span>
                ),
              },
            ]}
          />

          {/* Selector de fila */}
          {resultAsistencia && resultAsistencia.raw.length > 0 && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-[15px] font-bold text-slate-900">Asistencia</h2>
                <div className="flex flex-wrap gap-2">
                  {resultAsistencia.raw.map((raw, i) => (
                    <button
                      key={i}
                      onClick={() => setFilaActiva(i)}
                      type="button"
                      aria-pressed={filaActiva === i}
                      className={chipFila(filaActiva === i)}
                    >
                      {raw.nombre ?? `Fila ${i + 1}`}
                    </button>
                  ))}
                </div>
              </div>

              {resultAsistencia.raw[filaActiva] && (
                <TablaInspeccion
                  raw={resultAsistencia.raw[filaActiva]}
                  transformado={resultAsistencia.transformado[filaActiva]}
                  camposTransformados={CAMPOS_ASISTENCIA}
                  camposRaw={RAW_CAMPOS_ASISTENCIA}
                />
              )}

              {/* JSON raw completo colapsable */}
              <details className="text-[13px]">
                <summary className="cursor-pointer select-none font-semibold text-[#2563eb] hover:underline">
                  Ver JSON crudo completo (fila {filaActiva + 1})
                </summary>
                <pre className="mt-2 p-3 bg-gray-900 text-green-300 rounded-lg overflow-x-auto text-xs leading-relaxed">
                  {JSON.stringify(resultAsistencia.raw[filaActiva], null, 2)}
                </pre>
              </details>
            </section>
          )}

          {resultAsistencia && resultAsistencia.raw.length === 0 && (
            <p className="py-6 text-center text-[13px] text-slate-400">
              No hay registros de asistencia para los filtros seleccionados.
            </p>
          )}

          {/* Reloj */}
          {resultReloj && resultReloj.raw.length > 0 && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-[15px] font-bold text-slate-900">Reloj Checador</h2>
                <div className="flex flex-wrap gap-2">
                  {resultReloj.raw.map((raw, i) => (
                    <button
                      key={i}
                      onClick={() => setFilaActiva(i)}
                      type="button"
                      aria-pressed={filaActiva === i}
                      className={chipFila(filaActiva === i)}
                    >
                      {raw.nombre ?? `Fila ${i + 1}`}
                    </button>
                  ))}
                </div>
              </div>

              {resultReloj.raw[filaActiva] && (
                <TablaInspeccion
                  raw={resultReloj.raw[filaActiva]}
                  transformado={resultReloj.transformado[filaActiva]}
                  camposTransformados={CAMPOS_RELOJ}
                  camposRaw={RAW_CAMPOS_RELOJ}
                />
              )}

              <details className="text-[13px]">
                <summary className="cursor-pointer select-none font-semibold text-[#2563eb] hover:underline">
                  Ver JSON crudo completo (fila {filaActiva + 1})
                </summary>
                <pre className="mt-2 p-3 bg-gray-900 text-green-300 rounded-lg overflow-x-auto text-xs leading-relaxed">
                  {JSON.stringify(resultReloj.raw[filaActiva], null, 2)}
                </pre>
              </details>
            </section>
          )}

          {resultReloj && resultReloj.raw.length === 0 && (
            <p className="py-6 text-center text-[13px] text-slate-400">
              No hay movimientos del reloj para los filtros seleccionados.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
