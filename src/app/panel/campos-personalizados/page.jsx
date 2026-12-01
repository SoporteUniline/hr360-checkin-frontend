"use client";

// Campos personalizados del empleado (selección, texto o número): crear, editar, ordenar y eliminar.
// (01/12/2026, homologación: docs/homologacion.md) Lista del estándar: EncabezadoPagina («Nuevo campo» de 36 px) → fila de
// filtros sin tarjeta (buscador, empresa y total) → tabla del estándar (TARJETA_TABLA, TH, FILA, etiqueta()) con «Editar»
// y «Eliminar» en la columna fija de acciones (AccionesFila). La ventana de crear/editar y la de eliminar no cambian.
import { useState } from "react";
import { ArrowUpRight, Building2, Hash, ListChecks, Loader2, Plus, Search, TextCursorInput } from "lucide-react";
import { useSnackbar } from "notistack";
import { useAuth } from "@/context/AuthContext";
import useCamposPersonalizados from "@/hooks/useCamposPersonalizados";
import axios from "@/lib/axios";
import OpcionesCampoEditor from "@/components/OpcionesCampoEditor";
import OrdenCamposEditor from "@/components/OrdenCamposEditor";
import EliminarCampoDialog from "@/components/EliminarCampoDialog";
import { TIPOS_CAMPO, PESTANAS_CAMPO, posicionesCampo, vistaOrdenCampo } from "@/lib/camposPersonalizados.mjs";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, FILA_FILTROS, SECUNDARIO, SIN_DATOS,
  TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";

const initialForm = () => ({ nombre: "", tipo: "seleccion", opciones: ["", ""], formulario: true, filtros: true, pestana: "laborales", despues_de: "fin", activo: true });
const icons = { seleccion: ListChecks, texto: TextCursorInput, numero: Hash };


