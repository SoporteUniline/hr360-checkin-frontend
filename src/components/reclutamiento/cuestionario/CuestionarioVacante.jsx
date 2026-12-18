"use client";

// Cuestionario de una vacante con el servidor (OT-004 · F2b): GET/PUT /reclutamiento/panel/vacantes/:id/cuestionario,
// «Juntar», escalas de la empresa, «Copiar de otra vacante» y sugerencias de la IA para WhatsApp. Reemplaza al
// «Formulario de postulación» y a «Preguntas de la entrevista» (ficha de la vacante y WhatsApp › Enlaces).
import { useState } from "react";
import useSWR from "swr";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CLASE_ENTRADA } from "@/components/whatsapp/controles";
import SugerenciasIA from "@/components/whatsapp/SugerenciasIA";
import * as api from "@/lib/reclutamiento/api";
import { mensajeError } from "@/lib/reclutamiento/adaptador.mjs";
import { aCuerpo, conteos, copiaDe, desdeSugerencia } from "@/lib/reclutamiento/cuestionario.mjs";
import ListaCuestionario from "./ListaCuestionario";

function CopiarDeOtra({ abierto, onCerrar, vacantes, onCopiar }) {
  const [elegida, setElegida] = useState("");
  const [estado, setEstado] = useState({ ocupado: false, error: "" });
  const copiar = async () => {
    if (!elegida) return;
    setEstado({ ocupado: true, error: "" });
    const error = await onCopiar(elegida);
    setEstado({ ocupado: false, error: error || "" });
    if (!error) { setElegida(""); onCerrar(); }
  };
  return (
    <Dialog open={abierto} onOpenChange={(v) => !v && !estado.ocupado && onCerrar()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Copiar de otra vacante</DialogTitle>
          <DialogDescription>Se agregan sus preguntas al final de este cuestionario; puedes editarlas después.</DialogDescription>
        </DialogHeader>
        <label className="grid gap-1 text-sm text-gray-800">
          Vacante
          <select className={`${CLASE_ENTRADA} h-11 md:h-9`} value={elegida} onChange={(e) => setElegida(e.target.value)} data-copiar-de="">
            <option value="">Elige una vacante</option>
            {vacantes.map((v) => <option key={v.id} value={v.id}>{v.title}</option>)}
          </select>
        </label>
        {estado.error ? <p role="alert" className="m-0 text-[13px] font-medium text-red-700">{estado.error}</p> : null}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" className="h-11 rounded-lg md:h-9" onClick={onCerrar} disabled={estado.ocupado}>Cancelar</Button>
          <Button type="button" className="h-11 rounded-lg md:h-9" onClick={copiar} disabled={!elegida || estado.ocupado}>
            {estado.ocupado ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null} Copiar preguntas
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function CuestionarioVacante({ idVacante, empresa, vacantes = [], conIA = true }) {
  const ruta = api.rutaCuestionario(idVacante);
  const { data, error, isLoading, mutate } = useSWR(ruta, api.obtener, { revalidateOnFocus: false });
  const { data: escalas, mutate: mutarEscalas } = useSWR(api.rutaEscalas(empresa), api.obtener, { revalidateOnFocus: false });
  const [copiar, setCopiar] = useState(false);
  const [errorIA, setErrorIA] = useState("");
  const preguntas = data?.preguntas ?? [];

  const guardar = async (lista) => {
    try {
      await mutate(await api.guardarCuestionario(idVacante, lista), { revalidate: false });
      return "";
    } catch (e) {
      return mensajeError(e, "No se guardó el cuestionario. Intenta de nuevo.");
    }
  };
  const juntar = async (ids, separar) => {
    try {
      await mutate(await api.juntarPreguntas(idVacante, ids, separar), { revalidate: false });
      return "";
    } catch (e) {
      return mensajeError(e, "No se pudieron juntar. Intenta de nuevo.");
    }
  };
  const crearEscala = async (cuerpo) => {
    try {
      const escala = await api.crearEscala(empresa, cuerpo);
      mutarEscalas();
      return { escala };
    } catch (e) {
      return { error: mensajeError(e, "No se guardó la escala.") };
    }
  };
  const copiarDe = async (otra) => {
    try {
      const origen = await api.obtener(api.rutaCuestionario(otra));
      if (!origen.preguntas?.length) return "Esa vacante no tiene preguntas propias.";
      return guardar([...preguntas.map(aCuerpo), ...origen.preguntas.map(copiaDe)]);
    } catch (e) {
      return mensajeError(e, "No se pudieron copiar. Intenta de nuevo.");
    }
  };
  const agregarSugeridas = async (elegidas) => {
    setErrorIA(await guardar([...preguntas.map(aCuerpo), ...elegidas.map((s) => aCuerpo(desdeSugerencia(s)))]));
  };

  if (error) {
    return (
      <div role="alert" className="grid gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-[13px] text-red-800">
        {mensajeError(error, "No se pudo cargar el cuestionario.")}
        <Button type="button" variant="outline" className="h-11 w-fit rounded-lg bg-white md:h-9" onClick={() => mutate()}>Reintentar</Button>
      </div>
    );
  }
  if (isLoading || !data) {
    return <p className="m-0 flex items-center gap-2 text-[13px] text-gray-500"><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Cargando cuestionario…</p>;
  }
  const c = conteos(preguntas);
  const otras = vacantes.filter((v) => String(v.id) !== String(idVacante));
  return (
    <>
      <ListaCuestionario
        preguntas={preguntas}
        sugerencias={data.sugerencias ?? []}
        onGuardar={guardar}
        onJuntar={juntar}
        onCopiar={otras.length ? () => setCopiar(true) : null}
        onCrearEscala={empresa ? crearEscala : null}
        escalas={escalas?.escalas ?? []}
        extra={conIA ? (
          <>
            <SugerenciasIA idVacante={idVacante} actuales={c.whatsapp} filtros={c.filtros} onAgregar={agregarSugeridas} />
            {errorIA ? <p role="alert" className="m-0 text-[13px] font-medium text-red-700">{errorIA}</p> : null}
          </>
        ) : null}
      />
      <CopiarDeOtra abierto={copiar} onCerrar={() => setCopiar(false)} vacantes={otras} onCopiar={copiarDe} />
    </>
  );
}
