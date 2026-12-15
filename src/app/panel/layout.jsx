import { redirect } from "next/navigation";
import { demoCompartida, demoCookie } from "@/lib/demo-compartida.mjs";
import { datosVisita } from "@/lib/demo-servidor.mjs";
import { AuthVisita } from "@/context/AuthContext";
import VisitaDemo from "@/app/demo/VisitaDemo";
import { Suspense, cache } from "react";
import { AppSidebar } from "../../components/Sidebar/app-sidebar";
import { SiteHeader } from "../../components/Sidebar/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { cookies, headers } from "next/headers";
import SubscriptionRequiredView from "@/components/SubscriptionRequiredView";
import { FichaEmpleadoProvider } from "@/components/empleado/FichaEmpleado";
import GuardaModulo from "@/components/modulos/GuardaModulo";
import GuardaPermiso from "@/components/permisos/GuardaPermiso";
import SesionPanel from "@/components/auth/SesionPanel";
import { nombreCookieSesion } from "@/lib/demo-base-path.mjs";
import CuerpoDesbloqueado from "@/components/auth/CuerpoDesbloqueado";
// (24/12/2026) Créditos de Adamia AI: aviso «sin créditos» con «Recargar» para cualquier pantalla con IA.
import AvisoSinCreditos from "@/components/ia/AvisoSinCreditos";
// (27/11/2026) Centro de comunicados: aviso emergente pendiente del usuario del panel (si está ligado a un empleado).
import AvisoEmergente from "@/components/comunicados/AvisoEmergente";
// (05/12/2026) «← Volver a la nómina» en cualquier pantalla abierta desde la nómina con ?volver= (lib/nomina/volver.mjs).
import VolverNomina from "@/components/nomina/VolverNomina";
// (18/01/2027) Cobranza: franja de saldo por vencer / vencido arriba de todas las pantallas (solo el dueño). docs del backend: cobranza.md.
import FranjaCobro from "@/components/cobranza/FranjaCobro";

// Rutas del panel que siempre se muestran aunque no haya suscripción activa
// (25/11/2026) Seguridad: cerrar sesiones o quitar un dispositivo debe poderse siempre, con o sin plan.
const RUTAS_SIN_RESTRICCION = ["/panel/mi-suscripcion", "/panel/seguridad"];

// Cachea por request/argumento
const getSubscriptionStatus = cache(async (userId, idEmpresa) => {
  const { checkSubscriptionDirect } = await import("@/lib/db-queries");
  return checkSubscriptionDirect(userId, idEmpresa);
});

export default async function LayoutPanel({ children }) {
  const cookieStore = await cookies();
  if (demoCompartida) {
    const visita = datosVisita(cookieStore.get(demoCookie)?.value);
    if (!visita) redirect("/demo");
    const { id_usuario, id_empresa, nombre, correo, zona_horaria, empresas_detalle = [] } = visita.datos;
    const perfil = {
      id_usuario, id_empresa, nombre, correo, zona_horaria, tipo_usuario: "Recruiter",
      empresas: [id_empresa],
      empresas_detalle: empresas_detalle.map(({ id_empresa, nombre, zona_horaria }) => ({ id_empresa, nombre, zona_horaria })),
    };
    return (
      <AuthVisita perfil={perfil} id={visita.datos.visitaId}>
        <SidebarProvider>
          <CuerpoDesbloqueado />
          <AppSidebar variant="inset" />
          <SidebarInset>
            <SiteHeader><VisitaDemo vence={visita.vence} id={visita.datos.visitaId} identidad={visita.datos.identidad} /></SiteHeader>
            <div className="panel-modules-content flex flex-1 flex-col p-5 text-sm text-gray-900">
              <div className="hoja-panel" data-hoja-panel>{children}</div>
            </div>
          </SidebarInset>
        </SidebarProvider>
      </AuthVisita>
    );
  }
  const token = cookieStore.get(nombreCookieSesion)?.value;
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "";

  const sinRestriccion = RUTAS_SIN_RESTRICCION.some((r) =>
    pathname.startsWith(r),
  );

  let userId = null;
  let idEmpresa = null;

  if (token) {
    try {
      const base64Payload = token.split(".")[1];
      const payload = Buffer.from(base64Payload, "base64").toString();
      const decoded = JSON.parse(payload);
      userId = decoded.id_usuario || decoded.id || decoded.sub;
      idEmpresa = decoded.id_empresa || decoded.empresa || null;
    } catch (e) {
      console.error("Error decodificando el token:", e);
    }
  }

  const hasActivePlan =
    sinRestriccion ||
    (userId && idEmpresa
      ? await getSubscriptionStatus(userId, idEmpresa)
      : true);

  return (
    <SidebarProvider>
      <SesionPanel />
      <CuerpoDesbloqueado />
      <AvisoSinCreditos />
      <AvisoEmergente modo="panel" />
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />

        <div className="panel-modules-content flex flex-1 flex-col p-5 text-sm text-gray-900">
          <div className="hoja-panel" data-hoja-panel>
            <Suspense fallback={null}><VolverNomina /></Suspense>
            <FranjaCobro />
            {!hasActivePlan ? <SubscriptionRequiredView /> : <FichaEmpleadoProvider><GuardaPermiso><GuardaModulo>{children}</GuardaModulo></GuardaPermiso></FichaEmpleadoProvider>}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
