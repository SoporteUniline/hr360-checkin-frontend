"use client";
import { useActivos } from "./ActivosProvider";
import { EmployeeResources } from "./Employees";
import { Requests } from "./Operations";
import { DeliveryStatus } from "./Deliveries";
import { Heading, Panel, Table, Empty, dateLabel, useEnlace } from "./ui";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import { FILA, CELDA_NOMBRE, CELDA_ACCIONES } from "@/components/tabla/estandar/estilos";
// (01/12/2026, homologación) Portal del empleado: secciones planas y tablas estándar (piezas de ./ui).
export default function SelfResources() {
  const { state } = useActivos();
  const enlace = useEnlace();
  return (
    <div className="space-y-8">
      <Heading
        title="Mis activos y uniformes"
        subtitle="Consulta lo que recibiste, confirma tus entregas y solicita atención a Recursos Humanos."
      />
      <Panel title="Mis resguardos">
        <Table acciones headers={["Folio", "Fecha", "Estado", "Acciones"]}>
          {state.deliveries.map((d) => (
            <tr key={d.id} className={FILA}>
              <td className={CELDA_NOMBRE}>{d.folio}</td>
              <td>{dateLabel(d.date)}</td>
              <td>
                <DeliveryStatus d={d} />
              </td>
              <td className={CELDA_ACCIONES}>
                <AccionesFila
                  acciones={[
                    {
                      accion: "ver",
                      etiqueta:
                        d.acknowledgement === "pending" && d.status === "confirmed"
                          ? "Ver y confirmar"
                          : "Ver resguardo",
                      href: enlace(`/resguardos/${d.id}`),
                    },
                  ]}
                />
              </td>
            </tr>
          ))}
        </Table>
        {!state.deliveries.length && (
          <Empty>Todavía no tienes entregas registradas.</Empty>
        )}
      </Panel>
      <EmployeeResources employeeId={state.employeeId} type="asset" />
      <EmployeeResources employeeId={state.employeeId} type="uniform" />
      <Requests />
    </div>
  );
}
