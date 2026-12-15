"use client";
// Muro de Mi espacio (maqueta «AppFeed», aprobada 27/11/2026 + portada y fijadas, agregados del dueño): foto de portada
// arriba (como la de una página), franja de comunicados por confirmar, publicaciones fijadas (hasta 3) y el resto del
// muro con «Ver más». Notificaciones push (si están configuradas), publicar (queda pendiente de aprobación) y ocultar mi
// cumpleaños. Solo lo que el empleado puede ver (lo decide el servidor). Backend: GET /checador/comunicados/mi/muro.
// La portada, la lista (useFeedMuro + ListaMuro) y la tarjeta (Publicacion) son las mismas del muro del panel
// (MuroPanel.jsx); cambia solo la fuente (fuenteMuro: /mi o /muro).
// (02/12/2026, maqueta «Muro» aprobada) PortadaMuro: la portada del panel a todo lo ancho de la hoja con el logo y el nombre
// de la empresa encima (sin foto, una franja azul). En Mi espacio, el botón verde «Confirmar de leído» de cada tarjeta
// abre la casilla «Leí el comunicado y estoy enterado» aquí mismo (ConfirmarLeido.jsx, la misma del detalle).
import { useState } from "react";
import Link from "next/link";
import useSWR, { useSWRConfig } from "swr";
import { AlertCircle, ChevronRight, ExternalLink, PenSquare } from "lucide-react";
import axios from "@/lib/axios";
import { API_MI, RUTA_PUBLICAR, enlaceSeguro, errorDe, fuenteMuro, iniciales, porConfirmar, rutaPost, textoPendientes } from "@/lib/comunicados/comunicados.mjs";
import { useAuth } from "@/context/AuthContext";
import { Ventana } from "@/components/avisos/Ventana";
import TarjetaMuro, { useHilos } from "./TarjetaMuro";
import ConfirmarLeido from "./ConfirmarLeido";
import AvisosPush from "./AvisosPush";
import useFeedMuro from "./useFeedMuro";
import { AvisoError, Interruptor, get, useZona } from "./comun";

const FUENTE_MI = fuenteMuro("empleado");

/** Portada del muro (como la de una página). acciones: botones encima (p. ej. «Cambiar portada» en el panel). */
export function Portada({ portada, acciones = null }) {
  if (!portada?.url) return acciones ? <div className="relative grid aspect-[16/7] w-full place-items-center overflow-hidden rounded-2xl border border-dashed border-slate-300 bg-slate-100 sm:aspect-[3/1]" data-portada-vacia><span className="text-[15px] text-slate-600">Sin foto de portada</span>{acciones}</div> : null;
  const enlace = enlaceSeguro(portada.enlace);
  const contenido = (
    <>
      {/* Es lo primero que se ve: sin loading="lazy"; decodifica fuera del hilo y con tamaño declarado (la caja ya
          tiene proporción fija, así no salta). El backend no da miniaturas: se usa la foto original. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de S3 */}
      <img src={portada.url} alt={portada.titulo || "Portada del muro"} width={1600} height={700} decoding="async" className="size-full object-cover" />
      {portada.titulo ? (
        <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-black/55 px-4 py-3 text-white">
          <span className="break-words text-lg font-bold leading-tight drop-shadow">{portada.titulo}</span>
          {enlace ? <ChevronRight className="size-5 shrink-0" aria-hidden="true" /> : null}
        </span>
      ) : null}
    </>
  );
  const clase = "relative block aspect-[16/7] w-full overflow-hidden rounded-2xl bg-slate-100 sm:aspect-[3/1]";
  const banner = enlace
    ? <a href={enlace} target="_blank" rel="noopener noreferrer" className={clase} data-portada>{contenido}<span className="sr-only"> (se abre en otra pestaña)</span></a>
    : <div className={clase} data-portada>{contenido}</div>;
  // Los botones van fuera del enlace (un botón dentro de <a> no es válido).
  return acciones ? <div className="relative">{banner}{acciones}</div> : banner;
}

/**
 * Portada del muro del panel (02/12/2026, maqueta «Muro» aprobada): a todo lo ancho de la hoja blanca, pegada arriba
 * (márgenes negativos del relleno de .hoja-panel: 20 px), de 180 a 280 px de alto; la foto cubre la franja y encima, abajo
 * a la izquierda, el logo de la empresa (o sus iniciales), su nombre y «Muro de la empresa». Sin foto: franja azul de
 * marca con lo mismo encima. El candado de diseño no permite degradados: el velo que deja leer el texto es un negro
 * semitransparente parejo. acciones: «Cambiar / Agregar portada» (abajo a la derecha, fuera del enlace).
 */
