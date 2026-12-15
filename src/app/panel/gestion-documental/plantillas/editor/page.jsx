"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { plantillasApi, iaApi } from "@/lib/gestionDocumentalApi";
import {
  Eye,
  EyeOff,
  Tag,
  Loader2,
  Wand2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from "lucide-react";
import {
  BarraAccionesFormulario, CampoFormulario, CLASE_TEXTO_LARGO, EncabezadoFormulario, EtiquetaEstado, Lista, PaginaFormulario, SeccionFormulario,
} from "@/components/formulario";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { useSnackbar } from "notistack";
import { motion, AnimatePresence } from "framer-motion";
import { PanelContrato, VistaPreviaContrato } from "@/components/documentos/EditorContrato";
import { TIPOS_OPCIONES } from "@/lib/contratos/detalleContrato.mjs";
import { limpiarHtmlContrato, resaltarVariables } from "@/lib/contratos/htmlContrato.mjs";

/* ─── Variables disponibles del sistema ─── */
const VARIABLES_SISTEMA = [
  {
    grupo: "Empleado",
    vars: [
      "empleado.nombre", "empleado.codigo", "empleado.puesto",
      "empleado.departamento", "empleado.fecha_ingreso", "empleado.salario",
      "empleado.email", "empleado.telefono", "empleado.rfc", "empleado.curp",
    ],
  },
  {
    grupo: "Empresa",
    vars: [
      "empresa.nombre", "empresa.representante",
    ],
  },
  {
    grupo: "Fecha",
    vars: ["fecha.dia", "fecha.mes", "fecha.anio", "fecha.completa"],
  },
];

const CATEGORIAS = [
  { value: "Laboral",        label: "Laboral" },
  { value: "Administrativo", label: "Administrativo" },
  { value: "Legal",          label: "Legal" },
  { value: "RRHH",           label: "RRHH" },
  { value: "Otro",           label: "Otro" },
  // (27/11/2026) Contratos individuales de trabajo: «Se usa para» elige el tipo; los datos contrato.* se llenan solos.
  { value: "Contrato",       label: "Contrato" },
];

/* ─── Barra de herramientas del editor ─── */
const HERRAMIENTAS = [
  { cmd: "undo",                label: "↩" },
  { cmd: "redo",                label: "↪" },
  { cmd: "separator" },
  { cmd: "h1",                  label: "H1", tag: "h1" },
  { cmd: "h2",                  label: "H2", tag: "h2" },
  { cmd: "h3",                  label: "H3", tag: "h3" },
  { cmd: "separator" },
  { cmd: "bold",                label: "B",  className: "font-bold" },
  { cmd: "italic",              label: "I",  className: "italic" },
  { cmd: "underline",           label: "U",  className: "underline" },
  { cmd: "strikeThrough",       label: "S",  className: "line-through" },
  { cmd: "separator" },
  { cmd: "insertUnorderedList", label: "≡•" },
  { cmd: "insertOrderedList",   label: "≡1" },
  { cmd: "separator" },
  { cmd: "justifyLeft",         label: "⬛◻◻" },
  { cmd: "justifyCenter",       label: "◻⬛◻" },
  { cmd: "justifyRight",        label: "◻◻⬛" },
  { cmd: "justifyFull",         label: "⬛⬛⬛" },
  { cmd: "separator" },
  { cmd: "removeFormat",        label: "Tx" },
  { cmd: "insertHorizontalRule", label: "—" },
];

function EditorToolbar({ editorRef }) {
  const exec = (cmd, tag) => {
    editorRef.current?.focus();
    if (tag) {
      document.execCommand("formatBlock", false, tag);
    } else {
      document.execCommand(cmd, false, null);
    }
  };

  return (
    /* overflow-x-auto permite scroll horizontal en móvil sin romper el layout */
    <div className="overflow-x-auto">
      <div className="flex items-center gap-0.5 p-2 border-b border-gray-100 bg-gray-50/80 min-w-max">
        {HERRAMIENTAS.map((h, i) =>
          h.cmd === "separator" ? (
            <div key={`sep-${i}`} className="w-px h-5 bg-gray-200 mx-1 shrink-0" />
          ) : (
            <button
              key={h.cmd}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); exec(h.cmd, h.tag); }}
              className={`px-2 py-1 text-xs rounded hover:bg-white hover:shadow-sm transition-all text-gray-700 select-none shrink-0 ${h.className || ""}`}
            >
              {h.label}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

/* ─── Chip de variable ─── */
function VariableChip({ variable, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(variable)}
      className="inline-flex h-8 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 font-mono text-[12px] text-[#2563eb] transition-colors hover:bg-blue-100"
      title={`Insertar {{${variable}}}`}
      data-chico
    >
      <Tag className="size-3.5" aria-hidden="true" />
      {variable}
    </button>
  );
}

/* ─── Encabezado plegable de una sección del panel izquierdo (estándar de editar: título 15 px, sin tarjeta) ─── */
function EncabezadoPlegable({ titulo, descripcion, abierto, alAlternar }) {
  return (
    <button type="button" onClick={alAlternar} aria-expanded={abierto}
      className="flex min-h-9 w-full items-center justify-between gap-3 rounded-lg text-left">
      <span className="min-w-0">
        <span className="block text-[15px] font-bold text-slate-900">{titulo}</span>
        <span className="block text-[13px] text-slate-700">{descripcion}</span>
      </span>
      {abierto ? <ChevronUp className="size-4 shrink-0 text-slate-500" aria-hidden="true" /> : <ChevronDown className="size-4 shrink-0 text-slate-500" aria-hidden="true" />}
    </button>
  );
}

/* ─── Panel Variables Disponibles (desplegable) ─── */
function PanelVariables({ onInsert }) {
  const [abierto, setAbierto] = useState(false);

  return (
    <section data-tarjeta-adamia className="flex flex-col gap-3 border-slate-100 [[data-tarjeta-adamia]+&]:border-t [[data-tarjeta-adamia]+&]:pt-6">
      <EncabezadoPlegable titulo="Variables disponibles" descripcion="Clic para insertar en el documento" abierto={abierto} alAlternar={() => setAbierto((v) => !v)} />

      <AnimatePresence>
        {abierto && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-3">
              <p className="m-0 text-[13px] text-slate-700">
                Toca una variable para insertarla automáticamente en el cursor del editor.
              </p>
              {VARIABLES_SISTEMA.map((grupo) => (
                <div key={grupo.grupo}>
                  <p className="m-0 mb-2 text-[13px] font-semibold text-slate-700">
                    {grupo.grupo}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {grupo.vars.map((v) => (
                      <VariableChip key={v} variable={v} onClick={onInsert} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ─── Panel Asistente IA ─── */
function PanelIA({ onApply, categoria, nombre }) {
  const { enqueueSnackbar } = useSnackbar();
  const [abierto, setAbierto] = useState(false);
  const [descripcion, setDescripcion] = useState("");
  const [generando, setGenerando] = useState(false);
  const [resultado, setResultado] = useState(null);

  const ejemplos = [
    "Carta de trabajo que certifique que el empleado labora en la empresa con su puesto y salario",
    "Carta de constancia de empleo para trámites bancarios",
  ];

  const handleGenerar = async () => {
    if (!descripcion.trim()) return;
    setGenerando(true);
    setResultado(null);
    try {
      const data = await iaApi.generarPlantilla({ descripcion, categoria, nombre });
      setResultado(data);
    } catch (err) {
      const msg = err?.response?.data?.error || "Error al conectar con la IA";
      enqueueSnackbar(msg, { variant: "error" });
    } finally {
      setGenerando(false);
    }
  };

  const handleAplicar = () => {
    if (resultado?.html) {
      onApply(resultado.html, resultado.variables || "");
      setResultado(null);
      setDescripcion("");
      enqueueSnackbar("Contenido de IA aplicado al editor", { variant: "success" });
    }
  };

  return (
    <section data-tarjeta-adamia className="flex flex-col gap-3 border-slate-100 [[data-tarjeta-adamia]+&]:border-t [[data-tarjeta-adamia]+&]:pt-6">
      <EncabezadoPlegable titulo="Asistente IA" descripcion="Genera la plantilla automáticamente" abierto={abierto} alAlternar={() => setAbierto((v) => !v)} />

      <AnimatePresence>
        {abierto && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-3">
              {/* Ejemplos rápidos */}
              <div>
                <p className="m-0 mb-2 text-[13px] font-semibold text-slate-700">
                  Ejemplos rápidos
                </p>
                <div className="flex flex-col gap-1.5">
                  {ejemplos.map((ej) => (
                    <button
                      key={ej}
                      type="button"
                      onClick={() => setDescripcion(ej)}
                      className="line-clamp-2 min-h-9 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-[13px] text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      {ej}
                    </button>
                  ))}
                </div>
              </div>

              {/* Campo de descripción */}
              <CampoFormulario id="ia-descripcion" etiqueta="Describe qué documento necesitas" ayuda="Sé específico. La IA usará las variables disponibles automáticamente.">
                {(p) => (
                  <textarea
                    {...p}
                    className={`${p.className} ${CLASE_TEXTO_LARGO} resize-none`}
                    placeholder="Ej: Carta de trabajo formal que certifique el puesto, salario y antigüedad del empleado para trámites externos..."
                    rows={4}
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                  />
                )}
              </CampoFormulario>

              <BotonTexto
                variante="primario"
                Icono={generando ? Loader2 : Sparkles}
                onClick={handleGenerar}
                disabled={generando || !descripcion.trim()}
                className={`w-full ${generando ? "[&_svg]:animate-spin" : ""}`}
              >
                {generando ? "Generando..." : "Generar con IA"}
              </BotonTexto>

              {/* Vista previa del resultado IA */}
              <AnimatePresence>
                {resultado && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col gap-2"
                  >
                    <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3">
                      <p className="m-0 mb-2 text-[13px] font-semibold text-slate-700">
                        Vista previa del resultado
                      </p>
                      <div
                        className="prose prose-xs max-w-none text-[13px] text-slate-700"
                        dangerouslySetInnerHTML={{ __html: limpiarHtmlContrato(resultado.html) }}
                      />
                    </div>
                    <BotonTexto variante="secundario" Icono={Wand2} onClick={handleAplicar} className="w-full">
                      Aplicar al editor
                    </BotonTexto>
                    <p data-chico className="m-0 flex items-start gap-1 text-[12.5px] text-amber-700">
                      <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                      Esto reemplazará el contenido actual del editor
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ─── Página principal ─── */
export default function EditorPlantillaPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { dataUser } = useAuth();
  const { enqueueSnackbar } = useSnackbar();

  const id = searchParams.get("id");
  const esEdicion = Boolean(id);

  const editorRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(esEdicion);
  const [preview, setPreview] = useState(false);

  const [form, setForm] = useState({
    codigo: "",
    nombre: "",
    descripcion: "",
    categoria: searchParams.get("categoria") === "Contrato" ? "Contrato" : "Laboral",
    tipo_contrato: "",
    variables: "",
    contenido_html: "",
  });
  const esContrato = form.categoria === "Contrato";

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  /* ─── Sincronizar estado → DOM cuando se monta el editor ─── */
  // Se dispara cada vez que `preview` cambia de true→false (re-mount del div editable)
  useEffect(() => {
    if (!preview && editorRef.current) {
      editorRef.current.innerHTML = form.contenido_html || "";
    }
    // Solo cuando cambia preview; no incluir form.contenido_html para no sobreescribir el cursor
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview]);

  /* ─── Cargar plantilla al editar ─── */
  useEffect(() => {
    if (!id) return;
    setLoading(true);
    plantillasApi.getById(id)
      .then((data) => {
        const html = data.contenido_html || "";
        setForm({
          codigo:         data.codigo || "",
          nombre:         data.nombre || "",
          descripcion:    data.descripcion || "",
          categoria:      data.categoria || "Laboral",
          tipo_contrato:  data.tipo_contrato || "",
          variables:      data.variables || "",
          contenido_html: html,
        });
      })
      .catch(() => enqueueSnackbar("Error al cargar la plantilla", { variant: "error" }))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  /* Cuando termina de cargar, inyectar HTML en el editor */
  useEffect(() => {
    if (!loading && editorRef.current && form.contenido_html) {
      editorRef.current.innerHTML = form.contenido_html;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  /* ─── Insertar variable en el cursor del editor ─── */
  const insertarVariable = useCallback((variable) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand("insertText", false, `{{${variable}}}`);
    // Sincronizar explícitamente el estado tras el execCommand
    const nuevoHtml = el.innerHTML;
    setForm((prev) => {
      const existentes = prev.variables
        ? prev.variables.split(",").map((v) => v.trim()).filter(Boolean)
        : [];
      const vars = existentes.includes(variable)
        ? prev.variables
        : [...existentes, variable].join(", ");
      return { ...prev, variables: vars, contenido_html: nuevoHtml };
    });
  }, []);

  /* ─── Aplicar HTML generado por IA ─── */
  const aplicarIA = useCallback((html, variables) => {
    if (editorRef.current) {
      editorRef.current.innerHTML = html;
    }
    setForm((prev) => ({
      ...prev,
      contenido_html: html,
      variables: variables || prev.variables,
    }));
  }, []);

  /* ─── Guardar ─── */
  const handleSave = useCallback(async () => {
    // Leer directamente del DOM para capturar el estado más reciente
    const contenido_html = editorRef.current?.innerHTML || form.contenido_html;
    if (!form.codigo.trim() || !form.nombre.trim() || !form.categoria) {
      enqueueSnackbar("Completa los campos requeridos: código, nombre y categoría", { variant: "warning" });
      return;
    }
    if (form.categoria === "Contrato" && !form.tipo_contrato) {
      enqueueSnackbar("Elige para qué tipo de contrato se usa esta plantilla", { variant: "warning" });
      return;
    }
    if (!contenido_html.trim() || contenido_html === "<br>") {
      enqueueSnackbar("El contenido del documento no puede estar vacío", { variant: "warning" });
      return;
    }

    setSaving(true);
    const payload = { ...form, contenido_html };
    const empresa = dataUser?.empresas?.[0] || "all";

    try {
      if (esEdicion) {
        await plantillasApi.actualizar(id, payload);
        enqueueSnackbar("Plantilla actualizada correctamente", { variant: "success" });
      } else {
        await plantillasApi.crear({ empresa }, payload);
        enqueueSnackbar("Plantilla creada correctamente", { variant: "success" });
      }
      router.push("/panel/gestion-documental/plantillas");
    } catch (err) {
      const msg = err?.response?.data?.error || "Error al guardar la plantilla";
      enqueueSnackbar(msg, { variant: "error" });
    } finally {
      setSaving(false);
    }
  }, [form, esEdicion, id, dataUser, enqueueSnackbar, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32" role="status" aria-label="Cargando plantilla">
        <Loader2 className="w-8 h-8 text-[#2563EB] animate-spin" />
      </div>
    );
  }

  const alternarVista = () => {
    if (!preview && editorRef.current) {
      setField("contenido_html", editorRef.current.innerHTML);
    }
    setPreview((v) => !v);
  };
  const rutaPlantillas = esContrato ? "/panel/gestion-documental/plantillas?pestana=contratos" : "/panel/gestion-documental/plantillas";
  const tituloPagina = esEdicion ? "Editar plantilla" : "Plantilla nueva";

  // (01/12/2026) Estándar de editar ADAMIA (docs/estandar-editar.md): PaginaFormulario + EncabezadoFormulario, secciones
  // planas a la izquierda (Información, Se usa para, datos del contrato, Asistente IA, Variables) y la barra de guardar
  // pegada abajo. El editor (barra de herramientas + hoja editable + vista previa) conserva su superficie.
  return (
    <PaginaFormulario data-vista="editor-plantilla"
      encabezado={(
        <EncabezadoFormulario
          volver={{ href: rutaPlantillas, texto: "Plantillas" }}
          migas={esEdicion ? (form.nombre || "Plantilla") : "Nueva"}
          titulo={tituloPagina}
          subtitulo={<>Usa <code className="rounded bg-blue-50 px-1 font-mono text-[#2563EB]">{"{{variable}}"}</code> para insertar datos dinámicos</>}
          acciones={(
            <BotonTexto variante="secundario" Icono={preview ? EyeOff : Eye} onClick={alternarVista} data-accion="vista-previa">
              {preview ? "Editar" : "Vista previa"}
            </BotonTexto>
          )}
        />
      )}
      barra={(
        <BarraAccionesFormulario
          etiqueta="Guardar o cancelar"
          cancelar={{ onClick: () => router.back(), deshabilitado: saving }}
          principal={{ texto: "Guardar", onClick: handleSave, cargando: saving }}
        />
      )}>
      {/* (01/12/2026, homologación, parte 3) «Información» arriba a lo ancho, en la grilla de 3 sin renglones a medias:
          Código | Nombre | Categoría ; Se usa para (contratos) y Descripción a lo ancho. Abajo, los paneles de ayuda a la
          izquierda y el editor (su superficie se conserva) a la derecha. */}
      {/* Información */}
      <SeccionFormulario titulo="Información" columnas={1} className="md:grid-cols-3">
        <CampoFormulario id="codigo" etiqueta="Código" obligatorio ayuda="Sin espacios. Ej: carta_trabajo">
          {(p) => (
            <input
              {...p}
              className={`${p.className} font-mono`}
              placeholder="ej: carta_trabajo"
              value={form.codigo}
              onChange={(e) =>
                setField("codigo", e.target.value.toLowerCase().replace(/\s+/g, "_"))
              }
            />
          )}
        </CampoFormulario>

        <CampoFormulario id="nombre" etiqueta="Nombre" obligatorio>
          {(p) => <input {...p} placeholder="ej: Carta de Trabajo" value={form.nombre} onChange={(e) => setField("nombre", e.target.value)} />}
        </CampoFormulario>

        <CampoFormulario id="categoria" etiqueta="Categoría" obligatorio>
          {(p) => <Lista {...p} opciones={CATEGORIAS} valor={form.categoria} onCambio={(v) => setField("categoria", v)} />}
        </CampoFormulario>

        {esContrato ? (
          <CampoFormulario id="tipo_contrato" etiqueta="Se usa para" className="md:col-span-3" ayuda="Los contratos nuevos de ese tipo usan esta plantilla. Los ya firmados conservan su texto.">
            {(p) => (
              <select {...p} value={form.tipo_contrato} onChange={(e) => setField("tipo_contrato", e.target.value)}>
                <option value="">Elige el tipo de contrato</option>
                {TIPOS_OPCIONES.map((t) => <option key={t.value} value={t.value}>Contratos: {t.label.toLowerCase()}</option>)}
              </select>
            )}
          </CampoFormulario>
        ) : null}

        <CampoFormulario id="descripcion" etiqueta="Descripción" className="md:col-span-3">
          {(p) => (
            <textarea
              {...p}
              className={`${p.className} ${CLASE_TEXTO_LARGO} resize-none`}
              placeholder="Describe para qué se usa esta plantilla..."
              rows={2}
              value={form.descripcion}
              onChange={(e) => setField("descripcion", e.target.value)}
            />
          )}
        </CampoFormulario>
      </SeccionFormulario>

      <div className="grid grid-cols-1 gap-x-10 gap-y-6 border-t border-slate-100 pt-6 lg:grid-cols-3">
        {/* ── Panel izquierdo ── */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex min-w-0 flex-col gap-6 lg:col-span-1"
        >
          {/* Datos del contrato (src/components/documentos/EditorContrato: pieza compartida, se deja como está). */}
          {esContrato ? <PanelContrato onInsert={insertarVariable} /> : null}

          {/* Panel IA */}
          <PanelIA
            onApply={aplicarIA}
            categoria={form.categoria}
            nombre={form.nombre}
          />

          {/* Variables disponibles — panel desplegable */}
          {esContrato ? null : <PanelVariables onInsert={insertarVariable} />}
        </motion.div>

        {/* ── Panel derecho: editor ── */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          className="min-w-0 max-lg:border-t max-lg:border-slate-100 max-lg:pt-6 lg:col-span-2"
        >
          <section className="flex flex-col gap-3" aria-labelledby="titulo-contenido">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="titulo-contenido" className="m-0 text-[15px] font-bold text-slate-900">
                Contenido del documento{" "}
                <span className="text-red-600" aria-hidden="true">*</span>
              </h2>
              {preview && <EtiquetaEstado tono="aviso">Modo vista previa</EtiquetaEstado>}
            </div>

            {/* Superficie del editor (se conserva): barra de herramientas, hoja editable y vista previa. */}
            <div className="flex min-h-[400px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white sm:min-h-[600px]">
              {/* Editor editable — siempre en el DOM, visible/oculto con CSS para no perder contenido */}
              <div className={preview ? "hidden" : "flex flex-col flex-1"}>
                <EditorToolbar editorRef={editorRef} />
                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  className="flex-1 p-4 sm:p-5 text-sm text-gray-800 leading-relaxed focus:outline-none min-h-[320px] sm:min-h-[500px]"
                  style={{ fontFamily: "Georgia, serif" }}
                  onInput={(e) => {
                    // Sincronizar siempre que el usuario escribe
                    setField("contenido_html", e.currentTarget.innerHTML);
                  }}
                />
              </div>

              {/* Contrato: vista previa con los datos de un contrato real de la empresa. */}
              {esContrato ? (
                <VistaPreviaContrato obtenerHtml={() => editorRef.current?.innerHTML || form.contenido_html} empresa={dataUser?.empresas?.[0]} />
              ) : null}

              {/* Vista previa */}
              {preview && (
                <div
                  className="flex-1 p-4 sm:p-8 text-sm text-gray-800 leading-relaxed prose prose-sm max-w-none"
                  style={{ fontFamily: "Georgia, serif" }}
                  dangerouslySetInnerHTML={{
                    __html: esContrato ? resaltarVariables(form.contenido_html) : limpiarHtmlContrato(form.contenido_html).replace(
                      /\{\{([^}]+)\}\}/g,
                      '<span class="bg-blue-100 text-blue-700 px-1 rounded font-mono text-xs border border-blue-200">{{$1}}</span>',
                    ),
                  }}
                />
              )}
            </div>

            <p className="m-0 text-[13px] text-slate-700">
              Las variables{" "}
              <code className="rounded bg-slate-100 px-1 font-mono">
                {"{{empleado.nombre}}"}
              </code>{" "}
              se reemplazan automáticamente al generar el documento.
            </p>
          </section>
        </motion.div>
      </div>
    </PaginaFormulario>
  );
}
