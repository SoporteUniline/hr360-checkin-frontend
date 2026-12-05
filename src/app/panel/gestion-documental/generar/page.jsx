"use client";

import { Suspense, useState, useMemo, useRef, useCallback, useEffect } from "react";
import useSWR from "swr";
import { useAuth } from "@/context/AuthContext";
import { fetcherWithToken } from "@/lib/fetcher";
import { plantillasApi, docGeneradosApi } from "@/lib/gestionDocumentalApi";
import axios from "@/lib/axios";
import {
  Download,
  Loader2,
  FileText,
  User,
  CheckCircle2,
  RefreshCw,
  Printer,
  Search,
} from "lucide-react";
import {
  BarraAccionesFormulario, CampoFormulario, CLASE_CONTROL, CLASE_TEXTO_LARGO, EncabezadoFormulario, EtiquetaEstado, PaginaFormulario, PestanasPasos, SeccionFormulario,
} from "@/components/formulario";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { useRouter, useSearchParams } from "next/navigation";
import { useSnackbar } from "notistack";
import { motion, AnimatePresence } from "framer-motion";
import { htmlToPdf } from "@/lib/htmlToPdf";
import { contratosApi } from "@/lib/contratosApi";
import { nombreArchivoPdf } from "@/lib/nombreArchivo.mjs";
import { Combobox } from "@/components/Combobox";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import CatalogoAdamia from "@/components/documentos/CatalogoAdamia";
import FormularioFormatoRRHH from "@/components/documentos/FormularioFormatoRRHH";
import { obtenerFormatoRRHH, detectarFormatoBase, completarDatosFormato, validarDatosFormato, renderFormatoRRHH, prepararBaseFormato } from "@/lib/documentos/formatosRRHH";
import { empresasDocumentales, escapeDocumentText, guardarCopiaPlantilla } from "@/lib/plantillasAdamia";
import { ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";
import { limpiarHtmlContrato } from "@/lib/contratos/htmlContrato.mjs";

/* ─── Constantes ─── */
const PASOS = ["Plantilla", "Empleado", "Vista previa", "Listo"];

const CATEGORIA_COLORES = {
  Laboral:        "bg-blue-100 text-blue-700",
  Administrativo: "bg-amber-100 text-amber-700",
  Legal:          "bg-red-100 text-red-700",
  RRHH:           "bg-purple-100 text-purple-700",
  Otro:           "bg-gray-100 text-gray-700",
};

/* ─── Utilidades ─── */

/**
 * Convierte una fecha ISO "YYYY-MM-DD" (o con hora "YYYY-MM-DDT...")
 * al formato de día/mes/año "DD/MM/YYYY" para documentos.
 */
function formatearFecha(iso) {
  if (!iso) return "";
  const [yyyy, mm, dd] = String(iso).split("T")[0].split("-");
  if (!yyyy || !mm || !dd) return String(iso);
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Construye el mapa de variables usando los nombres de columna reales
 * de las tablas `empleados`, `nomina` y `empresas`.
 *
 * empleado → fila de `obtenerPorId` (incluye spread de nomina: sueldo, etc.)
 * empresa  → fila de `GET /api/empresas/:id` (nombre_empresa, nombre_duenio, direccion…)
 */
function buildVariables(empleado, empresa, hoy) {
  const meses = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  const d = hoy || new Date();

  // (27/11/2026, docs/contratos.md del backend) Salario: el VIGENTE de la persona, de la misma fuente que nómina,
  // finiquitos y aguinaldos (contrato vigente; sin contrato, la ficha). Lo da GET /contratos/salario/:id
  // («$10,500.00 mensual»); antes se tomaba `nomina.sueldo` aunque el contrato dijera otro.
  const salarioFmt = empleado.salario_vigente ?? "";

  return {
    "empleado.nombre":        [empleado.nombre, empleado.apellido_paterno, empleado.apellido_materno].filter(Boolean).join(" "),
    "empleado.codigo":        empleado.codigo_empleado || String(empleado.id_empleado || ""),
    "empleado.puesto":        empleado.puesto || empleado.nombre_puesto || "",
    "empleado.departamento":  empleado.departamento || "",
    "empleado.fecha_ingreso": formatearFecha(empleado.fecha_ingreso),
    "empleado.salario":       salarioFmt,
    // La columna se llama `correo` en la BD, no `email`
    "empleado.email":         empleado.correo || empleado.email || "",
    "empleado.telefono":      empleado.telefono || "",
    "empleado.direccion":     empleado.direccion || "",
    "empleado.rfc":           empleado.rfc || "",
    "empleado.curp":          empleado.curp || "",
    // Campos de empresa — mapeados a columnas reales de la tabla `empresas`
    "empresa.nombre":         empresa?.nombre_empresa || empresa?.nombre || "",
    // `ciudad` no existe como columna; se toma de `nombre_duenio` ciudad si hay, o vacío
    "empresa.ciudad":         empresa?.ciudad || "",
    // El representante legal se guarda como `nombre_duenio` en la BD
    "empresa.representante":  empresa?.representante_legal || empresa?.nombre_duenio || "",
    "empresa.rfc":            empresa?.rfc || "",
    // El domicilio se llama `direccion` en la tabla empresas
    "empresa.domicilio":      empresa?.domicilio || empresa?.direccion || "",
    "fecha.dia":              String(d.getDate()).padStart(2, "0"),
    "fecha.mes":              meses[d.getMonth()],
    "fecha.anio":             String(d.getFullYear()),
    "fecha.completa":         `${d.getDate()} de ${meses[d.getMonth()]} de ${d.getFullYear()}`,
  };
}

/**
 * Elimina bloques de contenido que quedaron vacíos después de sustituir
 * las variables. Cubre dos casos:
 *  1. Etiquetas <p>/<li>/<td>/<th> cuyo texto visible es solo espacios.
 *  2. Etiquetas <p>/<li> que solo contienen un label "RFC:" sin valor.
 */
function limpiarCamposVacios(html) {
  let cleaned = String(html || "");

  // 1) Bloques completamente vacíos o con solo tags vacíos internos
  cleaned = cleaned.replace(
    /<(p|li|td|th)\b[^>]*>((?:\s|<br\s*\/?>|<[^>]+>\s*<\/[^>]+>)*)<\/\1>/gi,
    (match, _tag, inner) => {
      const text = inner.replace(/<[^>]+>/g, "").trim();
      return text === "" ? "" : match;
    },
  );

  // 2) Bloques con solo un label tipo "RFC: " / "<strong>CURP:</strong> " sin valor real
  cleaned = cleaned.replace(
    /<(p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi,
    (match, _tag, inner) => {
      const text = inner.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
      // Si el texto es solo "Palabra:" o "Palabra Palabra:" sin ningún otro contenido
      if (/^[A-ZÁÉÍÓÚÑa-záéíóúñ\s]{1,30}:\s*$/.test(text)) return "";
      return match;
    },
  );

  // 3) Limpiar <br> duplicados que pudieran quedar
  cleaned = cleaned.replace(/(<br\s*\/?>\s*){2,}/gi, "<br/>");

  return cleaned;
}

/** Reemplaza {{variable}} en HTML usando el mapa de variables y limpia campos vacíos */
function resolveTemplate(html, vars) {
  const source = String(html || "");
  if (!source.trim() || !vars) return source;
  const resolved = source.replace(/\{\{([^}]+)\}\}/g, (_, key) => {
    const v = vars[key.trim()];
    // Si el valor existe y no es vacío, usarlo; de lo contrario, cadena vacía (no placeholder)
    return v !== undefined && v !== null && v !== "" ? escapeDocumentText(v) : "";
  });
  return limpiarCamposVacios(resolved);
}

/* ─── Página ─── */
// (01/12/2026) Estándar de editar ADAMIA (docs/estandar-editar.md): PaginaFormulario + EncabezadoFormulario, los pasos
// como PestanasPasos (solo se puede volver a un paso anterior), secciones planas a 13 px y la barra pegada abajo con
// Anterior y Siguiente / Generar. Las hojas del documento (vista previa y resultado) conservan su superficie.
export default function GenerarDocumentoPage() {
  return <Suspense fallback={<p className="p-5 text-[13px] text-slate-500">Cargando generador...</p>}><GeneradorPorEmpresa /></Suspense>;
}

function GeneradorPorEmpresa() {
  const { dataUser } = useAuth();
  const params = useSearchParams();
  const empresas = empresasDocumentales(dataUser);
  const [elegida, setElegida] = useState("");
  const solicitada = elegida || params.get("empresa");
  const empresa = solicitada || empresas[0]?.id;
  if (!dataUser) return <p className="p-5 text-[13px] text-slate-500">Cargando sesión...</p>;
  if (!empresas.some((e) => e.id === empresa)) return <p role="alert" className="p-5 text-[13px] text-red-700">La empresa solicitada no está disponible en tu sesión.</p>;
  const selectorEmpresa = empresas.length > 1 ? (
    <label htmlFor="empresa-generador" className="flex items-center gap-2 text-[13px] text-slate-500">
      Empresa del documento
      <select id="empresa-generador" className={`${CLASE_CONTROL} w-auto max-w-[16rem]`} value={empresa} onChange={(e) => setElegida(e.target.value)}>{empresas.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select>
    </label>
  ) : null;
  return <GenerarDocumentoContent key={`${empresa}-${params.get("formato") || ""}`} empresa={empresa} selectorEmpresa={selectorEmpresa} formatoInicial={params.get("formato") || ""} plantillaInicial={!elegida ? params.get("plantilla") || "" : ""} codigoInicial={!elegida ? params.get("codigo") || "" : ""} />;
}

function GenerarDocumentoContent({ empresa, selectorEmpresa = null, plantillaInicial, codigoInicial, formatoInicial }) {
  const { enqueueSnackbar } = useSnackbar();
  const router = useRouter();
  const previewRef = useRef(null);

  const { options: unidadOptions, byId: unidadById } = useUnidadesNegocio();

  const [paso, setPaso] = useState(formatoInicial ? 1 : 0);
  const formatoCatalogo = obtenerFormatoRRHH(formatoInicial);
  const [datosFormato, setDatosFormato] = useState({});
  const [sinAlta, setSinAlta] = useState(false);
  const [nombreCandidato, setNombreCandidato] = useState("");
  const [errorFormato, setErrorFormato] = useState("");
  const [unidadCalculo, setUnidadCalculo] = useState("");
  const [generating, setGenerating] = useState(false);
  const [docGuardado, setDocGuardado] = useState(null);

  /* Selecciones */
  const [plantillaId, setPlantillaId] = useState(plantillaInicial);
  const [plantillaCompleta, setPlantillaCompleta] = useState(null);
  const [cargandoPlantilla, setCargandoPlantilla] = useState(false);
  const [empleadoId, setEmpleadoId] = useState("");
  const [empleadoCompleto, setEmpleadoCompleto] = useState(null);
  const [empresaData, setEmpresaData] = useState(null);
  const [searchEmp, setSearchEmp] = useState("");
  const [busquedaEmpleados, setBusquedaEmpleados] = useState("");
  const [paginaEmpleados, setPaginaEmpleados] = useState(1);
  const [notas, setNotas] = useState("");
  const [codigoFiltro, setCodigoFiltro] = useState(codigoInicial);
  const [erroresDatos, setErroresDatos] = useState({});
  const errorDatos = Object.values(erroresDatos).filter(Boolean).join(" ");
  const generandoRef = useRef(false);

  /* SWR — plantillas activas (lista sin contenido_html para no sobrecargar) */
  const { data: plantillasData, error: errorPlantillas } = useSWR(
    formatoInicial ? null : `/checador/gestion-documental/plantillas?${new URLSearchParams({ empresa, activo: "1", ...(codigoFiltro ? { search: codigoFiltro } : {}) })}`,
    fetcherWithToken,
    { revalidateOnFocus: false },
  );
  const plantillas = plantillasData?.data || [];
  const plantillaResumen = plantillas.find((p) => String(p.id_plantilla) === String(plantillaId));
  const idPlantillaDisponible = plantillaResumen?.id_plantilla;

  /* Cargar plantilla completa (con contenido_html) al seleccionar */
  useEffect(() => {
    let vigente = true;
    setPlantillaCompleta(null);
    setErroresDatos((prev) => ({ ...prev, plantilla: "" }));
    if (!idPlantillaDisponible) {
      setCargandoPlantilla(false);
      return;
    }
    setCargandoPlantilla(true);
    plantillasApi.getById(idPlantillaDisponible)
      .then((data) => {
        if (!vigente) return;
        if (data.id_empresa != null && String(data.id_empresa) !== empresa) throw new Error("La plantilla pertenece a otra empresa.");
        setPlantillaCompleta(data);
      })
      .catch(() => { if (vigente) setErroresDatos((prev) => ({ ...prev, plantilla: "No se pudo cargar la plantilla. Vuelve a seleccionarla o recarga la página." })); })
      .finally(() => { if (vigente) setCargandoPlantilla(false); });
    return () => { vigente = false; };
  }, [idPlantillaDisponible, empresa]);

  const formato = formatoCatalogo || detectarFormatoBase(plantillaCompleta);
  const plantillaSeleccionada = formato || plantillaCompleta || plantillaResumen;
  const baseAlterada = !formato && Boolean(plantillaCompleta?.contenido_html?.includes("<!-- ADAMIA:rh:"));
  const esCandidato = Boolean(formato?.candidato && sinAlta);

  /* Cargar empleado completo (con nómina: sueldo, etc.) al seleccionar */
  useEffect(() => {
    let vigente = true;
    setEmpleadoCompleto(null);
    setErroresDatos((prev) => ({ ...prev, empleado: "" }));
    if (!empleadoId) return;
    axios.get(`/checador/empleados/${empleadoId}`)
      .then(async (res) => {
        if (!vigente) return;
        if (res.data.id_empresa != null && String(res.data.id_empresa) !== empresa) throw new Error("El empleado pertenece a otra empresa.");
        const salario = await contratosApi.salario(empleadoId).catch(() => null);
        if (!vigente) return;
        if (!salario) setErroresDatos((prev) => ({ ...prev, empleado: "No se pudo leer el sueldo vigente de la persona: el dato «salario» quedará vacío. Recarga la página." }));
        setEmpleadoCompleto({ ...res.data, salario_vigente: salario?.texto_documento ?? "" });
      })
      .catch(() => { if (vigente) setErroresDatos((prev) => ({ ...prev, empleado: "No se pudieron cargar los datos del empleado. Vuelve a seleccionarlo o recarga la página." })); });
    return () => { vigente = false; };
  }, [empleadoId, empresa]);

  /* La empresa del documento es la misma que la de la plantilla y el empleado. */
  useEffect(() => {
    let vigente = true;
    axios.get(`/empresas/${empresa}`)
      .then((res) => { if (vigente) setEmpresaData(res.data); })
      .catch(() => { if (vigente) setErroresDatos((prev) => ({ ...prev, empresa: "No se pudieron cargar los datos de la empresa. Recarga la página antes de generar el documento." })); });
    return () => { vigente = false; };
  }, [empresa]);

  // Búsqueda y paginación de servidor: incluye empleados fuera de las primeras filas.
  useEffect(() => {
    const timer = setTimeout(() => { setBusquedaEmpleados(searchEmp.trim()); setPaginaEmpleados(1); }, 250);
    return () => clearTimeout(timer);
  }, [searchEmp]);
  const { data: empData, error: errorEmpleados, isLoading: cargandoEmpleados } = useSWR(
    `/checador/empleados?${new URLSearchParams({ empresa, limit: "50", page: String(paginaEmpleados), ...(busquedaEmpleados ? { nombre: busquedaEmpleados } : {}) })}`,
    fetcherWithToken,
    { revalidateOnFocus: false },
  );
  // A→Z dentro de la página que llega del servidor (nombre + apellidos, como se muestra).
  const empleados = useMemo(() => ordenarEmpleados(Array.isArray(empData?.data) ? empData.data : Array.isArray(empData) ? empData : []), [empData]);
  // empleadoSel: datos del listado (para mostrar nombre/puesto en la UI)
  const empleadoSel = empleados.find((e) => String(e.id_empleado) === String(empleadoId));
  // empleadoFinal: datos completos con nómina para resolver variables
  const empleadoFinal = useMemo(() => esCandidato ? { nombre: nombreCandidato.trim() } : empleadoCompleto || empleadoSel, [esCandidato, nombreCandidato, empleadoCompleto, empleadoSel]);
  const variables = useMemo(() => empleadoFinal ? buildVariables(empleadoFinal, empresaData) : {}, [empleadoFinal, empresaData]);
  const datosCompletos = useMemo(() => formato ? completarDatosFormato(formato, datosFormato, variables) : {}, [formato, datosFormato, variables]);
  const contextoListo = Boolean((formato || plantillaCompleta) && !baseAlterada && (esCandidato ? nombreCandidato.trim() : empleadoCompleto) && empresaData);
  const cambiarEmpleado = (id) => { setEmpleadoId(id); setDatosFormato({}); setErrorFormato(""); setNotas(""); };

  /* ─── Vista previa del documento ─── */
  const htmlPreview = useMemo(() => {
    if (!plantillaSeleccionada || !empleadoFinal) return "";
    if (formato) return renderFormatoRRHH(formato, datosCompletos, variables);
    const contenido = plantillaSeleccionada.contenido_html || "";
    if (!contenido.trim()) return "<p style='color:#9ca3af;'>Esta plantilla no tiene contenido.</p>";
    // Usar exclusivamente los datos cargados de la empresa seleccionada.
    const empresaFinal = empresaData;
    const vars = buildVariables(empleadoFinal, empresaFinal);
    return resolveTemplate(contenido, vars);
  }, [plantillaSeleccionada, empleadoFinal, empresaData, formato, datosCompletos, variables]);

  /* ─── Guardar documento ─── */
  const handleGenerar = useCallback(async () => {
    if (generandoRef.current || !contextoListo) return;
    const invalid = formato ? validarDatosFormato(formato, datosCompletos) : "";
    if (invalid || !variables["empresa.nombre"] || !variables["empleado.nombre"]) {
      setErrorFormato(invalid || "Revisa el nombre de la empresa y de la persona destinataria.");
      return;
    }
    generandoRef.current = true;
    setGenerating(true);
    setErrorFormato("");
    try {
      const contenido_html = formato ? renderFormatoRRHH(formato, datosCompletos, variables) : resolveTemplate(plantillaSeleccionada.contenido_html || "", variables);
      const nombre_documento = `${plantillaSeleccionada.nombre} — ${variables["empleado.nombre"]}`;
      if (esCandidato) {
        setDocGuardado({ nombre_documento, contenido_html, soloPDF: true });
      } else {
        // La plantilla compartida no contiene beneficiarios, series ni datos del documento individual.
        const idBase = formato ? (await guardarCopiaPlantilla(plantillasApi, empresa, prepararBaseFormato(formato))).id_plantilla : plantillaId;
        const result = await docGeneradosApi.crear(
          { empresa },
          { id_plantilla: idBase, id_empleado: empleadoId, nombre_documento, contenido_html, variables_usadas: variables, notas },
        );
        setDocGuardado({ ...result, nombre_documento, contenido_html });
      }
      setPaso(3);
      enqueueSnackbar(esCandidato ? "Documento preparado para descargar" : "Documento generado correctamente", { variant: "success" });
    } catch (err) {
      const msg = err?.response?.data?.error || err.message || "Error al generar el documento";
      setErrorFormato(msg);
      enqueueSnackbar(msg, { variant: "error" });
    } finally {
      setGenerating(false);
      generandoRef.current = false;
    }
  }, [contextoListo, formato, datosCompletos, variables, plantillaSeleccionada, esCandidato, plantillaId, empleadoId, empresa, notas, enqueueSnackbar]);

  /* ─── Descargar PDF ─── */
  const handleDescargarPDF = useCallback(async () => {
    if (!htmlPreview) return;
    const titulo = docGuardado?.nombre_documento || plantillaSeleccionada?.nombre || "documento";
    // Archivo sin el nombre de la persona: plantilla, folio y número de empleado.
    const nombreArchivo = nombreArchivoPdf({
      documento: plantillaSeleccionada?.nombre || "Documento",
      folio: docGuardado?.folio || docGuardado?.id_documento || docGuardado?.id,
      empleado: docGuardado?.soloPDF ? null : empleadoId,
    });
    try {
      await htmlToPdf(docGuardado?.contenido_html || htmlPreview, titulo, { nombreArchivo });
      enqueueSnackbar("PDF descargado correctamente", { variant: "success" });
    } catch (err) {
      console.error("PDF error:", err);
      enqueueSnackbar("Error al generar el PDF", { variant: "error" });
    }
  }, [htmlPreview, docGuardado, plantillaSeleccionada, empleadoId, enqueueSnackbar]);

  const handleImprimir = () => window.print();

  if (formatoInicial && !formatoCatalogo) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-[13px] text-red-800">El formato solicitado no existe. Vuelve al catálogo de Plantillas ADAMIA.</p>;

  // Pasos: solo se regresa a uno anterior (como el botón «Anterior»); con un formato del catálogo no hay paso 0.
  const primerPaso = formatoInicial ? 1 : 0;
  const pasos = PASOS.map((texto, i) => ({ clave: String(i), texto }));
  const irAPaso = (clave) => {
    const destino = Number(clave);
    if (paso === 3 || generating || destino >= paso || destino < primerPaso) return;
    setPaso(destino);
  };
  const seleccionTile = (activo) => `rounded-xl border text-left transition-colors ${activo ? "border-[#2563eb] bg-blue-50/60" : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50"}`;

  const barra = paso === 0 ? (
    <BarraAccionesFormulario etiqueta="Pasos del documento"
      principal={{ clave: "siguiente", texto: "Siguiente", flecha: true, onClick: () => setPaso(1), deshabilitado: !plantillaCompleta || cargandoPlantilla || baseAlterada }} />
  ) : paso === 1 ? (
    <BarraAccionesFormulario etiqueta="Pasos del documento"
      atras={{ texto: "Anterior", onClick: () => formatoInicial ? router.push("/panel/gestion-documental/plantillas") : setPaso(0) }}
      principal={{ clave: "vista-previa", texto: cargandoPlantilla ? "Cargando plantilla…" : "Vista previa", flecha: !cargandoPlantilla, cargando: cargandoPlantilla, deshabilitado: !contextoListo, onClick: () => setPaso(2) }} />
  ) : paso === 2 ? (
    <BarraAccionesFormulario etiqueta="Pasos del documento"
      atras={{ texto: "Anterior", onClick: () => setPaso(1), deshabilitado: generating }}
      principal={{ clave: "generar", texto: esCandidato ? "Preparar documento" : "Generar documento", onClick: handleGenerar, cargando: generating, deshabilitado: !contextoListo }} />
  ) : null;

  return (
    <PaginaFormulario data-vista="generar-documento"
      encabezado={(
        <>
          <EncabezadoFormulario
            volver={{ href: "/panel/gestion-documental/plantillas", texto: "Plantillas" }}
            migas={formato ? "Generar documento" : "Nuevo"}
            titulo={formato?.nombre || "Generar documento"}
            subtitulo="Completa los pasos para generar y descargar el documento"
            acciones={selectorEmpresa}
          />
          <div className="pt-4">
            <PestanasPasos pasos={pasos} actual={String(paso)} visitados={pasos.slice(0, paso).map((x) => x.clave)} todosListos={paso === 3} alElegir={irAPaso} idPanel="contenido-generar" />
          </div>
        </>
      )}
      barra={barra}>
      <div id="contenido-generar" role="tabpanel" className="flex flex-col gap-6">
      {(errorDatos || errorPlantillas) && <AvisoFicha tono="error">{errorDatos || "No se pudieron cargar las plantillas de la empresa."}</AvisoFicha>}

      {baseAlterada && <AvisoFicha>Esta base ADAMIA fue modificada. Revisa su contenido en Mis plantillas y restaura la base antes de usar el formulario guiado. Para crear un formato propio, utiliza una nueva plantilla sin el marcador de base ADAMIA.</AvisoFicha>}
      {formato && paso < 3 && <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] text-slate-700"><p className="m-0">{formato.aviso || "Revisa el contenido y las condiciones específicas antes de generar y solicitar las firmas."}</p><p className="m-0">La firma digital del sistema corresponde al empleado. {formato.firmas === "empresa" ? "Este documento requiere la firma del responsable de la empresa; la firma del empleado no la sustituye." : "Completa también la firma del representante de la empresa"}{formato.firmaExtra ? " y de quien recibe el puesto." : formato.firmas !== "empresa" ? "." : ""}</p></div>}
      <AnimatePresence mode="wait">
        {/* ─── PASO 0: Seleccionar plantilla ─── */}
        {paso === 0 && (
          <motion.div key="paso0" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="flex flex-col gap-6">
            {/* Catálogo ADAMIA (src/components/documentos/CatalogoAdamia: pieza compartida, se deja como está). */}
            <div><CatalogoAdamia compact empresa={empresa} /></div>
            <SeccionFormulario titulo="Selecciona una plantilla" descripcion="Elige la plantilla que deseas usar para generar el documento" columnas={1}
              accion={codigoFiltro ? <BotonTexto variante="secundario" onClick={() => { setCodigoFiltro(""); setPlantillaId(""); }}>Ver todas mis plantillas</BotonTexto> : null}>
              {plantillas.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-10 text-center">
                  <FileText className="size-8 text-[#2563EB]" aria-hidden="true" />
                  <div>
                    <p className="m-0 text-[13px] font-semibold text-slate-800">No hay plantillas disponibles</p>
                    <p className="m-0 text-[13px] text-slate-500">Crea al menos una plantilla primero</p>
                  </div>
                  <BotonTexto variante="secundario" onClick={() => router.push("/panel/gestion-documental/plantillas")}>Ir a Plantillas</BotonTexto>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                  {plantillas.map((p) => {
                    const activa = plantillaId === String(p.id_plantilla);
                    return (
                      <button
                        key={p.id_plantilla}
                        type="button"
                        aria-pressed={activa}
                        onClick={() => { setPlantillaId(String(p.id_plantilla)); setDatosFormato({}); setErrorFormato(""); setSinAlta(false); }}
                        className={`${seleccionTile(activa)} p-3`}
                      >
                        <div className="mb-2 flex items-center gap-2">
                          <FileText className={`size-4 ${activa ? "text-[#2563eb]" : "text-slate-500"}`} aria-hidden="true" />
                          <span data-chico className={`rounded-full px-2 py-0.5 text-[12px] font-medium ${CATEGORIA_COLORES[p.categoria] || "bg-gray-100 text-gray-600"}`}>
                            {p.categoria}
                          </span>
                        </div>
                        <p className="m-0 text-[13px] font-semibold text-slate-900">{p.nombre}</p>
                        <p data-chico className="m-0 mt-0.5 font-mono text-[12px] text-slate-500">{p.codigo}</p>
                        {p.descripcion && (
                          <p className="m-0 mt-1.5 line-clamp-2 text-[13px] text-slate-500">{p.descripcion}</p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </SeccionFormulario>
          </motion.div>
        )}

        {/* ─── PASO 1: Seleccionar empleado ─── */}
        {paso === 1 && (
          <motion.div key="paso1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="flex flex-col gap-6">
            <SeccionFormulario titulo="Selecciona un empleado" descripcion="Las variables del documento se llenarán con los datos de este empleado" columnas={1}>
              {/* (01/12/2026, homologación, parte 3; docs/estandar-editar.md) Campos en línea en la grilla de 3 sin
                  renglones a medias: «Candidato sin alta» | Nombre del candidato (2) ; Unidad de negocio | Buscar (2). */}
              {formato?.candidato && <div className="grid gap-x-5 gap-y-4 md:grid-cols-3">
                <label className={`flex min-h-9 items-center gap-2 text-[13px] font-semibold text-slate-900 md:self-end ${esCandidato ? "" : "md:col-span-3"}`}><input type="checkbox" className="size-4 accent-[#2563eb]" checked={sinAlta} onChange={(e) => { setSinAlta(e.target.checked); cambiarEmpleado(""); setNombreCandidato(""); }} /> Candidato sin alta en ADAMIA</label>
                {esCandidato && <CampoFormulario id="nombre-candidato" etiqueta="Nombre completo del candidato" className="md:col-span-2" ayuda="Podrás descargar el PDF. Para guardarlo en un expediente y solicitar firma digital, primero registra a la persona como empleado.">{(c) => <input {...c} value={nombreCandidato} maxLength={200} onChange={(e) => setNombreCandidato(e.target.value)} />}</CampoFormulario>}
              </div>}
              {!esCandidato && <>
              <div className="grid gap-x-5 gap-y-4 md:grid-cols-3">
              {!formato && (
                /* Unidad de negocio (Combobox compartido) */
                <div className="flex min-w-0 flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-slate-900">Unidad de negocio</span>
                  <Combobox
                    options={unidadOptions.filter((item) => String(item.id_empresa) === empresa)}
                    value={unidadCalculo}
                    onChange={(val) => {
                      setUnidadCalculo(val);
                    }}
                    placeholder="Selecciona la unidad de negocio..."
                  />
                  {unidadCalculo && unidadById[unidadCalculo] && (
                    <p data-chico className="m-0 text-[12.5px] text-slate-700">
                      Empresa: <span className="font-medium text-slate-900">{unidadById[unidadCalculo].empresa_nombre}</span>
                    </p>
                  )}
                </div>
              )}
              {/* Buscar */}
              <CampoFormulario id="buscar-empleado-documento" etiqueta="Buscar empleado" className={formato ? "md:col-span-3" : "md:col-span-2"}>
                {(c) => (
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-0.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
                    <input
                      {...c}
                      type="search"
                      className={`${c.className} pl-7`}
                      placeholder="Buscar empleado por nombre..."
                      aria-label="Buscar empleado por nombre"
                      value={searchEmp}
                      onChange={(e) => setSearchEmp(e.target.value)}
                    />
                  </div>
                )}
              </CampoFormulario>
              </div>

              <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {empleados.map((emp) => {
                  const activo = empleadoId === String(emp.id_empleado);
                  return (
                    <button
                      key={emp.id_empleado}
                      type="button"
                      aria-pressed={activo}
                      onClick={() => cambiarEmpleado(String(emp.id_empleado))}
                      className={`${seleccionTile(activo)} flex items-center gap-3 px-3 py-2`}
                    >
                      <div className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${activo ? "bg-[#2563EB] text-white" : "bg-slate-100 text-slate-600"}`} aria-hidden="true">
                        {emp.nombre?.[0]}{emp.apellido_paterno?.[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="m-0 truncate text-[13px] font-semibold text-slate-900">
                          {emp.nombre} {emp.apellido_paterno} {emp.apellido_materno || ""}
                        </p>
                        <p data-chico className="m-0 text-[12.5px] text-slate-500">{emp.puesto || emp.departamento || "—"}</p>
                      </div>
                    </button>
                  );
                })}
                {empleados.length === 0 && (
                  <div className="col-span-full py-8 text-center text-[13px] text-slate-500">
                    {cargandoEmpleados ? "Buscando empleados…" : errorEmpleados ? "No se pudieron cargar los empleados. Intenta de nuevo." : "No se encontraron empleados"}
                  </div>
                )}
              </div>

              {empleadoCompleto && <p className="m-0 text-[13px] font-semibold text-[#2563eb]">Seleccionado: {variables["empleado.nombre"]}</p>}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-slate-500"><span>Página {paginaEmpleados}</span><div className="flex gap-2"><BotonTexto variante="secundario" disabled={paginaEmpleados <= 1 || cargandoEmpleados} onClick={() => setPaginaEmpleados((p) => p - 1)}>Página anterior</BotonTexto><BotonTexto variante="secundario" disabled={empleados.length < 50 || cargandoEmpleados} onClick={() => setPaginaEmpleados((p) => p + 1)}>Página siguiente</BotonTexto></div></div>
              </>}
            </SeccionFormulario>
            {/* Notas */}
            <SeccionFormulario titulo="Notas" columnas={1}>
              <CampoFormulario id="notas-documento" etiqueta="Notas adicionales (opcional)">
                {(c) => (
                  <textarea
                    {...c}
                    className={`${c.className} ${CLASE_TEXTO_LARGO} resize-none`}
                    rows={2}
                    placeholder="Observaciones internas sobre este documento..."
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                  />
                )}
              </CampoFormulario>
            </SeccionFormulario>
          </motion.div>
        )}

        {/* ─── PASO 2: Vista previa ─── */}
        {paso === 2 && (
          <motion.div key="paso2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="flex flex-col gap-4">
            {/* Info selección */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-slate-700">
              <span className="flex items-center gap-2">
                <FileText className="size-4 text-slate-500" aria-hidden="true" />
                <span className="font-semibold text-slate-900">{plantillaSeleccionada?.nombre}</span>
              </span>
              <span className="flex items-center gap-2">
                <User className="size-4 text-slate-500" aria-hidden="true" />
                <span>{variables["empleado.nombre"]}</span>
              </span>
            </div>

            <div className={formato ? "grid items-start gap-x-10 gap-y-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]" : ""}>
            {/* Datos del formato (src/components/documentos/FormularioFormatoRRHH: pieza compartida, se deja como está). */}
            {formato && <FormularioFormatoRRHH formato={formato} datos={datosCompletos} disabled={generating} onChange={(key, value) => { setDatosFormato((prev) => ({ ...prev, [key]: value })); setErrorFormato(""); }} />}
            {/* Documento (hoja de vista previa, se conserva) */}
            <section aria-labelledby="titulo-vista-previa" className="flex min-w-0 flex-col gap-3 xl:sticky xl:top-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="titulo-vista-previa" className="m-0 text-[15px] font-bold text-slate-900">Vista previa del documento</h2>
                <EtiquetaEstado tono="aviso">Previsualización</EtiquetaEstado>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              {cargandoPlantilla ? (
                <div className="flex min-h-[200px] items-center justify-center gap-3 text-slate-500">
                  <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                  <span className="text-[13px]">Cargando contenido de la plantilla…</span>
                </div>
              ) : (
                <div
                  className="p-4 sm:p-8 text-sm text-gray-800 leading-relaxed min-h-[300px] max-h-[720px] overflow-auto prose prose-sm max-w-none"
                  style={{ fontFamily: "Georgia, serif" }}
                  dangerouslySetInnerHTML={{ __html: limpiarHtmlContrato(htmlPreview) }}
                />
              )}
              </div>
            </section>

            </div>
            {errorFormato && <AvisoFicha tono="error">{errorFormato}</AvisoFicha>}
          </motion.div>
        )}

        {/* ─── PASO 3: Listo ─── */}
        {paso === 3 && docGuardado && (
          <motion.div
            key="paso3"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-5 py-6"
          >
            <CheckCircle2 className="size-10 text-green-600" aria-hidden="true" />
            <div className="text-center">
              <h2 className="m-0 text-[15px] font-bold text-slate-900">{docGuardado.soloPDF ? "Documento preparado" : "¡Documento generado!"}</h2>
              <p className="m-0 mt-1 text-[13px] text-slate-500">{docGuardado.nombre_documento}</p>
              {docGuardado.folio && <span data-chico className="mt-2 inline-flex rounded-full border border-slate-300 px-2 py-0.5 font-mono text-[12px] text-slate-700">{docGuardado.folio}</span>}
              {docGuardado.soloPDF && <p className="m-0 mt-2 max-w-xl text-[13px] text-amber-800">Descarga el PDF antes de salir. Esta propuesta no se ha guardado en un expediente porque el candidato aún no es empleado registrado.</p>}
            </div>

            {/* Documento para descargar (hoja, se conserva) */}
            <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div
                ref={previewRef}
                className="p-4 sm:p-10 text-sm text-gray-800 leading-relaxed prose prose-sm max-w-none max-h-96 overflow-auto"
                style={{ fontFamily: "Georgia, serif" }}
                dangerouslySetInnerHTML={{ __html: limpiarHtmlContrato(docGuardado.contenido_html) }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <BotonTexto variante="primario" Icono={Download} onClick={handleDescargarPDF}>Descargar PDF</BotonTexto>
              <BotonTexto variante="secundario" Icono={Printer} onClick={handleImprimir}>Imprimir</BotonTexto>
              {!docGuardado.soloPDF && <BotonTexto variante="secundario" Icono={false} onClick={() => router.push(`/panel/gestion-documental/documentos?empresa=${encodeURIComponent(empresa)}`)}>Ver todos los documentos</BotonTexto>}
              <BotonTexto
                variante="secundario"
                Icono={RefreshCw}
                onClick={() => {
                  setPaso(formatoInicial ? 1 : 0);
                  setDatosFormato({});
                  setErrorFormato("");
                  setSinAlta(false);
                  setNombreCandidato("");
                  setPlantillaId("");
                  setEmpleadoId("");
                  setNotas("");
                  setDocGuardado(null);
                  setUnidadCalculo("");
                  setCodigoFiltro("");
                  setErroresDatos({});
                }}
              >
                Generar otro
              </BotonTexto>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </PaginaFormulario>
  );
}
