"use client";

// «Avisar por WhatsApp a» (docs/newsletter.md del backend): los celulares del equipo de ADAMIA que reciben el aviso de
// nuevo prospecto y de boletín listo. Se guardan en la base (GET/PUT /checador/prospectos/ajustes/avisos), no en el código.
// (05/12/2026, estándar del panel) Ya no es una sección grande al pie de la lista: es una VentanaChica que se abre desde
// el menú «⋯» del encabezado de Prospectos. Mismas reglas, misma llamada.
import { useEffect, useState } from "react";
import useSWR from "swr";
import Cookies from "js-cookie";
import { enqueueSnackbar } from "notistack";
import { X } from "lucide-react";
import { fetcherWithToken } from "@/lib/fetcher";
import { celularLegible } from "@/lib/prospectos/reglas.mjs";
import { MAX_AVISOS, validarCelulares } from "@/lib/newsletter/reglas.mjs";
import { CampoFormulario, Nota, VentanaChica } from "@/components/formulario";
import { BotonAccion, BotonTexto } from "@/components/tabla/estandar/Acciones";

const API = `${process.env.NEXT_PUBLIC_RUTA_BACKEND ?? ""}/checador/prospectos/ajustes/avisos`;

export default function AvisosWhatsapp({ abierta, alCambiar }) {
  const { data, error, mutate } = useSWR("/checador/prospectos/ajustes/avisos", fetcherWithToken);
  const [lista, setLista] = useState([""]);
  const [mensaje, setMensaje] = useState("");
  const [guardando, setGuardando] = useState(false);
  useEffect(() => {
    if (data?.whatsapp) setLista(data.whatsapp.length ? data.whatsapp.map(celularLegible) : [""]);
  }, [data, abierta]);
  useEffect(() => { if (abierta) setMensaje(""); }, [abierta]);

  const guardar = async () => {
    const v = validarCelulares(lista);
    if (v.error) { setMensaje(v.error); return; }
    setMensaje("");
    setGuardando(true);
    try {
      const r = await fetch(API, { method: "PUT", headers: { Authorization: `Bearer ${Cookies.get("token")}`, "content-type": "application/json" }, body: JSON.stringify({ whatsapp: v.lista }) });
      const cuerpo = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(cuerpo.error || "No se pudo guardar.");
      enqueueSnackbar(v.lista.length ? "Listo: se avisará a esos celulares." : "Listo: ya no se avisará por WhatsApp.", { variant: "success" });
      await mutate();
      alCambiar(false);
    } catch (e) {
      setMensaje(e.message);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <VentanaChica abierta={abierta} alCambiar={alCambiar} titulo="Avisar por WhatsApp a" textoGuardar="Guardar celulares"
      alGuardar={guardar} guardando={guardando} deshabilitado={data?.disponible === false}
      descripcion={`Cuando alguien nuevo deja sus datos (y cuando el boletín semanal está listo) llega un WhatsApp a estos celulares. Hasta ${MAX_AVISOS}, con lada del país.`}>
      <div className="flex flex-col gap-4" data-seccion="avisos-whatsapp">
        {error ? <Nota tono="error" role="alert">{error?.response?.data?.error || "No se pudieron cargar los avisos."}</Nota> : null}
        {data?.aviso ? <Nota tono="aviso" role="status">{data.aviso}</Nota> : null}
        {lista.map((c, i) => (
          <div key={i} className="flex items-end gap-2">
            <CampoFormulario id={`aviso-celular-${i}`} etiqueta={`Celular ${i + 1}`} className="flex-1">
              {(p) => <input {...p} type="tel" inputMode="tel" autoComplete="off" placeholder="+52 55 1234 5678" value={c} maxLength={25} onChange={(e) => setLista((l) => l.map((x, j) => (j === i ? e.target.value : x)))} />}
            </CampoFormulario>
            {lista.length > 1 || c ? (
              <BotonAccion accion="quitar" etiqueta="Quitar" Icono={X} tono="rojo" onClick={() => setLista((l) => (l.length > 1 ? l.filter((_, j) => j !== i) : [""]))} />
            ) : null}
          </div>
        ))}
        {mensaje ? <p role="alert" className="m-0 text-[12.5px] font-medium text-red-600">{mensaje}</p> : null}
        {lista.length < MAX_AVISOS ? (
          <BotonTexto variante="secundario" Icono={false} className="self-start" onClick={() => setLista((l) => [...l, ""])}>Agregar otro celular</BotonTexto>
        ) : null}
        <p data-chico className="m-0 text-[12.5px] text-slate-700">Los mensajes salen del número de notificaciones de ADAMIA solo cuando Meta aprueba las plantillas «adamia_prospecto_nuevo» y «adamia_newsletter_revision».</p>
      </div>
    </VentanaChica>
  );
}
