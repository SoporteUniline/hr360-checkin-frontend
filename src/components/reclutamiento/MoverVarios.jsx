"use client";

// «Mover varios» (F1 · OT-003): barra con la selección, «Mover a…», «Descartar» y «Quitar selección». El servidor mueve
// cada una con su historial y responde cuáles omitió y por qué; aquí se muestra el resumen (resumenMovidos).
import { useState } from "react";
import { ArrowRight, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import * as api from "@/lib/reclutamiento/api";
import { VISTA_A_ETAPA } from "@/lib/reclutamiento/adaptador.mjs";
import { resumenMovidos, separarSeleccion } from "@/lib/reclutamiento/candidatos.mjs";
import { STAGES } from "@/lib/reclutamiento/model";
import { Field, Modal } from "./RecruitmentUI";
import { DialogoDescartar } from "./ProcesoWhatsapp";

const ETAPAS_GRUPO = STAGES.filter((stage) => !["hired", "rejected"].includes(stage.id));

function DialogoMover({ cantidad, onConfirm, onClose }) {
  const [etapa, setEtapa] = useState("review");
  const [busy, setBusy] = useState(false);
  const confirmar = async () => {
    setBusy(true);
    const ok = await onConfirm(etapa);
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <Modal
      title={`Mover ${cantidad} ${cantidad === 1 ? "candidato" : "candidatos"}`}
      description="Cada uno queda con su historial. Si alguno ya está en esa etapa o ya fue contratado, se omite y te decimos cuál."
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancelar</Button>
          <Button onClick={confirmar} loading={busy} disabled={busy} data-confirmar-mover="">
            <ArrowRight size={14} /> Mover
          </Button>
        </>
      }
    >
      <Field label="Etapa" hint="Para contratar, abre a cada persona: «Contratar» crea su ficha de empleado.">
        {(props) => (
          <select {...props} value={etapa} onChange={(event) => setEtapa(event.target.value)} data-etapa-varios="">
            {ETAPAS_GRUPO.map((stage) => (
              <option key={stage.id} value={stage.id}>{stage.singular}</option>
            ))}
          </select>
        )}
      </Field>
    </Modal>
  );
}

export default function MoverVarios({ seleccion, onLimpiar, onTerminar, failure }) {
  const [dialogo, setDialogo] = useState(null);
  const [resultado, setResultado] = useState(null);
  const n = seleccion.size;
  const mover = async (stage, motivo) => {
    const { ids, omitidos: locales } = separarSeleccion(seleccion);
    const nombres = new Map([...seleccion.values()].map((c) => [String(c.id), c.name]));
    const etiqueta = STAGES.find((item) => item.id === stage)?.singular || stage;
    try {
      const r = ids.length ? await api.moverVarias(ids, VISTA_A_ETAPA[stage], motivo) : { movidos: [], omitidos: [] };
      setResultado(resumenMovidos({ movidos: r.movidos, omitidos: [...locales, ...(r.omitidos || [])] }, etiqueta, nombres));
      onLimpiar();
      await onTerminar?.();
      return true;
    } catch (cause) {
      failure(cause, "No se pudieron mover. Intenta de nuevo.");
      return false;
    }
  };
  return (
    <>
      {resultado ? (
        <AvisoFicha tono={resultado.detalles.length ? "aviso" : "exito"} accion={{ texto: "Entendido", onClick: () => setResultado(null) }}>
          <span data-resultado-varios="">
            <strong className="font-semibold">{resultado.titulo}.</strong>
            {resultado.detalles.length ? ` Se omitieron: ${resultado.detalles.join(" · ")}.` : null}
          </span>
        </AvisoFicha>
      ) : null}
      {n ? (
        <div
          role="region"
          aria-label="Acciones con varios candidatos"
          data-barra-varios=""
          className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-[13px] text-slate-800 shadow-sm"
        >
          <b className="mr-auto font-semibold tabular-nums">{n} {n === 1 ? "seleccionado" : "seleccionados"}</b>
          <Button variant="outline" className="h-11 rounded-xl md:h-9" onClick={() => setDialogo("mover")}>
            <ArrowRight className="h-4 w-4" aria-hidden="true" /> Mover a…
          </Button>
          <Button variant="outline" className="h-11 rounded-xl border-red-200 text-red-700 hover:bg-red-50 md:h-9" onClick={() => setDialogo("descartar")}>
            <XCircle className="h-4 w-4" aria-hidden="true" /> Descartar
          </Button>
          <Button variant="ghost" className="h-11 rounded-xl md:h-9" onClick={onLimpiar}>Quitar selección</Button>
        </div>
      ) : null}
      {dialogo === "mover" ? (
        <DialogoMover cantidad={n} onClose={() => setDialogo(null)} onConfirm={(stage) => mover(stage)} />
      ) : null}
      {dialogo === "descartar" ? (
        <DialogoDescartar
          name={`${n} ${n === 1 ? "candidato" : "candidatos"}`}
          whatsapp={[...seleccion.values()].some((c) => c.origin === "whatsapp")}
          onClose={() => setDialogo(null)}
          onConfirm={(motivo) => mover("rejected", motivo)}
        />
      ) : null}
    </>
  );
}
