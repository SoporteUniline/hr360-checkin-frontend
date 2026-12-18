"use client";
// Editor de una plantilla de inducción (maqueta 0, aprobada 27/12/2026): 1 · Documentos que pides (catálogo base de
// ADAMIA o propios, obligatorio, antigüedad máxima y vigencia), 2 · Lo que firma (tus formatos de Plantillas de
// documentos) y su ruta de bienvenida (tu contenido), 3 · Tareas y responsables (persona, rol o su jefe directo; plazo
// contado desde el día de ingreso). «Aplica a»: general, un puesto, un área o una sucursal. Se guarda completa con control
// de versión (si alguien más guardó, 409 y se pide recargar). Backend: /checador/induccion/plantillas.
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import axios from "@/lib/axios";
import { useEmpresaNomina } from "@/components/nomina/comun";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ALCANCES, API, OPCIONES_DIA, RUTA_PLANTILLAS, TIPOS_PASO, contenidoSugerido, etiquetaDia } from "@/lib/induccion/induccion.mjs";
import { BarraAccionesFormulario, CampoFormulario, CLASE_TEXTO_LARGO, Dato, EncabezadoFormulario, Nota, PaginaFormulario, SeccionFormulario, claseControl } from "@/components/formulario";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { AvisoError, Campo, botonPrimario, botonSecundario, entrada, errorDe, get, opcionesSwr } from "./comun";
import { ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";

const VACIA = { nombre: "", alcance: "general", alcance_valor: "", contenido: { documentos: [], firmas: [], ruta: [], tareas: [] } };
const uid = () => Math.random().toString(36).slice(2, 8);
const mover = (lista, i, d) => { const n = [...lista]; const j = i + d; if (j < 0 || j >= n.length) return n; [n[i], n[j]] = [n[j], n[i]]; return n; };

function chipDocumento(d) {
  const partes = [d.obligatorio ? "Obligatorio" : "Opcional"];
  if (d.propio) partes.unshift("Propio");
  if (d.antiguedad_meses) partes.push(`máx. ${d.antiguedad_meses} meses`);
  if (d.vence_meses) partes.push(`vence en ${d.vence_meses === 12 ? "1 año" : `${d.vence_meses} meses`}`);
  return partes.join(" · ");
}

function Botonera({ alSubir, alBajar, alQuitar, nombre }) {
  return (
    <span className="flex shrink-0 gap-1">
      <button type="button" aria-label={`Subir ${nombre}`} onClick={alSubir} data-tamano="icon" className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><ChevronUp className="size-4" aria-hidden="true" /></button>
      <button type="button" aria-label={`Bajar ${nombre}`} onClick={alBajar} data-tamano="icon" className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"><ChevronDown className="size-4" aria-hidden="true" /></button>
      <button type="button" aria-label={`Quitar ${nombre}`} onClick={alQuitar} data-tamano="icon" className="grid size-8 place-items-center rounded-lg text-red-600 hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /></button>
    </span>
  );
}

function DialogoDocumento({ abierto, alCerrar, catalogo, usados, alAgregar }) {
  const [modo, setModo] = useState("base");
  const [clave, setClave] = useState("");
  const [propio, setPropio] = useState({ nombre: "", categoria: "Identificación", caras: 1, vence_meses: "", obligatorio: true });
  const [error, setError] = useState("");
  const disponibles = (catalogo?.documentos_base ?? []).filter((d) => !usados.includes(d.clave));
  const agregar = (e) => {
    e.preventDefault();
    if (modo === "base") {
      const d = disponibles.find((x) => x.clave === clave);
      if (!d) { setError("Elige un documento."); return; }
      alAgregar({ ...d, obligatorio: true, propio: false });
    } else {
      if (propio.nombre.trim().length < 2) { setError("Escribe el nombre del documento."); return; }
      alAgregar({ clave: `propio_${uid()}`, nombre: propio.nombre.trim(), categoria: propio.categoria, caras: Number(propio.caras), vence_meses: propio.vence_meses ? Number(propio.vence_meses) : null, antiguedad_meses: null, obligatorio: propio.obligatorio, propio: true, tipo: "archivo" });
    }
    setClave(""); setPropio({ nombre: "", categoria: "Identificación", caras: 1, vence_meses: "", obligatorio: true }); setError(""); alCerrar();
  };
  return (
    <Dialog open={abierto} onOpenChange={(a) => { if (!a) alCerrar(); }}>
      <DialogContent>
        <form onSubmit={agregar} noValidate className="grid gap-4">
          <DialogHeader><DialogTitle>Agregar documento</DialogTitle><DialogDescription>Elige del catálogo de ADAMIA o agrega uno propio de tu empresa.</DialogDescription></DialogHeader>
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className="sr-only">Tipo de documento</legend>
            {[["base", "Del catálogo"], ["propio", "Propio"]].map(([v, t]) => (
              <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm has-[:checked]:border-blue-400 has-[:checked]:bg-blue-50"><input type="radio" name="modo-doc" checked={modo === v} onChange={() => { setModo(v); setError(""); }} className="size-5 accent-[#2563EB]" />{t}</label>
            ))}
          </fieldset>
          {modo === "base" ? (
            <Campo id="doc-base" etiqueta="Documento" error={error}>
              <select id="doc-base" className={entrada} value={clave} onChange={(e) => { setClave(e.target.value); setError(""); }} aria-invalid={Boolean(error)}>
                <option value="">Elegir…</option>
                {disponibles.map((d) => <option key={d.clave} value={d.clave}>{d.nombre}</option>)}
              </select>
            </Campo>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo id="doc-propio" etiqueta="Nombre" error={error} className="sm:col-span-2"><input id="doc-propio" className={entrada} value={propio.nombre} maxLength={150} onChange={(e) => { setPropio({ ...propio, nombre: e.target.value }); setError(""); }} aria-invalid={Boolean(error)} /></Campo>
              <Campo id="doc-cat" etiqueta="Carpeta del expediente"><select id="doc-cat" className={entrada} value={propio.categoria} onChange={(e) => setPropio({ ...propio, categoria: e.target.value })}>{(catalogo?.categorias ?? []).map((c) => <option key={c}>{c}</option>)}</select></Campo>
              <Campo id="doc-caras" etiqueta="Fotos"><select id="doc-caras" className={entrada} value={propio.caras} onChange={(e) => setPropio({ ...propio, caras: e.target.value })}><option value={1}>Una</option><option value={2}>Frente y vuelta</option></select></Campo>
              <Campo id="doc-vence" etiqueta="Vence (meses, opcional)"><input id="doc-vence" type="number" min={1} max={120} inputMode="numeric" className={entrada} value={propio.vence_meses} onChange={(e) => setPropio({ ...propio, vence_meses: e.target.value })} /></Campo>
              <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-[#2563EB]" checked={propio.obligatorio} onChange={(e) => setPropio({ ...propio, obligatorio: e.target.checked })} />Obligatorio</label>
            </div>
          )}
          <DialogFooter className="gap-2"><button type="button" className={botonSecundario} onClick={alCerrar}>Cancelar</button><button type="submit" className={botonPrimario}>Agregar</button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SelectResponsable({ id, valor, catalogo, alCambiar, error }) {
  // (18/12/2026) «rolnuevo:<nombre>»: rol sugerido que la empresa aún no tiene; se crea (sin persona) al guardar.
  const v = !valor ? "" : valor.tipo === "jefe" ? "jefe" : valor.tipo === "rol" ? (valor.id_rol == null && valor.rol ? `rolnuevo:${valor.rol}` : `rol:${valor.id_rol}`) : `persona:${valor.id_empleado}`;
  const existentes = new Set((catalogo?.roles ?? []).map((r) => r.nombre));
  const nuevos = (catalogo?.sugerida?.roles ?? []).filter((n) => !existentes.has(n));
  const cambiar = (e) => {
    const valorSel = e.target.value;
    const i = valorSel.indexOf(":");
    const tipo = i < 0 ? valorSel : valorSel.slice(0, i);
    const n = i < 0 ? "" : valorSel.slice(i + 1);
    alCambiar(!tipo ? null : tipo === "jefe" ? { tipo: "jefe" } : tipo === "rolnuevo" ? { tipo: "rol", rol: n } : tipo === "rol" ? { tipo: "rol", id_rol: Number(n) } : { tipo: "persona", id_empleado: Number(n) });
  };
  return (
    <select id={id} aria-label="Responsable" aria-invalid={Boolean(error)} data-variante="linea" className={claseControl(error, "", "linea")} value={v} onChange={cambiar}>
      <option value="">Elegir…</option>
      <option value="jefe">Su jefe directo</option>
      <optgroup label="Roles">{(catalogo?.roles ?? []).map((r) => <option key={r.id_rol} value={`rol:${r.id_rol}`}>{r.persona ? `${r.persona.split(" ")[0]} (${r.nombre})` : `${r.nombre} (sin persona)`}</option>)}{nuevos.map((n) => <option key={`nuevo-${n}`} value={`rolnuevo:${n}`}>{n} (se crea al guardar)</option>)}</optgroup>
      <optgroup label="Personas">{ordenarEmpleados(catalogo?.personas ?? [], (p) => p.nombre).map((p) => <option key={p.id} value={`persona:${p.id}`}>{p.nombre}</option>)}</optgroup>
    </select>
  );
}

function EditorPaso({ paso, i, error, alCambiar }) {
  const set = (k) => (e) => alCambiar({ ...paso, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  return (
    // (01/12/2026, homologación, parte 3) En la columna angosta, 2 columnas sin renglones a medias: Tipo | Título ;
    // descripción y texto a lo ancho ; Video | PDF ; (encuesta | Obligatorio) u Obligatorio a lo ancho.
    <div className="grid gap-x-5 gap-y-4 border-t border-slate-100 pt-3 sm:grid-cols-2">
      <CampoFormulario id={`paso-${i}-tipo`} etiqueta="Tipo">{(p) => <select {...p} value={paso.tipo} onChange={set("tipo")}>{Object.entries(TIPOS_PASO).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>}</CampoFormulario>
      <CampoFormulario id={`paso-${i}-titulo`} etiqueta="Título" error={error(`ruta.${i}.titulo`)}>{(p) => <input {...p} value={paso.titulo} maxLength={120} onChange={set("titulo")} />}</CampoFormulario>
      <CampoFormulario id={`paso-${i}-desc`} etiqueta="Descripción corta" className="sm:col-span-2">{(p) => <input {...p} value={paso.descripcion ?? ""} maxLength={160} onChange={set("descripcion")} />}</CampoFormulario>
      {["contenido", "curso"].includes(paso.tipo) ? (
        <>
          <CampoFormulario id={`paso-${i}-texto`} etiqueta="Texto" className="sm:col-span-2">{(p) => <textarea {...p} className={`${p.className} ${CLASE_TEXTO_LARGO}`} value={paso.texto ?? ""} maxLength={4000} onChange={set("texto")} />}</CampoFormulario>
          <CampoFormulario id={`paso-${i}-video`} etiqueta="Video (enlace https)" error={error(`ruta.${i}.video_url`)}>{(p) => <input {...p} inputMode="url" value={paso.video_url ?? ""} onChange={set("video_url")} placeholder="https://" />}</CampoFormulario>
          <CampoFormulario id={`paso-${i}-pdf`} etiqueta="PDF (enlace https)" error={error(`ruta.${i}.pdf_url`)}>{(p) => <input {...p} inputMode="url" value={paso.pdf_url ?? ""} onChange={set("pdf_url")} placeholder="https://" />}</CampoFormulario>
        </>
      ) : null}
      {paso.tipo === "encuesta" ? (
        <CampoFormulario id={`paso-${i}-ciclo`} etiqueta="Encuesta de Clima" error={error(`ruta.${i}.ciclo`)} ayuda="La de ciclo de vida que ya tienes en Clima; se abre sola.">
          {(p) => <select {...p} value={paso.ciclo ?? ""} onChange={set("ciclo")}><option value="">Elegir…</option><option value="ingreso30">A los 30 días</option><option value="ingreso90">A los 90 días</option></select>}
        </CampoFormulario>
      ) : null}
      <label className={`flex min-h-9 items-center gap-2 text-[13px] font-semibold text-slate-900 ${paso.tipo === "encuesta" ? "sm:self-start sm:pt-7" : "sm:col-span-2"}`}><input type="checkbox" className="size-4 accent-[#2563EB]" checked={Boolean(paso.obligatorio)} onChange={set("obligatorio")} />Obligatorio</label>
    </div>
  );
}

export default function EditorPlantilla({ id }) {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const empresa = useEmpresaNomina();
  const nueva = id === "nueva";
  const q = empresa.idEmpresa ? `?empresa=${empresa.idEmpresa}` : null;
  const remota = useSWR(!nueva && q ? `${API}/plantillas/${id}${q}` : null, get, opcionesSwr);
  const catalogo = useSWR(q ? `${API}/catalogo${q}` : null, get, opcionesSwr);
  // (18/12/2026) Una nueva abre con lo sugerido de ADAMIA (editable) en cuanto llega el catálogo; sin catálogo, vacía.
  const [f, setF] = useState(null);
  const [version, setVersion] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [dialogoDoc, setDialogoDoc] = useState(false);
  const [abierto, setAbierto] = useState(null); // paso en edición
  useEffect(() => {
    if (!nueva || f) return;
    if (catalogo.data) setF({ ...VACIA, contenido: contenidoSugerido(catalogo.data) });
    else if (catalogo.error) setF(VACIA);
  }, [nueva, f, catalogo.data, catalogo.error]);
  useEffect(() => {
    const p = remota.data?.plantilla;
    if (p && !f) { setF({ nombre: p.nombre, alcance: p.alcance, alcance_valor: p.alcance_valor ?? "", contenido: p.contenido }); setVersion(p.version); }
  }, [remota.data, f]);
  const c = catalogo.data;
  const nombreEmpresa = empresa.empresas.find((e) => e.id === empresa.idEmpresa)?.nombre;
  const error = (k) => errores[k];
  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); setErrores((e) => ({ ...e, [k]: undefined })); };
  const setC = (k, v) => setF((x) => ({ ...x, contenido: { ...x.contenido, [k]: typeof v === "function" ? v(x.contenido[k]) : v } }));
  const valores = useMemo(() => ({ puesto: c?.puestos ?? [], area: c?.areas ?? [], sucursal: c?.sucursales ?? [] }), [c]);

  const guardar = async () => {
    setGuardando(true);
    setErrores({});
    try {
      const cuerpo = { empresa: empresa.idEmpresa, nombre: f.nombre, alcance: f.alcance, alcance_valor: f.alcance === "general" ? null : f.alcance_valor, contenido: f.contenido };
      const r = nueva ? await axios.post(`${API}/plantillas`, cuerpo) : await axios.put(`${API}/plantillas/${id}`, { ...cuerpo, version });
      enqueueSnackbar("Plantilla guardada. Los ingresos nuevos ya la usan; los que están en proceso siguen con la suya.", { variant: "success" });
      if (nueva) router.replace(`${RUTA_PLANTILLAS}/${r.data.plantilla.id}`);
      else { setVersion(r.data.plantilla.version); setF({ ...f, contenido: r.data.plantilla.contenido }); }
    } catch (e) {
      setErrores(e?.response?.data?.campos ?? {});
      enqueueSnackbar(errorDe(e, "No se pudo guardar la plantilla."), { variant: "error" });
    } finally { setGuardando(false); }
  };
  const archivar = async () => {
    try {
      await axios.post(`${API}/plantillas/${id}/archivar`, { empresa: empresa.idEmpresa });
      router.push(RUTA_PLANTILLAS);
    } catch (e) { enqueueSnackbar(errorDe(e), { variant: "error" }); }
  };

  if (remota.error) return <div className="mx-auto max-w-6xl p-1"><AvisoError error={remota.error} porDefecto="No se pudo abrir la plantilla." /></div>;
  if (!f) return <p role="status" className="p-5 text-[13px] text-slate-500">Cargando plantilla…</p>;
  const k = f.contenido;
  const resumenErrores = Object.values(errores).filter(Boolean);
  // (01/12/2026, homologación, parte 3; docs/estandar-editar.md) Sin cajas: cada documento, formato, paso y tarea es un
  // renglón plano separado por una línea fina; campos «en línea» con la etiqueta negra arriba.
  const renglon = "grid gap-3 border-t border-slate-100 pt-3 first:border-t-0 first:pt-0";
  const etiquetaChica = "grid gap-1.5 text-[13px] font-semibold text-slate-900";
  const linea = (err = null, extra = "") => claseControl(err, extra, "linea");
  const errorRenglon = "text-[12.5px] font-medium text-red-600";

  // (01/12/2026) Estándar de editar ADAMIA (docs/estandar-editar.md): PaginaFormulario + EncabezadoFormulario, secciones
  // planas (1 · Documentos, 2 · Lo que firma y su ruta, 3 · Tareas), campos de 36 px y 13 px y la barra de guardar pegada
  // abajo. La ventana «Agregar documento» se queda como estaba.
  return (
    <PaginaFormulario data-pantalla="editor-plantilla"
      encabezado={(
        <EncabezadoFormulario
          volver={{ href: RUTA_PLANTILLAS, texto: "Plantillas de inducción" }}
          migas={nueva ? "Nueva" : (f.nombre || "Plantilla")}
          titulo={`Plantilla de inducción${f.nombre ? `: ${f.nombre}` : ""}`}
          subtitulo={`Configuración de tu empresa${nombreEmpresa ? ` · ${nombreEmpresa}` : ""}. Tú decides qué se pide, qué se firma y quién hace cada cosa. ${nueva ? "Ya viene con lo sugerido de ADAMIA: cambia o quita lo que no aplique." : "ADAMIA trae una sugerida para empezar."}`}
          acciones={!nueva ? <BotonTexto variante="peligro" Icono={Trash2} onClick={archivar} data-accion="archivar">Archivar plantilla</BotonTexto> : null}
        />
      )}
      barra={(
        <BarraAccionesFormulario
          etiqueta="Guardar o cancelar"
          aviso={resumenErrores.length ? <span className="font-medium text-red-600">Hay {resumenErrores.length === 1 ? "1 dato" : `${resumenErrores.length} datos`} por corregir</span> : null}
          cancelar={{ onClick: () => router.push(RUTA_PLANTILLAS), deshabilitado: guardando }}
          principal={{ clave: "guardar", texto: guardando ? "Guardando…" : "Guardar plantilla", onClick: guardar, cargando: guardando, deshabilitado: !empresa.idEmpresa }}
        />
      )}>
      {resumenErrores.length ? <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800"><b>Revisa:</b> {resumenErrores.slice(0, 4).join(" · ")}</div> : null}

      {/* (01/12/2026, homologación, parte 3) Nombre | Aplica a | ¿Cuál? (o «Toda la empresa» como dato). */}
      <SeccionFormulario titulo="Datos de la plantilla" columnas={1} className="md:grid-cols-3">
        <CampoFormulario id="pl-nombre" etiqueta="Nombre" error={error("nombre")}>
          {(p) => <input {...p} value={f.nombre} maxLength={120} onChange={(e) => set("nombre", e.target.value)} />}
        </CampoFormulario>
        <CampoFormulario id="pl-alcance" etiqueta="Aplica a">
          {(p) => <select {...p} value={f.alcance} onChange={(e) => { set("alcance", e.target.value); set("alcance_valor", ""); }}>{ALCANCES.map((a) => <option key={a.valor} value={a.valor}>{a.valor === "general" ? "General" : a.texto}</option>)}</select>}
        </CampoFormulario>
        {f.alcance !== "general" ? (
          <CampoFormulario id="pl-alcance-valor" etiqueta="¿Cuál?" error={error("alcance_valor")}>
            {(p) => (
              <select {...p} value={f.alcance_valor} onChange={(e) => set("alcance_valor", e.target.value)}>
                <option value="">Elegir…</option>{valores[f.alcance].map((x) => <option key={x}>{x}</option>)}
              </select>
            )}
          </CampoFormulario>
        ) : <Dato etiqueta="Alcance">Toda la empresa</Dato>}
      </SeccionFormulario>

      <div className="grid gap-x-10 gap-y-6 border-t border-slate-100 pt-6 lg:grid-cols-3">
        <div className="min-w-0">
          <SeccionFormulario titulo="1 · Documentos que pides" descripcion="Elige del catálogo o agrega los tuyos." columnas={1}>
            <ul className="m-0 grid list-none gap-3 p-0">
              {k.documentos.map((d, i) => (
                <li key={d.clave} className={renglon} data-doc={d.clave}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0"><b className="block text-[13px] text-slate-900">{d.nombre}</b><span className={`text-[13px] ${d.obligatorio ? "text-blue-800" : "text-slate-700"}`}>{chipDocumento(d)}</span></span>
                    <Botonera nombre={d.nombre} alSubir={() => setC("documentos", (l) => mover(l, i, -1))} alBajar={() => setC("documentos", (l) => mover(l, i, 1))} alQuitar={() => setC("documentos", (l) => l.filter((_, j) => j !== i))} />
                  </div>
                  <label className="flex min-h-9 items-center gap-2 text-[13px] font-semibold text-slate-900"><input type="checkbox" className="size-4 accent-[#2563EB]" checked={d.obligatorio} onChange={(e) => setC("documentos", (l) => l.map((x, j) => (j === i ? { ...x, obligatorio: e.target.checked } : x)))} />Obligatorio</label>
                  <div className="grid grid-cols-2 items-end gap-x-4">
                    <label className={etiquetaChica}>Antigüedad máx. (meses)
                      <input type="number" min={1} max={24} inputMode="numeric" placeholder="Sin límite" data-variante="linea" className={linea()} value={d.antiguedad_meses ?? ""} onChange={(e) => setC("documentos", (l) => l.map((x, j) => (j === i ? { ...x, antiguedad_meses: e.target.value ? Number(e.target.value) : null } : x)))} />
                    </label>
                    <label className={etiquetaChica}>Vence en (meses)
                      <input type="number" min={1} max={120} inputMode="numeric" placeholder="No vence" data-variante="linea" className={linea()} value={d.vence_meses ?? ""} onChange={(e) => setC("documentos", (l) => l.map((x, j) => (j === i ? { ...x, vence_meses: e.target.value ? Number(e.target.value) : null } : x)))} />
                    </label>
                  </div>
                  {error(`documentos.${i}.nombre`) || error(`documentos.${i}.vence_meses`) || error(`documentos.${i}.antiguedad_meses`) ? <span className={errorRenglon}>{error(`documentos.${i}.nombre`) || error(`documentos.${i}.vence_meses`) || error(`documentos.${i}.antiguedad_meses`)}</span> : null}
                </li>
              ))}
            </ul>
            <div><BotonTexto variante="secundario" Icono={Plus} onClick={() => setDialogoDoc(true)} className="border-dashed">Agregar documento</BotonTexto></div>
          </SeccionFormulario>
        </div>

        <div className="min-w-0 border-slate-100 max-lg:border-t max-lg:pt-6">
          <SeccionFormulario titulo="2 · Lo que firma y su ruta" descripcion="Tus propios formatos, de Plantillas de documentos." columnas={1}>
            <ul className="m-0 grid list-none gap-3 p-0">
              {k.firmas.map((fi, i) => (
                <li key={fi.id_plantilla_doc} className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 first:border-t-0 first:pt-0" data-firma={fi.id_plantilla_doc}>
                  <span className="min-w-0 text-[13px] text-slate-900">{fi.nombre} <span className="block text-[13px] text-slate-700">tu formato «{c?.formatos?.find((x) => x.id === fi.id_plantilla_doc)?.nombre ?? fi.nombre}» · {fi.obligatorio !== false ? "obligatorio" : "opcional"}</span>{error(`firmas.${i}`) ? <span className={`block ${errorRenglon}`}>{error(`firmas.${i}`)}</span> : null}</span>
                  <Botonera nombre={fi.nombre} alSubir={() => setC("firmas", (l) => mover(l, i, -1))} alBajar={() => setC("firmas", (l) => mover(l, i, 1))} alQuitar={() => setC("firmas", (l) => l.filter((_, j) => j !== i))} />
                </li>
              ))}
            </ul>
            <CampoFormulario id="agregar-formato" etiqueta="Agregar formato a firmar">
              {(p) => (
                <select {...p} value="" onChange={(e) => { const fo = c?.formatos?.find((x) => x.id === Number(e.target.value)); if (fo) setC("firmas", (l) => [...l, { id_plantilla_doc: fo.id, nombre: fo.nombre, obligatorio: true }]); }}>
                  <option value="">{c?.formatos?.length ? "Elegir de tus Plantillas de documentos…" : "Aún no tienes formatos en Gestión documental"}</option>
                  {(c?.formatos ?? []).filter((fo) => !k.firmas.some((x) => x.id_plantilla_doc === fo.id)).map((fo) => <option key={fo.id} value={fo.id}>{fo.nombre}</option>)}
                </select>
              )}
            </CampoFormulario>

            <h3 className="m-0 mt-2 text-[13px] font-bold text-slate-900">Ruta de bienvenida (tu contenido)</h3>
            <ul className="m-0 grid list-none gap-3 p-0">
              {k.ruta.map((p, i) => (
                <li key={p.id} className={renglon} data-paso={p.id}>
                  <div className="flex items-start justify-between gap-2">
                    <button type="button" onClick={() => setAbierto(abierto === p.id ? null : p.id)} aria-expanded={abierto === p.id} className="min-h-9 min-w-0 flex-1 text-left text-[13px] text-slate-900">
                      <b>{p.titulo || "Paso sin título"}</b> <span className="block text-[13px] text-slate-700">{TIPOS_PASO[p.tipo]}{p.obligatorio ? " · obligatorio" : ""}{p.video_url ? " · video" : ""}{p.pdf_url ? " · PDF" : ""}</span>
                    </button>
                    <Botonera nombre={p.titulo || "paso"} alSubir={() => setC("ruta", (l) => mover(l, i, -1))} alBajar={() => setC("ruta", (l) => mover(l, i, 1))} alQuitar={() => setC("ruta", (l) => l.filter((_, j) => j !== i))} />
                  </div>
                  {abierto === p.id || Object.keys(errores).some((e) => e.startsWith(`ruta.${i}.`)) ? <EditorPaso paso={p} i={i} error={error} alCambiar={(n) => setC("ruta", (l) => l.map((x, j) => (j === i ? n : x)))} /> : null}
                </li>
              ))}
            </ul>
            <div><BotonTexto variante="secundario" Icono={Plus} onClick={() => { const n = { id: `paso_${uid()}`, tipo: "contenido", titulo: "", descripcion: "", texto: "", obligatorio: false }; setC("ruta", (l) => [...l, n]); setAbierto(n.id); }} className="border-dashed">Agregar paso</BotonTexto></div>
          </SeccionFormulario>
        </div>

        <div className="min-w-0 border-slate-100 max-lg:border-t max-lg:pt-6">
          <SeccionFormulario titulo="3 · Tareas y responsables" descripcion="Quién hace qué y cuándo, contado desde el día de ingreso." columnas={1}>
            <ul className="m-0 grid list-none gap-3 p-0">
              {k.tareas.map((t, i) => (
                <li key={t.id} className={renglon} data-tarea={t.id}>
                  <div className="flex items-start gap-1">
                    <input aria-label="Tarea" data-variante="linea" className={linea(error(`tareas.${i}.titulo`), "min-w-0 flex-1")} value={t.titulo} maxLength={200} onChange={(e) => setC("tareas", (l) => l.map((x, j) => (j === i ? { ...x, titulo: e.target.value } : x)))} aria-invalid={Boolean(error(`tareas.${i}.titulo`))} />
                    <Botonera nombre={t.titulo || "tarea"} alSubir={() => setC("tareas", (l) => mover(l, i, -1))} alBajar={() => setC("tareas", (l) => mover(l, i, 1))} alQuitar={() => setC("tareas", (l) => l.filter((_, j) => j !== i))} />
                  </div>
                  <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-x-4">
                    <SelectResponsable id={`t-${t.id}-resp`} valor={t.responsable} catalogo={c} error={error(`tareas.${i}.responsable`)} alCambiar={(r) => setC("tareas", (l) => l.map((x, j) => (j === i ? { ...x, responsable: r } : x)))} />
                    <select aria-label="Cuándo" data-variante="linea" className={linea()} value={t.dia ?? 1} onChange={(e) => setC("tareas", (l) => l.map((x, j) => (j === i ? { ...x, dia: Number(e.target.value) } : x)))}>
                      {[...new Set([...OPCIONES_DIA.map((o) => o.valor), t.dia ?? 1])].sort((a, b) => a - b).map((d) => <option key={d} value={d}>{etiquetaDia(d)}</option>)}
                    </select>
                  </div>
                  <label className="flex min-h-9 items-center gap-2 text-[13px] font-semibold text-slate-900"><input type="checkbox" className="size-4 accent-[#2563EB]" checked={t.liga === "activos"} onChange={(e) => setC("tareas", (l) => l.map((x, j) => (j === i ? { ...x, liga: e.target.checked ? "activos" : null } : x)))} />Ligar a Activos y uniformes (entrega)</label>
                  {error(`tareas.${i}.titulo`) || error(`tareas.${i}.responsable`) || error(`tareas.${i}.dia`) ? <span className={errorRenglon}>{error(`tareas.${i}.titulo`) || error(`tareas.${i}.responsable`) || error(`tareas.${i}.dia`)}</span> : null}
                </li>
              ))}
            </ul>
            <p className="m-0 text-[13px] text-slate-700">Responsable: una persona, un rol (RH, Sistemas) o «su jefe directo», que se resuelve con cada ingreso.{c && !c.tareas_activo ? " Activa el módulo Tareas para que cada una llegue como tarea al responsable." : ""}</p>
            <div><BotonTexto variante="secundario" Icono={Plus} onClick={() => setC("tareas", (l) => [...l, { id: `t_${uid()}`, titulo: "", descripcion: "", responsable: { tipo: "jefe" }, dia: 1, liga: null }])} className="border-dashed">Agregar tarea</BotonTexto></div>
          </SeccionFormulario>
        </div>
      </div>

      <Nota>Puedes tener una plantilla general y otras por puesto, área o sucursal. Cambiar la plantilla no afecta a quien ya está en proceso.</Nota>
      <DialogoDocumento abierto={dialogoDoc} alCerrar={() => setDialogoDoc(false)} catalogo={c} usados={k.documentos.map((d) => d.clave)} alAgregar={(d) => setC("documentos", (l) => [...l, d])} />
    </PaginaFormulario>
  );
}
