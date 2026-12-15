"use client";

// Proyectos: agrupan tareas que se hacen una vez y tienen fin. Tabla estándar con avance; al abrir uno se ve su tablero.
// (03/12/2026) Editar (misma ventana que «Nuevo proyecto», PUT), Archivar (con confirmación; sus tareas siguen en el
// tablero) y el filtro «Archivados» para verlos y restaurarlos. Nada se borra.
import { useState } from "react";
import { Archive, ArchiveRestore, ArrowLeft, Pencil, Plus } from "lucide-react";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila, BOTON_TEXTO, VARIANTE_TEXTO } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
  etiqueta as etiquetaEstandar,
} from "@/components/tabla/estandar/estilos";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { avanceProyecto } from "@/lib/tareas/reglas.mjs";
import { VentanaChica } from "@/components/formulario";
import { useProyectosArchivados, useTareas } from "./store";
import Tablero from "./Tablero";
import { Avatar, Barra, botonPrimario, botonSecundario, campo, etiqueta, fechaCorta } from "./comun";

const COLORES = ["#2563eb", "#dc2626", "#7c3aed", "#059669", "#d97706", "#0891b2"];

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
        <DialogTitle className="text-lg font-extrabold text-[#080d36]">{editando ? "Editar proyecto" : "Nuevo proyecto"}</DialogTitle>
        <DialogDescription className="text-sm text-slate-500">{editando ? "Los cambios se ven en su tablero y en sus tareas." : "Agrupa tareas que tienen fin. Luego le agregas sus tareas."}</DialogDescription>
        <form className="space-y-3" data-form-proyecto={editando ? "editar" : "nuevo"} onSubmit={async (e) => { e.preventDefault(); if (!f.nombre.trim()) return; setGuardando(true); const r = await guardarProyecto({ ...f, id: editando ? inicial.id : undefined, responsable: f.responsable ? Number(f.responsable) : null }); setGuardando(false); if (r.ok) alCerrar(); }}>
          <label className={etiqueta}>Nombre<input autoFocus className={`mt-1 ${campo}`} value={f.nombre} onChange={set("nombre")} placeholder="Ej. Remodelación de cocina" /></label>
          <label className={etiqueta}>Para qué es (opcional)<textarea rows={2} className={`mt-1 ${campo} h-auto py-2`} value={f.descripcion} onChange={set("descripcion")} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={etiqueta}>Responsable
              <select className={`mt-1 ${campo}`} value={f.responsable} onChange={set("responsable")}>
                <option value="">Sin responsable</option>
                {personas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </label>
            <label className={etiqueta}>Termina<input type="date" className={`mt-1 ${campo}`} value={f.fin} onChange={set("fin")} /></label>
          </div>
          <fieldset><legend className={etiqueta}>Color</legend>
            <div className="mt-1 flex gap-2">{COLORES.map((c) => (
              <button key={c} type="button" aria-label={`Color ${c}`} aria-pressed={f.color === c} onClick={() => setF((v) => ({ ...v, color: c }))}
                className={`size-8 rounded-full ${f.color === c ? "ring-2 ring-offset-2 ring-slate-800" : ""}`} style={{ backgroundColor: c }} />
            ))}</div>
          </fieldset>
          <div className="flex justify-end gap-2"><button type="button" className={botonSecundario} onClick={alCerrar}>Cancelar</button><button type="submit" className={botonPrimario} disabled={!f.nombre.trim() || guardando}>{editando ? (guardando ? "Guardando…" : "Guardar cambios") : (guardando ? "Creando…" : "Crear proyecto")}</button></div>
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

  if (vista === "archivados") return <ProyectosArchivados selector={<SelectorVista vista={vista} alCambiar={(v) => { setVista(v); setPage(1); }} />} />;

  const pagina = proyectos.slice((page - 1) * limit, page * limit);
  return (
    <div className="space-y-3" data-lista-proyectos data-estilo="adamia">
      {/* ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md): antes tarjetas en 3 columnas; ahora una línea por
          proyecto en TARJETA_TABLA con BarraTabla arriba («Nuevo proyecto» a la izquierda) y AccionesFila a la derecha.
          Clic en el nombre (o «Ver») abre su tablero, como antes. */}
      <section className={TARJETA_TABLA} aria-label="Proyectos" data-tabla-proyectos>
        <BarraTabla page={page} limit={limit} total={proyectos.length} onPageChange={setPage} onLimitChange={setLimit}
          izquierda={<>
            <button type="button" className={`${BOTON_TEXTO} ${VARIANTE_TEXTO.primario}`} onClick={() => setNuevo(true)}><Plus aria-hidden="true" /> Nuevo proyecto</button>
            <SelectorVista vista={vista} alCambiar={(v) => { setVista(v); setPage(1); }} />
          </>} />
        {!proyectos.length ? <p className={SIN_DATOS}>Aún no hay proyectos. Crea uno con «Nuevo proyecto» y luego agrégale sus tareas.</p> : (
          <div className={DESPLAZA_TABLA}>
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
                  const propias = tareas.filter((t) => t.proyecto === p.id);
                  const a = avanceProyecto(propias, hoy);
                  const gente = [...new Set(propias.map((t) => t.persona))].map(persona).filter(Boolean);
                  return (
                    <tr key={p.id} className={FILA_CLIC} data-proyecto={p.id} onClick={() => setAbierto(p.id)}>
                      <td className={CELDA_NOMBRE}>
                        <button type="button" onClick={(e) => { e.stopPropagation(); setAbierto(p.id); }} className="inline-flex items-center gap-2 text-left hover:text-brand">
                          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} aria-hidden="true" />{p.nombre}
                        </button>
                      </td>
                      <td className="max-w-[320px] truncate" title={p.descripcion || undefined}>{p.descripcion || <span className={VACIO}>—</span>}</td>
                      <td>{persona(p.responsable)?.nombre ?? <span className={VACIO}>Sin asignar</span>}</td>
                      <td><span className="flex -space-x-1.5">{gente.slice(0, 4).map((g) => <Avatar key={g.id} persona={g} tam="size-6" />)}</span></td>
                      <td>
                        <span className="flex items-center gap-2">
                          <span className="w-24"><Barra porcentaje={a.porcentaje} color="bg-green-600" alto="h-2" /></span>
                          <span>{a.hechas} de {a.total} · {a.porcentaje}%</span>
                        </span>
                      </td>
                      <td>{a.vencidas ? <span className={etiquetaEstandar("error")}>{a.vencidas} vencida{a.vencidas === 1 ? "" : "s"}</span> : <span className={VACIO}>—</span>}</td>
                      <td>{p.fin ? fechaCorta(p.fin) : <span className={VACIO}>Sin fecha</span>}</td>
                      <td className={CELDA_ACCIONES}>
                        <AccionesFila acciones={[
                          { accion: "ver", etiqueta: "Abrir proyecto", onClick: () => setAbierto(p.id) },
                          { accion: "editar", etiqueta: "Editar proyecto", onClick: () => setEditar(p) },
                          { accion: "archivar", etiqueta: "Archivar proyecto", Icono: Archive, tono: "rojo", onClick: () => setArchivar({ ...p, tareas: propias.length, abiertas: propias.filter((t) => t.estado !== "hecho").length }) },
                        ]} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {nuevo ? <FormProyecto abierto alCerrar={() => setNuevo(false)} /> : null}
      {editar ? <FormProyecto abierto inicial={editar} alCerrar={() => setEditar(null)} /> : null}
      <ArchivarProyecto proyecto={archivar} alCerrar={() => setArchivar(null)} />
    </div>
  );
}

// «Activos | Archivados» (mismo control segmentado que «Registros por página»).
function SelectorVista({ vista, alCambiar }) {
  return (
    <div role="group" aria-label="Qué proyectos ver" className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5" data-filtro-proyectos>
      {[["activos", "Activos"], ["archivados", "Archivados"]].map(([v, t]) => (
        <button key={v} type="button" aria-pressed={vista === v} onClick={() => alCambiar(v)}
          className={`h-8 rounded-[10px] px-3 text-[13px] font-semibold transition-colors ${vista === v ? "bg-white text-[#1d4ed8] shadow-[0_1px_2px_rgba(15,23,42,.08)]" : "text-slate-500 hover:text-slate-900"}`}>{t}</button>
      ))}
    </div>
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

function ProyectosArchivados({ selector }) {
  const { restaurarProyecto } = useTareas();
  const { proyectos, cargando, error } = useProyectosArchivados(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const pagina = proyectos.slice((page - 1) * limit, page * limit);
  return (
    <div className="space-y-3" data-lista-proyectos-archivados data-estilo="adamia">
      <section className={TARJETA_TABLA} aria-label="Proyectos archivados" data-tabla-proyectos-archivados>
        <BarraTabla page={page} limit={limit} total={proyectos.length} onPageChange={setPage} onLimitChange={setLimit} izquierda={selector} />
        {cargando ? <p className={SIN_DATOS}>Cargando…</p> : error ? <p className={SIN_DATOS} role="alert">No se pudieron cargar los proyectos archivados.</p>
          : !proyectos.length ? <p className={SIN_DATOS}>No hay proyectos archivados.</p> : (
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Proyecto</th>
                    <th scope="col" className={TH}>Para qué es</th>
                    <th scope="col" className={TH}>Tareas</th>
                    <th scope="col" className={TH}>Termina</th>
                    <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pagina.map((p) => (
                    <tr key={p.id} data-proyecto-archivado={p.id}>
                      <td className={CELDA_NOMBRE}>
                        <span className="inline-flex items-center gap-2"><span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} aria-hidden="true" />{p.nombre}</span>
                      </td>
                      <td className="max-w-[320px] truncate" title={p.descripcion || undefined}>{p.descripcion || <span className={VACIO}>—</span>}</td>
                      <td>{p.tareas ? `${p.hechas} de ${p.tareas} hechas` : <span className={VACIO}>Sin tareas</span>}</td>
                      <td>{p.fin ? fechaCorta(p.fin) : <span className={VACIO}>Sin fecha</span>}</td>
                      <td className={CELDA_ACCIONES}>
                        <AccionesFila acciones={[{ accion: "reactivar", etiqueta: "Restaurar proyecto", Icono: ArchiveRestore, onClick: () => restaurarProyecto(p) }]} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>
    </div>
  );
}
