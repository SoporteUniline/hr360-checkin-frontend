"use client";

// Documentos del candidato (18/12/2026, mockup aprobado «CandidatoDocumentos»): antes de contratar, RH le pide sus
// documentos con la misma liga de Inducción (solo documentos) y los revisa aquí con la misma revisión de Nuevos ingresos.
// Al contratar, ese proceso pasa a Nuevos ingresos con lo ya aprobado. Backend: modules/induccion/services/candidatos.js.
import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { Copy, ExternalLink, FileText, MessageCircle } from "lucide-react";
import { AvisoFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { Button } from "@/components/ui/button";
import axios from "@/lib/axios";
import { API, RUTA_PLANTILLAS, RUTA_TABLERO } from "@/lib/induccion/induccion.mjs";
import { errorDe, get, opcionesSwr } from "@/components/induccion/comun";
import { Revision } from "@/components/induccion/DetalleIngreso";
import { estadoDocumentos, urlWhatsappDocumentos } from "@/lib/reclutamiento/documentosCandidato.mjs";
import { formatDate, formatDateTime } from "@/lib/reclutamiento/model";

const BOTON = "h-9 rounded-xl text-[13px]";

/** Lo comparten la pestaña Documentos y «Contratar» (misma llave: una sola petición). */
export function useDocumentosCandidato(idPostulacion, idEmpresa) {
  const llave = idPostulacion && idEmpresa ? `${API}/candidatos/${idPostulacion}?empresa=${idEmpresa}` : null;
  const r = useSWR(llave, get, opcionesSwr);
  return { ...r, proceso: r.data?.proceso ?? null, estado: estadoDocumentos(r.data?.proceso ?? null) };
}

export default function DocumentosCandidato({ person, vacancy, idEmpresa, empresa }) {
  const { enqueueSnackbar } = useSnackbar();
  const { proceso, estado, error, isLoading, mutate } = useDocumentosCandidato(person.id, idEmpresa);
  const [ocupado, setOcupado] = useState(false);
  const [falla, setFalla] = useState("");
  const cerrada = ["hired", "rejected"].includes(person.stage);

  const pedir = async () => {
    setOcupado(true);
    setFalla("");
    try {
      await axios.post(`${API}/candidatos/${person.id}`, { empresa: idEmpresa });
      await mutate();
      enqueueSnackbar("Listo: copia la liga o mándasela por WhatsApp.", { variant: "success" });
    } catch (e) {
      setFalla(e?.response?.data?.codigo === "SIN_PLANTILLA" ? "SIN_PLANTILLA" : errorDe(e));
    } finally {
      setOcupado(false);
    }
  };
  // Liga nueva (la anterior sigue sirviendo). La pestaña de WhatsApp se abre en el clic para que el navegador no la bloquee.
  const compartir = async (modo) => {
    const ventana = modo === "whatsapp" ? window.open("", "_blank") : null;
    if (ventana) ventana.opener = null;
    setOcupado(true);
    try {
      const { data } = await axios.post(`${API}/candidatos/${person.id}/liga`, { empresa: idEmpresa });
      if (modo === "whatsapp") {
        const url = urlWhatsappDocumentos({ telefono: person.phone, nombre: person.name, vacante: vacancy?.title, empresa, liga: data.liga });
        if (url && ventana) ventana.location.href = url;
        else { ventana?.close(); enqueueSnackbar(url ? "Permite las ventanas emergentes para abrir WhatsApp." : "No tiene un celular válido: copia la liga.", { variant: "warning" }); }
      } else {
        await navigator.clipboard.writeText(data.liga);
        enqueueSnackbar("Liga copiada.", { variant: "success" });
      }
      await mutate();
    } catch (e) {
      ventana?.close();
      enqueueSnackbar(errorDe(e, "No se pudo generar la liga."), { variant: "error" });
    } finally {
      setOcupado(false);
    }
  };

  const codigo = error?.response?.data?.codigo;
  if (codigo === "MODULO_INACTIVO" || codigo === "SIN_PERMISO") {
    return (
      <SeccionFicha primera titulo="Documentos" data-documentos-candidato="inactivo">
        <AvisoFicha>Para pedirle documentos activa <b>Inducción digital</b> (usa la lista de tu plantilla de inducción).</AvisoFicha>
      </SeccionFicha>
    );
  }
  if (error) return <SeccionFicha primera titulo="Documentos"><AvisoFicha tono="error">{errorDe(error, "No se pudieron cargar sus documentos.")}</AvisoFicha></SeccionFicha>;
  if (isLoading) return <p className="m-0 text-[13px] text-slate-500" role="status">Cargando documentos…</p>;

  if (estado.tipo === "sin_pedir" || (estado.tipo === "cerrado" && !cerrada)) {
    return (
      <SeccionFicha
        primera
        titulo="Documentos"
        subtitulo="Pídele sus documentos con la lista de tu plantilla de inducción. Le compartes una liga y los sube desde su celular."
        data-documentos-candidato={estado.tipo}
      >
        {falla === "SIN_PLANTILLA" ? (
          <AvisoFicha accion={<Link className="font-semibold underline" href={RUTA_PLANTILLAS}>Crear plantilla</Link>}>
            Tu empresa aún no tiene una plantilla de inducción que aplique a esta vacante.
          </AvisoFicha>
        ) : falla ? <AvisoFicha tono="error">{falla}</AvisoFicha> : null}
        <div className="mt-3">
          <Button className={BOTON} onClick={pedir} loading={ocupado} disabled={ocupado || cerrada} data-pedir-documentos="">
            <FileText className="h-4 w-4" aria-hidden="true" />
            {estado.tipo === "cerrado" ? "Volver a pedir documentos" : "Pedir documentos"}
          </Button>
          {cerrada ? <p className="m-0 mt-2 text-[13px] text-slate-500">{person.stage === "hired" ? "Ya está contratado." : "Está descartado."}</p> : null}
        </div>
      </SeccionFicha>
    );
  }
  if (estado.tipo === "en_ingreso") {
    return (
      <SeccionFicha primera titulo="Documentos" data-documentos-candidato="en_ingreso">
        <AvisoFicha tono="exito" accion={<Link className="inline-flex items-center gap-1 font-semibold underline" href={`${RUTA_TABLERO}/${proceso.id}`}><ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />Abrir en Nuevos ingresos</Link>}>
          Ya está en Nuevos ingresos con sus documentos.
        </AvisoFicha>
      </SeccionFicha>
    );
  }
  if (estado.tipo === "cerrado") {
    return (
      <SeccionFicha primera titulo="Documentos" data-documentos-candidato="cerrado">
        <AvisoFicha>Lo descartaste: su liga se cerró y sus documentos se borran 30 días después{proceso.cancelado_en ? ` (desde el ${formatDate(proceso.cancelado_en)})` : ""}.</AvisoFicha>
      </SeccionFicha>
    );
  }

  const enviada = proceso.invitado_en ? `Le pediste sus documentos el ${formatDate(proceso.invitado_en)}` : "Le pediste sus documentos";
  const abierta = proceso.ultimo_acceso_en ? `entró el ${formatDateTime(proceso.ultimo_acceso_en)}` : "aún no abre la liga";
  return (
    <div className="space-y-4" data-documentos-candidato="pidiendo">
      <SeccionFicha
        primera
        titulo="Documentos que le pedimos"
        subtitulo={`Lista de tu plantilla de inducción «${proceso.plantilla_nombre}».`}
        acciones={<Link href={RUTA_PLANTILLAS} className="text-[13px] font-semibold text-[#2563eb] hover:underline">Cambiar qué se pide</Link>}
      >
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <b className="block text-[14px] text-slate-900" data-resumen-documentos="">{estado.resumen}</b>
            <span className="text-[13px] text-slate-600">{enviada} · {abierta}{proceso.vence_en ? ` · la liga vence el ${formatDate(proceso.vence_en)}` : ""}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className={BOTON} onClick={() => compartir("copiar")} disabled={ocupado} data-copiar-liga="">
              <Copy className="h-4 w-4" aria-hidden="true" />Copiar liga
            </Button>
            <Button variant="outline" className={BOTON} onClick={() => compartir("whatsapp")} disabled={ocupado || !person.phone} data-recordar-whatsapp="">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />Recordarle por WhatsApp
            </Button>
          </div>
        </div>
      </SeccionFicha>
      <Revision p={proceso} idEmpresa={idEmpresa} alCambiar={mutate} />
      <p className="m-0 text-[13px] text-slate-600">
        Al tocar «Contratar» pasa a Nuevos ingresos con estos documentos ya aprobados: no se le vuelven a pedir. Si lo descartas, sus
        documentos se borran a los 30 días. Puedes contratarlo aunque falten los opcionales.
      </p>
    </div>
  );
}
