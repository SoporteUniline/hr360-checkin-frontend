import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { demoCompartida, demoCookie } from "@/lib/demo-compartida.mjs";
import { datosVisita } from "@/lib/demo-servidor.mjs";
import { AuthVisita } from "@/context/AuthContext";
import VisitaDemo from "@/app/demo/VisitaDemo";

export default async function LayoutEmpleado({ children }) {
  if (!demoCompartida) return children;
  const visita = datosVisita((await cookies()).get(demoCookie)?.value);
  if (!visita) redirect("/demo");
  const { tipo_usuario, esEmpleado, id_empleado, id_usuario, id_empresa, nombre, correo,
    zona_horaria, identidad, visitaId, empresas, empresas_detalle } = visita.datos;
  if (!esEmpleado) redirect("/panel/dashboard");
  const perfil = { tipo_usuario, esEmpleado, id_empleado, id_usuario, id_empresa, nombre,
    correo, zona_horaria, identidad, empresas, empresas_detalle };
  return <AuthVisita perfil={perfil} id={visitaId}>
    <div className="border-b bg-background px-4 py-2">
      <VisitaDemo vence={visita.vence} id={visitaId} identidad={identidad} />
    </div>
    {children}
  </AuthVisita>;
}
