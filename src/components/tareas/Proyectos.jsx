"use client";

// Proyectos: agrupan tareas que se hacen una vez y tienen fin. Tabla estándar con avance; al abrir uno se ve su tablero.
// (03/12/2026) Editar (misma ventana que «Nuevo proyecto», PUT), Archivar (con confirmación; sus tareas siguen en el
// tablero) y el filtro «Archivados» para verlos y restaurarlos. Nada se borra.
import { useState } from "react";
import { ArrowLeft, Pencil, Plus } from "lucide-react";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila, BOTON_TEXTO, BotonAlta, BotonTexto, MenuAcciones, VARIANTE_TEXTO } from "@/components/tabla/estandar/Acciones";
import { Buscador, FilaFiltros, FiltroSegmentado } from "@/components/tabla/estandar/Filtros";
import { normalizar } from "@/lib/formulario/listaConBuscador.mjs";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_CLIC, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
  etiqueta as etiquetaEstandar,
} from "@/components/tabla/estandar/estilos";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { avanceProyecto } from "@/lib/tareas/reglas.mjs";
import { AltaEncabezado, VentanaChica, claseControl } from "@/components/formulario";
import { useProyectosArchivados, useTareas } from "./store";
import Tablero from "./Tablero";
import { Avatar, Barra, fechaCorta } from "./comun";

const COLORES = ["#2563eb", "#dc2626", "#7c3aed", "#059669", "#d97706", "#0891b2"];

// (16/12/2026, decisiones definitivas, regla 4) Campos con línea inferior únicamente, como «Nuevo empleado»
// (claseControl «linea» del sistema de diseño); botones de la ventana con BotonTexto (36 px, 44 en celular).
const CAMPO_LINEA = (extra = "") => claseControl(null, extra, "linea");
const ETIQUETA_CAMPO = "block text-[13px] font-semibold text-slate-900";

