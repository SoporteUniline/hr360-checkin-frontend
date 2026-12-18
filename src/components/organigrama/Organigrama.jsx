"use client";

// Organigrama (OT-005 · R1, 18/12/2026; mockup aprobado; D-008). Por persona, por puesto o por departamento; por empresa
// y unidad de negocio; árbol o lista (lista en teléfono). Clic en una persona → su ficha. «Diseñar»: estilo por empresa
// y cambiar a quién reporta alguien (arrastrando o con «Reporta a»), siempre con confirmación.
// Reglas puras en src/lib/organigrama/arbol.mjs (scripts/test-organigrama.mjs); API en src/lib/organigrama/api.js.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Download, Maximize2, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EncabezadoPagina } from "@/components/formulario";
import { Pestanas, Formato } from "@/components/tabla/estandar/Segmentado";
import { Buscador, FiltroLista } from "@/components/tabla/estandar/Filtros";
import { SelectorEmpresa, mensajeError, useEmpresaNomina } from "@/components/nomina/comun";
import { useIsMobile } from "@/hooks/use-mobile";
import * as A from "@/lib/organigrama/arbol.mjs";
import { guardarDiseno, obtener, rutaOrganigrama } from "@/lib/organigrama/api";
import { TarjetaDepartamento, TarjetaPersona, TarjetaPuesto } from "./Tarjetas";
import { Arbol, Lista } from "./Vistas";
import PanelDiseno from "./PanelDiseno";
import CambiarJefe from "./CambiarJefe";
import { descargarOrganigrama } from "./descargar";
import s from "./organigrama.module.css";

const TIPOS = [{ id: "persona", texto: "Por persona" }, { id: "puesto", texto: "Por puesto" }, { id: "depto", texto: "Por departamento" }];
const FORMAS = [{ id: "arbol", texto: "Árbol" }, { id: "lista", texto: "Lista" }];
const GRIS = "#64748b";

