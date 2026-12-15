"use client";

// Importar contactos al newsletter con DOBLE CONFIRMACIÓN (05/12/2026, docs/marketing-rh.md). Solo Admin. Un CSV o Excel
// (nombre, correo, empresa, origen, fecha_consentimiento opcional) → revisión → importar. Nadie recibe boletines por ser
// importado: a cada uno le llega UNA vez «Confirma que quieres recibir Gente que Suma» y solo quien confirma se suscribe.
// Las bajas nunca se tocan. Cada importación queda registrada (quién, cuándo, archivo y conteos).
import { useState } from "react";
import useSWR from "swr";
import Cookies from "js-cookie";
import { enqueueSnackbar } from "notistack";
import { fetcherWithToken } from "@/lib/fetcher";
import { ACCIONES, ORIGENES, archivoValido, porConfirmar, textoResumen } from "@/lib/newsletter/marketing.mjs";
import { fechaLarga } from "@/lib/newsletter/reglas.mjs";
import { API, Aviso, CAMPO, Insignia, PRIMARIO, SECUNDARIO, TARJETA, pedir } from "./ui";

async function subir(ruta, archivo, origen) {
  const datos = new FormData();
  datos.append("origen", origen);
  datos.append("archivo", archivo);
  const r = await fetch(`${API}${ruta}`, { method: "POST", headers: { Authorization: `Bearer ${Cookies.get("token")}` }, body: datos });
  const cuerpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(cuerpo.error || "No se pudo leer el archivo.");
  return cuerpo;
}

