"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEvaluations,
  useEvaluationQuery,
  EditorData,
} from "./EvaluationContext";
import { Empty, ActionLink } from "./ui";
import { TemplateEditor } from "./TemplateViews";
import { CampaignWizard } from "./CampaignViews";
import {
  Templates,
  Campaigns,
  CampaignDetail,
  Assignments,
  Team,
} from "./ApiViews";
import { ResponseView } from "./ResponseView";
import { Results, ResultDetail } from "./ResultViews";
import { SettingsView } from "./SettingsView";
// (22/12/2026) Talento: objetivos, 1:1, feedback, calibración y bono, y «Mi equipo» del gerente.
import { ObjetivosView } from "./talento/ObjetivosView";
import { UnoAUnoView } from "./talento/UnoAUnoView";
import { FeedbackView } from "./talento/FeedbackView";
import { CalibracionView } from "./talento/CalibracionView";
import { EquipoTalento } from "./talento/EquipoTalento";
import {
  SCOPE_DE_RUTA,
  esRH,
  seccionConfiguracion,
  vistaActual,
  vistaInicio,
  vistasVisibles,
} from "@/lib/evaluaciones/vistas.mjs";
import "./evaluaciones.css";
// Cada quien ve lo suyo: RH administra y los demás responden y consultan.
// Cada vista tiene su dirección y su entrada en el menú
// (Campañas, Plantillas, Por responder y Configuración, con sus secciones). Las vistas y quién ve cada una
// están en src/lib/evaluaciones/vistas.mjs; el menú lee lo mismo.

export function EvaluationShell({ children }) {
  const { capabilities, employee, href, section, selectorEmpresa } = useEvaluations();
  // RH solo ve «Por responder» cuando alguien le asignó evaluaciones.
  const suyas = useEvaluationQuery(
    "/my/assignments",
    { page: 1, pageSize: 1 },
    { enabled: esRH(capabilities) }
  );
  const pestanas = vistasVisibles(capabilities, suyas.pagination?.total > 0);
  const actual = vistaActual(section) || vistaInicio(capabilities);
  // (01/12/2026, pedido del dueño: «no quiero tabs cuando tienen vista») RH en el panel no ve pestañas: cada vista tiene
  // su entrada en el menú lateral (grupo EVALUACIÓN DE DESEMPEÑO, mismas vistas y mismos permisos, useMenuEvaluaciones).
  // Las vistas personales (jefes y colaboradores, y el portal del empleado) no están en el menú: conservan sus pestañas.
  const conPestanas = employee || !esRH(capabilities);
  // (01/12/2026, homologación) Pestañas del módulo con el subrayado de PestanasFicha; la empresa a la derecha.
  // `ev-module` queda solo como gancho de impresión (evaluaciones.css) y de las pruebas.
  return (
    <div
      className="ev-module mx-auto w-full min-w-0 max-w-[1560px] bg-white px-4 pb-16 pt-5 text-[13px] text-slate-700 lg:px-8 lg:pt-6"
      data-ev-modulo
    >
      {(conPestanas || selectorEmpresa) && <div className={`mb-6 flex items-end gap-4 print:hidden ${conPestanas ? "justify-between border-b border-slate-200" : "justify-end"}`} data-ev-barra>
        {conPestanas && <nav
          className="-mb-px flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none]"
          aria-label="Evaluación de desempeño"
          data-ev-pestanas
        >
          {pestanas.map((n) => {
            const activa = actual === n.path;
            return (
              <Link
                key={n.path}
                href={href(n.path)}
                aria-current={activa ? "page" : undefined}
                className={`shrink-0 whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-[14px] no-underline transition-colors ${activa ? "border-[#2563eb] font-semibold text-[#2563eb]" : "border-transparent text-slate-500 hover:text-slate-900"}`}
              >
                {n.texto}
              </Link>
            );
          })}
        </nav>}
        {selectorEmpresa && (
          <div className="flex shrink-0 items-center gap-2 pb-2">{selectorEmpresa}</div>
        )}
      </div>}
      {children}
    </div>
  );
}
// La entrada del módulo lleva a la primera vista de cada quien (así el menú resalta la entrada correcta).
function IrAInicio() {
  const { capabilities, href } = useEvaluations(),
    router = useRouter(),
    destino = href(vistaInicio(capabilities));
  useEffect(() => router.replace(destino), [router, destino]);
  return (
    <p className="py-8 text-[13px] text-slate-500" role="status">
      Abriendo evaluaciones…
    </p>
  );
}
export default function EvaluationModule({ segments = [] }) {
  const { capabilities } = useEvaluations(),
    [view, id, third] = segments;
  const scope = SCOPE_DE_RUTA[view] || null,
    ajuste = view === "configuracion" && seccionConfiguracion(segments.join("/"));
  if (scope && !capabilities.scopes.includes(scope))
    return (
      <Empty
        title="No tienes acceso a esta sección"
        action={<ActionLink to="">Volver</ActionLink>}
      />
    );
  let page;
  if (!view) page = <IrAInicio />;
  else if (view === "plantillas")
    page = id ? (
      <EditorData key={`template:${id}`} kind="template" id={id}>
        <TemplateEditor id={id} />
      </EditorData>
    ) : (
      <Templates />
    );
  else if (view === "campanas")
    page =
      id === "nueva" || third === "editar" ? (
        <EditorData
          key={`campaign:${id}`}
          kind="campaign"
          id={id === "nueva" ? undefined : id}
        >
          <CampaignWizard id={id === "nueva" ? undefined : id} />
        </EditorData>
      ) : id ? (
        <CampaignDetail id={id} />
      ) : (
        <Campaigns />
      );
  else if (view === "mis-pendientes") page = <Assignments />;
  else if (view === "equipo")
    page = (
      <>
        {capabilities.profile === "manager" && <EquipoTalento />}
        <Team />
      </>
    );
  else if (view === "objetivos") page = <ObjetivosView />;
  else if (view === "uno-a-uno") page = <UnoAUnoView />;
  else if (view === "reconocimientos") page = <FeedbackView />;
  else if (view === "calibracion") page = <CalibracionView />;
  else if (view === "responder" && id) page = <ResponseView id={id} />;
  else if (view === "resultados" && id && third)
    page = <ResultDetail campaignId={id} subjectId={third} />;
  else if (view === "mis-evaluaciones") page = <Results />;
  else if (view === "configuracion" && ajuste)
    page = <SettingsView seccion={ajuste} />;
  else page = <Empty title="Vista no encontrada" />;
  return <div key={segments.join("/")} className="space-y-5">{page}</div>;
}