function FormProyecto({ abierto, alCerrar, inicial = null }) {
  const { guardarProyecto, personas } = useTareas();
  const editando = Boolean(inicial?.id);
  const [f, setF] = useState(() => (editando
    ? { nombre: inicial.nombre ?? "", descripcion: inicial.descripcion ?? "", responsable: inicial.responsable ? String(inicial.responsable) : "", fin: inicial.fin ?? "", color: inicial.color || COLORES[3] }
    : { nombre: "", descripcion: "", responsable: "", fin: "", color: COLORES[3] }));
  const [guardando, setGuardando] = useState(false);
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));
  return (
    <Dialog open={abierto} onOpenChange={(v) => !v && alCerrar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogTitle className="text-lg font-bold text-[#080d36]">{editando ? "Editar proyecto" : "Nuevo proyecto"}</DialogTitle>
        <DialogDescription className="text-sm text-slate-500">{editando ? "Los cambios se ven en su tablero y en sus tareas." : "Agrupa tareas que tienen fin. Luego le agregas sus tareas."}</DialogDescription>
        <form className="space-y-3" data-form-proyecto={editando ? "editar" : "nuevo"} onSubmit={async (e) => { e.preventDefault(); if (!f.nombre.trim()) return; setGuardando(true); const r = await guardarProyecto({ ...f, id: editando ? inicial.id : undefined, responsable: f.responsable ? Number(f.responsable) : null }); setGuardando(false); if (r.ok) alCerrar(); }}>
          <label className={ETIQUETA_CAMPO}>Nombre<input autoFocus className={`mt-1 ${CAMPO_LINEA()}`} data-variante="linea" value={f.nombre} onChange={set("nombre")} placeholder="Ej. Remodelación de cocina" /></label>
          <label className={ETIQUETA_CAMPO}>Para qué es (opcional)<textarea rows={2} className={`mt-1 ${CAMPO_LINEA("h-auto py-2")}`} data-variante="linea" value={f.descripcion} onChange={set("descripcion")} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={ETIQUETA_CAMPO}>Responsable
              <select className={`mt-1 ${CAMPO_LINEA()}`} data-variante="linea" value={f.responsable} onChange={set("responsable")}>
                <option value="">Sin responsable</option>
                {personas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </label>
            <label className={ETIQUETA_CAMPO}>Termina<input type="date" className={`mt-1 ${CAMPO_LINEA()}`} data-variante="linea" value={f.fin} onChange={set("fin")} /></label>
          </div>
          <fieldset><legend className={ETIQUETA_CAMPO}>Color</legend>
            <div className="mt-1 flex gap-2">{COLORES.map((c) => (
              <button key={c} type="button" aria-label={`Color ${c}`} aria-pressed={f.color === c} onClick={() => setF((v) => ({ ...v, color: c }))}
                className={`size-8 rounded-full ${f.color === c ? "ring-2 ring-offset-2 ring-slate-800" : ""}`} style={{ backgroundColor: c }} />
            ))}</div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <BotonTexto variante="secundario" Icono={false} onClick={alCerrar}>Cancelar</BotonTexto>
            <BotonTexto variante="primario" Icono={false} type="submit" disabled={!f.nombre.trim() || guardando}>{editando ? (guardando ? "Guardando…" : "Guardar cambios") : (guardando ? "Creando…" : "Crear proyecto")}</BotonTexto>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Proyectos({ alAbrirTarea }) {
  const { proyectos, tareas, persona, hoy } = useTareas();
  const [abierto, setAbierto] = useState(null);
  const [nuevo, setNuevo] = useState(false);
  const [editar, setEditar] = useState(null);
  const [archivar, setArchivar] = useState(null);
  const [vista, setVista] = useState("activos"); // «activos» | «archivados»
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [texto, setTexto] = useState("");
  const pry = proyectos.find((p) => p.id === abierto);

  if (pry) {
    const a = avanceProyecto(tareas.filter((t) => t.proyecto === pry.id), hoy);
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => setAbierto(null)} className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-brand"><ArrowLeft className="size-4" /> Todos los proyectos</button>
        <div className="flex flex-wrap items-start gap-4 border-b border-slate-100 pb-4" data-proyecto-abierto>
          <span className="mt-1 size-3 shrink-0 rounded-full" style={{ backgroundColor: pry.color }} />
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-bold text-slate-900">{pry.nombre}</h2>
            <p className="text-[13px] text-slate-500">{pry.descripcion}</p>
            <p className="mt-1 text-[13px] text-slate-600">Responsable: <b>{persona(pry.responsable)?.nombre ?? "sin asignar"}</b>{pry.fin ? <> · termina el <b>{fechaCorta(pry.fin)}</b></> : null}</p>
          </div>
          <div className="w-56">
            <p className="flex justify-between text-[13px] font-semibold text-slate-700"><span>{a.hechas} de {a.total} tareas</span><span>{a.porcentaje}%</span></p>
            <div className="mt-1"><Barra porcentaje={a.porcentaje} color="bg-green-600" alto="h-2" /></div>
            {a.vencidas ? <p className="mt-1 text-[12px] font-semibold text-red-700">{a.vencidas} vencida{a.vencidas === 1 ? "" : "s"}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`${BOTON_TEXTO} ${VARIANTE_TEXTO.secundario}`} onClick={() => setEditar(pry)} data-accion="editar-proyecto"><Pencil aria-hidden="true" /> Editar</button>
            <button type="button" className={`${BOTON_TEXTO} ${VARIANTE_TEXTO.primario}`} onClick={() => alAbrirTarea({ nueva: true, proyecto: pry.id })}><Plus aria-hidden="true" /> Tarea en este proyecto</button>
          </div>
        </div>
        <Tablero alAbrir={alAbrirTarea} proyectoFijo={pry.id} sinEquipo />
        {editar ? <FormProyecto abierto inicial={editar} alCerrar={() => setEditar(null)} /> : null}
      </div>
    );
  }

  const filtros = (
    <FilaFiltros etiqueta="Filtros de proyectos" data-filtros-proyectos>
      <FiltroSegmentado etiqueta="Qué proyectos ver" valor={vista} alCambiar={(v) => { setVista(v); setPage(1); }} opciones={VISTAS} data-filtro-proyectos />
      <Buscador valor={texto} alCambiar={(v) => { setTexto(v); setPage(1); }} placeholder="Buscar proyecto o responsable…" etiqueta="Buscar proyecto o responsable" data-buscar-proyectos />
    </FilaFiltros>
  );
  if (vista === "archivados") return <ProyectosArchivados filtros={filtros} texto={texto} />;

  const lista = proyectos.filter((p) => coincide(texto, p.nombre, persona(p.responsable)?.nombre));
  const pagina = lista.slice((page - 1) * limit, page * limit);
  const datosDe = (p) => {
    const propias = tareas.filter((t) => t.proyecto === p.id);
    return { propias, a: avanceProyecto(propias, hoy), gente: [...new Set(propias.map((t) => t.persona))].map(persona).filter(Boolean) };
  };
  const accionesDe = (p, propias) => [
    { accion: "ver", etiqueta: "Abrir proyecto", onClick: () => setAbierto(p.id) },
    { accion: "editar", etiqueta: "Editar proyecto", onClick: () => setEditar(p) },
    // (16/12/2026, decisiones definitivas, regla 2) Archivar es reversible: azul (el tono sale del catálogo de acciones).
    { accion: "archivar", etiqueta: "Archivar proyecto", onClick: () => setArchivar({ ...p, tareas: propias.length, abiertas: propias.filter((t) => t.estado !== "hecho").length }) },
  ];
  return (
    <div className="space-y-5" data-lista-proyectos data-estilo="adamia">
      {/* ESTÁNDAR DE LISTAS ADAMIA + decisiones definitivas (16/12/2026): «Nuevo proyecto» arriba a la derecha del
          encabezado (AltaEncabezado), Activos/Archivados y el buscador en la fila de filtros con caja, la paginación encima
          de la tabla y una línea por proyecto que cabe a 1440. En celular, una fila apilada por proyecto. */}
      <AltaEncabezado><BotonAlta onClick={() => setNuevo(true)} corto="Nuevo" data-accion="nuevo-proyecto">Nuevo proyecto</BotonAlta></AltaEncabezado>
      {filtros}
      <section className={TARJETA_TABLA} aria-label="Proyectos" data-tabla-proyectos>
        <BarraTabla page={page} limit={limit} total={lista.length} onPageChange={setPage} onLimitChange={setLimit} />
        {!lista.length ? <p className={SIN_DATOS}>{texto ? "Ningún proyecto coincide con la búsqueda." : "Aún no hay proyectos. Crea uno con «Nuevo proyecto» y luego agrégale sus tareas."}</p> : (
          <>
            <div className={`${DESPLAZA_TABLA} max-md:hidden`}>
              <table className="w-full border-collapse" data-tabla-proyectos-estandar>
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Proyecto</th>
                    <th scope="col" className={TH}>Para qué es</th>
                    <th scope="col" className={TH}>Responsable</th>
                    <th scope="col" className={TH}>Equipo</th>
                    <th scope="col" className={TH}>Avance</th>
                    <th scope="col" className={TH}>Vencidas</th>
                    <th scope="col" className={TH}>Termina</th>
                    <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pagina.map((p) => {
                    const { propias, a, gente } = datosDe(p);
                    return (
                      <tr key={p.id} className={FILA_CLIC} data-proyecto={p.id} onClick={() => setAbierto(p.id)}>
                        <td className={CELDA_NOMBRE}>
                          <button type="button" onClick={(e) => { e.stopPropagation(); setAbierto(p.id); }} className="inline-flex items-center gap-2 text-left hover:text-brand">
                            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} aria-hidden="true" />{p.nombre}
                          </button>
                        </td>
                        <td title={p.descripcion || undefined}>{p.descripcion ? <span className={RECORTE}>{p.descripcion}</span> : <span className={VACIO}>—</span>}</td>
                        <td>{persona(p.responsable)?.nombre ?? <span className={VACIO}>Sin asignar</span>}</td>
                        <td><Equipo gente={gente} /></td>
                        <td><AvanceCelda a={a} /></td>
                        <td>{a.vencidas ? <span className={etiquetaEstandar("error")}>{a.vencidas} vencida{a.vencidas === 1 ? "" : "s"}</span> : <span className={VACIO}>—</span>}</td>
                        <td>{p.fin ? fechaCorta(p.fin) : <span className={VACIO}>—</span>}</td>
                        <td className={CELDA_ACCIONES}><AccionesFila acciones={accionesDe(p, propias)} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-slate-100 md:hidden" aria-label="Proyectos" data-proyectos-movil>
              {pagina.map((p) => {
                const { propias, a } = datosDe(p);
                const [ver, editarAccion, archivarAccion] = accionesDe(p, propias);
                return (
                  <li key={p.id} className="space-y-2 px-4 py-3.5" data-proyecto-movil={p.id}>
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="m-0 flex items-center gap-2 text-[15px] font-semibold text-slate-900"><span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} aria-hidden="true" />{p.nombre}</p>
                        <p className="m-0 truncate text-[13px] text-slate-600">{p.descripcion || "Sin descripción"}</p>
                      </div>
                      <MenuAcciones acciones={[archivarAccion]} />
                    </div>
                    <p className="m-0 flex items-center justify-between gap-3 text-[13px] text-slate-700"><span className="min-w-0 truncate">{persona(p.responsable)?.nombre ?? "Sin asignar"}</span><AvanceCelda a={a} /></p>
                    <p className="m-0 flex flex-wrap items-center gap-2 text-[13px] text-slate-700">
                      {a.vencidas ? <span className={etiquetaEstandar("error")}>{a.vencidas} vencida{a.vencidas === 1 ? "" : "s"}</span> : null}
                      {p.fin ? `Termina ${fechaCorta(p.fin)}` : "Sin fecha de término"}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <BotonTexto accion="ver" onClick={ver.onClick}>Ver proyecto</BotonTexto>
                      <BotonTexto accion="editar" onClick={editarAccion.onClick}>Editar</BotonTexto>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
      {nuevo ? <FormProyecto abierto alCerrar={() => setNuevo(false)} /> : null}
      {editar ? <FormProyecto abierto inicial={editar} alCerrar={() => setEditar(null)} /> : null}
      <ArchivarProyecto proyecto={archivar} alCerrar={() => setArchivar(null)} />
    </div>
  );
}

const VISTAS = [{ value: "activos", label: "Activos" }, { value: "archivados", label: "Archivados" }];
// Texto largo de una celda en una sola línea con «…» (el <td> solo no recorta).
const RECORTE = "block max-w-[180px] truncate";
const coincide = (q, ...textos) => {
  const palabras = normalizar(q).split(" ").filter(Boolean);
  const texto = normalizar(textos.filter(Boolean).join(" "));
  return palabras.every((p) => texto.includes(p));
};

// Equipo: iniciales con borde blanco, sin encimarse (antes -space-x-1.5 tapaba las letras).
function Equipo({ gente }) {
  if (!gente.length) return <span className={VACIO}>—</span>;
  return (
    <span className="flex items-center gap-0.5">
      {gente.slice(0, 4).map((g) => <Avatar key={g.id} persona={g} tam="size-6 ring-2 ring-white" />)}
      {gente.length > 4 ? <span className="pl-1 text-[12px] text-slate-500">+{gente.length - 4}</span> : null}
    </span>
  );
}

function AvanceCelda({ a }) {
  return (
    <span className="flex shrink-0 items-center gap-2 whitespace-nowrap">
      <span className="w-12"><Barra porcentaje={a.porcentaje} color="bg-green-600" alto="h-1.5" /></span>
      <span>{a.hechas} de {a.total} · {a.porcentaje} %</span>
    </span>
  );
}

const nTareas = (n) => `${n} ${n === 1 ? "tarea" : "tareas"}`;

// Archivar con confirmación: dice cuántas tareas tiene y que siguen en el tablero; se puede restaurar desde «Archivados».
function ArchivarProyecto({ proyecto, alCerrar }) {
  const { archivarProyecto } = useTareas();
  const [guardando, setGuardando] = useState(false);
  return (
    <VentanaChica abierta={Boolean(proyecto)} alCambiar={(v) => { if (!v) alCerrar(); }} titulo="Archivar proyecto" textoGuardar="Archivar" guardando={guardando}
      alGuardar={async () => { setGuardando(true); const r = await archivarProyecto(proyecto); setGuardando(false); if (r?.ok) alCerrar(); }}>
      <p className="m-0 text-[13px] text-slate-700" data-archivar-proyecto-aviso>
        ¿Archivar <strong>«{proyecto?.nombre}»</strong>? Sale de la lista de proyectos y ya no se le pueden agregar tareas.
        {proyecto?.tareas ? <> Sus {nTareas(proyecto.tareas)}{proyecto.abiertas ? ` (${proyecto.abiertas} sin terminar)` : ""} siguen en el tablero.</> : " No tiene tareas."}
        {" "}Lo puedes restaurar cuando quieras desde «Archivados».
      </p>
    </VentanaChica>
  );
}

function ProyectosArchivados({ filtros, texto }) {
  const { restaurarProyecto, persona } = useTareas();
  const { proyectos, cargando, error } = useProyectosArchivados(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const lista = proyectos.filter((p) => coincide(texto, p.nombre, persona(p.responsable)?.nombre));
  const pagina = lista.slice((page - 1) * limit, page * limit);
  // (16/12/2026, regla 7) Restaurar = reactivar: verde (acción «restaurar» del catálogo de acciones).
  const restaurar = (p) => ({ accion: "restaurar", etiqueta: "Restaurar proyecto", onClick: () => restaurarProyecto(p) });
  return (
    <div className="space-y-5" data-lista-proyectos-archivados data-estilo="adamia">
      {filtros}
      <section className={TARJETA_TABLA} aria-label="Proyectos archivados" data-tabla-proyectos-archivados>
        <BarraTabla page={page} limit={limit} total={lista.length} onPageChange={setPage} onLimitChange={setLimit} />
        {cargando ? <p className={SIN_DATOS}>Cargando…</p> : error ? <p className={SIN_DATOS} role="alert">No se pudieron cargar los proyectos archivados.</p>
          : !lista.length ? <p className={SIN_DATOS}>{texto ? "Ningún proyecto archivado coincide con la búsqueda." : "No hay proyectos archivados."}</p> : (
            <>
              <div className={`${DESPLAZA_TABLA} max-md:hidden`}>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th scope="col" className={TH_NOMBRE}>Proyecto</th>
                      <th scope="col" className={TH}>Para qué es</th>
                      <th scope="col" className={TH}>Responsable</th>
                      <th scope="col" className={TH}>Avance</th>
                      <th scope="col" className={TH}>Termina</th>
                      <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagina.map((p) => (
                      <tr key={p.id} className={FILA} data-proyecto-archivado={p.id}>
                        <td className={CELDA_NOMBRE}>
                          <span className="inline-flex items-center gap-2"><span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} aria-hidden="true" />{p.nombre}</span>
                        </td>
                        <td title={p.descripcion || undefined}>{p.descripcion ? <span className={RECORTE}>{p.descripcion}</span> : <span className={VACIO}>—</span>}</td>
                        <td>{persona(p.responsable)?.nombre ?? <span className={VACIO}>Sin asignar</span>}</td>
                        <td>{p.tareas ? <AvanceCelda a={{ hechas: p.hechas, total: p.tareas, porcentaje: Math.round((100 * p.hechas) / p.tareas) }} /> : <span className={VACIO}>Sin tareas</span>}</td>
                        <td>{p.fin ? fechaCorta(p.fin) : <span className={VACIO}>—</span>}</td>
                        <td className={CELDA_ACCIONES}><AccionesFila acciones={[restaurar(p)]} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="divide-y divide-slate-100 md:hidden" aria-label="Proyectos archivados">
                {pagina.map((p) => (
                  <li key={p.id} className="space-y-2 px-4 py-3.5" data-proyecto-archivado-movil={p.id}>
                    <p className="m-0 flex items-center gap-2 text-[15px] font-semibold text-slate-900"><span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} aria-hidden="true" />{p.nombre}</p>
                    <p className="m-0 truncate text-[13px] text-slate-600">{p.descripcion || "Sin descripción"}</p>
                    <p className="m-0 text-[13px] text-slate-700">{p.tareas ? `${p.hechas} de ${p.tareas} hechas` : "Sin tareas"}{p.fin ? ` · Terminaba ${fechaCorta(p.fin)}` : ""}</p>
                    <BotonTexto accion="restaurar" variante="exito" onClick={() => restaurarProyecto(p)} className="w-full">Restaurar proyecto</BotonTexto>
                  </li>
                ))}
              </ul>
            </>
          )}
      </section>
    </div>
  );
}
