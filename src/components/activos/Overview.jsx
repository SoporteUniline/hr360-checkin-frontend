"use client";
import { useRouter } from "next/navigation";
import { History, Package, PackagePlus, Undo2 } from "lucide-react";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { FILA, CELDA_NOMBRE, etiqueta } from "@/components/tabla/estandar/estilos";
import { useActivos } from "./ActivosProvider";
import { Heading, Panel, Stats, ResourceLink, Table, Empty, useEnlace } from "./ui";
import { assigned, outstanding, today } from "@/lib/activos/model.mjs";
// Inicio de «Activos y uniformes»: lo que requiere atención hoy y accesos a lo más usado.
// (01/12/2026, homologación) EncabezadoPagina con los accesos como botones · ResumenFranja de pendientes (cada segmento
// abre su pantalla) · fila compacta de cifras · «Existencias por reponer» en sección plana con tabla estándar.
export default function Overview() {
  const { state } = useActivos();
  const router = useRouter();
  const enlace = useEnlace();
  const inventario = (p) => `/${p.type === "uniform" ? "uniformes" : "activos"}`;
  const low = state.products.filter((p) => p.active && p.stock < p.minimum);
  const overdue = state.deliveries.filter(
    (d) =>
      d.status === "confirmed" &&
      d.due &&
      d.due < today() &&
      d.lines.some((l) => outstanding(l) > 0)
  );
  const pendientes = [
    {
      id: "acuses",
      label: "Acuses por confirmar",
      n: state.deliveries.filter(
        (d) => d.status === "confirmed" && d.acknowledgement === "pending"
      ).length,
      url: "/resguardos",
      color: "#f59e0b",
    },
    {
      id: "revision",
      label: "En revisión o mantenimiento",
      n: state.maintenance.filter((m) => m.status === "open").length,
      url: "/mantenimiento",
      color: "#8b5cf6",
    },
    {
      id: "solicitudes",
      label: "Solicitudes del personal",
      n: state.requests.filter((r) => r.status === "pending").length,
      url: "/solicitudes",
      color: "#0ea5e9",
    },
    {
      id: "vencidas",
      label: "Devoluciones vencidas",
      n: overdue.length,
      url: "/devoluciones",
      color: "#ef4444",
    },
  ];
  return (
    <>
      <Heading
        title="Activos y uniformes"
        subtitle="Equipos y prendas del personal: qué hay, quién lo tiene y qué falta atender."
      >
        <BotonTexto
          href={enlace("/movimientos")}
          Icono={History}
          title="Todos los movimientos del inventario"
        >
          Historial
        </BotonTexto>
        <BotonTexto
          href={enlace("/activos")}
          Icono={Package}
          title="Activos y prendas con sus existencias"
        >
          Inventario
        </BotonTexto>
        <BotonTexto
          href={enlace("/devoluciones")}
          Icono={Undo2}
          title="Lo que regresa: bueno, dañado o perdido"
        >
          Recibir devolución
        </BotonTexto>
        <BotonTexto
          href={enlace("/entregas/nueva")}
          Icono={PackagePlus}
          variante="primario"
          title="Busca a la persona y elige artículos o un paquete"
        >
          Entregar
        </BotonTexto>
      </Heading>
      <div className="mb-5">
        <ResumenFranja
          cifra={pendientes.reduce((s, p) => s + p.n, 0)}
          etiqueta={
            <>
              pendientes
              <br />
              de atención
            </>
          }
          segmentos={pendientes.map((p) => ({
            id: p.id,
            label: p.label,
            n: p.n,
            color: p.color,
            dato: p.id,
            onClick: () => router.push(enlace(p.url)),
          }))}
        />
      </div>
      <Stats
        items={[
          ["Disponibles", state.products.reduce((s, p) => s + p.stock, 0), "disponibles"],
          ["Entregados", state.products.reduce((s, p) => s + assigned(state, p.id), 0), "entregados"],
          ["Por reponer", low.length, "por-reponer"],
          ["Devoluciones vencidas", overdue.length, "vencidas"],
        ]}
      />
      <Panel title="Existencias por reponer">
        <Table headers={["Artículo", "Variante", "Disponible", "Mínimo"]}>
          {low.map((p) => (
            <tr key={p.id} className={FILA}>
              <td className={CELDA_NOMBRE}>
                <ResourceLink
                  to={`${inventario(p)}/${p.id}`}
                  className="text-[#2563eb] hover:underline"
                >
                  {p.name}
                </ResourceLink>
              </td>
              <td>{p.variant || <span className="text-slate-400">—</span>}</td>
              <td>
                <span className={etiqueta("aviso")}>{p.stock}</span>
              </td>
              <td>{p.minimum}</td>
            </tr>
          ))}
        </Table>
        {!low.length && <Empty>Existencias mínimas cubiertas.</Empty>}
      </Panel>
    </>
  );
}
