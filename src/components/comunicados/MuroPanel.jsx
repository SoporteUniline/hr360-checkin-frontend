"use client";
// Muro del panel (27/11/2026, pedido del dueño): el mismo muro tipo Facebook que ven los empleados en Mi espacio, como
// la primera pantalla del panel (/panel/muro, «Muro» arriba del menú) y la primera pestaña de Comunicados.
// Columna centrada (~680 px en escritorio, ancho completo en teléfono): portada arriba (con «Cambiar portada» para quien
// edita), caja «¿Qué quieres comunicar?» que abre Redactar, fijadas primero y cada publicación con la MISMA tarjeta del
// muro del empleado (Publicacion: fotos con visor, YouTube, PDF, «Me gusta», comentarios y respuestas, aquí mismo).
// RH ve además el avance de lectura («30 de 42 confirmaron») con «Ver seguimiento» y el menú ⋯ con Fijar / Desfijar y
// Archivar. Con «comunicados: ver» solo se consulta (sin publicar, «Me gusta», comentar, fijar ni archivar).
// Backend: GET /muro, POST /muro/:id/me-gusta, GET|POST /muro/:id/comentarios, POST /:id/fijar, POST /:id/archivar.
// (01/12/2026, homologación; docs/homologacion.md) Encabezado estándar (EncabezadoPagina con el selector de empresa a la
// derecha), letra de 13 px en la caja, el seguimiento y el menú ⋯ (botón de 32 px, como MenuAcciones), y el error de
// «Me gusta» en AvisoFicha. El muro (portada, columna de ~680 px y la tarjeta compartida con Mi espacio) no cambia.
// (02/12/2026, maqueta «Muro» aprobada por el dueño) Rediseño: la portada va a todo lo ancho de la hoja blanca, pegada
// arriba, con el logo y el nombre de la empresa encima (PortadaMuro; el logo es el de la empresa, GET /empresas/:id
// url_imagen, como en los formatos de puesto; sin logo, sus iniciales) y es el título de la página. Debajo, dos columnas
// cuando la hoja mide 900 px o más (consulta de contenedor): el muro a la izquierda y la columna lateral de 320 px a la
// derecha (LateralMuro: te falta confirmar, próximos eventos, fijadas, esta semana); en teléfono la columna va debajo.
// La caja «¿Qué quieres comunicar?» lleva atajos (Fotos, Evento, Pedir confirmación) que abren Redactar (todavía no
// recibe una sección elegida). El selector de empresa queda arriba de las columnas solo si hay varias.
import { useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Archive, CalendarDays, CheckCheck, ImagePlus, Images, MoreHorizontal, Pin, PinOff } from "lucide-react";
import axios from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";
import { SelectorEmpresa } from "@/components/nomina/comun";
import { Ventana } from "@/components/avisos/Ventana";
import AvisoEncuestas from "@/components/clima/AvisoEncuestas";
import { RUTA_PANEL as RUTA_MIS_ENCUESTAS } from "@/lib/clima/pendientes.mjs";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { BOTON_ICONO, TONO_ICONO } from "@/components/tabla/estandar/Acciones";
import { API, LIMITES, RUTA_NUEVO, avanceSeguimiento, errorDe, fuenteMuro, rutaSeguimiento } from "@/lib/comunicados/comunicados.mjs";
import { ListaMuro, PortadaMuro } from "./Muro";
import LateralMuro from "./LateralMuro";
import TarjetaMuro, { useHilos } from "./TarjetaMuro";
import EditorPortada from "./EditorPortada";
import useFeedMuro from "./useFeedMuro";
import { AvisoError, Avatar, Mensaje, botonPrimario, botonSecundario, get, useEmpresa, usePuedeEditar, useZona } from "./comun";

const ATAJOS = [
  { clave: "fotos", texto: "Fotos", Icono: Images },
  { clave: "evento", texto: "Evento", Icono: CalendarDays },
  { clave: "confirmacion", texto: "Pedir confirmación", Icono: CheckCheck },
];

