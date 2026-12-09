"use client";
// «Traer personas del reloj» en la ficha de un reloj ZKTeco (16/01/2027, maqueta aprobada). El botón pide la lista al
// reloj (POST …/usuarios-reloj/leer: el servidor encola DATA QUERY USERINFO) y la ficha pregunta cada SONDEO_MS mientras
// espera; cuando llega, avisa y lleva a «Personas del reloj». Si el reloj nunca se ha comunicado o su última señal es
// vieja, el botón queda gris con «Conecta el reloj primero» y el enlace a la guía. Reglas y textos:
// src/lib/relojes/traerReloj.mjs.
import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { Download, Users } from "lucide-react";
import axios from "@/lib/axios";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { SONDEO_MS, apiPersonasReloj, mensajeError, puedeTraer, textoLectura } from "@/lib/relojes/traerReloj.mjs";

const pedir = (url) => axios.get(url).then((r) => r.data);

/**
 * Estado de las personas del reloj (id ZKTeco; null = no aplica). Pregunta cada SONDEO_MS mientras la lectura está en
 * camino. Devuelve { datos, error, cargando, traer(), pidiendo, recargar }.
 */
export function useLecturaReloj(id) {
  const url = id ? apiPersonasReloj(id) : null;
  const { data, error, isLoading, mutate } = useSWR(url, pedir, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
    refreshInterval: (d) => (d && d.lectura && d.lectura.terminado === false ? SONDEO_MS : 0),
  });
  const [pidiendo, setPidiendo] = useState(false);
  // Aviso al llegar la lista (solo si se vio esperando en esta pantalla).
  const antes = useRef(null);
  useEffect(() => {
    const e = data?.lectura?.estado;
    if (antes.current && ["esperando", "leyendo"].includes(antes.current) && e === "lista") {
      enqueueSnackbar(textoLectura(data.lectura, data.resumen?.total ?? 0).titulo, { variant: "success" });
    }
    antes.current = e ?? null;
  }, [data]);
  const traer = async () => {
    setPidiendo(true);
    try {
      await axios.post(`${apiPersonasReloj(id)}/leer`, {});
      await mutate();
    } catch (e) {
      enqueueSnackbar(mensajeError(e, "No se pudo pedir la lista al reloj."), { variant: "error" });
      await mutate();
    } finally {
      setPidiendo(false);
    }
  };
  return { datos: data ?? null, error, cargando: isLoading, traer, pidiendo, recargar: () => mutate() };
}

/** Botón «Traer personas del reloj» / «Volver a leer» / «Conecta el reloj primero» (gris). */
export function BotonTraer({ lectura, variante = "primario", ...resto }) {
  const p = puedeTraer(lectura.datos);
  return (
    <BotonTexto variante={variante} Icono={Download} disabled={!p.puede || lectura.pidiendo} onClick={lectura.traer}
      title={p.ayuda ?? undefined} data-traer-reloj={p.motivo ?? "listo"} {...resto}>
      {lectura.pidiendo ? "Pidiendo la lista…" : p.texto}
    </BotonTexto>
  );
}

/** «Pidiendo la lista al reloj…» con su giro (la lectura va en camino). */
export function Esperando({ texto }) {
  return (
    <div role="status" data-lectura="esperando" className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-4 text-[13px] text-slate-900">
      <span aria-hidden="true" className="h-6 w-6 shrink-0 animate-spin rounded-full border-[3px] border-blue-100 border-t-[#2563eb]" />
      <span className="min-w-0"><b className="font-semibold">{texto.titulo}</b><br /><span className="text-slate-700">{texto.detalle}</span></span>
    </div>
  );
}

/**
 * Lo que va en la ficha debajo de la franja: aviso de «Conecta el reloj primero» con la guía, la espera o el resultado
 * de la última lectura con el enlace a «Personas del reloj».
 */
export function AvisoLectura({ lectura, hrefPersonas, guia }) {
  const d = lectura.datos;
  if (!d) return null;
  const p = puedeTraer(d);
  if (p.motivo === "sin_migracion") return null; // el botón ya lo explica (title); no se llena la ficha de avisos
  if (p.motivo === "sin_senal") {
    return (
      <div data-aviso-traer="sin_senal">
        <AvisoFicha accion={{ texto: "Ver la guía", href: guia }}>
          <b>Conecta el reloj primero.</b> {p.ayuda} «Traer personas del reloj» se activa en cuanto el reloj se comunica con ADAMIA.
        </AvisoFicha>
      </div>
    );
  }
  const t = textoLectura(d.lectura, d.resumen?.total ?? 0);
  if (!t) return null;
  if (t.tono === "espera") return <Esperando texto={t} />;
  if (t.tono === "exito") {
    return (
      <div role="status" data-lectura="lista" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-green-200 bg-white px-4 py-3 text-[13px] text-slate-900">
        <span className="min-w-0"><b className="font-semibold">{t.titulo}.</b> <span className="text-slate-700">{t.detalle}</span></span>
        <BotonTexto variante="primario" Icono={Users} href={hrefPersonas}>Ver personas del reloj</BotonTexto>
      </div>
    );
  }
  return (
    <div data-lectura={d.lectura?.estado}>
      <AvisoFicha tono={t.tono === "error" ? "error" : "aviso"}><b>{t.titulo}.</b> {t.detalle}</AvisoFicha>
    </div>
  );
}

