"use client";

// Dashboard › Ventas › Prospectos (solo administradores de ADAMIA). Maqueta aprobada «prospectos-partners» (05/12/2026),
// docs/ventas-partners.md. Todos los que pueden comprar ADAMIA: los del pop-up, /contacto, la página de un partner, los
// recursos y los que das de alta a mano o importas. Tres vistas: Lista, Tablero (arrastrar cambia la etapa; «Mover a…»
// con teclado) y Hoy (vencidos y lo de hoy). Se conserva todo lo de antes: buscador, filtros de noticias y origen, CSV
// (por omisión solo quienes aceptan noticias), «Avisar por WhatsApp a» y el enlace al newsletter.
// Backend: /api/checador/ventas (sin la migración de ventas responde los prospectos de siempre con crm_disponible=false).
// (05/12/2026, queja del dueño: «letras súper grandes, faltan campos») Rehecha con el estándar de listas del panel
// (docs/estandar-listas.md, referencia Asistencias): EncabezadoPagina → una ResumenFranja (los 4 indicadores filtran) →
// una fila de filtros → TARJETA_TABLA con BarraTabla (Exportar, 10/50/100 y páginas) → tabla de 13 px, una línea por
// registro, con ColumnasSelector y menú «⋯» por fila. En celular (<1024 px), renglones compactos en lugar de la tabla.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import Cookies from "js-cookie";
import { enqueueSnackbar } from "notistack";
import { ArrowRightLeft, BellRing, CheckCircle2, Handshake, MailCheck, MessageCircle, Plus, RotateCcw, Search, Send, Upload, UserX, UserCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { fetcherWithToken } from "@/lib/fetcher";
import { consultaProspectos, textoOrigen, valorOrigen } from "@/lib/prospectos/reglas.mjs";
import {
  CANALES, ETAPAS, NOMBRE_RANGO, consultaVentas, enlaceWhatsapp, etiquetasDe, fechaRelativa, llegoHaceMenos, siguienteAccion, telefonoLegible, textoOrigenVenta,
} from "@/lib/ventas/reglas.mjs";
import { lector, pedir } from "@/lib/ventas/api";
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { Pestanas } from "@/components/tabla/estandar/Segmentado";
import { BotonTexto, MenuAcciones } from "@/components/tabla/estandar/Acciones";
import {
  BARRA_TABLA, BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_CLIC, FILA_ENCABEZADO, FILA_FILTROS,
  SECUNDARIO as TEXTO_SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
} from "@/components/tabla/estandar/estilos";
import ColumnasSelector, { cargarColumnasGuardadas } from "@/components/tabla/ColumnasSelector";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import AvisosWhatsapp from "./AvisosWhatsapp";
import Tablero from "./Tablero";
import { useMoverEtapa } from "./useMoverEtapa";
import { useNoContactar } from "./useNoContactar";
import { ENLACE, Etiqueta, EtiquetaEtapa, SELECT_NATIVO, VentanaMover, fechaDia, tonoOrigen } from "./piezas";

const API = `${process.env.NEXT_PUBLIC_RUTA_BACKEND ?? ""}/checador/prospectos`;
const VISTAS = [["lista", "Lista"], ["tablero", "Tablero"], ["hoy", "Hoy"]];
// «Nuevos de la semana» se filtra en el navegador (la etiqueta ya la filtra también el backend, 06/12/2026) sobre una página
// de 500 (el máximo del API; hoy hay ~100 prospectos), y la lista se pagina aquí.
const PAGINA_GRANDE = 500;
const LS_COLUMNAS = "prospectos-columnas-visibles";
// Columnas que se pueden ocultar (Empresa va siempre). Correo, Partner y Alta salen ocultas por omisión.
const COLUMNAS = [
  { key: "contacto", label: "Contacto" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "correo", label: "Correo", extra: true },
  { key: "empleados", label: "Empleados" },
  { key: "ubicacion", label: "Ciudad" },
  { key: "etiquetas", label: "Etiquetas" },
  { key: "origen", label: "Origen" },
  { key: "partner", label: "Partner", extra: true },
  { key: "etapa", label: "Etapa" },
  { key: "siguiente", label: "Siguiente acción" },
  { key: "actividad", label: "Última actividad", extra: true },
  { key: "alta", label: "Alta", extra: true },
];
// Con 10 columnas a la vista la tabla tiene que caber a 1440 px sin desplazarse de lado: celdas con 10 px de relleno a
// los lados (en vez de 12) y topes de ancho con «…» (el texto completo queda en el title).
const TH_C = cn(TH, "px-2.5");
const FILA_C = cn(FILA, "[&>td]:px-2.5");
const FILA_CLIC_C = cn(FILA_CLIC, "[&>td]:px-2.5");
const COLORES = { semana: "var(--adamia-blue)", sinContactar: "var(--adamia-texto-deshabilitado)", vencidos: "var(--adamia-peligro)", partners: "var(--adamia-purple)" };

const Vacio = () => <span className={VACIO}>—</span>;

function EtiquetasCelda({ etiquetas = [] }) {
  if (!etiquetas.length) return <Vacio />;
  return (
    <span className="inline-flex items-center gap-1" title={etiquetas.join(", ")}>
      <Etiqueta className="max-w-[84px]" title={etiquetas[0]}>{etiquetas[0]}</Etiqueta>
      {etiquetas.length > 1 ? <span className={TEXTO_SECUNDARIO}>{`+${etiquetas.length - 1}`}</span> : null}
    </span>
  );
}

function Hoy({ crm }) {
  const { data, error, mutate } = useSWR(crm ? "/checador/ventas/hoy" : null, lector);
  const hecha = async (t) => {
    try {
      await pedir(`/checador/ventas/tareas/${t.tarea_id}/hecha`, { metodo: "POST" });
      enqueueSnackbar("Tarea hecha.", { variant: "success" });
      mutate();
    } catch (e) { enqueueSnackbar(e.message, { variant: "error" }); }
  };
  if (!crm) return null;
  if (error) return <AvisoFicha tono="error">{error.message}</AvisoFicha>;
  return (
    <section className={TARJETA_TABLA} aria-label="Pendientes de hoy" data-vista-hoy>
      <div className={BARRA_TABLA}>
        <p className="m-0 text-[13px] font-semibold text-slate-700" data-resumen-hoy>{data ? `${data.vencidos} vencidos · ${data.de_hoy} para hoy` : "Cargando…"}</p>
      </div>
      {!data ? <p className={SIN_DATOS} role="status">Cargando…</p> : !data.items.length ? (
        <div className={SIN_DATOS}>
          <p className="m-0 font-semibold text-slate-700">Nada pendiente para hoy.</p>
          <p className="m-0">Aquí aparecen las siguientes acciones y los seguimientos vencidos o de hoy.</p>
        </div>
      ) : (
        <ul className="m-0 list-none divide-y divide-slate-100 p-0">
          {data.items.map((t) => (
            <li key={`${t.tipo}-${t.tarea_id ?? t.prospecto_id}`} className="flex flex-col gap-2 px-4 py-2.5 text-[13px] sm:flex-row sm:items-center sm:gap-4 sm:px-5">
              <div className="grid min-w-0 flex-1 gap-0.5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,1fr)] lg:items-center lg:gap-4">
                <p className="m-0 truncate font-semibold text-slate-800">{t.empresa || t.nombre}</p>
                <p className="m-0 truncate text-slate-700">{t.titulo || "Siguiente acción"}</p>
                <p className={`m-0 truncate tabular-nums ${t.vencido ? "font-semibold text-peligro-texto" : "text-slate-500"}`}>{t.vencido ? `Venció: ${fechaRelativa(t.vence_en, data.ahora)}` : fechaRelativa(t.vence_en, data.ahora)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {t.tarea_id ? <BotonTexto variante="secundario" Icono={CheckCircle2} onClick={() => hecha(t)}>Marcar hecha</BotonTexto> : null}
                <BotonTexto variante="secundario" Icono={false} href={`/dashboard/prospectos/${t.prospecto_id}`}>Abrir</BotonTexto>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function ProspectosPage() {
  const router = useRouter();
  const [vista, setVista] = useState("lista");
  const [texto, setTexto] = useState("");
  const [buscar, setBuscar] = useState("");
  const [etapa, setEtapa] = useState("");
  const [noticias, setNoticias] = useState("");
  const [origen, setOrigen] = useState("");
  const [etiqueta, setEtiqueta] = useState("");
  const [noContactar, setNoContactar] = useState("");
  const [semana, setSemana] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [limite, setLimite] = useState(50);
  const [incluirTodos, setIncluirTodos] = useState(false);
  const [descargando, setDescargando] = useState(false);
  const [visibles, setVisibles] = useState(() => COLUMNAS.filter((c) => !c.extra).map((c) => c.key));
  const [moviendo, setMoviendo] = useState(null);
  const [avisos, setAvisos] = useState(false);
  const { dataUser } = useAuth();
  // (12/12/2026) Enviarme el correo de invitación de prueba, con el transporte real (se ve tal cual llegaría).
  const [enviandoPrueba, setEnviandoPrueba] = useState(false);
  // (12/12/2026) Enviar la invitación a TODOS los que aceptaron noticias. Dos pasos: primero cuenta (dryRun), confirmas, y envía.
  const [enviandoTodos, setEnviandoTodos] = useState(false);
  const enviarATodos = async () => {
    setEnviandoTodos(true);
    try {
      const prev = await pedir("/checador/prospectos/enviar-invitacion", { metodo: "POST", cuerpo: {} });
      if (!prev?.total) { enqueueSnackbar("No hay prospectos que hayan aceptado noticias.", { variant: "info" }); return; }
      if (!window.confirm(`Vas a enviar la invitación por correo a ${prev.total} prospecto(s) que aceptaron noticias. Cada correo lleva su enlace de baja. ¿Enviar ahora?`)) return;
      const r = await pedir("/checador/prospectos/enviar-invitacion", { metodo: "POST", cuerpo: { confirmar: true } });
      enqueueSnackbar(`Listo: ${r.enviados} enviado(s)${r.fallidos ? `, ${r.fallidos} con error` : ""}.`, { variant: r.fallidos ? "warning" : "success" });
    } catch (e) {
      enqueueSnackbar(e.message || "No se pudo enviar la invitación.", { variant: "error" });
    } finally {
      setEnviandoTodos(false);
    }
  };

  // (12/12/2026) Invitación por WhatsApp a todos los que tengan celular y aceptaron noticias. Solo sale si Meta aprobó la plantilla.
  const [enviandoWa, setEnviandoWa] = useState(false);
  const enviarWaATodos = async () => {
    setEnviandoWa(true);
    try {
      const prev = await pedir("/checador/prospectos/enviar-invitacion-wa", { metodo: "POST", cuerpo: {} });
      if (!prev?.total) { enqueueSnackbar("No hay prospectos con celular que hayan aceptado noticias.", { variant: "info" }); return; }
      if (!window.confirm(`Vas a enviar la invitación por WhatsApp a ${prev.total} prospecto(s) con celular que aceptaron noticias. Solo se manda una vez por prospecto. ¿Enviar ahora?`)) return;
      const r = await pedir("/checador/prospectos/enviar-invitacion-wa", { metodo: "POST", cuerpo: { confirmar: true } });
      enqueueSnackbar(`WhatsApp: ${r.enviados} enviado(s)${r.omitidos ? `, ${r.omitidos} ya tenían` : ""}${r.fallidos ? `, ${r.fallidos} con error` : ""}.`, { variant: r.enviados ? (r.fallidos ? "warning" : "success") : "info" });
    } catch (e) {
      enqueueSnackbar(e.message || "No se pudo enviar por WhatsApp.", { variant: "error" });
    } finally {
      setEnviandoWa(false);
    }
  };

  const enviarPrueba = async () => {
    const correo = (window.prompt("¿A qué correo mando la prueba?", dataUser?.correo || "") || "").trim();
    if (!correo) return;
    setEnviandoPrueba(true);
    try {
      const r = await pedir("/checador/prospectos/enviar-prueba", {
        metodo: "POST",
        cuerpo: { correo, nombre: dataUser?.nombre || undefined },
      });
      enqueueSnackbar(`Correo de prueba enviado a ${r.correo} (vía ${r.via}). Revisa la bandeja.`, { variant: "success" });
    } catch (e) {
      enqueueSnackbar(e.message || "No se pudo enviar la prueba.", { variant: "error" });
    } finally {
      setEnviandoPrueba(false);
    }
  };

  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("vista");
    if (VISTAS.some(([k]) => k === v)) setVista(v);
    setVisibles(cargarColumnasGuardadas(COLUMNAS, LS_COLUMNAS));
  }, []);
  const cambiarVista = (v) => {
    setVista(v);
    const url = new URL(window.location.href);
    if (v === "lista") url.searchParams.delete("vista"); else url.searchParams.set("vista", v);
    window.history.replaceState(null, "", url);
  };
  // El buscador espera a que dejes de escribir (no consulta en cada letra).
  useEffect(() => {
    const t = window.setTimeout(() => { setBuscar(texto); setPagina(1); }, 350);
    return () => window.clearTimeout(t);
  }, [texto]);

  const tablero = vista === "tablero";
  const local = Boolean(etiqueta || semana);
  const grande = tablero || local;
  const llave = `/checador/ventas/prospectos${consultaVentas({
    buscar, etapa: tablero ? "" : etapa, origen, noticias, noContactar, etiqueta,
    pagina: grande ? 1 : pagina, porPagina: grande ? PAGINA_GRANDE : limite === 50 ? 0 : limite,
  })}`;
  const { data: datosVentas, error: errorVentas, isLoading, mutate } = useSWR(llave, lector, { keepPreviousData: true });
  // Backend sin el módulo de ventas todavía (404): la lista de siempre.
  const sinVentas = errorVentas?.estado === 404 || (datosVentas && !Array.isArray(datosVentas.prospectos));
  const llaveVieja = sinVentas ? `/checador/prospectos${consultaProspectos({ buscar, noticias, origen: origen.startsWith("canal:") ? "" : origen, pagina })}` : null;
  const { data: datosViejos, error: errorViejo } = useSWR(llaveVieja, fetcherWithToken, { keepPreviousData: true });
  const data = sinVentas ? datosViejos : datosVentas;
  const error = sinVentas ? errorViejo : errorVentas;
  const crm = !sinVentas && data?.crm_disponible === true;
  // Catálogo de etiquetas (zona, «contador / socio potencial»…): de la página grande sin filtros (la misma llave que el
  // tablero sin filtros, así SWR no la pide dos veces).
  const { data: todos } = useSWR(crm ? `/checador/ventas/prospectos${consultaVentas({ porPagina: PAGINA_GRANDE })}` : null, lector);
  const catalogoEtiquetas = useMemo(() => etiquetasDe(todos?.prospectos ?? []), [todos]);
  const ahora = data?.ahora;
  const prospectos = useMemo(() => {
    const todas = (data?.prospectos ?? []).map((p) => ({ ...p, etapa: p.etapa || "nuevo", etiquetas: Array.isArray(p.etiquetas) ? p.etiquetas : [] }));
    if (!local) return todas;
    return todas.filter((p) => (!etiqueta || p.etiquetas.includes(etiqueta)) && (!semana || llegoHaceMenos(p.creado_en, ahora)));
  }, [data, local, etiqueta, semana, ahora]);
  const porPagina = sinVentas ? (data?.por_pagina || 50) : limite;
  const total = local ? prospectos.length : data?.total ?? 0;
  const filas = local && !tablero ? prospectos.slice((pagina - 1) * porPagina, pagina * porPagina) : prospectos;
  const mensajeError = error?.response?.data?.error || error?.message;
  const { mover, ventana } = useMoverEtapa({ partners: data?.partners ?? [], alCambiar: () => mutate() });
  const { cambiar: cambiarNoContactar, ventana: ventanaNoContactar } = useNoContactar({ alCambiar: () => mutate() });
  const mostrar = (k) => visibles.includes(k);
  const columnas = COLUMNAS.filter((c) => mostrar(c.key));

  const descargar = async () => {
    setDescargando(true);
    try {
      const r = await fetch(`${API}/csv${consultaProspectos({ buscar, noticias, origen: origen.startsWith("canal:") ? "" : origen, todos: incluirTodos }, { csv: true })}`, {
        headers: { Authorization: `Bearer ${Cookies.get("token")}` },
      });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "No se pudo descargar el archivo.");
      const nombre = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1] || "prospectos.csv";
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = nombre;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      enqueueSnackbar(e.message, { variant: "error" });
    } finally {
      setDescargando(false);
    }
  };
  const cambiar = (set) => (e) => { set(e.target.value); setPagina(1); };
  const hayFiltros = Boolean(buscar || texto || noticias || origen || etapa || etiqueta || noContactar || semana);
  const limpiar = () => { setTexto(""); setBuscar(""); setNoticias(""); setOrigen(""); setEtapa(""); setEtiqueta(""); setNoContactar(""); setSemana(false); setPagina(1); };

  // Indicadores: cada uno filtra (o lleva a Hoy) al hacer clic; otro clic lo quita.
  const k = data?.kpis ?? (data?.resumen ? { nuevos_semana: null, sin_contactar: data.resumen.total } : null);
  const enLista = (fn) => () => { if (vista === "hoy") cambiarVista("lista"); fn(); setPagina(1); };
  const sinContactarActivo = etapa === "nuevo" && noContactar === "0";
  const segmentos = [
    { id: "semana", dato: "semana", label: "Nuevos de la semana", n: k?.nuevos_semana ?? "—", color: COLORES.semana, activo: semana, onClick: enLista(() => setSemana((v) => !v)) },
    { id: "sin-contactar", dato: "sin-contactar", label: "Sin contactar", n: k?.sin_contactar ?? "—", color: COLORES.sinContactar, activo: sinContactarActivo,
      onClick: crm ? enLista(() => { setEtapa(sinContactarActivo ? "" : "nuevo"); setNoContactar(sinContactarActivo ? "" : "0"); }) : undefined },
    { id: "vencidos", dato: "vencidos", label: "Seguimientos vencidos", n: k?.vencidos ?? "—", color: COLORES.vencidos, activo: vista === "hoy",
      onClick: crm ? () => cambiarVista(vista === "hoy" ? "lista" : "hoy") : undefined },
    { id: "partners", dato: "partners", label: "Por partners del mes", n: k?.por_partners_mes ?? "—", color: COLORES.partners, activo: origen === "canal:partner",
      onClick: crm ? enLista(() => setOrigen((o) => (o === "canal:partner" ? "" : "canal:partner"))) : undefined },
  ];

  const acciones = (p) => [
    crm ? { accion: "ver", etiqueta: "Abrir", href: `/dashboard/prospectos/${p.id}` } : null,
    crm ? { accion: "mover", etiqueta: "Mover de etapa…", Icono: ArrowRightLeft, onClick: () => setMoviendo(p) } : null,
    p.celular ? { accion: "whatsapp", etiqueta: "WhatsApp", Icono: MessageCircle, onClick: () => window.open(enlaceWhatsapp(p.celular), "_blank", "noopener,noreferrer") } : null,
    crm ? (p.no_contactar
      ? { accion: "contactar", etiqueta: "Quitar «No contactar»", Icono: UserCheck, onClick: () => cambiarNoContactar(p, false) }
      : { accion: "no-contactar", etiqueta: "Marcar «No contactar»", Icono: UserX, tono: "rojo", onClick: () => cambiarNoContactar(p, true) }) : null,
  ].filter(Boolean);
  const menuFila = (p) => {
    const a = acciones(p);
    return a.length ? <MenuAcciones acciones={a} etiqueta={`Acciones de ${p.empresa || p.nombre}`} /> : null;
  };
  const empresa = (p) => (p.empresa ? p.empresa : <span className="font-normal text-slate-400">Sin empresa</span>);

  const celda = (p, key, sig) => {
    switch (key) {
      case "contacto": return <td key={key} className="max-w-[130px] truncate">{p.nombre || <Vacio />}</td>;
      case "whatsapp": return (
        <td key={key}>{p.celular
          ? <a href={enlaceWhatsapp(p.celular)} target="_blank" rel="noopener noreferrer" className="text-slate-700 hover:text-brand hover:underline" onClick={(e) => e.stopPropagation()}>{telefonoLegible(p.celular)}</a>
          : <Vacio />}</td>
      );
      case "correo": return <td key={key} className="max-w-[220px] truncate">{p.correo || <Vacio />}</td>;
      case "empleados": return <td key={key}>{NOMBRE_RANGO[p.empleados_rango] ?? <Vacio />}</td>;
      // Ciudad: lo de antes de la coma («Guadalajara, Jalisco» → «Guadalajara»); completa en el title.
      case "ubicacion": return <td key={key} className="max-w-[112px] truncate" title={p.ubicacion || undefined}>{p.ubicacion ? String(p.ubicacion).split(",")[0] : <Vacio />}</td>;
      case "etiquetas": return <td key={key}><EtiquetasCelda etiquetas={p.etiquetas} /></td>;
      case "origen": return <td key={key}><Etiqueta tono={tonoOrigen(p)} className="max-w-[112px]" title={textoOrigenVenta(p)}>{textoOrigenVenta(p)}</Etiqueta></td>;
      case "partner": return <td key={key} className="max-w-[180px] truncate">{p.partner_nombre || <Vacio />}</td>;
      case "etapa": return <td key={key}><span className="inline-flex max-w-[140px] items-center gap-1 overflow-hidden"><EtiquetaEtapa etapa={p.etapa} className="max-w-[140px] shrink-0" />{p.no_contactar ? <Etiqueta tono="error" className="min-w-0" title="No contactar">No contactar</Etiqueta> : null}</span></td>;
      case "siguiente": return <td key={key} className="max-w-[140px] truncate" title={sig.texto}><span className={sig.vencida ? "font-semibold text-peligro-texto" : ""}>{sig.texto}</span></td>;
      case "actividad": return <td key={key} className="tabular-nums">{p.ultima_actividad ? fechaDia(p.ultima_actividad) : <Vacio />}</td>;
      case "alta": return <td key={key} className="tabular-nums">{fechaDia(p.creado_en)}</td>;
      default: return null;
    }
  };

  return (
    <div data-pagina="prospectos" className="space-y-5 text-[13px] text-slate-700">
      <EncabezadoPagina
        ruta={[{ texto: "Dashboard", href: "/dashboard" }, { texto: "Ventas" }, { texto: "Prospectos" }]}
        titulo="Prospectos"
        junto={<Pestanas etiqueta="Vista" valor={vista} onElegir={cambiarVista} opciones={VISTAS.filter(([v]) => crm || v === "lista").map(([id, t]) => ({ id, texto: t }))} />}
        descripcion={(
          <span className="text-[13px] text-slate-700">
            Todos los que pueden comprar ADAMIA. <Link href="/dashboard/newsletter" className={ENLACE}>Newsletter semanal y Guía 2027</Link>
          </span>
        )}
        acciones={(
          <>
            <BotonTexto variante="secundario" Icono={Upload} href="/dashboard/prospectos/importar">Importar Excel</BotonTexto>
            <BotonTexto variante="secundario" Icono={Handshake} href="/dashboard/partners">Partners</BotonTexto>
            <BotonTexto variante="primario" Icono={Plus} href="/dashboard/prospectos/nuevo">Nuevo prospecto</BotonTexto>
            <MenuAcciones etiqueta="Más acciones de prospectos" acciones={[
              { accion: "avisos", etiqueta: "Avisar por WhatsApp a…", Icono: BellRing, onClick: () => setAvisos(true) },
              { accion: "prueba", etiqueta: enviandoPrueba ? "Enviando…" : "Enviarme el correo de prueba", Icono: MailCheck, onClick: enviarPrueba, disabled: enviandoPrueba },
              { accion: "invitar", etiqueta: enviandoTodos ? "Enviando…" : "Enviar invitación por correo a todos", Icono: Send, onClick: enviarATodos, disabled: enviandoTodos },
              { accion: "invitar-wa", etiqueta: enviandoWa ? "Enviando…" : "Enviar invitación por WhatsApp a todos", Icono: MessageCircle, onClick: enviarWaATodos, disabled: enviandoWa },
            ]}
              boton={(
                <button type="button" aria-label="Más acciones de prospectos" title="Más acciones"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>
                </button>
              )} />
          </>
        )}
      />

      {data && !crm ? (
        <AvisoFicha>
          {data.aviso || "Falta correr la migración 20270111_ventas_partners.sql."} Mientras tanto ves la lista de siempre; etapas, tablero, partners y alta a mano se activan al correrla.
        </AvisoFicha>
      ) : null}

      <ResumenFranja cifra={(k?.total ?? data?.total ?? 0).toLocaleString("es-MX")} etiqueta={<>prospectos<br />en total</>} cargando={!data} segmentos={segmentos} />

      {vista !== "hoy" ? (
        <div className={FILA_FILTROS} role="search" aria-label="Buscar y filtrar">
          <div className={cn(BUSCADOR, "min-w-[200px] max-sm:min-w-full")}>
            <Search className={BUSCADOR_ICONO} aria-hidden="true" />
            <Input type="search" aria-label="Buscar" className={`${BUSCADOR_CAMPO} h-9 lg:text-[13px]`} placeholder="Buscar empresa, contacto o teléfono…" value={texto} maxLength={100} onChange={(e) => setTexto(e.target.value)} />
          </div>
          <select aria-label="Origen" className={SELECT_NATIVO} value={origen} onChange={cambiar(setOrigen)}>
            <option value="">Origen</option>
            {crm ? (
              <optgroup label="Origen de venta">
                {CANALES.map((c) => <option key={c.clave} value={`canal:${c.clave}`}>{c.nombre}</option>)}
              </optgroup>
            ) : null}
            <optgroup label="Formulario">
              {(data?.origenes ?? []).filter((o) => o.origen_tipo === "popup" || o.origen_tipo === "contacto").map((o) => (
                <option key={valorOrigen(o)} value={valorOrigen(o)}>{`${textoOrigen(o)} (${o.total})`}</option>
              ))}
            </optgroup>
          </select>
          <select aria-label="Aceptó noticias" className={SELECT_NATIVO} value={noticias} onChange={cambiar(setNoticias)}>
            <option value="">Noticias</option>
            <option value="1">Sí aceptó noticias</option>
            <option value="0">No aceptó noticias</option>
          </select>
          {crm && !tablero ? (
            <select aria-label="Etapa" className={SELECT_NATIVO} value={etapa} onChange={cambiar(setEtapa)}>
              <option value="">Etapa</option>
              {ETAPAS.map((e) => <option key={e.clave} value={e.clave}>{e.nombre}</option>)}
            </select>
          ) : null}
          {crm ? (
            <select aria-label="Etiqueta" className={SELECT_NATIVO} value={etiqueta} onChange={cambiar(setEtiqueta)}>
              <option value="">Etiqueta</option>
              {etiqueta && !catalogoEtiquetas.some((e) => e.etiqueta === etiqueta) ? <option value={etiqueta}>{etiqueta}</option> : null}
              {catalogoEtiquetas.map((e) => <option key={e.etiqueta} value={e.etiqueta}>{`${e.etiqueta} (${e.n})`}</option>)}
            </select>
          ) : null}
          {crm ? (
            <select aria-label="No contactar" className={`${SELECT_NATIVO} sm:w-[148px]`} value={noContactar} onChange={cambiar(setNoContactar)}>
              <option value="">No contactar</option>
              <option value="0">Sin «No contactar»</option>
              <option value="1">Solo «No contactar»</option>
            </select>
          ) : null}
          {hayFiltros ? (
            <button type="button" onClick={limpiar} className={`${BOTON_LIMPIAR} inline-flex h-9 items-center gap-1.5 px-3 text-[13px] hover:bg-slate-50`}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />Limpiar
            </button>
          ) : null}
          <div className="hidden flex-1 lg:block" />
          {vista === "lista" ? (
            // Mismas medidas que los demás filtros (36 px, 13 px): los tokens del botón, solo aquí (como TOKENS_ESTANDAR).
            <div className="hidden [--adamia-alto-boton:36px] [--adamia-letra-boton:13px] lg:block">
              <ColumnasSelector columnas={COLUMNAS} visibles={visibles} onChange={setVisibles} storageKey={LS_COLUMNAS} />
            </div>
          ) : null}
        </div>
      ) : null}

      {vista === "hoy" ? <Hoy crm={crm} /> : isLoading && !data ? (
        <div className={TARJETA_TABLA}><p className={SIN_DATOS} role="status">Cargando prospectos…</p></div>
      ) : error ? (
        <AvisoFicha tono="error">{mensajeError || "No se pudieron cargar los prospectos."}</AvisoFicha>
      ) : tablero ? (
        <Tablero prospectos={prospectos} ahora={ahora} onMover={mover} />
      ) : (
        <div className={TARJETA_TABLA} role="region" aria-label="Lista de prospectos">
          <BarraTabla page={pagina} limit={porPagina} total={total} onPageChange={setPagina} onLimitChange={sinVentas ? null : (n) => setLimite(n)}
            izquierda={(
              <>
                <BotonTexto variante="secundario" accion="descargar" onClick={descargar} disabled={descargando}>
                  {descargando ? "Descargando…" : incluirTodos ? "Exportar CSV (todos)" : "Exportar CSV (aceptan noticias)"}
                </BotonTexto>
                <label htmlFor="csv-todos" className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] text-slate-600">
                  <input id="csv-todos" type="checkbox" className="h-4 w-4 shrink-0 accent-brand" checked={incluirTodos} onChange={(e) => setIncluirTodos(e.target.checked)} />
                  Incluir en el archivo a quienes no aceptaron noticias
                </label>
              </>
            )} />
          {filas.length === 0 ? (
            <div className={SIN_DATOS}>
              <p className="m-0 font-semibold text-slate-700">{hayFiltros ? "Nadie coincide con la búsqueda." : "Aún no hay prospectos."}</p>
              <p className="m-0">Aparecen aquí cuando alguien deja sus datos en la página, llega por un partner o lo das de alta.</p>
            </div>
          ) : (
            <>
              {/* Escritorio (≥1024 px): tabla, una línea por registro. */}
              <div className={`${DESPLAZA_TABLA} hidden lg:block`}>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th scope="col" className={cn(TH_NOMBRE, "px-2.5")}>Empresa</th>
                      {columnas.map((c) => <th key={c.key} scope="col" className={TH_C}>{c.label}</th>)}
                      <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filas.map((p) => {
                      const sig = siguienteAccion(p, ahora);
                      return (
                        <tr key={p.id} data-prospecto={p.id} className={crm ? FILA_CLIC_C : FILA_C} onClick={crm ? () => router.push(`/dashboard/prospectos/${p.id}`) : undefined}>
                          <td className={`${CELDA_NOMBRE} max-w-[190px] truncate`}>
                            {crm ? <Link href={`/dashboard/prospectos/${p.id}`} className="hover:text-brand hover:underline" onClick={(e) => e.stopPropagation()}>{empresa(p)}</Link> : empresa(p)}
                          </td>
                          {columnas.map((c) => celda(p, c.key, sig))}
                          <td className={CELDA_ACCIONES} onClick={(e) => e.stopPropagation()}>{menuFila(p)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {/* Celular y tableta (<1024 px): renglones compactos. */}
              <ul className="m-0 list-none divide-y divide-slate-100 p-0 lg:hidden" aria-label="Prospectos">
                {filas.map((p) => {
                  const sig = siguienteAccion(p, ahora);
                  return (
                    <li key={p.id} className="flex items-start gap-2 px-4 py-3 text-[13px]">
                      <div className="grid min-w-0 flex-1 gap-1">
                        {crm
                          ? <Link href={`/dashboard/prospectos/${p.id}`} className="truncate font-semibold text-slate-800">{empresa(p)}</Link>
                          : <p className="m-0 truncate font-semibold text-slate-800">{empresa(p)}</p>}
                        <p className="m-0 truncate text-slate-500">{[p.nombre, p.celular ? telefonoLegible(p.celular) : null, p.ubicacion].filter(Boolean).join(" · ")}</p>
                        <div className="flex flex-wrap gap-1">
                          <EtiquetaEtapa etapa={p.etapa} />
                          <Etiqueta tono={tonoOrigen(p)}>{textoOrigenVenta(p)}</Etiqueta>
                          {p.no_contactar ? <Etiqueta tono="error">No contactar</Etiqueta> : null}
                        </div>
                        <p className={`m-0 truncate ${sig.vencida ? "font-semibold text-peligro-texto" : "text-slate-500"}`}>{sig.texto}</p>
                      </div>
                      <div className="shrink-0">{menuFila(p)}</div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}

      <AvisosWhatsapp abierta={avisos} alCambiar={setAvisos} />
      {moviendo ? <VentanaMover key={moviendo.id} prospecto={moviendo} onCancelar={() => setMoviendo(null)} onMover={mover} /> : null}
      {ventana}
      {ventanaNoContactar}
    </div>
  );
}
