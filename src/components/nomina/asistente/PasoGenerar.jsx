"use client";

// (05/12/2026) Paso 3 «Generar» del asistente «Nueva nómina»: resumen y «Generar nómina (borrador)» con el endpoint de
// siempre (POST /checador/nomina/periodos: calcula y crea el borrador). Después se abre la ficha de la nómina.
// Si hay sueldos por revisar, el backend no la crea: el aviso abre «Revisar sueldos» aquí mismo, sin salir.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSnackbar } from "notistack";
import { Info } from "lucide-react";
import axios from "@/lib/axios";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import AvisoSueldosPorRevisar from "@/components/nomina/AvisoSueldosPorRevisar";
import { mensajeError } from "@/components/nomina/comun";
import { textoPeriodo } from "@/lib/nomina/asistente.mjs";

export default function PasoGenerar({ estado, idEmpresa, previa, sinResolver, sueldos, alVolver, alRevisarSueldos }) {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const [creando, setCreando] = useState(false);
  const [bloqueo, setBloqueo] = useState([]);
  const personas = previa.data?.entran ?? 0;
  const porRevisar = bloqueo.length ? bloqueo : sueldos;

  const generar = async () => {
    setCreando(true);
    try {
      const r = await axios.post("/checador/nomina/periodos", { id_empresa: idEmpresa, periodicidad: estado.periodicidad, fecha_inicio: estado.desde, fecha_fin: estado.hasta });
      const fuera = r.data.fuera_del_periodo?.length ?? 0;
      enqueueSnackbar(fuera ? `Nómina creada en borrador. ${fuera === 1 ? "No entró 1 persona" : `No entraron ${fuera} personas`}: revisa quién y por qué en el aviso.` : "Nómina creada en borrador.",
        { variant: fuera ? "warning" : "success" });
      router.push(`/panel/nomina/${r.data.id}`);
    } catch (e) {
      if (e?.response?.data?.codigo === "SUELDOS_POR_REVISAR") setBloqueo(e.response.data.personas ?? []);
      else enqueueSnackbar(mensajeError(e, "No se pudo crear la nómina."), { variant: "error" });
      setCreando(false);
    }
  };

  return (
    <section aria-label="Generar la nómina" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5" data-paso-generar>
      <p className="m-0 flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-[13px] text-blue-900" data-resumen-generar>
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span>
          Listo para generar: {personas === 1 ? "1 persona" : `${personas} personas`} · {textoPeriodo(estado)} ·{" "}
          {sinResolver ? `${sinResolver} ${sinResolver === 1 ? "pendiente sin resolver (se calcula como está)" : "pendientes sin resolver (se calculan como están)"}` : "sin pendientes"}.
        </span>
      </p>
      {porRevisar.length ? <div className="mt-3"><AvisoSueldosPorRevisar personas={porRevisar} accion="crear" onRevisar={() => { setBloqueo([]); alRevisarSueldos(); }} /></div> : null}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <BotonTexto Icono={false} onClick={alVolver} data-volver-revisar>← Volver a revisar</BotonTexto>
        <BotonTexto variante="primario" Icono={false} disabled={creando || !idEmpresa || porRevisar.length > 0} onClick={generar} data-generar>
          {creando ? "Calculando…" : "Generar nómina (borrador)"}
        </BotonTexto>
      </div>
      <p className="mb-0 mt-3 text-[12.5px] text-slate-700">Queda en borrador: puedes ajustar recibos, corregir asistencia y «Recalcular» cuantas veces quieras antes de enviarla a autorizar.</p>
    </section>
  );
}