export default function Organigrama() {
  const router = useRouter();
  const empresa = useEmpresaNomina();
  const movil = useIsMobile();
  const { data, error, isLoading, mutate } = useSWR(rutaOrganigrama(empresa.idEmpresa), obtener, { revalidateOnFocus: false });
  const [tipo, setTipo] = useState("persona");
  const [forma, setForma] = useState(null);
  const [unidad, setUnidad] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [zoom, setZoom] = useState(1);
  const [plegados, setPlegados] = useState(new Set());
  const [disenar, setDisenar] = useState(false);
  const [diseno, setDiseno] = useState(null);
  const [estadoDiseno, setEstadoDiseno] = useState("");
  const [elegida, setElegida] = useState(null);
  const [cambio, setCambio] = useState(null);
  const [aviso, setAviso] = useState("");
  const [arrastrando, setArrastrando] = useState(null);
  const lienzo = useRef(null);
  const vistaRef = useRef(null);
  const formaVista = forma ?? (movil ? "lista" : "arbol");

  useEffect(() => { setDiseno(data?.diseno ?? null); }, [data?.diseno]);
  useEffect(() => { setUnidad(""); setElegida(null); setDisenar(false); }, [empresa.idEmpresa]);

  const personas = useMemo(() => data?.personas ?? [], [data]);
  const porId = useMemo(() => new Map(personas.map((p) => [p.id, p])), [personas]);
  const estilo = diseno ?? data?.diseno ?? { tarjeta: "foto", color: "depto", mostrar: { depto: true, unidad: true, vacantes: true } };
  const paleta = useMemo(() => (estilo.color === "unidad"
    ? A.colores([...(data?.unidades ?? []), ...personas.map((p) => p.unidad)])
    : A.colores([...(data?.departamentos ?? []), ...personas.map((p) => p.departamento)])), [estilo.color, data, personas]);
  const colorDe = useCallback((p) => paleta.get(estilo.color === "unidad" ? p?.unidad : p?.departamento) ?? GRIS, [paleta, estilo.color]);

  // El árbol de la vista elegida, con su clave, su tarjeta y su fila (lista).
  const vista = useMemo(() => {
    if (tipo === "puesto") {
      const { raices, vacantesSueltas } = A.arbolPuestos(personas, data?.vacantes ?? [], { unidad, conVacantes: estilo.mostrar.vacantes });
      return {
        raices, vacantesSueltas, clave: (n) => `q:${n.clave}`,
        coincide: (n) => A.coincide(busqueda, n.puesto, ...n.gente.map((p) => p.nombre)),
        alAbrir: (n) => { setTipo("persona"); setBusqueda(n.puesto); },
        color: (n) => paleta.get(estilo.color === "unidad" ? n.gente[0]?.unidad : n.departamento) ?? GRIS,
      };
    }
    if (tipo === "depto") {
      return {
        raices: A.arbolDepartamentos(personas, { unidad }), clave: (n) => `d:${n.departamento}`,
        coincide: (n) => A.coincide(busqueda, n.departamento, ...n.responsables.map((p) => p.nombre)),
        color: (n) => (estilo.color === "unidad" ? colorDe(n.responsables[0]) : paleta.get(n.departamento) ?? GRIS),
      };
    }
    return {
      raices: A.arbolPersonas(personas, { unidad }), clave: (n) => `p:${n.persona.id}`,
      coincide: (n) => A.coincide(busqueda, n.persona.nombre, n.persona.puesto, n.persona.departamento),
    };
  }, [tipo, personas, data, unidad, busqueda, estilo.mostrar.vacantes, estilo.color, paleta, colorDe]);

  // Al abrir (o cambiar de vista/unidad): con mucha gente, plegado desde el 3.er nivel.
  useEffect(() => {
    setPlegados(A.plegadosIniciales(vista.raices, vista.clave, { total: personas.length }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al cambiar de vista, unidad o datos
  }, [tipo, unidad, personas]);
  const abiertosPorBusqueda = useMemo(() => (busqueda ? A.rutaHasta(vista.raices, vista.clave, vista.coincide) : new Set()), [busqueda, vista]);
  const plegadosVista = useMemo(() => new Set([...plegados].filter((c) => !abiertosPorBusqueda.has(c))), [plegados, abiertosPorBusqueda]);
  const alPlegar = (clave) => setPlegados((p) => { const n = new Set(p); n.has(clave) ? n.delete(clave) : n.add(clave); return n; });

  const ajustar = useCallback(() => {
    const l = lienzo.current;
    const v = vistaRef.current;
    if (!l || !v) return;
    setZoom(Math.max(0.6, Math.min(1, (l.clientWidth - 80) / v.scrollWidth)));
    requestAnimationFrame(() => { l.scrollLeft = (l.scrollWidth - l.clientWidth) / 2; });
  }, []);
  useLayoutEffect(() => { if (formaVista === "arbol" && data) ajustar(); }, [formaVista, tipo, unidad, data, ajustar]);
  useEffect(() => {
    if (!busqueda) return;
    lienzo.current?.querySelector(`.${s.encontrada}`)?.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
  }, [busqueda, tipo]);

  const cambiarEstilo = async (nuevo) => {
    setDiseno(nuevo);
    setEstadoDiseno("Guardando…");
    try {
      setDiseno(await guardarDiseno(empresa.idEmpresa, nuevo));
      setEstadoDiseno("Guardado para esta empresa.");
    } catch (e) {
      setEstadoDiseno(mensajeError(e, "No se pudo guardar el diseño."));
    }
  };
  const pedirCambio = (persona, jefe) => {
    if (jefe && A.formaCirculo(personas, persona.id, jefe.id)) {
      setAviso(`${jefe.nombre} le reporta (directa o indirectamente) a ${persona.nombre}; no puede ser su jefe.`);
      return;
    }
    if ((jefe?.id ?? null) === (persona.jefe ?? null)) return;
    setCambio({ persona, jefe });
  };
  const arrastre = {
    inicio: setArrastrando, fin: () => setArrastrando(null),
    puedeSoltar: (destino) => arrastrando != null && destino !== arrastrando && !A.formaCirculo(personas, arrastrando, destino),
    soltar: (destino) => { const p = porId.get(arrastrando); setArrastrando(null); if (p) pedirCambio(p, porId.get(destino)); },
  };
  const abrirPersona = (p) => {
    if (!p) return;
    if (disenar) setElegida(p.id);
    else router.push(`/panel/empleados/${p.id}`);
  };
  const descargar = async (formato) => {
    setAviso("Preparando la descarga…");
    try {
      await descargarOrganigrama(vistaRef.current, formato, `organigrama-${tipo}`);
      setAviso("");
    } catch {
      setAviso("No se pudo preparar la descarga. Intenta de nuevo.");
    }
  };

  const mostrar = estilo.mostrar;
  const clasesVista = [s.arbol, { compacta: s.compacta, fotos: s.fotos }[estilo.tarjeta] ?? "", mostrar.depto ? "" : s.sinDepto, mostrar.unidad ? "" : s.sinUnidad, busqueda ? s.atenuar : ""].join(" ");
  const tarjeta = (n, { plegado, alPlegar: plegar }) => {
    const encontrada = Boolean(busqueda) && vista.coincide(n);
    if (tipo === "puesto") return <TarjetaPuesto nodo={n} color={vista.color(n)} plegado={plegado} alPlegar={plegar} alAbrir={vista.alAbrir} encontrada={encontrada} />;
    if (tipo === "depto") return <TarjetaDepartamento nodo={n} color={vista.color(n)} plegado={plegado} alPlegar={plegar} alAbrir={abrirPersona} encontrada={encontrada} />;
    return (
      <TarjetaPersona nodo={n} color={colorDe(n.persona)} total={A.contar(n)} plegado={plegado} alPlegar={plegar} alAbrir={abrirPersona}
        encontrada={encontrada} disenar={disenar} elegida={elegida === n.persona.id} arrastre={arrastre} />
    );
  };
  const fila = (n) => {
    if (tipo === "puesto") return { persona: n.gente[0], titulo: n.puesto, detalle: n.gente.map((p) => p.nombre).join(", "), color: vista.color(n), abrir: () => vista.alAbrir(n) };
    if (tipo === "depto") return { persona: n.responsables[0], titulo: n.departamento, detalle: `${n.responsables.map((p) => p.nombre).join(", ")} · ${n.gente.length} personas`, color: vista.color(n), abrir: () => abrirPersona(n.responsables[0]) };
    const p = n.persona;
    return { persona: p, titulo: p.nombre, detalle: [p.puesto, mostrar.depto && p.departamento, mostrar.unidad && p.unidad].filter(Boolean).join(" · "), color: colorDe(p), abrir: () => abrirPersona(p) };
  };
  const ctx = { ...vista, tarjeta, fila };

  const acciones = (
    <div className="flex flex-wrap items-center gap-2">
      <SelectorEmpresa {...empresa} />
      {formaVista === "arbol" ? (
        <div className="inline-flex overflow-hidden rounded-xl border border-gray-200" role="group" aria-label="Descargar">
          <span className="flex items-center gap-1 bg-white px-3 text-[13px] text-slate-600"><Download className="h-4 w-4" aria-hidden="true" />Descargar</span>
          {["png", "pdf"].map((f) => (
            <button key={f} type="button" onClick={() => descargar(f)} disabled={!personas.length}
              className="border-l border-gray-200 bg-white px-3 py-2 text-[13px] font-semibold text-slate-700 hover:bg-gray-50">{f.toUpperCase()}</button>
          ))}
        </div>
      ) : null}
      <Button type="button" onClick={() => { setDisenar((d) => !d); setElegida(null); if (tipo !== "persona") setTipo("persona"); }}
        aria-pressed={disenar} disabled={!data} data-disenar>
        {disenar ? "Listo" : "Diseñar"}
      </Button>
    </div>
  );

  return (
    <div className="space-y-4" data-organigrama>
      <EncabezadoPagina titulo="Organigrama" ruta={[{ texto: "Empleados", href: "/panel/empleados" }, { texto: "Organigrama" }]}
        descripcion="Se arma solo con el jefe inmediato de cada persona. Toca a alguien para abrir su ficha." acciones={acciones} />
      <div className="flex flex-wrap items-center gap-2">
        {(data?.unidades ?? []).length ? (
          <FiltroLista valor={unidad} alCambiar={setUnidad} etiqueta="Unidad de negocio" data-filtro-unidad
            opciones={[{ value: "", label: "Todas las unidades" }, ...data.unidades.map((u) => ({ value: u, label: u })),
              ...(personas.some((p) => !p.unidad) ? [{ value: A.SIN_UNIDAD, label: A.SIN_UNIDAD }] : [])]} />
        ) : null}
        <div className="max-w-full overflow-x-auto">
          <Pestanas opciones={TIPOS} valor={tipo} onElegir={(t) => { setTipo(t); if (t !== "persona") setDisenar(false); }} etiqueta="Tipo de organigrama" />
        </div>
        <div className="flex-1" />
        <Buscador valor={busqueda} alCambiar={setBusqueda} placeholder="Buscar persona, puesto o área" etiqueta="Buscar en el organigrama" className="sm:max-w-60" />
        <Formato opciones={FORMAS} valor={formaVista} onElegir={setForma} etiqueta="Forma de ver" />
      </div>
      {disenar ? (
        <p className="rounded-xl bg-[#eff6ff] px-4 py-2 text-sm text-[#1d4ed8]" data-aviso-disenar>
          Modo Diseñar: arrastra una persona sobre otra para cambiar a quién reporta, o tócala y usa «Reporta a». Siempre te pedimos confirmar antes de guardar.
        </p>
      ) : null}
      {aviso ? <p role="status" className="rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-800" data-aviso-organigrama>{aviso}</p> : null}

      {error ? (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{mensajeError(error, "No se pudo cargar el organigrama.")}</p>
      ) : isLoading || !data ? (
        <p role="status" className="p-6 text-sm text-slate-500">Cargando organigrama…</p>
      ) : !vista.raices.length ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center text-sm text-slate-600" data-organigrama-vacio>
          {personas.length ? "No hay personas activas en esta unidad de negocio." : "Aún no hay empleados activos en esta empresa. Da de alta a tu gente y el organigrama se arma solo."}
        </div>
      ) : (
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className={`${s.lienzo} min-w-0 flex-1`} ref={lienzo}>
            {formaVista === "arbol" ? (
              <div className={s.controles}>
                <button type="button" aria-label="Acercar" onClick={() => setZoom((z) => Math.min(1.5, z + 0.1))}><Plus className="mx-auto h-4 w-4" /></button>
                <button type="button" aria-label="Alejar" onClick={() => setZoom((z) => Math.max(0.4, z - 0.1))}><Minus className="mx-auto h-4 w-4" /></button>
                <button type="button" aria-label="Ajustar a la pantalla" onClick={ajustar}><Maximize2 className="mx-auto h-4 w-4" /></button>
              </div>
            ) : null}
            <div className={s.zoomer} style={formaVista === "arbol" ? { zoom } : undefined}>
              <div ref={vistaRef} className={clasesVista} data-vista={tipo} data-forma={formaVista}>
                {formaVista === "arbol"
                  ? <Arbol raices={vista.raices} vista={ctx} plegados={plegadosVista} alPlegar={alPlegar} />
                  : <Lista raices={vista.raices} vista={ctx} plegados={plegadosVista} alPlegar={alPlegar} />}
              </div>
            </div>
          </div>
          {disenar ? (
            <PanelDiseno diseno={estilo} alCambiar={cambiarEstilo} estado={estadoDiseno} elegida={porId.get(elegida) ?? null}
              personas={personas} alPedirCambio={pedirCambio} />
          ) : null}
        </div>
      )}
      {tipo === "puesto" && vista.vacantesSueltas?.length ? (
        <p className="text-[13px] text-slate-600" data-vacantes-sueltas>
          Vacantes abiertas cuyo puesto aún no está en el organigrama:{" "}
          {vista.vacantesSueltas.map((v, i) => (
            <span key={v.id}>{i ? ", " : ""}<a className="text-[#2563eb] underline" href={`/panel/reclutamiento/vacantes/${v.id}`}>{v.titulo}</a></span>
          ))}
        </p>
      ) : null}
      <CambiarJefe cambio={cambio} empresa={empresa.idEmpresa} nombreDe={(id) => porId.get(id)?.nombre ?? "alguien dado de baja"}
        alCerrar={() => setCambio(null)}
        alListo={async (texto) => { setCambio(null); setAviso(texto); await mutate(); }} />
    </div>
  );
}
