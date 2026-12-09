"use client";

// Redes sociales (solo administradores de ADAMIA). Backend: /api/checador/redes (modules/redes del backend).
// Los artículos del blog automático (y los ebooks, si se encienden) se publican solos en la página de Facebook
// «Adamia.oficial» por Zernio: uno al día como máximo, sin aprobación previa. Si falla se reintenta al día siguiente (3
// veces). Aquí: interruptores, «Publicar el siguiente ahora», la lista con su estado y el enlace a cada post, y reintentar.
// Estándar de listas (docs/estandar-listas.md): encabezado, franja de indicadores, filtros, tabla con su barra arriba.
import { useMemo, useState } from "react";
import useSWR from "swr";
import Cookies from "js-cookie";
import { enqueueSnackbar } from "notistack";
import { ExternalLink, RotateCw, Search, Send } from "lucide-react";
import { fetcherWithToken } from "@/lib/fetcher";
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { BotonTexto, MenuAcciones } from "@/components/tabla/estandar/Acciones";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { Switch } from "@/components/ui/switch";
import {
  BUSCADOR, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, FILA_FILTROS, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import {
  CUENTA_TEXTO, ORDEN_ESTADOS, accionesDe, colorEstado, conteo, estadoPublicacion, fechaCorta, filtrar, textoHorario, textoResumen, textoSiguiente, textoTipo,
} from "@/lib/redes/panel.mjs";

const API = `${process.env.NEXT_PUBLIC_RUTA_BACKEND ?? ""}/checador/redes`;

/** fetch con la sesión; error legible del servidor (con su código y estado HTTP). */
async function pedir(ruta, opciones = {}) {
  const r = await fetch(`${API}${ruta}`, {
    ...opciones,
    headers: { Authorization: `Bearer ${Cookies.get("token")}`, ...(opciones.body ? { "content-type": "application/json" } : {}), ...(opciones.headers ?? {}) },
  });
  const cuerpo = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(cuerpo.error || "No se pudo completar la acción."), { estado: r.status, codigo: cuerpo.codigo });
  return cuerpo;
}

function Interruptor({ id, titulo, ayuda, activo, disabled, alCambiar }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-[13px] font-semibold text-slate-900">{titulo}</span>
        <span className="mt-0.5 block text-[12.5px] text-slate-700">{ayuda}</span>
      </label>
      <Switch id={id} checked={Boolean(activo)} disabled={disabled} onCheckedChange={alCambiar} data-interruptor={id}
        className="mt-0.5 h-6 w-11 data-[state=checked]:bg-[#2563eb] [&>span]:size-5" />
    </div>
  );
}