export default function CamposPersonalizadosPage() {
  const { dataUser } = useAuth();
  const empresa = dataUser?.id_empresa || (dataUser?.empresas_detalle?.length === 1 ? dataUser.empresas_detalle[0].id_empresa : null);
  const empresaNombre = dataUser?.empresas_detalle?.find(e => Number(e.id_empresa) === Number(empresa))?.nombre;
  const { campos, error, isLoading, mutate } = useCamposPersonalizados(empresa);
  const { enqueueSnackbar } = useSnackbar();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [editorKey, setEditorKey] = useState(0);
  const [antesDe, setAntesDe] = useState(undefined);
  const [campoEliminar, setCampoEliminar] = useState(null);
  const ordenCampos = vistaOrdenCampo(campos, { ...form, id_empresa: empresa }, editing?.id, antesDe);

  function openForm(field) {
    setEditorKey(key => key + 1);
    setEditing(field || null);
    setAntesDe(undefined);
    setForm(field ? { ...field, tipo: field.tipo || "seleccion", pestana: field.pestana || "laborales", despues_de: field.despues_de || "fin", formulario: true, opciones: [...field.opciones] } : initialForm());
    setFormError("");
    setOpen(true);
  }

  async function submit(event) {
    event.preventDefault();
    const opciones = form.tipo === "seleccion" ? form.opciones.map(o => o.trim()) : [];
    if (form.tipo === "seleccion" && (!opciones.length || opciones.some(o => !o))) {
      setFormError("Completa las opciones o elimina las filas vacías."); return;
    }
    if (new Set(opciones.map(o => o.toLocaleLowerCase())).size !== opciones.length) {
      setFormError("Las opciones no pueden repetirse."); return;
    }
    setSaving(true); setFormError("");
    try {
      const payload = { nombre: form.nombre.trim(), tipo: form.tipo, opciones,
        formulario: true, filtros: form.filtros, pestana: form.pestana, despues_de: form.despues_de, activo: form.activo };
      if (form.activo && ordenCampos.length > 1) {
        const index = ordenCampos.findIndex(c => c.actual);
        payload.antes_de = ordenCampos[index + 1]?.id ?? null;
      }
      const url = `/checador/campos-personalizados${editing ? `/${editing.id}` : ""}?empresa=${empresa}`;
      if (editing) await axios.put(url, payload); else await axios.post(url, payload);
      setOpen(false);
      enqueueSnackbar(editing ? "Campo actualizado correctamente" : "Campo creado correctamente", { variant: "success" });
      await mutate();
    } catch (e) {
      setFormError(e.response?.data?.error || "No se pudo guardar el campo. Intenta nuevamente.");
    } finally { setSaving(false); }
  }

  const filtered = campos.filter(c => c.nombre.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const addButton = <BotonTexto variante="primario" Icono={Plus} onClick={() => openForm()} disabled={!empresa || isLoading || !!error}>Nuevo campo</BotonTexto>;

  return (
    <main className="space-y-5 text-[13px] text-slate-700" data-vista="campos-personalizados">
      <EncabezadoPagina titulo="Campos personalizados" subtitulo="Adapta la información de tus empleados a la operación de tu empresa." acciones={addButton} />
      <div className={`${FILA_FILTROS} justify-between`}>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className={BUSCADOR}><Search className={BUSCADOR_ICONO} aria-hidden="true" /><Input aria-label="Buscar campos" value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar campos..." className={`h-9 border-slate-200 text-[13px] shadow-none ${BUSCADOR_CAMPO}`} /></div>
          <span className="inline-flex items-center gap-1.5 text-slate-600"><Building2 className="h-4 w-4 text-slate-500" aria-hidden="true" />{empresaNombre || "Empresa de la sesión"}</span>
          <span className={etiqueta("neutro")}>{campos.length} {campos.length === 1 ? "campo" : "campos"}</span>
        </div>
        <BotonTexto href="/panel/empleados" Icono={ArrowUpRight}>Ver empleados</BotonTexto>
      </div>
      <section className={TARJETA_TABLA} aria-label="Campos personalizados">
        {error ? <div role="alert" className="flex items-center justify-between gap-3 p-6 text-red-700">No se pudieron cargar los campos.<BotonTexto onClick={() => mutate()}>Reintentar</BotonTexto></div>
          : isLoading || !dataUser ? <div className="flex items-center justify-center gap-2 p-16 text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Cargando campos...</div>
          : !empresa ? <p role="alert" className={SIN_DATOS}>No se pudo identificar la empresa de tu sesión.</p>
          : !filtered.length ? <div className="flex flex-col items-center px-6 py-12 text-center"><h2 className="m-0 text-[15px] font-bold text-slate-900">{search ? "No encontramos campos" : "La información que tu equipo necesita"}</h2><p className="m-0 mt-1 max-w-md text-slate-500">{search ? "Prueba con otro nombre." : "Agrega campos de selección, texto o número y decide dónde aparecen."}</p>{!search && <div className="mt-4">{addButton}</div>}</div>
          : <div className={DESPLAZA_TABLA}><table className="w-full min-w-[900px] border-collapse"><thead><tr className={FILA_ENCABEZADO}>
            {["Campo", "Tipo", "Opciones", "Ubicación", "Estado"].map((title, i) => <th key={title} scope="col" className={i === 0 ? TH_NOMBRE : TH}>{title}</th>)}
            <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
          </tr></thead><tbody>{filtered.map(c => {
            const tipo = c.tipo || "seleccion";
            const Icon = icons[tipo] || ListChecks;
            const opciones = tipo === "seleccion" ? c.opciones.join(", ") : null;
            const ubicacion = [c.formulario ? PESTANAS_CAMPO.find(p => p.value === (c.pestana || "laborales"))?.label : null,
              c.formulario ? posicionesCampo(c.pestana || "laborales").find(p => p.value === (c.despues_de || "fin"))?.label : null,
              c.filtros ? "Filtro" : null].filter(Boolean).join(" · ");
            return <tr key={c.id} className={FILA} data-campo-personalizado={c.id}>
              <td className={CELDA_NOMBRE}><span className="inline-flex items-center gap-2"><Icon className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" /><span className="max-w-[240px] truncate" title={c.nombre}>{c.nombre}</span></span></td>
              <td>{TIPOS_CAMPO.find(t => t.value === tipo)?.label}</td>
              <td>{opciones ? <span className="block max-w-[260px] truncate" title={opciones}>{opciones}</span> : <span className={SECUNDARIO}>{tipo === "numero" ? "Enteros y decimales" : "Captura libre"}</span>}</td>
              <td><span className="block max-w-[320px] truncate" title={ubicacion}>{ubicacion || <span className={SECUNDARIO}>—</span>}</span></td>
              <td><span className={etiqueta(c.activo ? "exito" : "neutro")}>{c.activo ? "Activo" : "Inactivo"}</span></td>
              <td className={CELDA_ACCIONES}><AccionesFila acciones={[
                { accion: "editar", etiqueta: `Editar ${c.nombre}`, onClick: () => openForm(c) },
                { accion: "eliminar", etiqueta: `Eliminar ${c.nombre}`, onClick: () => setCampoEliminar(c) },
              ]} /></td>
            </tr>;
          })}</tbody></table></div>}
      </section>

      <EliminarCampoDialog key={campoEliminar?.id || "closed"} campo={campoEliminar} empresa={empresa} onClose={() => setCampoEliminar(null)} onComplete={() => mutate()} />
      <Dialog open={open} onOpenChange={next => { if (!saving) setOpen(next); }}>
        <DialogContent className="max-h-[90dvh] gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-xl">
          <DialogHeader className="border-b border-gray-100 px-6 py-5 text-left"><DialogTitle>{editing ? "Editar campo" : "Nuevo campo personalizado"}</DialogTitle><DialogDescription>Define qué información se captura y dónde estará disponible.</DialogDescription></DialogHeader>
          <form onSubmit={submit} className="flex min-h-0 flex-col overflow-hidden">
            <div className="max-h-[65dvh] space-y-6 overflow-y-auto px-6 py-5">
              <div className="space-y-2"><label htmlFor="campo-nombre" className="text-sm font-medium text-gray-700">Nombre del campo <span className="text-red-500">*</span></label><Input id="campo-nombre" required maxLength={80} autoFocus disabled={saving} placeholder="Escribe el nombre del campo" value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} className="h-10 rounded-lg border-gray-200 shadow-none" /></div>
              <div className="space-y-2"><label htmlFor="campo-tipo" className="text-sm font-medium text-gray-700">Tipo de dato</label><Select value={form.tipo} disabled={saving || !!editing} onValueChange={tipo => setForm({ ...form, tipo, opciones: form.opciones.length ? form.opciones : [""] })}><SelectTrigger id="campo-tipo" className="h-10 rounded-lg border-gray-200 shadow-none"><SelectValue /></SelectTrigger><SelectContent>{TIPOS_CAMPO.map(t => { const Icon = icons[t.value]; return <SelectItem key={t.value} value={t.value}><span className="inline-flex items-center gap-2"><Icon className="h-4 w-4 text-gray-400" />{t.label}</span></SelectItem>; })}</SelectContent></Select><p className="text-xs text-gray-500">{editing ? "El tipo se conserva para proteger los valores guardados." : TIPOS_CAMPO.find(t => t.value === form.tipo)?.description}</p></div>
              {form.tipo === "seleccion" && <fieldset disabled={saving} className="space-y-3"><legend className="mb-2 text-sm font-medium text-gray-700">Opciones disponibles</legend>
                <OpcionesCampoEditor key={`${editorKey}-${form.tipo}`} opciones={form.opciones} disabled={saving} onChange={opciones => setForm(previous => ({ ...previous, opciones }))} />
                {editing && <p className="text-xs text-gray-500">Las asignaciones de opciones retiradas se conservan.</p>}
              </fieldset>}
              <div className="space-y-2"><label htmlFor="campo-pestana" className="text-sm font-medium text-gray-700">Pestaña del formulario</label>
                <Select value={form.pestana} disabled={saving} onValueChange={pestana => { setForm({ ...form, pestana, despues_de: "fin" }); setAntesDe(null); }}>
                  <SelectTrigger id="campo-pestana" className="h-10 rounded-lg border-gray-200 shadow-none"><SelectValue /></SelectTrigger>
                  <SelectContent>{PESTANAS_CAMPO.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label htmlFor="campo-posicion" className="text-sm font-medium text-gray-700">Posición dentro de la pestaña</label>
                <Select value={form.despues_de} disabled={saving} onValueChange={despues_de => { setForm({ ...form, despues_de }); setAntesDe(null); }}>
                  <SelectTrigger id="campo-posicion"><SelectValue /></SelectTrigger>
                  <SelectContent>{posicionesCampo(form.pestana).map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                </Select>
                <p className="text-xs text-gray-500">Se integra junto a los campos existentes. En pestañas con listas, elige el bloque de referencia.</p>
              </div>
              {form.activo && <OrdenCamposEditor campos={ordenCampos} disabled={saving} onChange={setAntesDe} />}
              <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-gray-200 p-4">
                <span><span className="block text-sm font-medium text-gray-700">Permitir filtrar por este campo</span><span className="mt-1 block text-xs text-gray-500">Disponible en los filtros de la tabla de empleados.</span></span>
                <Switch disabled={saving} checked={form.filtros} onCheckedChange={filtros => setForm(previous => ({ ...previous, filtros }))} />
              </label>
              <p className="text-xs text-gray-500">Los campos activos aparecen en la pestaña y posición elegidas del formulario del empleado.</p>
              <p className="rounded-lg bg-blue-50 px-3 py-2.5 text-xs leading-relaxed text-blue-700">La visibilidad en el listado se elige desde <span className="font-semibold">Empleados → Columnas</span>.</p>
              <label className="flex cursor-pointer items-center justify-between gap-4"><span><span className="block text-sm font-medium text-gray-700">Campo activo</span><span className="mt-1 block text-xs text-gray-500">Al desactivarlo se oculta, pero conserva sus datos.</span></span><Switch disabled={saving} checked={form.activo} onCheckedChange={activo => setForm({ ...form, activo })} /></label>
              {formError && <p role="alert" className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">{formError}</p>}
            </div>
            <DialogFooter className="border-t border-gray-100 bg-gray-50/60 px-6 py-4"><Button type="button" variant="outline" disabled={saving} onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" disabled={saving} className="gap-2 bg-brand text-white hover:bg-brand/90">{saving && <Loader2 className="h-4 w-4 animate-spin" />}{saving ? "Guardando..." : editing ? "Guardar cambios" : "Crear campo"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