export default function Contactos() {
  const { data, mutate } = useSWR("/checador/newsletter/marketing", fetcherWithToken);
  const [archivo, setArchivo] = useState(null);
  const [origen, setOrigen] = useState("evento");
  const [revision, setRevision] = useState(null);
  const [importado, setImportado] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const c = data?.contactos;
  const cfg = data?.configuracion;

  const revisar = async () => {
    if (!archivoValido(archivo)) { setError("Elige un archivo .csv o .xlsx de hasta 2 MB."); return; }
    setError(""); setOcupado(true); setImportado(null);
    try { setRevision(await subir("/contactos/revisar", archivo, origen)); } catch (e) { setError(e.message); setRevision(null); } finally { setOcupado(false); }
  };
  const importar = async () => {
    setOcupado(true);
    try { const r = await subir("/contactos/importar", archivo, origen); setImportado(r); setRevision(null); enqueueSnackbar("Contactos importados. Ninguno recibe boletines hasta que confirme.", { variant: "success" }); mutate(); } catch (e) { setError(e.message); } finally { setOcupado(false); }
  };
  const enviar = async () => {
    setOcupado(true);
    try { const r = await pedir("/contactos/confirmaciones", { method: "POST" }); enqueueSnackbar(r.mensaje, { variant: "info" }); setTimeout(() => mutate(), 2000); } catch (e) { enqueueSnackbar(e.message, { variant: "error" }); } finally { setOcupado(false); }
  };

  return (
    <div className="grid min-w-0 gap-6" data-vista="contactos">
      {c && !c.disponible ? <Aviso tono="peligro" titulo="Falta la migración">{c.aviso}</Aviso> : null}
      <section className={TARJETA} aria-labelledby="titulo-importar">
        <h2 id="titulo-importar" className="text-[1.25rem] font-bold">Importar contactos</h2>
        <p className="text-[#4B5563]">Sube un CSV o Excel con las columnas <b>nombre, correo, empresa, origen</b> (cliente, evento, contacto u otro) y, si la tienes, <b>fecha_consentimiento</b>. Nadie recibirá boletines por ser importado: a cada persona le llega una sola vez un correo para confirmar, y solo quien confirma se suscribe. Quien se dio de baja nunca se vuelve a suscribir.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid min-w-0 gap-1">
            <label htmlFor="contactos-archivo" className="font-bold">Archivo (.csv o .xlsx, hasta 2 MB)</label>
            <input id="contactos-archivo" type="file" accept=".csv,.xlsx" className={`${CAMPO} h-12 py-2`} onChange={(e) => { setArchivo(e.target.files?.[0] ?? null); setRevision(null); setImportado(null); }} />
          </div>
          <div className="grid min-w-0 gap-1">
            <label htmlFor="contactos-origen" className="font-bold">¿De dónde vienen? (si el archivo no lo dice)</label>
            <select id="contactos-origen" className={`${CAMPO} h-12`} value={origen} onChange={(e) => { setOrigen(e.target.value); setRevision(null); }}>{ORIGENES.map((o) => <option key={o.id} value={o.id}>{o.texto}</option>)}</select>
          </div>
        </div>
        {error ? <p role="alert" className="font-bold text-[#B91C1C]">{error}</p> : null}
        <div><button type="button" className={SECUNDARIO} onClick={revisar} disabled={ocupado || !archivo}>{ocupado && !revision ? "Revisando…" : "Revisar archivo"}</button></div>
        {revision ? (
          <div className="grid gap-3" data-revision="lista">
            <ul className="grid list-disc gap-1 pl-6">{textoResumen(revision.resumen).map((t) => <li key={t}>{t}</li>)}</ul>
            <div className="overflow-x-auto rounded-xl border border-[#E5E9F2]">
              <table className="w-full min-w-[640px] text-left">
                <thead className="bg-[#F8FAFC]"><tr><th scope="col" className="p-3 font-bold" style={{ fontSize: 16 }}>Fila</th><th scope="col" className="p-3 font-bold" style={{ fontSize: 16 }}>Correo</th><th scope="col" className="p-3 font-bold" style={{ fontSize: 16 }}>Nombre</th><th scope="col" className="p-3 font-bold" style={{ fontSize: 16 }}>Qué pasará</th></tr></thead>
                <tbody>{revision.filas.slice(0, 50).map((f) => (
                  <tr key={f.fila} className="border-t border-[#E5E9F2]"><td className="p-3">{f.fila}</td><td className="break-all p-3">{f.correo ?? "—"}</td><td className="p-3">{f.nombre ?? "—"}</td><td className="p-3"><Insignia tono={ACCIONES[f.accion]?.tono} envolver>{ACCIONES[f.accion]?.texto ?? f.accion}</Insignia>{f.motivo ? <span className="block text-[#B91C1C]">{f.motivo}</span> : null}</td></tr>
                ))}</tbody>
              </table>
            </div>
            {revision.filas.length > 50 ? <p className="text-[#4B5563]">Se muestran las primeras 50 filas.</p> : null}
            <div><button type="button" className={PRIMARIO} onClick={importar} disabled={ocupado || !porConfirmar(revision.resumen)}>{ocupado ? "Importando…" : `Importar y dejar ${porConfirmar(revision.resumen)} por confirmar`}</button></div>
          </div>
        ) : null}
        {importado ? <Aviso tono="exito" titulo="Importación lista">{textoResumen(importado.resumen)[0]} Ahora envía las confirmaciones.</Aviso> : null}
      </section>

      {c?.disponible ? (
        <section className={TARJETA} aria-labelledby="titulo-confirmaciones">
          <h2 id="titulo-confirmaciones" className="text-[1.25rem] font-bold">Confirmaciones</h2>
          <div className="grid gap-3 sm:grid-cols-4">
            {[["Por enviar", c.confirmaciones.pendientes], ["Enviadas", c.confirmaciones.enviadas], ["Confirmaron", c.confirmaciones.confirmadas], ["Fallidas u omitidas", c.confirmaciones.fallidas + c.confirmaciones.omitidas]].map(([t, n]) => (
              <div key={t} className="rounded-2xl border border-[#D8DEEB] p-4"><p className="text-[#4B5563]">{t}</p><p className="text-[1.75rem] font-bold">{Number(n).toLocaleString("es-MX")}</p></div>
            ))}
          </div>
          {!cfg?.resend?.configurado ? <Aviso tono="alerta" titulo="Falta configurar Resend">Sin Resend no se pueden enviar las confirmaciones.</Aviso> : null}
          {!cfg?.enlaces_firmados ? <Aviso tono="alerta" titulo="Falta el secreto de los enlaces">Configura NEWSLETTER_TOKEN_SECRET (o JWT_SECRET) en el servidor.</Aviso> : null}
          <div><button type="button" className={PRIMARIO} onClick={enviar} disabled={ocupado || !c.confirmaciones.pendientes || !cfg?.resend?.configurado || !cfg?.enlaces_firmados}>Enviar {c.confirmaciones.pendientes} confirmaciones (lotes de 100)</button></div>
          {c.importaciones?.length ? (
            <div className="grid gap-2">
              <h3 className="font-bold">Importaciones (auditoría)</h3>
              <ul className="grid gap-2">{c.importaciones.map((i) => (
                <li key={i.id} className="rounded-xl border border-[#E5E9F2] p-3"><b className="break-words">{i.archivo || "archivo"}</b> · {ORIGENES.find((o) => o.id === i.origen)?.texto ?? i.origen} · {fechaLarga(String(i.creado_en).replace("T", " ").slice(0, 16))} · {i.por || "—"}<br /><span className="text-[#4B5563]">{i.nuevos} nuevos · {i.existentes} por confirmar · {i.suscritos} ya suscritos · {i.bajas} bajas respetadas · {i.invalidos} inválidos</span></li>
              ))}</ul>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
