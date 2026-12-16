"use client";
import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useSnackbar } from "notistack";
import { AlertTriangle, ArrowLeft, Undo2 } from "lucide-react";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { FILA } from "@/components/tabla/estandar/estilos";
import { AvisoFicha, Campo, Campos } from "@/components/ficha/estandar/Ficha";
import { useActivos } from "./ActivosProvider";
import {
  Heading,
  Panel,
  Table,
  Field,
  Textarea,
  Empty,
  dateLabel,
  useEnlace,
} from "./ui";
// (01/12/2026, homologación) El resguardo se conserva como documento (encabezado con logo, firmas y PDF); por dentro usa
// secciones planas, Campo/Campos de la ficha y la tabla estándar. Acciones del encabezado con BotonTexto (36 px, 13 px).
import { DeliveryStatus } from "./Deliveries";
// (16/12/2026, INC descargas cortadas) Código pesado con reintentos y mensaje claro si no llega (lib/cargaSegura.mjs).
import { cargarCodigo, mensajeDeAccion } from "@/lib/cargaSegura.mjs";
export default function Receipt({ id }) {
  const { allState: state, company, execute, self } = useActivos();
  const { enqueueSnackbar } = useSnackbar();
  const enlace = useEnlace();
  const [dialog, setDialog] = useState(""),
    [note, setNote] = useState(""),
    [busy, setBusy] = useState(false);
  const d = state.deliveries.find((d) => d.id === id);
  if (!d) return <Empty>Resguardo no encontrado en esta empresa.</Empty>;
  async function pdf() {
    setBusy(true);
    try {
      const { downloadReceipt } = await cargarCodigo(() => import("@/lib/activos/pdf"), { que: "el PDF" });
      await downloadReceipt(d, d.company || company);
    } catch (e) {
      enqueueSnackbar(mensajeDeAccion(e, "No fue posible generar el PDF."), { variant: "error" });
    } finally {
      setBusy(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    const result =
      dialog === "cancel"
        ? await execute("delivery.cancel", { id, note })
        : await execute("delivery.ack", { id, status: dialog, note });
    if (result) setDialog("");
  }
  return (
    <>
      <Heading
        title={`Resguardo ${d.folio}`}
        subtitle={
          new Set(d.lines.map((l) => l.snapshot.type)).size > 1
            ? "Resguardo mixto anterior: se conserva el documento completo de equipos y uniformes."
            : "Documento de entrega con información conservada al momento de registrar."
        }
      >
        <BotonTexto Icono={ArrowLeft} href={enlace("/resguardos")}>
          Volver
        </BotonTexto>
        <BotonTexto accion="descargar" disabled={busy} onClick={pdf}>
          {busy ? "Generando…" : "Descargar PDF"}
        </BotonTexto>
        {self &&
          d.status === "confirmed" &&
          d.acknowledgement === "pending" && (
            <>
              <BotonTexto
                Icono={AlertTriangle}
                onClick={() => {
                  setDialog("difference");
                  setNote("");
                }}
              >
                Reportar diferencia
              </BotonTexto>
              <BotonTexto
                accion="aprobar"
                variante="primario"
                onClick={() => {
                  setDialog("accepted");
                  setNote("");
                }}
              >
                Confirmar recepción
              </BotonTexto>
            </>
          )}
      </Heading>
      <article data-documento-resguardo className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-slate-200 bg-white p-5 text-[13px] text-slate-700 sm:p-9">
        <header className="flex flex-wrap items-start justify-between gap-5 border-b-2 border-blue-600 pb-6">
          <div>
            <Image
              src={d.company?.logo || "/assets/logo.png"}
              unoptimized
              alt={d.company?.name || "ADAMIA"}
              width={125}
              height={45}
              className="mb-4 h-auto"
            />
            <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
              {d.company?.name || company.name}
            </p>
            <h2 className="mt-2 text-[18px] font-bold text-slate-900">
              Resguardo de activos y uniformes
            </h2>
          </div>
          <div className="text-right">
            <strong>{d.folio}</strong>
            <p className="mb-3 text-slate-500">{dateLabel(d.date)}</p>
            <DeliveryStatus d={d} />
          </div>
        </header>
        <Panel title="Datos de la entrega">
          <Campos columnas={2}>
            {[
              ["Recibe", d.employee.name],
              ["Puesto", d.employee.role],
              ["Entrega", d.actor],
              [
                "Devolución prevista",
                d.due ? dateLabel(d.due) : "Al terminar la asignación",
              ],
            ].map(([label, value]) => (
              <Campo key={label} etiqueta={label} valor={value} />
            ))}
          </Campos>
        </Panel>
        {["asset", "uniform"].map((type) => {
          const lines = d.lines.filter((l) => l.snapshot.type === type);
          return (
            !!lines.length && (
              <Panel
                key={type}
                title={
                  type === "asset"
                    ? "Activos entregados"
                    : "Uniformes entregados"
                }
              >
                <Table
                  headers={[
                    "Artículo",
                    "Variante",
                    "Código",
                    "Serie",
                    "Cantidad",
                    "Retornable",
                  ]}
                >
                  {lines.map((l) => (
                    <tr key={l.id} className={FILA}>
                      <td className="font-semibold text-slate-800">
                        {l.snapshot.name}
                      </td>
                      <td>{l.snapshot.variant}</td>
                      <td>{l.snapshot.code}</td>
                      <td>{l.snapshot.serial}</td>
                      <td>{l.qty}</td>
                      <td>{l.snapshot.returnable ? "Sí" : "No"}</td>
                    </tr>
                  ))}
                </Table>
              </Panel>
            )
          );
        })}
        <Panel title="Condición y observaciones">
          <p className="whitespace-pre-wrap">{d.note}</p>
        </Panel>
        {(d.ackNote || d.cancelReason) && (
          <AvisoFicha>{d.ackNote || d.cancelReason}</AvisoFicha>
        )}
        <div className="grid gap-8 pt-10 sm:grid-cols-2">
          <div className="border-t pt-3 text-center">
            <strong>{d.actor}</strong>
            <p className="text-slate-500">Entrega · Recursos Humanos</p>
          </div>
          <div className="border-t pt-3 text-center">
            <strong>{d.employee.name}</strong>
            <p className="text-slate-500">
              {d.acknowledgement === "accepted"
                ? "Recepción confirmada por el empleado"
                : "Recibe · Pendiente de confirmación"}
            </p>
          </div>
        </div>
        <p data-chico className="text-center text-[12px] text-slate-500">
          Registro de entrega y acuse de recepción. Conserva este documento para
          consultar los artículos recibidos.
        </p>
      </article>
      {!self &&
        d.status === "confirmed" &&
        d.acknowledgement === "pending" &&
        !d.lines.some((l) => l.returned || l.lost) && (
          <div className="mt-4 text-right">
            <BotonTexto
              variante="peligro"
              Icono={Undo2}
              onClick={() => {
                setDialog("cancel");
                setNote("");
              }}
            >
              Revertir entrega por error
            </BotonTexto>
          </div>
        )}
      <Dialog open={!!dialog} onOpenChange={(v) => !v && setDialog("")}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog === "cancel"
                ? "Revertir entrega"
                : dialog === "difference"
                ? "Reportar diferencia en recepción"
                : "Confirmar recepción de artículos"}
            </DialogTitle>
            <DialogDescription>
              {dialog === "cancel"
                ? "Se devolverán las existencias al inventario y se conservará el historial."
                : "La confirmación quedará registrada con tu cuenta y la fecha del servidor."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Observaciones">
              <Textarea
                required={dialog !== "accepted"}
                maxLength={1500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialog("")}
              >
                Cancelar
              </Button>
              <Button type="submit">Confirmar</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
