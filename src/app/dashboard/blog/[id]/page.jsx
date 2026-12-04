"use client";

// Un artículo del blog automático (solo administradores de ADAMIA; docs/blog-automatico.md). Estándar de fichas y de
// editar (docs/estandar-fichas.md, docs/estandar-editar.md): encabezado con la acción principal (Publicar ahora) y la
// destructiva (Despublicar), franja de datos, avisos, pestañas y la barra de guardar solo cuando hay cambios.
// Se editan los textos (título, título SEO, descripción, secciones, preguntas). Las fuentes no se editan: se ven con su
// verificación (oficial o no) y las descartadas con su motivo. Nunca se publica sin ≥ 2 fuentes verificadas y 1 oficial.
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { ExternalLink, ImagePlus, Send, EyeOff } from "lucide-react";
import { fetcherWithToken } from "@/lib/fetcher";
import { AvisoFicha, Campo as CampoFicha, Campos, EncabezadoFicha, FranjaDatos, PestanasFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { etiqueta } from "@/components/tabla/estandar/estilos";
import BarraAccionesFormulario from "@/components/formulario/BarraAccionesFormulario";
import { LIMITES, borradorDe, cambios, estadoArticulo, fechaHora, validar } from "@/lib/blog/panel.mjs";
import { CONTROL, Campo, ERROR, TEXTO_LARGO, pedir, urlImagen } from "../ui";

const PESTANAS = [
  { id: "contenido", texto: "Contenido" },
  { id: "seo", texto: "Buscadores (SEO)" },
  { id: "faq", texto: "Preguntas" },
  { id: "fuentes", texto: "Fuentes" },
  { id: "imagenes", texto: "Imágenes" },
];

function VistaGoogle({ titulo, descripcion, slug }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4" aria-label="Así se vería en Google">
      <p className="m-0 text-[12px] text-slate-600" data-chico>adamia.com.mx › blog › {slug}</p>
      <p className="m-0 mt-1 text-[17px] font-semibold leading-snug text-[#1a0dab]">{titulo} | ADAMIA</p>
      <p className="m-0 mt-1 text-[13px] leading-snug text-slate-700">{descripcion}</p>
    </div>
  );
}

