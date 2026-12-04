"use client";

// Blog automático (solo administradores de ADAMIA). Backend: /api/checador/blog (docs/blog-automatico.md).
// Cada lunes se genera un artículo con fuentes verificadas y se publica a las 9:00 (o espera tu aprobación). Aquí se ve
// la lista, se genera uno ahora, se cambian los ajustes y se entra a cada artículo para revisarlo, editarlo o publicarlo.
// Estándar de listas (docs/estandar-listas.md): encabezado, franja de indicadores, filtros, tabla con su barra arriba.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { Search, Sparkles, ExternalLink } from "lucide-react";
import { fetcherWithToken } from "@/lib/fetcher";
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import {
  BUSCADOR, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, FILA_FILTROS, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { DIAS, ORDEN_ESTADOS, colorEstado, conteo, estadoArticulo, fechaLista, filtrar, textoEstado, textoHorario, validarCorreos } from "@/lib/blog/panel.mjs";
import { CONTROL, Campo, ERROR, pedir } from "./ui";

const SITIO = (process.env.NEXT_PUBLIC_RUTA_DOMAIN || "https://adamia.com.mx").replace(/\/$/, "");

function Ajustes({ ajustes, alGuardar }) {
  const [requerir, setRequerir] = useState(false);
  const [correos, setCorreos] = useState("");
  const [dia, setDia] = useState(1);
  const [hg, setHg] = useState(7);
  const [hp, setHp] = useState(9);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  useEffect(() => {
    setRequerir(Boolean(ajustes?.requerir_aprobacion));
    setCorreos((ajustes?.correos_aviso ?? []).join(", "));
    setDia(ajustes?.dia ?? 1);
    setHg(ajustes?.hora_generar ?? 7);
    setHp(ajustes?.hora_publicar ?? 9);
  }, [ajustes]);
  const guardar = async () => {
    const v = validarCorreos(correos);
    if (v.error) { setError(v.error); return; }
    if (Number(hp) <= Number(hg)) { setError("La hora de publicar debe ser después de la hora de generar."); return; }
    setError("");
    setGuardando(true);
    try {
      await pedir("/ajustes", { method: "PUT", body: JSON.stringify({ requerir_aprobacion: requerir, correos_aviso: v.lista, dia: Number(dia), hora_generar: Number(hg), hora_publicar: Number(hp) }) });
      enqueueSnackbar("Ajustes guardados.", { variant: "success" });
      alGuardar();
    } catch (e) {
      setError(e.message);
    } finally {
      setGuardando(false);
    }
  };
  const horas = Array.from({ length: 24 }, (_, h) => h);
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5" aria-labelledby="titulo-ajustes" data-ajustes>
      <div>
        <h2 id="titulo-ajustes" className="m-0 text-[15px] font-bold text-slate-900">Ajustes</h2>
        <p className="m-0 mt-0.5 text-[13px] text-slate-700">Cuándo se genera y se publica el artículo de la semana (hora de la Ciudad de México) y a quién avisamos.</p>
      </div>
      <label htmlFor="requerir" className="flex cursor-pointer items-start gap-2.5 text-[13px] text-slate-900">
        <input id="requerir" type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[#2563eb]" checked={requerir} onChange={(e) => setRequerir(e.target.checked)} />
        <span><b className="font-semibold">Requerir mi aprobación</b> · el artículo no se publica solo: espera a que lo publiques aquí.</span>
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo id="dia" etiqueta="Día">
          <select id="dia" className={CONTROL} value={dia} onChange={(e) => setDia(e.target.value)}>
            {DIAS.slice(1).map((d, i) => <option key={d} value={i + 1}>{d}</option>)}
          </select>
        </Campo>
        <Campo id="hora-generar" etiqueta="Se genera a las">
          <select id="hora-generar" className={CONTROL} value={hg} onChange={(e) => setHg(e.target.value)}>{horas.map((h) => <option key={h} value={h}>{h}:00</option>)}</select>
        </Campo>
        <Campo id="hora-publicar" etiqueta="Se publica a las">
          <select id="hora-publicar" className={CONTROL} value={hp} onChange={(e) => setHp(e.target.value)}>{horas.map((h) => <option key={h} value={h}>{h}:00</option>)}</select>
        </Campo>
        <div className="sm:col-span-3">
          <Campo id="correos" etiqueta="Avisar por correo a" ayuda="Hasta 5, separados por coma. Si lo dejas vacío usamos los del newsletter.">
            <input id="correos" type="text" inputMode="email" className={CONTROL} value={correos} placeholder="nombre@adamia.com.mx, otra@adamia.com.mx" onChange={(e) => setCorreos(e.target.value)} />
          </Campo>
        </div>
      </div>
      {error ? <p className={ERROR} role="alert">{error}</p> : null}
      <BotonTexto variante="primario" Icono={false} onClick={guardar} disabled={guardando}>{guardando ? "Guardando…" : "Guardar ajustes"}</BotonTexto>
    </section>
  );
}

export default function BlogPanelPage() {
  const router = useRouter();
  const { data, error, isLoading, mutate } = useSWR("/checador/blog", fetcherWithToken, {
    refreshInterval: (d) => ((d?.articulos ?? []).some((a) => a.estado === "borrador" && !a.titulo) ? 5000 : 0),
  });
  const articulos = useMemo(() => data?.articulos ?? [], [data]);
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState("");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [generando, setGenerando] = useState(false);
  const cfg = data?.configuracion;
  const n = conteo(articulos);
  const filtrados = filtrar(articulos, { texto, estado });
  const visibles = filtrados.slice((pagina - 1) * porPagina, pagina * porPagina);
  const mensajeError = error?.response?.data?.error || error?.message;
  const sinMigracion = error?.response?.status === 503;

  const generar = async () => {
    setGenerando(true);
    try {
      const r = await pedir("/generar", { method: "POST" });
      enqueueSnackbar(r.mensaje || "Generando el artículo…", { variant: "info" });
      setTimeout(() => mutate(), 1500);
    } catch (e) {
      enqueueSnackbar(e.message, { variant: e.estado === 409 ? "warning" : "error" });
    } finally {
      setGenerando(false);
    }
  };

  return (
    <div data-pagina="blog" className="min-w-0 space-y-5">
      <EncabezadoPagina
        titulo="Blog automático"
        descripcion={<>Un artículo nuevo cada semana sobre la ley laboral y RH en México, con fuentes verificadas. {data?.ajustes ? <span className="whitespace-nowrap">({textoHorario(data.ajustes)})</span> : null}</>}
        acciones={<>
          <BotonTexto variante="secundario" Icono={ExternalLink} href="/blog" target="_blank">Ver el blog</BotonTexto>
          <BotonTexto variante="primario" Icono={Sparkles} onClick={generar} disabled={generando || !cfg?.ia} data-accion="generar">{generando ? "Generando…" : "Generar ahora"}</BotonTexto>
        </>}
      />

      {cfg && !cfg.ia ? <AvisoFicha tono="error">Falta la llave de la IA (GEMINI_API_KEY): no se pueden generar artículos ni imágenes.</AvisoFicha> : null}
      {cfg && !cfg.cron ? <AvisoFicha>El horario automático está apagado en este servidor (ENABLE_BLOG_CRON). Puedes generar y publicar desde aquí.</AvisoFicha> : null}
      {cfg && !cfg.imagenes?.almacen ? <AvisoFicha>Falta configurar el almacenamiento de imágenes (AWS): los artículos saldrán sin imagen.</AvisoFicha> : null}
      {data?.ajustes && data.ajustes.disponible === false ? <AvisoFicha>Falta la migración de ajustes del sistema: se usan los ajustes por omisión.</AvisoFicha> : null}

      {error ? (
        <AvisoFicha tono="error">{sinMigracion ? `${mensajeError} Mientras, /blog muestra solo los artículos fijos.` : (mensajeError || "No se pudo cargar el blog.")}</AvisoFicha>
      ) : (
        <>
          <ResumenFranja
            cargando={isLoading && !data}
            cifra={articulos.length}
            etiqueta={<>artículos<br />del blog automático</>}
            segmentos={ORDEN_ESTADOS.map((e) => ({ id: e, dato: e, label: textoEstado(e), n: n[e], color: colorEstado(e), activo: estado === e, onClick: () => { setEstado(estado === e ? "" : e); setPagina(1); } }))}
          />
          <div className={FILA_FILTROS}>
            <div className={BUSCADOR}>
              <Search className={BUSCADOR_ICONO} aria-hidden="true" />
              <input type="search" aria-label="Buscar artículo" placeholder="Buscar por título o categoría" value={texto} onChange={(e) => { setTexto(e.target.value); setPagina(1); }}
                className="h-9 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-[16px] text-slate-900 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20 sm:text-[13px]" />
            </div>
            {texto || estado ? <button type="button" className="h-9 rounded-xl px-3 text-[13px] font-semibold text-gray-500 hover:text-gray-900" onClick={() => { setTexto(""); setEstado(""); }}>Limpiar</button> : null}
          </div>
          <div className={TARJETA_TABLA}>
            <BarraTabla page={pagina} limit={porPagina} total={filtrados.length} onPageChange={setPagina} onLimitChange={setPorPagina} />
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse" aria-label="Artículos del blog">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th className={TH_NOMBRE}>Título</th>
                    <th className={TH}>Estado</th>
                    <th className={TH}>Categoría</th>
                    <th className={TH}>Fecha</th>
                    <th className={TH}>Fuentes</th>
                    <th className={TH}>Imagen</th>
                    <th className={TH_ACCIONES}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((a) => {
                    const e = estadoArticulo(a);
                    const f = fechaLista(a);
                    return (
                      <tr key={a.id} className={FILA_CLIC} data-articulo={a.id} onClick={() => router.push(`/dashboard/blog/${a.id}`)}>
                        <td className={`${CELDA_NOMBRE} max-w-[420px] truncate`} title={a.titulo || ""}>{a.titulo || <span className="italic text-slate-500">Generando…</span>}</td>
                        <td><span className={etiqueta(e.tono)} data-estado={a.estado}>{e.texto}</span></td>
                        <td>{a.categoria || "—"}</td>
                        <td>{f.etiqueta} {f.valor}</td>
                        <td>{a.fuentes_verificadas} verificadas · {a.fuentes_oficiales} oficiales</td>
                        <td>{a.portada ? "Sí" : <span className="text-slate-500" title={a.motivo_imagen || ""}>Sin imagen</span>}</td>
                        <td className={CELDA_ACCIONES} onClick={(ev) => ev.stopPropagation()}>
                          <AccionesFila acciones={[
                            { accion: "editar", href: `/dashboard/blog/${a.id}`, etiqueta: "Revisar y editar" },
                            ...(a.estado === "publicado" ? [{ accion: "ver", href: `/blog/${a.slug}`, etiqueta: "Ver en el sitio", target: "_blank" }] : []),
                          ]} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!visibles.length ? (
                <p className={SIN_DATOS}>{isLoading ? "Cargando…" : articulos.length ? "Ningún artículo coincide con el filtro." : "Todavía no hay artículos. El primero se genera el próximo lunes; también puedes usar «Generar ahora»."}</p>
              ) : null}
            </div>
          </div>
          <Ajustes ajustes={data?.ajustes} alGuardar={() => mutate()} />
          <p className="text-[13px] text-slate-700">Los artículos fijos del sitio (registro de jornada, multas, jornada de 40 horas, horas extra y checklist) siguen en <Link className="font-semibold text-[#2563eb] hover:underline" href="/blog" target="_blank">{SITIO.replace(/^https:\/\//, "")}/blog</Link> y no se editan aquí.</p>
        </>
      )}
    </div>
  );
}