/** «¿Qué quieres comunicar?» como la caja de Facebook, con atajos: todo abre Redactar. */
function CajaComunicar({ nombre }) {
  return (
    <section aria-label="Publicar en el muro" className="grid gap-2.5 rounded-[14px] border border-slate-200 bg-white p-3 sm:p-4" data-caja-comunicar>
      <div className="flex items-center gap-3">
        <Avatar nombre={nombre} grande />
        <Link href={RUTA_NUEVO} data-accion="comunicar"
          className="flex h-10 min-w-0 flex-1 items-center rounded-full bg-slate-100 px-4 text-[13px] text-slate-600 hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
          <span className="truncate">¿Qué quieres comunicar{nombre ? `, ${String(nombre).split(/\s+/)[0]}` : ""}?</span>
        </Link>
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0 sm:pl-14" aria-label="Atajos para publicar">
        {ATAJOS.map(({ clave, texto, Icono }) => (
          <li key={clave}>
            <Link href={RUTA_NUEVO} data-atajo={clave}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
              <Icono className="size-4 text-[#2563EB]" aria-hidden="true" />{texto}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Avance de lectura del post (RH) y la liga al seguimiento completo. */
function Seguimiento({ it }) {
  const a = avanceSeguimiento(it);
  if (!a) return null;
  return (
    <div className="grid gap-1.5 rounded-xl bg-slate-50 px-3 py-2" data-seguimiento={it.id}>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <span className="text-[13px] font-semibold text-slate-800">{a.texto}</span>
        <Link href={rutaSeguimiento(it.id)} className="inline-flex h-8 items-center text-[13px] font-semibold text-[#2563EB] hover:underline" data-ver-seguimiento>Ver seguimiento</Link>
      </div>
      {a.confirmacion ? (
        <div role="progressbar" aria-label="Confirmaron de leído" aria-valuemin={0} aria-valuemax={100} aria-valuenow={a.porcentaje} className="h-2 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-green-600" style={{ width: `${a.porcentaje}%` }} />
        </div>
      ) : null}
    </div>
  );
}

function MenuPost({ it, fijadas, alFijar, alArchivar }) {
  const lleno = !it.fijado && fijadas >= LIMITES.fijados;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger aria-label={`Opciones de la publicación${it.titulo ? ` «${it.titulo}»` : ""}`} data-menu-post={it.id}
        className={`-mr-1 ${BOTON_ICONO} ${TONO_ICONO.azul}`}>
        <MoreHorizontal strokeWidth={1.9} aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-xl bg-white p-1">
        <DropdownMenuItem className="gap-2.5 rounded-lg px-3 py-2 text-[13px] text-slate-700" disabled={lleno} onSelect={() => alFijar(it, !it.fijado)}>
          {it.fijado ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />}
          {it.fijado ? "Desfijar" : lleno ? `Fijar (ya hay ${LIMITES.fijados})` : "Fijar arriba del muro"}
        </DropdownMenuItem>
        <DropdownMenuItem className="gap-2.5 rounded-lg px-3 py-2 text-[13px]" variant="destructive" onSelect={() => alArchivar(it)}>
          <Archive aria-hidden="true" />Archivar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ConfirmarArchivar({ it, alCerrar, alArchivar }) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const ok = async () => { setEnviando(true); setError(null); try { await alArchivar(it); alCerrar(); } catch (e) { setError(errorDe(e)); } finally { setEnviando(false); } };
  return (
    <Ventana abierta={Boolean(it)} onOpenChange={(o) => !o && alCerrar()} titulo="Archivar publicación" descripcion={it?.titulo || undefined} className="sm:max-w-md">
      <div className="grid gap-3 px-4 pb-5 pt-3 sm:px-6">
        <p className="text-sm text-slate-700">Deja de verse en el muro. El seguimiento y la constancia se conservan en «Administrar».</p>
        {error ? <p role="alert" className="text-[13px] text-red-700">{error}</p> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={botonSecundario} onClick={alCerrar}>Cancelar</button>
          <button type="button" className={`${botonPrimario} bg-red-600 hover:bg-red-700`} disabled={enviando} onClick={ok}>{enviando ? "Archivando…" : "Archivar"}</button>
        </div>
      </div>
    </Ventana>
  );
}

export default function MuroPanel() {
  const empresa = useEmpresa();
  const tz = useZona();
  const editar = usePuedeEditar();
  const { dataUser } = useAuth();
  const yo = dataUser?.nombre || dataUser?.correo || "Recursos Humanos";
  // Nombre y logo de la empresa (el mismo GET /empresas/:id de los formatos de puesto); sin respuesta, la sesión.
  const datosEmpresa = useSWR(empresa.idEmpresa ? `/empresas/${empresa.idEmpresa}` : null, get, { revalidateOnFocus: false, shouldRetryOnError: false });
  const detalle = dataUser?.empresas_detalle?.find((e) => Number(e.id_empresa) === Number(empresa.idEmpresa));
  const marca = {
    nombre: datosEmpresa.data?.nombre_empresa || detalle?.nombre_empresa || detalle?.nombre || dataUser?.empresa?.nombre_empresa || null,
    logo: datosEmpresa.data?.url_imagen || detalle?.url_imagen || null,
  };
  const fuente = useMemo(() => (empresa.listo ? fuenteMuro("panel", empresa.idEmpresa) : null), [empresa.listo, empresa.idEmpresa]);
  const feed = useFeedMuro(fuente);
  const { megusta, primera, mutate } = feed;
  const participa = editar && primera?.puede_participar !== false;
  const hilos = useHilos();
  const [cambiarPortada, setCambiarPortada] = useState(false);
  const [archivando, setArchivando] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const conEmpresa = (cuerpo = {}) => (empresa.idEmpresa ? { ...cuerpo, empresa: empresa.idEmpresa } : cuerpo);
  const fijadas = feed.fijados.length;

  const fijar = async (it, fijado) => {
    setMensaje(null);
    try {
      await axios.post(`${API}/${encodeURIComponent(it.id)}/fijar`, conEmpresa({ fijado }));
      setMensaje({ tipo: "ok", texto: fijado ? "Publicación fijada arriba del muro." : "Publicación desfijada." });
      await mutate();
    } catch (e) { setMensaje({ tipo: "error", texto: errorDe(e) }); }
  };
  const archivar = async (it) => {
    await axios.post(`${API}/${encodeURIComponent(it.id)}/archivar`, conEmpresa());
    setMensaje({ tipo: "ok", texto: "Publicación archivada: ya no se ve en el muro." });
    await mutate();
  };
  const tarjeta = (it) => (
    <li key={it.id}>
      <TarjetaMuro it={it} tz={tz} fuente={fuente} hilos={hilos} megusta={megusta} participa={participa} yo={yo}
        menu={editar ? <MenuPost it={it} fijadas={fijadas} alFijar={fijar} alArchivar={setArchivando} /> : null}
        extra={<Seguimiento it={it} />} />
    </li>
  );

  const botonPortada = editar ? (
    <button type="button" onClick={() => setCambiarPortada(true)} data-cambiar-portada
      aria-label={primera?.portada?.url ? "Cambiar portada" : "Agregar portada"}
      className="absolute bottom-4 right-4 inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-white px-3 text-[13px] font-semibold text-slate-900 shadow-md hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 sm:bottom-5">
      <ImagePlus className="size-4" aria-hidden="true" /><span className="max-sm:sr-only">{primera?.portada?.url ? "Cambiar portada" : "Agregar portada"}</span>
    </button>
  ) : null;

  return (
    <div className="w-full @container" data-pantalla="muro-panel" data-estilo="adamia">
      <PortadaMuro portada={primera?.portada ?? null} empresa={marca} acciones={primera ? botonPortada : null} />
      {empresa.empresas.length > 1 ? <div className="mb-4 flex justify-end" data-selector-empresa-muro><SelectorEmpresa {...empresa} /></div> : null}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 @min-[900px]:grid-cols-[minmax(0,1fr)_320px]" data-columnas-muro>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-4" data-columna-muro>
          {/* Como era la primera pantalla (antes el Monitor): RH o dueño que también son empleados ven sus encuestas por contestar. */}
          <AvisoEncuestas base={RUTA_MIS_ENCUESTAS} />
          {editar ? <CajaComunicar nombre={yo} /> : null}
          <Mensaje mensaje={mensaje} />
          <AvisoError error={feed.error} porDefecto="No pudimos cargar el muro." reintentar={mutate} />
          {megusta.error ? <div role="alert"><AvisoFicha tono="error">{megusta.error}</AvisoFicha></div> : null}
          <ListaMuro feed={feed} tarjeta={tarjeta} vacio={editar ? "Aún no hay publicaciones. Escribe la primera en «¿Qué quieres comunicar?»." : "Aún no hay publicaciones."} />
        </div>
        <div className="min-w-0 @min-[900px]:sticky @min-[900px]:top-4">
          <LateralMuro feed={feed} tz={tz} />
        </div>
      </div>
      <Ventana abierta={cambiarPortada} onOpenChange={setCambiarPortada} titulo="Portada del muro" descripcion="La foto fija arriba del muro de todos. JPG, PNG o WebP hasta 8 MB." className="sm:max-w-lg">
        <div className="overflow-y-auto px-4 pb-5 pt-3 sm:px-6">
          <EditorPortada marco={false} portada={primera?.portada ?? null} empresa={empresa.idEmpresa} alGuardar={() => mutate()} />
        </div>
      </Ventana>
      <ConfirmarArchivar it={archivando} alCerrar={() => setArchivando(null)} alArchivar={archivar} />
    </div>
  );
}