export default function ArticuloBlogPage() {
  const { id } = useParams();
  const { data, error, isLoading, mutate } = useSWR(`/checador/blog/${id}`, fetcherWithToken);
  const a = data?.articulo ?? null;
  const [pestana, setPestana] = useState("contenido");
  const [ed, setEd] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [conflicto, setConflicto] = useState(false);
  const [ocupado, setOcupado] = useState("");
  const [confirmar, setConfirmar] = useState("");

  useEffect(() => { if (a) { setEd(borradorDe(a)); setConflicto(false); } }, [a]);
  const cuerpo = useMemo(() => (a && ed ? cambios(a, ed, a.revision) : null), [a, ed]);
  const hayCambios = Boolean(cuerpo);

  if (isLoading && !a) return <p className="text-[13px] text-slate-700" role="status">Cargando…</p>;
  if (error || !a || !ed) return <AvisoFicha tono="error">{error?.response?.data?.error || error?.message || "No existe ese artículo."}</AvisoFicha>;

  const e = estadoArticulo(a);
  const cambiar = (k, v) => setEd((x) => ({ ...x, [k]: v }));
  const cambiarSeccion = (i, fn) => setEd((x) => ({ ...x, secciones: x.secciones.map((s, j) => (j === i ? fn(s) : s)) }));
  const guardar = async () => {
    const v = validar(ed);
    setErrores(v);
    if (Object.keys(v).length) { enqueueSnackbar("Revisa los campos marcados.", { variant: "warning" }); return; }
    setGuardando(true);
    try {
      await pedir(`/${a.id}`, { method: "PUT", body: JSON.stringify(cuerpo) });
      enqueueSnackbar("Cambios guardados.", { variant: "success" });
      await mutate();
    } catch (err) {
      if (err.estado === 409) setConflicto(true);
      enqueueSnackbar(err.message, { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };
  const accion = async (ruta, mensaje, opciones = {}) => {
    setOcupado(ruta);
    setConfirmar("");
    try {
      const r = await pedir(`/${a.id}/${ruta}`, { method: "POST", ...opciones });
      enqueueSnackbar(r.mensaje || mensaje, { variant: "success" });
      await mutate();
    } catch (err) {
      enqueueSnackbar(err.message, { variant: "error" });
    } finally {
      setOcupado("");
    }
  };
  const publicable = !a.publicable?.length;
  const portada = a.imagenes?.find((i) => i.tipo === "portada");
  const cuerpoImg = a.imagenes?.find((i) => i.tipo === "cuerpo");

  return (
    <div data-pagina="blog-articulo" className="min-w-0 space-y-5 pb-4">
      <EncabezadoFicha
        volver={{ href: "/dashboard/blog", texto: "Blog automático" }}
        migas={a.titulo || "Artículo"}
        titulo={a.titulo || "Artículo en preparación"}
        estado={{ tono: e.tono, texto: e.texto, dato: a.estado }}
        subtitulo={[a.categoria, a.semana ? `Semana ${a.semana}` : null, a.generado_por === "ia" ? "Escrito con IA y revisado por reglas" : "Escrito a mano"].filter(Boolean).join(" · ")}
        acciones={<>
          {a.estado !== "publicado" ? (
            <BotonTexto variante="primario" Icono={Send} disabled={!publicable || hayCambios || Boolean(ocupado)} title={!publicable ? a.publicable.join(" ") : hayCambios ? "Guarda tus cambios antes de publicar" : ""} onClick={() => setConfirmar("publicar")} data-accion="publicar">Publicar ahora</BotonTexto>
          ) : null}
          {["publicado", "programado", "borrador"].includes(a.estado) ? (
            <BotonTexto variante="peligro" Icono={EyeOff} disabled={Boolean(ocupado)} onClick={() => setConfirmar("despublicar")} data-accion="despublicar">{a.estado === "publicado" ? "Despublicar" : "Descartar"}</BotonTexto>
          ) : null}
        </>}
        menu={[
          ...(a.estado === "publicado" ? [{ accion: "ver", etiqueta: "Ver en el sitio", href: `/blog/${a.slug}` }] : []),
          { accion: "subir", Icono: ImagePlus, etiqueta: "Generar otra portada", onClick: () => accion("regenerar-imagen", "Generando la imagen…", { body: JSON.stringify({ tipo: "portada" }) }) },
        ]}
      />

      {confirmar ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[13px] text-slate-900" data-confirmar={confirmar}>
          <span className="min-w-0 flex-1">{confirmar === "publicar" ? "¿Publicar este artículo ahora en adamia.com.mx/blog?" : a.estado === "publicado" ? "¿Quitar este artículo del sitio? Podrás volver a publicarlo." : "¿Descartar este artículo? No se publicará."}</span>
          <BotonTexto variante="secundario" Icono={false} onClick={() => setConfirmar("")}>No, volver</BotonTexto>
          <BotonTexto variante={confirmar === "publicar" ? "primario" : "peligro"} Icono={false} disabled={Boolean(ocupado)}
            onClick={() => accion(confirmar, confirmar === "publicar" ? "Artículo publicado." : "Artículo quitado del sitio.")}>{confirmar === "publicar" ? "Sí, publicar" : "Sí, quitar"}</BotonTexto>
        </div>
      ) : null}

      <FranjaDatos datos={[
        { etiqueta: a.estado === "programado" ? "Se publica" : "Publicado", valor: a.estado === "programado" ? fechaHora(a.publicar_en) : a.publicado_en ? fechaHora(a.publicado_en) : "Aún no" },
        { etiqueta: "Palabras", valor: a.palabras ? `${a.palabras.toLocaleString("es-MX")} · ${a.lectura_min} min` : "—", destacado: true },
        { etiqueta: "Fuentes", valor: `${a.fuentes_verificadas} verificadas · ${a.fuentes_oficiales} oficiales`, dato: "fuentes" },
        { etiqueta: "Imagen", valor: portada ? "Con portada" : "Sin imagen" },
        { etiqueta: "Última edición", valor: a.editado_por_nombre ? `${a.editado_por_nombre} · rev. ${a.revision}` : `rev. ${a.revision}` },
      ]} />

      {a.motivo_error ? <AvisoFicha tono="error">No pasó la revisión: {a.motivo_error}</AvisoFicha> : null}
      {!publicable && !a.motivo_error ? <AvisoFicha tono="error">No se puede publicar: {a.publicable.join(" ")}</AvisoFicha> : null}
      {a.motivo_imagen ? <AvisoFicha accion={{ texto: "Generar otra portada", onClick: () => accion("regenerar-imagen", "Generando la imagen…", { body: JSON.stringify({ tipo: "portada" }) }) }}>Sin imagen: {a.motivo_imagen}. El sitio usa la imagen por omisión.</AvisoFicha> : null}
      {conflicto ? <AvisoFicha tono="error" accion={{ texto: "Recargar", onClick: () => mutate() }}>Alguien más guardó cambios en este artículo. Recarga para ver la versión nueva (tus cambios se pierden).</AvisoFicha> : null}

      <PestanasFicha pestanas={PESTANAS.map((p) => ({ ...p, n: p.id === "fuentes" ? a.fuentes.length : p.id === "faq" ? ed.faq.length : 0, aviso: (p.id === "seo" && (errores.titulo_seo || errores.descripcion)) || (p.id === "faq" && errores.faq) }))} valor={pestana} onElegir={setPestana} />

      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-2 sm:px-6">
        {pestana === "contenido" ? (
          <>
            <SeccionFicha titulo="Encabezado" primera>
              <div className="grid gap-4 py-1 sm:grid-cols-3">
                <div className="sm:col-span-2"><Campo id="titulo" etiqueta="Título (H1)" error={errores.titulo}><input id="titulo" className={CONTROL} value={ed.titulo} aria-invalid={Boolean(errores.titulo)} onChange={(x) => cambiar("titulo", x.target.value)} /></Campo></div>
                <Campo id="categoria" etiqueta="Categoría"><input id="categoria" className={CONTROL} value={ed.categoria} onChange={(x) => cambiar("categoria", x.target.value)} /></Campo>
                <div className="sm:col-span-3"><Campo id="extracto" etiqueta="Extracto" ayuda="Se ve en la lista del blog."><textarea id="extracto" className={TEXTO_LARGO} value={ed.extracto} onChange={(x) => cambiar("extracto", x.target.value)} /></Campo></div>
              </div>
            </SeccionFicha>
            {errores.secciones ? <p className={ERROR}>{errores.secciones}</p> : null}
            {ed.secciones.map((s, i) => (
              <SeccionFicha key={s.id} titulo={`Sección ${i + 1}`} subtitulo={a.contenido.secciones[i]?.fuentes?.length ? `Respaldada por: ${a.contenido.secciones[i].fuentes.map((n) => a.fuentes.find((f) => f.n === n)?.nombre).filter(Boolean).join(", ")}` : "Sin cita de fuente"}>
                <div className="grid gap-4 py-1" data-seccion={s.id}>
                  <Campo id={`h2-${s.id}`} etiqueta="Título de la sección (H2)"><input id={`h2-${s.id}`} className={CONTROL} value={s.h2} onChange={(x) => cambiarSeccion(i, (y) => ({ ...y, h2: x.target.value }))} /></Campo>
                  {s.bloques.map((b, k) => (
                    b.items ? (
                      <Campo key={k} id={`b-${s.id}-${k}`} etiqueta={b.tipo === "pasos" ? "Pasos (uno por renglón)" : "Lista (un punto por renglón)"}>
                        <textarea id={`b-${s.id}-${k}`} className={TEXTO_LARGO} value={b.items.join("\n")} onChange={(x) => cambiarSeccion(i, (y) => ({ ...y, bloques: y.bloques.map((z, m) => (m === k ? { ...z, items: x.target.value.split("\n") } : z)) }))} />
                      </Campo>
                    ) : (
                      <Campo key={k} id={`b-${s.id}-${k}`} etiqueta={{ h3: "Subtítulo (H3)", nota: "Nota destacada", ejemplo: `Ejemplo: ${b.titulo || ""}` }[b.tipo] || "Párrafo"}>
                        {b.tipo === "h3" ? <input id={`b-${s.id}-${k}`} className={CONTROL} value={b.texto ?? ""} onChange={(x) => cambiarSeccion(i, (y) => ({ ...y, bloques: y.bloques.map((z, m) => (m === k ? { ...z, texto: x.target.value } : z)) }))} />
                          : <textarea id={`b-${s.id}-${k}`} className={TEXTO_LARGO} value={b.texto ?? ""} onChange={(x) => cambiarSeccion(i, (y) => ({ ...y, bloques: y.bloques.map((z, m) => (m === k ? { ...z, texto: x.target.value } : z)) }))} />}
                      </Campo>
                    )
                  ))}
                </div>
              </SeccionFicha>
            ))}
            {a.contenido?.adamia ? (
              <SeccionFicha titulo="Cómo te ayuda ADAMIA" subtitulo="Lo arma el sistema con las funciones del tema.">
                <p className="m-0 py-1 text-[13px] text-slate-900">{a.contenido.adamia.texto}</p>
                <p className="m-0 pb-2 text-[13px] text-slate-700">Enlaces: {(a.contenido.adamia.enlaces ?? []).map((l) => l.texto).join(", ")}</p>
              </SeccionFicha>
            ) : null}
          </>
        ) : null}

        {pestana === "seo" ? (
          <SeccionFicha titulo="Cómo aparece en Google y al compartir" primera>
            <div className="grid gap-4 py-1">
              <Campo id="titulo_seo" etiqueta="Título para buscadores" error={errores.titulo_seo} contador={{ n: ed.titulo_seo.length, max: LIMITES.tituloSeo }}>
                <input id="titulo_seo" className={CONTROL} value={ed.titulo_seo} aria-invalid={Boolean(errores.titulo_seo)} onChange={(x) => cambiar("titulo_seo", x.target.value)} />
              </Campo>
              <Campo id="descripcion" etiqueta="Descripción (meta description)" error={errores.descripcion} contador={{ n: ed.descripcion.length, max: LIMITES.descripcion }}>
                <textarea id="descripcion" className={TEXTO_LARGO} value={ed.descripcion} aria-invalid={Boolean(errores.descripcion)} onChange={(x) => cambiar("descripcion", x.target.value)} />
              </Campo>
              <Campo id="palabras" etiqueta="Palabras clave" ayuda="Separadas por coma.">
                <input id="palabras" className={CONTROL} value={ed.palabras_clave} onChange={(x) => cambiar("palabras_clave", x.target.value)} />
              </Campo>
              <Campos columnas={2}>
                <CampoFicha etiqueta="Dirección" valor={`/blog/${a.slug}`} />
                <CampoFicha etiqueta="Tema" valor={a.tema} />
              </Campos>
              <VistaGoogle titulo={ed.titulo_seo} descripcion={ed.descripcion} slug={a.slug} />
            </div>
          </SeccionFicha>
        ) : null}

        {pestana === "faq" ? (
          <SeccionFicha titulo="Preguntas frecuentes" subtitulo={`De ${LIMITES.faqMin} a ${LIMITES.faqMax}. Salen en el artículo y como FAQ para Google.`} primera>
            {errores.faq ? <p className={ERROR}>{errores.faq}</p> : null}
            <div className="grid gap-5 py-1">
              {ed.faq.map((f, i) => (
                <div key={i} className="grid gap-3 border-b border-slate-100 pb-4 last:border-0" data-faq={i}>
                  <Campo id={`p-${i}`} etiqueta={`Pregunta ${i + 1}`}><input id={`p-${i}`} className={CONTROL} value={f.p} onChange={(x) => cambiar("faq", ed.faq.map((y, j) => (j === i ? { ...y, p: x.target.value } : y)))} /></Campo>
                  <Campo id={`r-${i}`} etiqueta="Respuesta"><textarea id={`r-${i}`} className={TEXTO_LARGO} value={f.r} onChange={(x) => cambiar("faq", ed.faq.map((y, j) => (j === i ? { ...y, r: x.target.value } : y)))} /></Campo>
                  {ed.faq.length > LIMITES.faqMin ? <div><BotonTexto variante="peligro" accion="eliminar" etiqueta="Quitar pregunta" onClick={() => cambiar("faq", ed.faq.filter((_, j) => j !== i))} /></div> : null}
                </div>
              ))}
              {ed.faq.length < LIMITES.faqMax ? <div><BotonTexto variante="secundario" Icono={false} onClick={() => cambiar("faq", [...ed.faq, { p: "", r: "" }])}>Agregar pregunta</BotonTexto></div> : null}
            </div>
          </SeccionFicha>
        ) : null}

        {pestana === "fuentes" ? (
          <>
            <SeccionFicha titulo="Fuentes verificadas" subtitulo="Cada una respondió (https 2xx) al generarse. Oficial = dominio .gob.mx. No se editan aquí." primera>
              <ul className="m-0 grid list-none gap-2 p-0 py-1" aria-label="Fuentes verificadas">
                {a.fuentes.filter((f) => f.verificada).map((f) => (
                  <li key={f.n} className="flex min-w-0 flex-wrap items-center gap-2 text-[13px] text-slate-900" data-fuente={f.n}>
                    <span className={etiqueta(f.oficial ? "exito" : "neutro")}>{f.oficial ? "Oficial" : "No oficial"}</span>
                    <a className="min-w-0 break-all font-semibold text-[#2563eb] hover:underline" href={f.url} target="_blank" rel="noopener noreferrer">{f.nombre}</a>
                    {f.fecha ? <span className="text-slate-600">· {f.fecha}</span> : null}
                  </li>
                ))}
              </ul>
            </SeccionFicha>
            <SeccionFicha titulo={`Descartadas (${a.descartadas.length})`} subtitulo="No se usan en el artículo.">
              {a.descartadas.length ? (
                <ul className="m-0 grid list-none gap-2 p-0 py-1" aria-label="Fuentes descartadas">
                  {a.descartadas.map((d, i) => (
                    <li key={i} className="min-w-0 text-[13px] text-slate-900"><span className="break-all font-semibold">{d.nombre || d.url || "Sin URL"}</span> — <span className="text-red-700">{d.motivo}</span></li>
                  ))}
                </ul>
              ) : <p className="m-0 py-1 text-[13px] text-slate-700">Ninguna.</p>}
            </SeccionFicha>
          </>
        ) : null}

        {pestana === "imagenes" ? (
          <SeccionFicha titulo="Imágenes" subtitulo="Generadas con la API de imágenes de Gemini, estilo ADAMIA, sin texto ni logos. Si falla, el artículo sale con la imagen por omisión." primera
            acciones={<BotonTexto variante="secundario" Icono={ImagePlus} disabled={ocupado === "regenerar-imagen"} onClick={() => accion("regenerar-imagen", "Generando la imagen…", { body: JSON.stringify({ tipo: "portada" }) })}>{ocupado === "regenerar-imagen" ? "Pidiendo…" : "Generar otra portada"}</BotonTexto>}>
            <div className="grid gap-4 py-2 lg:grid-cols-2">
              {[portada, cuerpoImg].filter(Boolean).map((img) => (
                <figure key={img.tipo} className="m-0 grid gap-2">
                  <img src={urlImagen(img.ruta)} alt={img.alt} width={img.ancho} height={img.alto} className="h-auto w-full rounded-xl border border-slate-200 bg-slate-50" loading="lazy" />
                  <figcaption className="text-[13px] text-slate-700"><b className="font-semibold text-slate-900">{img.tipo === "portada" ? "Portada" : "Dentro del texto"}</b> · {img.ancho}×{img.alto} · texto alterno: «{img.alt}»</figcaption>
                </figure>
              ))}
              {!portada ? <p className="m-0 text-[13px] text-slate-700">Este artículo no tiene imagen{a.motivo_imagen ? `: ${a.motivo_imagen}` : "."}</p> : null}
            </div>
          </SeccionFicha>
        ) : null}
      </div>

      {a.estado === "publicado" ? <p className="text-[13px] text-slate-700"><a className="inline-flex items-center gap-1 font-semibold text-[#2563eb] hover:underline" href={`/blog/${a.slug}`} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" aria-hidden="true" />Ver el artículo publicado</a> (el sitio se actualiza en menos de una hora).</p> : null}

      {hayCambios ? (
        <BarraAccionesFormulario
          aviso={<span className="text-amber-700">Tienes cambios sin guardar</span>}
          cancelar={{ onClick: () => { setEd(borradorDe(a)); setErrores({}); } }}
          principal={{ texto: "Guardar", onClick: guardar, cargando: guardando }}
        />
      ) : null}
    </div>
  );
}
