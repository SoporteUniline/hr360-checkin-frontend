"use client";
import { useEvaluations, useEvaluationQuery } from "./EvaluationContext";
import { Panel, QueryState, ExportButton } from "./ui";
import { FranjaDatos } from "@/components/ficha/estandar/Ficha";
const metricLabels = {
  total: "Total",
  campaigns: "Campañas",
  activeCampaigns: "Campañas activas",
  subjects: "Colaboradores",
  assignments: "Evaluaciones",
  submitted: "Completadas",
  pending: "Pendientes",
  published: "Publicados",
  average: "Promedio",
  score: "Calificación",
  completion: "Avance",
  completionRate: "Avance",
  count: "Cantidad",
  low: "Menos de 3",
  medium: "De 3 a 3.99",
  high: "4 o más",
  areas: "Áreas",
  categories: "Categorías",
  distribution: "Distribución",
  bands: "Semáforo",
  metrics: "Indicadores",
  summary: "Resumen",
  totals: "Totales",
  results: "Resultados",
  name: "Nombre",
  label: "Indicador",
  below3: "Menos de 3",
  between3And4: "De 3 a 3.99",
  above4: "4 o más",
  denominator: "Resultados considerados",
  completed: "Completadas",
  trafficLight: "Semáforo ejecutivo",
  competencies: "Competencias",
  comparison: "Comparación",
  progress: "Avance",
  evaluated: "Evaluados",
  n: "Resultados considerados",
};
const numero = (v) =>
  typeof v === "number"
    ? new Intl.NumberFormat("es-MX", { maximumFractionDigits: 2 }).format(v)
    : String(v);
const etiquetaDe = (k) => metricLabels[k] || k.replace(/([a-z])([A-Z])/g, "$1 $2");
// (01/12/2026, homologación) Las cifras van en una fila compacta (FranjaDatos del estándar de fichas), sin tarjetas
// grandes; lo anidado (semáforo, áreas…) lleva su subtítulo y su propia fila. Se pinta lo que mande el servidor.
function DashboardValues({ value }) {
  if (value == null) return null;
  if (Array.isArray(value))
    return (
      <div className="flex flex-col gap-3">
        {value.map((v, i) => (
          <DashboardValues key={i} value={v} />
        ))}
      </div>
    );
  if (typeof value !== "object")
    return <strong className="text-[15px] font-bold tabular-nums text-slate-800">{numero(value)}</strong>;
  const entradas = Object.entries(value).filter(([k]) => !/id$|timezone|capabilities/i.test(k));
  const simples = entradas.filter(([, v]) => v == null || typeof v !== "object");
  const anidadas = entradas.filter(([, v]) => v != null && typeof v === "object");
  return (
    <div className="flex flex-col gap-3">
      {simples.length > 0 && (
        <FranjaDatos
          datos={simples.map(([k, v]) => ({ etiqueta: etiquetaDe(k), valor: v == null ? null : numero(v), destacado: true }))}
        />
      )}
      {anidadas.map(([k, v]) => (
        <div key={k} className="flex flex-col gap-1.5">
          <h3 className="m-0 text-[13px] font-semibold text-slate-600">{etiquetaDe(k)}</h3>
          <DashboardValues value={v} />
        </div>
      ))}
    </div>
  );
}
// Indicadores arriba de la lista de campañas (todas) y dentro de cada campaña (solo esa).
export function Indicadores({ campaignId }) {
  const { capabilities } = useEvaluations();
  const query = useEvaluationQuery(
    "/dashboard",
    campaignId ? { campaignId } : {},
    {
      enabled: capabilities.scopes.includes("dashboard"),
    }
  );
  if (!capabilities.scopes.includes("dashboard")) return null;
  return (
    <Panel
      title={
        campaignId
          ? "Indicadores de la campaña"
          : "Resumen de todas las campañas"
      }
      actions={
        <ExportButton
          filters={campaignId ? { campaignId: Number(campaignId) } : {}}
        />
      }
    >
      <QueryState query={query}>
        <DashboardValues value={query.data} />
      </QueryState>
    </Panel>
  );
}