export function PortadaMuro({ portada, empresa, acciones = null }) {
  const url = portada?.url || null;
  const enlace = url ? enlaceSeguro(portada.enlace) : null;
  const nombre = empresa?.nombre || "Tu empresa";
  const foto = url ? (
    <>
      {/* Es lo primero que se ve: sin loading="lazy"; decodifica fuera del hilo y con tamaño declarado (la franja ya tiene
          alto fijo, así no salta). El backend no da miniaturas: se usa la foto original. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- URL firmada de S3 */}
      <img src={url} alt={portada.titulo || "Portada del muro"} width={1600} height={400} decoding="async" className="absolute inset-0 size-full object-cover" />
      <span aria-hidden="true" className="absolute inset-0 bg-slate-950/35" />
      {portada.titulo ? (
        <span className="absolute left-4 top-4 inline-flex max-w-[calc(100%-2rem)] items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[13px] font-semibold text-slate-900 shadow-sm sm:left-6" data-portada-titulo>
          <span className="truncate">{portada.titulo}</span>{enlace ? <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" /> : null}
        </span>
      ) : null}
    </>
  ) : null;
  const clase = "absolute inset-0 block";
  return (
    <div className="relative -mx-5 -mt-5 mb-5 h-[clamp(180px,24vw,280px)] overflow-hidden rounded-t-[13px] bg-[#1d4ed8] md:rounded-t-[15px]" data-portada-muro>
      {url
        ? (enlace
          ? <a href={enlace} target="_blank" rel="noopener noreferrer" className={clase} data-portada>{foto}<span className="sr-only"> (se abre en otra pestaña)</span></a>
          : <div className={clase} data-portada>{foto}</div>)
        : <div className={clase} data-portada-vacia aria-hidden="true" />}
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center gap-3 text-white sm:bottom-5 sm:left-6 sm:gap-3.5" data-marca-empresa>
        {empresa?.logo
          // eslint-disable-next-line @next/next/no-img-element -- logo de la empresa (URL de S3)
          ? <img src={empresa.logo} alt="" width={64} height={64} decoding="async" className="size-12 shrink-0 rounded-2xl bg-white object-contain p-1 shadow-md sm:size-16" data-logo-empresa />
          : <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white font-titulo text-[17px] font-bold text-[#2563EB] shadow-md sm:size-16 sm:text-[22px]" data-logo-empresa>{iniciales(nombre)}</span>}
        <div className={`min-w-0 ${acciones ? "pr-12 sm:pr-44" : ""}`}>
          <h1 className="m-0 truncate font-titulo text-[24px] font-bold leading-tight tracking-tight drop-shadow sm:text-[clamp(24px,3vw,34px)]">{nombre}</h1>
          <p className="m-0 text-[13px] text-white/95 drop-shadow">Muro de la empresa</p>
        </div>
      </div>
      {acciones}
    </div>
  );
}

/** Fijadas arriba y luego el resto; «Ver más» con el cursor. tarjeta(it) → <li>. */
export function ListaMuro({ feed, tarjeta, vacio }) {
  return (
    <>
      {feed.isLoading && !feed.data ? <p role="status" className="rounded-xl bg-slate-100 p-5 text-sm text-slate-500">Cargando el muro…</p> : null}
      {feed.fijados.length ? (
        <section aria-label="Publicaciones fijadas" data-fijadas>
          <ul className="grid gap-4">{feed.fijados.map(tarjeta)}</ul>
        </section>
      ) : null}
      <section aria-label="Publicaciones" id="muro-lista">
        {feed.data && !feed.todos.length ? <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-[15px] text-slate-600">{vacio}</p> : null}
        <ul className="grid gap-4">{feed.resto.map(tarjeta)}</ul>
      </section>
      {feed.hayMas ? (
        <button type="button" onClick={feed.verMas} disabled={feed.cargandoMas} className="flex min-h-12 w-full items-center justify-center rounded-xl border border-slate-300 bg-white text-[15px] font-semibold text-slate-800">
          {feed.cargandoMas ? "Cargando…" : "Ver más publicaciones"}
        </button>
      ) : null}
    </>
  );
}

function Preferencias() {
  const { data } = useSWR(`${API_MI}/preferencias`, get, { revalidateOnFocus: false, shouldRetryOnError: false });
  if (!data) return null;
  return <PreferenciasForm inicial={data.ocultar_cumpleanos} />;
}
function PreferenciasForm({ inicial }) {
  const [ocultar, setOcultar] = useState(Boolean(inicial));
  const [mensaje, setMensaje] = useState(null);
  const cambiar = async (v) => {
    const antes = ocultar;
    setOcultar(v); setMensaje(null);
    try { await axios.put(`${API_MI}/preferencias`, { ocultar_cumpleanos: v }); setMensaje(v ? "Tu cumpleaños ya no se publicará en el muro." : "Tu cumpleaños se publicará en el muro."); }
    catch (e) { setOcultar(antes); setMensaje(errorDe(e)); }
  };
  return (
    <section aria-labelledby="pref-muro" className="grid gap-1 rounded-2xl border border-slate-200 bg-white p-4" data-preferencias>
      <h2 id="pref-muro" className="text-[15px] font-bold text-slate-900">Mis preferencias del muro</h2>
      <Interruptor id="pref-cumple" checked={ocultar} onChange={cambiar} etiqueta="Ocultar mi cumpleaños" descripcion="No se publica la felicitación automática de tu cumpleaños." />
      {mensaje ? <p role="status" className="text-[13px] text-slate-600">{mensaje}</p> : null}
    </section>
  );
}

export default function Muro() {
  const tz = useZona();
  const { dataUser } = useAuth();
  const feed = useFeedMuro(FUENTE_MI);
  const hilos = useHilos();
  const { data, error, mutate, megusta, primera } = feed;
  const pendientes = Number(primera?.pendientes_confirmar) || 0;
  const primeroPendiente = feed.todos.find(porConfirmar);
  const { mutate: mutarGlobal } = useSWRConfig();
  const [confirmando, setConfirmando] = useState(null);
  const tarjeta = (it) => <li key={it.id}><TarjetaMuro it={it} tz={tz} fuente={FUENTE_MI} hilos={hilos} megusta={megusta} yo={dataUser?.nombre} alConfirmar={setConfirmando} /></li>;
  const alConfirmar = async () => {
    setConfirmando(null);
    await mutate();
    // El aviso emergente ya no debe salir por esta publicación.
    mutarGlobal((k) => typeof k === "string" && k.startsWith(`${API_MI}/popup`));
  };

  return (
    <div className="space-y-4" data-pantalla="muro">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Muro</h1>
        {primera?.puede_publicar !== false ? <Link href={RUTA_PUBLICAR} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-[15px] font-semibold text-slate-800 hover:bg-slate-50"><PenSquare className="size-4" aria-hidden="true" />Publicar</Link> : null}
      </div>
      <Portada portada={primera?.portada} />
      {pendientes ? (
        <Link href={primeroPendiente ? rutaPost(primeroPendiente.id) : "#muro-lista"} className="flex min-h-12 items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-[15px] font-semibold text-amber-950" data-franja-pendientes>
          <AlertCircle className="size-5 shrink-0 text-amber-700" aria-hidden="true" />
          <span className="min-w-0 flex-1">{textoPendientes(pendientes, primeroPendiente)}</span>
          <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
        </Link>
      ) : null}
      <AvisoError error={error} porDefecto="No pudimos cargar el muro." reintentar={mutate} />
      {megusta.error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{megusta.error}</p> : null}
      <ListaMuro feed={feed} tarjeta={tarjeta} vacio="Aún no hay publicaciones. Aquí verás los avisos de tu empresa." />
      {data ? <AvisosPush /> : null}
      {data ? <Preferencias /> : null}
      <Ventana abierta={Boolean(confirmando)} onOpenChange={(o) => !o && setConfirmando(null)} titulo="Confirmar de leído" descripcion={confirmando?.titulo || undefined} className="sm:max-w-md">
        {confirmando ? (
          <div className="grid gap-3 overflow-y-auto px-4 pb-5 pt-3 sm:px-6" data-ventana-confirmar={confirmando.id}>
            <p className="text-[15px] text-slate-700">Recursos Humanos necesita saber que leíste este comunicado completo.</p>
            <Link href={rutaPost(confirmando.id)} className="inline-flex min-h-11 w-fit items-center gap-1 text-[15px] font-semibold text-[#2563EB] hover:underline">Leer el comunicado completo<ChevronRight className="size-4" aria-hidden="true" /></Link>
            <ConfirmarLeido it={confirmando} tz={tz} enVentana alConfirmar={alConfirmar} />
          </div>
        ) : null}
      </Ventana>
    </div>
  );
}