export default function RedesPanelPage() {
  const { data, error, isLoading, mutate } = useSWR("/checador/redes", fetcherWithToken);
  const publicaciones = useMemo(() => data?.publicaciones ?? [], [data]);
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState("");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState("");
  const cfg = data?.configuracion;
  const ajustes = data?.ajustes;
  const n = conteo(publicaciones);
  const filtrados = filtrar(publicaciones, { texto, estado });
  const visibles = filtrados.slice((pagina - 1) * porPagina, pagina * porPagina);
  const mensajeError = error?.response?.data?.error || error?.message;

  const cambiarAjuste = async (clave, valor) => {
    setOcupado(clave);
    try {
      await pedir("/ajustes", { method: "PUT", body: JSON.stringify({ [clave]: valor }) });
      enqueueSnackbar(clave === "activo" ? (valor ? "Publicación automática encendida." : "Publicación automática apagada.") : (valor ? "Los ebooks se publicarán solos." : "Los ebooks ya no se publican solos."), { variant: "success" });
      mutate();
    } catch (e) {
      enqueueSnackbar(e.message, { variant: "error" });
    } finally {
      setOcupado("");
    }
  };

  const publicarSiguiente = async () => {
    setOcupado("publicar");
    try {
      const r = await pedir("/publicar-siguiente", { method: "POST" });
      const res = r.resultado ?? {};
      enqueueSnackbar(res.estado === "publicado" ? "Se publicó en Facebook." : "Zernio lo está publicando; el estado se actualiza solo.", { variant: res.estado === "publicado" ? "success" : "info" });
      setConfirmar(false);
    } catch (e) {
      enqueueSnackbar(e.message, { variant: e.estado === 409 ? "warning" : "error" });
      setConfirmar(false);
    } finally {
      setOcupado("");
      mutate();
    }
  };

  const reintentar = async (p) => {
    setOcupado(`reintentar-${p.id}`);
    try {
      const r = await pedir(`/${p.id}/reintentar`, { method: "POST" });
      if (r.resultado?.estado === "fallido") enqueueSnackbar(`Volvió a fallar: ${r.error || r.resultado.error}`, { variant: "error" });
      else enqueueSnackbar(r.resultado?.estado === "publicado" ? "Se publicó en Facebook." : "Reintento enviado.", { variant: "success" });
    } catch (e) {
      enqueueSnackbar(e.message, { variant: e.estado === 409 ? "warning" : "error" });
    } finally {
      setOcupado("");
      mutate();
    }
  };

  const sinLlave = cfg && !cfg.llave;
  return (
    <div data-pagina="redes" className="min-w-0 space-y-5">
      <EncabezadoPagina
        titulo="Redes sociales"
        descripcion={<>Los artículos del blog y los ebooks se publican solos en Facebook, uno al día como máximo{ajustes ? <span className="whitespace-nowrap"> ({textoHorario(ajustes)}, hora de la Ciudad de México)</span> : null}.</>}
        acciones={confirmar ? (
          <div className="flex flex-wrap items-center gap-2" data-confirmar>
            <span className="text-[13px] font-semibold text-slate-900">¿Publicar ya en Facebook?</span>
            <BotonTexto variante="secundario" Icono={false} onClick={() => setConfirmar(false)} disabled={ocupado === "publicar"}>Cancelar</BotonTexto>
            <BotonTexto variante="primario" Icono={Send} onClick={publicarSiguiente} disabled={ocupado === "publicar"} data-accion="confirmar-publicar">{ocupado === "publicar" ? "Publicando…" : "Sí, publicar"}</BotonTexto>
          </div>
        ) : (
          <BotonTexto variante="primario" Icono={Send} onClick={() => setConfirmar(true)} disabled={!data?.disponible || sinLlave || !data?.siguiente} data-accion="publicar-siguiente">Publicar el siguiente ahora</BotonTexto>
        )}
      />

      {sinLlave ? <AvisoFicha tono="error">Falta la llave de Zernio (ZERNIO_API_KEY) en el servidor: no se publica nada.</AvisoFicha> : null}
      {cfg && !cfg.cron ? <AvisoFicha>El horario automático está apagado en este servidor (ENABLE_REDES_CRON). Puedes publicar desde aquí.</AvisoFicha> : null}
      {cfg && cfg.cuenta && !cfg.cuenta.es_adamia ? <AvisoFicha tono="error">La cuenta configurada (ZERNIO_ACCOUNT_ID_FACEBOOK) no es la de ADAMIA. Revisa la variable antes de publicar.</AvisoFicha> : null}
      {data && data.disponible === false ? <AvisoFicha>{data.aviso || "Falta correr la migración 20270115_redes_publicaciones.sql."} Mientras, no se publica nada.</AvisoFicha> : null}
      {ajustes && ajustes.disponible === false ? <AvisoFicha>Falta la migración de ajustes del sistema: se usan los ajustes por omisión y no se pueden cambiar.</AvisoFicha> : null}

      {error ? (
        <AvisoFicha tono="error">{mensajeError || "No se pudo cargar Redes sociales."}</AvisoFicha>
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5" aria-labelledby="titulo-cuenta" data-cuenta>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 id="titulo-cuenta" className="m-0 text-[15px] font-bold text-slate-900">Cuenta</h2>
              <span className={etiqueta("info")} data-cuenta-nombre>{CUENTA_TEXTO}</span>
            </div>
            <div className="divide-y divide-slate-100">
              <Interruptor id="activo" titulo="Publicación automática en Facebook" activo={ajustes?.activo} disabled={!ajustes || ajustes.disponible === false || ocupado === "activo"}
                ayuda="Cada artículo nuevo del blog sale solo, sin aprobación. Apagado: nada sale solo (el botón de arriba sigue funcionando)."
                alCambiar={(v) => cambiarAjuste("activo", v)} />
              <Interruptor id="ebooks" titulo="Publicar ebooks automáticamente" activo={ajustes?.ebooks} disabled={!ajustes || ajustes.disponible === false || ocupado === "ebooks"}
                ayuda="Apagado por omisión: el calendario diario de recursos lo publica el Gestor de RS AI. Encendido: cuando no hay artículo nuevo sale el siguiente ebook."
                alCambiar={(v) => cambiarAjuste("ebooks", v)} />
            </div>
            <p className="m-0 mt-3 text-[13px] text-slate-700" data-siguiente>
              <b className="font-semibold text-slate-900">Siguiente:</b> {data ? textoSiguiente(data.siguiente) : "—"}
            </p>
          </section>

          <ResumenFranja
            cargando={isLoading && !data}
            cifra={publicaciones.length}
            etiqueta={<>publicaciones<br />en Facebook</>}
            segmentos={ORDEN_ESTADOS.map((e) => ({ id: e, dato: e, label: textoResumen(e), n: n[e], color: colorEstado(e), activo: estado === e, onClick: () => { setEstado(estado === e ? "" : e); setPagina(1); } }))}
          />
          <div className={FILA_FILTROS}>
            <div className={BUSCADOR}>
              <Search className={BUSCADOR_ICONO} aria-hidden="true" />
              <input type="search" aria-label="Buscar publicación" placeholder="Buscar por título o tipo" value={texto} onChange={(e) => { setTexto(e.target.value); setPagina(1); }}
                className="h-9 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-[16px] text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 sm:text-[13px]" />
            </div>
            {texto || estado ? <button type="button" className="h-9 rounded-xl px-3 text-[13px] font-semibold text-gray-500 hover:text-gray-900" onClick={() => { setTexto(""); setEstado(""); }}>Limpiar</button> : null}
          </div>
          <div className={TARJETA_TABLA}>
            <BarraTabla page={pagina} limit={porPagina} total={filtrados.length} onPageChange={setPagina} onLimitChange={setPorPagina} />
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse" aria-label="Publicaciones en Facebook">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th className={TH}>Fecha</th>
                    <th className={TH}>Tipo</th>
                    <th className={TH_NOMBRE}>Título</th>
                    <th className={TH}>Estado</th>
                    <th className={TH}>Post</th>
                    <th className={TH_ACCIONES}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((p) => {
                    const e = estadoPublicacion(p);
                    const acc = accionesDe(p);
                    return (
                      <tr key={p.id} className={FILA} data-publicacion={p.id}>
                        <td>{fechaCorta(p.fecha)}</td>
                        <td>{textoTipo(p)}</td>
                        <td className={`${CELDA_NOMBRE} max-w-[420px] truncate`} title={p.error ? `${p.titulo ?? ""} — ${p.error}` : p.titulo ?? ""}>{p.titulo || p.referencia}</td>
                        <td><span className={etiqueta(e.tono)} data-estado={p.estado} title={p.error || undefined}>{e.texto}</span></td>
                        <td>{acc.verPost ? <a href={p.url_post} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#2563eb] hover:underline" data-enlace-post>Ver en Facebook<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a> : <span className={SECUNDARIO}>—</span>}</td>
                        <td className={CELDA_ACCIONES}>
                          <MenuAcciones etiqueta={`Acciones de «${p.titulo || p.referencia}»`} acciones={[
                            { accion: "reintentar", etiqueta: ocupado === `reintentar-${p.id}` ? "Reintentando…" : "Reintentar", Icono: RotateCw, onClick: () => reintentar(p), disabled: !acc.reintentar || Boolean(ocupado) || sinLlave },
                            ...(acc.verPost ? [{ accion: "ver", etiqueta: "Ver en Facebook", Icono: ExternalLink, onClick: () => window.open(p.url_post, "_blank", "noopener,noreferrer") }] : []),
                          ]} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!visibles.length ? (
                <p className={SIN_DATOS}>{isLoading ? "Cargando…" : publicaciones.length ? "Ninguna publicación coincide con el filtro." : "Todavía no hay publicaciones. La primera sale cuando el blog publique un artículo nuevo."}</p>
              ) : null}
            </div>
          </div>
          <p className="text-[13px] text-slate-700">Si una publicación falla, se reintenta sola al día siguiente ({cfg?.max_intentos ?? 3} intentos como máximo); al agotarse avisamos por correo a «Avisar por correo a» del blog. Los posts que el Gestor de RS AI hace en la misma cuenta también aparecen aquí.</p>
        </>
      )}
    </div>
  );
}
