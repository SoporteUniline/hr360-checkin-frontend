"use client";

/**
 * Tab "Documentos" — Expediente Digital del Empleado.
 * Soporta dos usos:
 *  1. Panel de empleados: <PanelEmpleadoDocumentos datosEmpleado={...} />
 *  2. Módulo empleados:   <PanelEmpleadoDocumentos idEmpleado={X} idEmpresa={Y} />
 * Relación:
 *  - API:     src/lib/expedienteApi.js
 *  - Backend: /api/checador/expediente/*
 */

import { useState, useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  UploadCloud,
  FileText,
  ImageIcon,
  File,
  Loader2,
  Search,
  AlertCircle,
  CheckCircle2,
  X,
  Shield,
  Settings2,
  Plus,
  RefreshCw,
  History,
  TriangleAlert,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import dayjs from "dayjs";
import Link from "next/link";
import { categoriasApi, documentosApi } from "@/lib/expedienteApi";
import { mensajeError, textoGuarda } from "@/lib/expediente/presentacion.mjs";
import { docGeneradosApi } from "@/lib/gestionDocumentalApi";
import { MENSAJE_ARCHIVO_PESADO } from "@/lib/errorSubida.mjs";
import { TEXTO_PREPARANDO, usePrepararFoto } from "@/lib/imagenes/usePrepararFoto";
import { AccionesFila, BotonAccion, BotonTexto } from "@/components/tabla/estandar/Acciones";
import { AvisoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import {
  BOTON_LIMPIAR,
  BUSCADOR,
  BUSCADOR_CAMPO,
  BUSCADOR_ICONO,
  CELDA_ACCIONES,
  CELDA_NOMBRE,
  DESPLAZA_TABLA,
  ETIQUETA,
  FILA,
  FILA_ENCABEZADO,
  FILA_FILTROS,
  SECUNDARIO,
  SELECT_FILTRO,
  SIN_DATOS,
  TARJETA_TABLA,
  TH,
  TH_ACCIONES,
  TH_NOMBRE,
  VACIO,
  etiqueta,
} from "@/components/tabla/estandar/estilos";

// ─── Constantes ───────────────────────────────────────────────────────────────
const TIPOS_ACEPTADOS = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  // (27/11/2026) HEIC/HEIF se aceptan para convertirlos a WebP al elegirlos (si el navegador no los abre, aviso claro).
  "image/heic": [".heic"],
  "image/heif": [".heif"],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
};

// Límite del lado cliente (debe coincidir con Multer en el backend)
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

const ESTATUS_OPTS = [
  { value: "TODOS", label: "Todos los estatus" },
  { value: "VIGENTE", label: "Vigente" },
  { value: "NO_VENCE", label: "Sin vencimiento" },
  { value: "POR_VENCER", label: "Por vencer (30 días)" },
  { value: "VENCIDO", label: "Vencido" },
];

const ESTATUS_BADGE = {
  VIGENTE: {
    label: "Vigente",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  NO_VENCE: {
    label: "Sin venc.",
    cls: "bg-slate-50 text-slate-600 border-slate-200",
  },
  POR_VENCER: {
    label: "Por vencer",
    cls: "bg-amber-50 text-amber-700 border-amber-100",
  },
  VENCIDO: { label: "Vencido", cls: "bg-red-50 text-red-700 border-red-100" },
};

const FIRMA_BADGE = {
  PENDIENTE: {
    label: "Pendiente de firma",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
  },
  FIRMADO: {
    label: "Firmado",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

// Tono de la etiqueta de estatus (estándar: etiqueta() de tabla/estandar/estilos.js).
const TONO_ESTATUS = {
  VIGENTE: "exito",
  NO_VENCE: "neutro",
  POR_VENCER: "aviso",
  VENCIDO: "error",
};
const TONO_FIRMA = { PENDIENTE: "aviso", FIRMADO: "exito" };

function EstadoFirma({ doc }) {
  if (doc.origen !== "GENERADO") return null;

  const estado = FIRMA_BADGE[doc.estatus_firma];
  if (!estado) return null;

  return (
    <span className={etiqueta(TONO_FIRMA[doc.estatus_firma])} data-estado={doc.estatus_firma}>
      {estado.label}
    </span>
  );
}

// Categoría con su color propio (lo elige la empresa en «Categorías»), en la misma píldora de 12 px del estándar.
function EtiquetaCategoria({ doc }) {
  if (!doc.categoria_nombre) return <span className={VACIO}>—</span>;
  return (
    <span
      className={ETIQUETA}
      style={{ backgroundColor: `${doc.categoria_color}20`, color: doc.categoria_color }}
    >
      {doc.categoria_nombre}
    </span>
  );
}

// Ícono del tipo de archivo, sin caja (16 px).
function IconoMime({ mimetype }) {
  const m = typeof mimetype === "string" ? mimetype : "";
  const Icono = m.includes("pdf") ? FileText : m.startsWith("image/") ? ImageIcon : File;
  return <Icono className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />;
}

// ─── Componente principal ─────────────────────────────────────────────────────
export default function PanelEmpleadoDocumentos({
  renderCampos = () => null,
  datosEmpleado,
  idEmpleado: idProp,
  idEmpresa: idEmpresaProp,
}) {
  const idEmpleado = idProp ?? datosEmpleado?.informacion_general?.id_empleado;
  const idEmpresa =
    idEmpresaProp ?? datosEmpleado?.informacion_general?.id_empresa;

  const [categorias, setCategorias] = useState([]);
  const [documentos, setDocumentos] = useState([]);
  const [stats, setStats] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [tabFiltro, setTabFiltro] = useState("todos");
  const [busqueda, setBusqueda] = useState("");
  const [estatusFiltro, setEstatusFiltro] = useState("TODOS");
  const [modalSubir, setModalSubir] = useState(false);
  const [modalCats, setModalCats] = useState(false);
  const [modalBitacora, setModalBitacora] = useState(null);
  const [bitacoraData, setBitacoraData] = useState([]);
  const [docAEliminar, setDocAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [notif, setNotif] = useState(null);
  const [errorCarga, setErrorCarga] = useState(null);
  const [documentoPreview, setDocumentoPreview] = useState(null);

  // ── Notificación flotante ──
  const mostrarNotif = useCallback((tipo, mensaje) => {
    setNotif({ tipo, mensaje });
    setTimeout(() => setNotif(null), 4500);
  }, []);

  // ── Cargar datos ──
  const cargarTodo = useCallback(async () => {
    if (!idEmpleado || !idEmpresa) return;
    setCargando(true);
    setErrorCarga(null);
    try {
      const catData = await categoriasApi
        .listarActivas(idEmpresa)
        .catch(async () => {
          await categoriasApi.inicializar(idEmpresa).catch(() => {});
          return categoriasApi.listarActivas(idEmpresa);
        });
      setCategorias(catData.categorias || []);

      const [docData, statsData] = await Promise.all([
        documentosApi.listar(idEmpleado, idEmpresa),
        documentosApi.stats(idEmpleado, idEmpresa),
      ]);
      setDocumentos(docData.documentos || []);
      setStats(statsData);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 500 || !status) {
        setErrorCarga(
          "Las tablas del expediente digital no existen aún. Ejecuta la migración 004 en la base de datos.",
        );
      } else {
        setErrorCarga(
          err?.response?.data?.error || err?.message || "Error desconocido",
        );
      }
    } finally {
      setCargando(false);
    }
  }, [idEmpleado, idEmpresa]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  // ── Filtrado ──
  const documentosFiltrados = documentos.filter((d) => {
    if (tabFiltro === "alertas") {
      if (d.estatus !== "VENCIDO" && d.estatus !== "POR_VENCER") return false;
    } else if (tabFiltro !== "todos") {
      if (String(d.categoria_id) !== tabFiltro) return false;
    }
    if (
      estatusFiltro &&
      estatusFiltro !== "TODOS" &&
      d.estatus !== estatusFiltro
    )
      return false;
    if (
      busqueda &&
      !d.nombre_documento.toLowerCase().includes(busqueda.toLowerCase())
    )
      return false;
    return true;
  });

  const alertasCount = documentos.filter(
    (d) => d.estatus === "VENCIDO" || d.estatus === "POR_VENCER",
  ).length;

  // ── Eliminar = depurar (28/11/2026, INC-EXPEDIENTE-001) ──
  // Dentro del plazo legal de guarda no se borra (el backend responde 409): solo se archiva. Fuera del plazo, borrar es
  // la confirmación explícita de este aviso y queda en la bitácora.
  const enPlazo = Boolean(docAEliminar?.guarda?.en_plazo);
  const handleEliminar = async () => {
    if (!docAEliminar) return;
    setEliminando(true);
    try {
      if (enPlazo) {
        await documentosApi.archivar(docAEliminar.id);
        mostrarNotif("success", "Documento archivado. Se conserva por ley.");
      } else {
        await documentosApi.eliminar(docAEliminar.id, { confirmar: true });
        mostrarNotif("success", "Documento depurado. Quedó en la bitácora.");
      }
      setDocAEliminar(null);
      await cargarTodo();
    } catch (err) {
      mostrarNotif("error", mensajeError(err, "No se pudo completar la acción."));
    } finally {
      setEliminando(false);
    }
  };

  // ── Ver documento (registra VISUALIZADO en bitácora) ──
  const verDocumento = async (doc) => {
    if (doc.origen === "GENERADO" && !doc.archivo_url) {
      try {
        if (!doc.doc_generado_id) {
          mostrarNotif("error", "Documento sin referencia");
          return;
        }

        const generado = await docGeneradosApi.getById(doc.doc_generado_id);

        if (!generado?.contenido_html) {
          mostrarNotif("error", "No hay contenido disponible");
          return;
        }

        setDocumentoPreview({
          nombre: generado.nombre_documento || doc.nombre_documento,
          html: generado.contenido_html,
        });

        await documentosApi.obtener(doc.id).catch(() => {});
      } catch {
        mostrarNotif("error", "No fue posible abrir el documento");
      }
      return;
    }

    try {
      const resultado = await documentosApi.obtenerUrlTemporal(doc.id);
      const url = resultado?.url;

      if (!url) {
        mostrarNotif("error", "No hay archivo disponible");
        return;
      }

      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      mostrarNotif("error", "No fue posible abrir el documento");
    }
  };

  // ── Bitácora ──
  const verBitacora = async (doc) => {
    setModalBitacora(doc);
    setBitacoraData(null);
    try {
      const data = await documentosApi.bitacora(doc.id);
      setBitacoraData(data.bitacora || []);
    } catch (err) {
      console.error("Error bitácora:", err?.response?.data || err.message);
      setBitacoraData(false);
    }
  };

  if (!idEmpleado || !idEmpresa) return null;

  const filtrosActivos = busqueda !== "" || estatusFiltro !== "TODOS" || tabFiltro !== "todos";
  const limpiarFiltros = () => {
    setBusqueda("");
    setEstatusFiltro("TODOS");
    setTabFiltro("todos");
  };
  // Acciones de cada documento (las mismas de antes: ver, bitácora y eliminar/archivar si no es generado).
  const accionesDoc = (doc) => [
    { accion: "ver", etiqueta: "Ver documento", onClick: () => verDocumento(doc) },
    { accion: "historial", etiqueta: "Bitácora", onClick: () => verBitacora(doc) },
    { accion: "eliminar", onClick: () => setDocAEliminar(doc), oculto: doc.origen === "GENERADO" },
  ];

  return (
    <div className="space-y-5" data-documentos-empleado>
      {renderCampos("inicio", true)}
      {/* ── Notificación flotante ── */}
      {notif && (
        <div
          className={cn(
            "fixed bottom-6 right-4 left-4 sm:left-auto sm:w-auto z-[60] flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg text-[13px] font-medium animate-in slide-in-from-bottom-4",
            notif.tipo === "success"
              ? "bg-green-600 text-white"
              : "bg-red-600 text-white",
          )}
        >
          {notif.tipo === "success" ? (
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          )}
          <span className="flex-1">{notif.mensaje}</span>
          <button
            type="button"
            onClick={() => setNotif(null)}
            className="flex-shrink-0"
            aria-label="Cerrar aviso"
          >
            <X className="w-4 h-4 opacity-70 hover:opacity-100" />
          </button>
        </div>
      )}

      {/* ── Error de carga ── */}
      {errorCarga && (
        <AvisoFicha tono="error" accion={{ texto: "Reintentar", onClick: cargarTodo }}>
          <b className="font-semibold">Error al cargar el expediente.</b> {errorCarga}
        </AvisoFicha>
      )}

      {/* ── Encabezado de la sección: título, Categorías y Cargar; cifras en franja ── */}
      <SeccionFicha
        primera
        titulo="Expediente digital"
        subtitulo="Documentos del empleado"
        data-seccion="expediente-digital"
        acciones={(
          <>
            <BotonTexto accion="categorias" etiqueta="Categorías" Icono={Settings2} onClick={() => setModalCats(true)} data-accion="categorias" />
            <BotonTexto accion="subir" etiqueta="Cargar" Icono={Plus} variante="primario" onClick={() => setModalSubir(true)} data-accion="cargar" />
          </>
        )}
      >
        <div className="space-y-3">
          {stats && (
            <FranjaDatos
              data-kpis-documentos
              datos={[
                { etiqueta: "Cargados", valor: stats.total, destacado: true },
                { etiqueta: "Vigentes", valor: stats.vigentes, destacado: true },
                { etiqueta: "Por vencer", valor: stats.por_vencer, destacado: true },
                { etiqueta: "Vencidos", valor: stats.vencidos, destacado: true },
                { etiqueta: "Obligatorios", valor: stats.obligatorios, destacado: true },
                stats.obligatorios > 0 ? { etiqueta: "Completitud", valor: `${stats.completitud_pct}%`, destacado: true, dato: "completitud" } : null,
              ]}
            />
          )}
          {/* (28/11/2026) Expediente por etapas: Ingreso, Durante la relación y Salida, lista de ley y exportar. */}
          <Link
            href={`/panel/expediente/${idEmpleado}?empresa=${idEmpresa}`}
            data-ir-expediente
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563eb] hover:underline"
          >
            Ver expediente por etapas: lista de ley, ingreso y salida, y exportar en ZIP
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </SeccionFicha>

      {renderCampos("encabezado", true)}

      {/* ── Avisos de vencimiento ── */}
      {stats?.vencidos > 0 && (
        <AvisoFicha tono="error" accion={{ texto: "Ver alertas", onClick: () => setTabFiltro("alertas") }}>
          {stats.vencidos} documento{stats.vencidos !== 1 ? "s" : ""} vencido
          {stats.vencidos !== 1 ? "s" : ""} — requiere acción inmediata.
        </AvisoFicha>
      )}
      {stats?.por_vencer > 0 && (
        <AvisoFicha accion={{ texto: "Ver alertas", onClick: () => setTabFiltro("alertas") }}>
          {stats.por_vencer} documento{stats.por_vencer !== 1 ? "s" : ""} por
          vencer en los próximos 30 días.
        </AvisoFicha>
      )}

      {/* ── Filtros: buscador, categoría (antes chips), estatus, limpiar y recargar ── */}
      <div className={FILA_FILTROS} data-filtros-documentos>
        <div className={BUSCADOR}>
          <Search className={BUSCADOR_ICONO} />
          <Input
            placeholder="Buscar documento..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className={`${BUSCADOR_CAMPO} h-9 text-[13px]`}
          />
        </div>
        <Select value={tabFiltro} onValueChange={setTabFiltro}>
          <SelectTrigger className={SELECT_FILTRO} aria-label="Categoría" data-filtro="categoria">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todas las categorías ({documentos.length})</SelectItem>
            {alertasCount > 0 && (
              <SelectItem value="alertas">
                <TriangleAlert className="w-3.5 h-3.5 text-red-600" /> Alertas ({alertasCount})
              </SelectItem>
            )}
            {categorias.map((cat) => {
              const count = documentos.filter(
                (d) => String(d.categoria_id) === String(cat.id),
              ).length;
              return (
                <SelectItem key={cat.id} value={String(cat.id)}>
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} aria-hidden="true" />
                  {cat.nombre} ({count})
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        <Select value={estatusFiltro} onValueChange={setEstatusFiltro}>
          <SelectTrigger className={SELECT_FILTRO} aria-label="Estatus" data-filtro="estatus">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ESTATUS_OPTS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {filtrosActivos && (
          <Button type="button" variant="ghost" onClick={limpiarFiltros} className={`${BOTON_LIMPIAR} h-9 text-[13px]`}>
            Limpiar
          </Button>
        )}
        <div className="flex-1" />
        <BotonAccion
          accion="recargar"
          etiqueta="Recargar"
          Icono={RefreshCw}
          onClick={cargarTodo}
          className={cargando ? "[&_svg]:animate-spin" : ""}
        />
      </div>

      {renderCampos("filtros", true)}

      {/* ── Lista de documentos: tabla estándar (celular: renglones compactos) ── */}
      <div className={TARJETA_TABLA} data-tabla-documentos>
        {cargando ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-5 h-5 animate-spin text-[#2563eb]" />
          </div>
        ) : documentosFiltrados.length === 0 ? (
          <div className={SIN_DATOS}>
            <p className="font-semibold text-slate-500">No hay documentos</p>
            <p className="mt-1 text-[13px]">
              {filtrosActivos
                ? "Prueba con otros filtros"
                : 'Sube el primer documento con el botón "Cargar"'}
            </p>
          </div>
        ) : (
          <>
            {/* ── Vista MÓVIL: un renglón por documento ── */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {documentosFiltrados.map((doc) => (
                <li key={doc.id} className="px-4 py-3 text-[13px] text-slate-700">
                  <div className="flex items-center gap-2">
                    <IconoMime mimetype={doc.archivo_mime} />
                    <p className="min-w-0 flex-1 truncate font-semibold text-slate-800">
                      {doc.nombre_documento}
                      {doc.obligatorio && (
                        <Shield className="ml-1 inline h-3.5 w-3.5 text-[#2563eb]" aria-label="Obligatorio" />
                      )}
                    </p>
                    <AccionesFila acciones={accionesDoc(doc)} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <EtiquetaCategoria doc={doc} />
                    <span className={etiqueta(TONO_ESTATUS[doc.estatus])} data-estado={doc.estatus}>
                      {ESTATUS_BADGE[doc.estatus]?.label}
                    </span>
                    <EstadoFirma doc={doc} />
                    <span className={SECUNDARIO}>
                      Cargado {dayjs(doc.created_at).format("DD/MM/YY")}
                      {doc.vence && doc.fecha_vencimiento
                        ? ` · Vence ${dayjs(doc.fecha_vencimiento).format("DD/MM/YY")}`
                        : ""}
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            {/* ── Vista ESCRITORIO: tabla ── */}
            <div className={`hidden md:block ${DESPLAZA_TABLA}`}>
              <table className="w-full">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th className={TH_NOMBRE}>Documento</th>
                    <th className={TH}>Categoría</th>
                    <th className={TH}>Archivo</th>
                    <th className={TH}>Cargado</th>
                    <th className={TH}>Vigencia</th>
                    <th className={TH}>Estatus</th>
                    <th className={TH}>Firma</th>
                    <th className={TH_ACCIONES}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {documentosFiltrados.map((doc) => (
                    <tr key={doc.id} className={FILA} data-documento={doc.id}>
                      <td className={`${CELDA_NOMBRE} max-w-[260px] truncate`}>
                        {doc.nombre_documento}
                        {doc.obligatorio && (
                          <Shield className="ml-1 inline h-3.5 w-3.5 text-[#2563eb]" aria-label="Obligatorio" />
                        )}
                      </td>
                      <td>
                        <EtiquetaCategoria doc={doc} />
                      </td>
                      <td>
                        <span className="inline-flex max-w-[180px] items-center gap-1.5">
                          <IconoMime mimetype={doc.archivo_mime} />
                          <span className="truncate">{doc.archivo_nombre_original || "archivo"}</span>
                        </span>
                      </td>
                      <td>{dayjs(doc.created_at).format("DD/MM/YYYY")}</td>
                      <td>
                        {doc.vence && doc.fecha_vencimiento ? (
                          dayjs(doc.fecha_vencimiento).format("DD/MM/YYYY")
                        ) : (
                          <span className={VACIO}>—</span>
                        )}
                      </td>
                      <td>
                        <span className={etiqueta(TONO_ESTATUS[doc.estatus])} data-estado={doc.estatus}>
                          {ESTATUS_BADGE[doc.estatus]?.label}
                        </span>
                      </td>
                      <td>
                        {doc.origen === "GENERADO" && FIRMA_BADGE[doc.estatus_firma] ? (
                          <EstadoFirma doc={doc} />
                        ) : (
                          <span className={VACIO}>—</span>
                        )}
                      </td>
                      <td className={CELDA_ACCIONES}>
                        <AccionesFila acciones={accionesDoc(doc)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      {renderCampos("documentos", true)}
      {renderCampos("fin", true)}

      {/* ── Visor de documentos generados ── */}
      <Dialog
        open={Boolean(documentoPreview)}
        onOpenChange={(abierto) => {
          if (!abierto) setDocumentoPreview(null);
        }}
      >
        <DialogContent className="w-[95vw] max-w-5xl h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{documentoPreview?.nombre}</DialogTitle>
          </DialogHeader>
          <iframe
            title={documentoPreview?.nombre || "Documento generado"}
            sandbox=""
            referrerPolicy="no-referrer"
            srcDoc={documentoPreview?.html || ""}
            className="w-full flex-1 min-h-0 rounded-md border bg-white"
          />
        </DialogContent>
      </Dialog>

      {/* ── Modal de subida ── */}
      <ModalSubirDocumento
        open={modalSubir}
        onClose={() => setModalSubir(false)}
        categorias={categorias}
        idEmpleado={idEmpleado}
        idEmpresa={idEmpresa}
        onSuccess={() => {
          setModalSubir(false);
          cargarTodo();
          mostrarNotif("success", "Documento subido correctamente");
        }}
      />

      {/* ── Modal de categorías ── */}
      <ModalCategorias
        open={modalCats}
        onClose={() => {
          setModalCats(false);
          cargarTodo();
        }}
        idEmpresa={idEmpresa}
        onSuccess={(msg) => mostrarNotif("success", msg)}
        onError={(msg) => mostrarNotif("error", msg)}
      />

      {/* ── Modal de bitácora ── */}
      <Dialog
        open={!!modalBitacora}
        onOpenChange={(o) => !o && setModalBitacora(null)}
      >
        <DialogContent className="max-w-lg w-[calc(100vw-2rem)] sm:w-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm sm:text-base">
              <History className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">
                Bitácora — {modalBitacora?.nombre_documento}
              </span>
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-72 sm:max-h-80 overflow-y-auto space-y-2 text-sm">
            {bitacoraData === null ? (
              <p className="text-slate-400 text-center py-8 animate-pulse">
                Cargando...
              </p>
            ) : bitacoraData === false ? (
              <div className="text-center py-8">
                <p className="text-red-500 text-xs font-medium">
                  Error al cargar la bitácora
                </p>
                <p className="text-slate-400 text-xs mt-1">
                  Revisa la consola del backend
                </p>
                <button
                  type="button"
                  onClick={() => verBitacora(modalBitacora)}
                  className="mt-3 text-xs text-blue-600 underline hover:no-underline"
                >
                  Reintentar
                </button>
              </div>
            ) : bitacoraData.length === 0 ? (
              <p className="text-slate-400 text-center py-8">Sin registros</p>
            ) : (
              bitacoraData.map((b) => (
                <div
                  key={b.id}
                  className="flex items-start gap-3 py-2 border-b border-gray-50 last:border-0"
                >
                  <span
                    className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded-full mt-0.5 whitespace-nowrap flex-shrink-0",
                      b.accion === "CARGADO" && "bg-blue-100 text-blue-700",
                      b.accion === "ELIMINADO" && "bg-red-100 text-red-700",
                      b.accion === "EDITADO" && "bg-yellow-100 text-yellow-700",
                      b.accion === "VISUALIZADO" && "bg-slate-100 text-slate-600",
                      b.accion === "DESCARGADO" &&
                        "bg-green-100 text-green-700",
                    )}
                  >
                    {b.accion}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-700">{b.detalle || "—"}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {b.usuario_nombre || "Sistema"} ·{" "}
                      {dayjs(b.created_at).format("DD/MM/YY HH:mm")}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Confirm eliminar ── */}
      <AlertDialog
        open={!!docAEliminar}
        onOpenChange={(o) => !o && setDocAEliminar(null)}
      >
        <AlertDialogContent className="w-[calc(100vw-2rem)] sm:w-auto max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>{enPlazo ? "Este documento se conserva por ley" : "¿Borrar el documento definitivamente?"}</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{docAEliminar?.nombre_documento}</strong>.{" "}
              {textoGuarda(docAEliminar?.guarda) ?? ""}{" "}
              {enPlazo
                ? "No se puede borrar; puedes archivarlo para que ya no aparezca entre los vigentes."
                : "Se borra el archivo y el movimiento queda en la bitácora. No se puede deshacer."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel
              disabled={eliminando}
              className="w-full sm:w-auto"
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleEliminar}
              disabled={eliminando}
              className="bg-red-600 hover:bg-red-700 w-full sm:w-auto"
            >
              {eliminando && (
                <Loader2 className="w-4 h-4 animate-spin mr-1 inline" />
              )}
              {enPlazo ? "Archivar" : "Borrar definitivamente"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ─── Modal: Subir Documento ───────────────────────────────────────────────────
function ModalSubirDocumento({
  open,
  onClose,
  categorias,
  idEmpleado,
  idEmpresa,
  onSuccess,
}) {
  const [archivo, setArchivo] = useState(null);
  const [categoriaId, setCategoriaId] = useState("");
  const [nombreDoc, setNombreDoc] = useState("");
  const [notas, setNotas] = useState("");
  const [tieneVencimiento, setTieneVencimiento] = useState(false);
  const [fechaVenc, setFechaVenc] = useState("");
  const [fechaEmision, setFechaEmision] = useState("");
  const [subiendo, setSubiendo] = useState(false);
  const [progreso, setProgreso] = useState(0);
  // Error visible DENTRO del modal (no notificación flotante)
  const [errorModal, setErrorModal] = useState(null);
  // (27/11/2026) Una FOTO (no PDF ni Word) se convierte a WebP de 2400 px (se lee la letra) y < 900 KB al elegirla.
  // El servidor guarda el SHA-256 del archivo que recibe: es el de la foto convertida, la que queda en el expediente.
  const { preparando, preparar } = usePrepararFoto("documento");

  const reset = () => {
    setArchivo(null);
    setCategoriaId("");
    setNombreDoc("");
    setNotas("");
    setTieneVencimiento(false);
    setFechaVenc("");
    setFechaEmision("");
    setProgreso(0);
    setErrorModal(null);
  };

  const mostrarError = (msg) => {
    setErrorModal(msg);
    // Scroll al banner de error automáticamente
    setTimeout(() => {
      document
        .getElementById("modal-error-banner")
        ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 50);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (accepted, rejected) => {
      setErrorModal(null);
      if (rejected.length > 0) {
        const err = rejected[0].errors[0];
        if (err.code === "file-too-large") {
          mostrarError(
            "El archivo supera el límite de 10 MB. Comprime el archivo o usa uno más pequeño.",
          );
        } else if (err.code === "file-invalid-type") {
          mostrarError(
            "Tipo de archivo no permitido. Solo se aceptan: PDF, JPG, PNG, WEBP, DOC, DOCX.",
          );
        } else {
          mostrarError(
            "No se pudo cargar el archivo. Verifica que sea un formato válido.",
          );
        }
        return;
      }
      const elegido = accepted[0];
      if (!elegido) return;
      if (!nombreDoc) setNombreDoc(elegido.name.replace(/\.[^.]+$/, ""));
      if (!elegido.type.startsWith("image/")) { setArchivo(elegido); return; }
      preparar(elegido).then((foto) => {
        if (foto.error) mostrarError(foto.error);
        else setArchivo(foto.archivo);
      });
    },
    accept: TIPOS_ACEPTADOS,
    maxSize: MAX_BYTES,
    multiple: false,
    disabled: preparando,
  });

  const handleSubir = async () => {
    // Validaciones visibles dentro del modal
    if (!archivo)
      return mostrarError("Selecciona un archivo antes de continuar.");
    if (!categoriaId)
      return mostrarError("Debes seleccionar una categoría para el documento.");
    if (!nombreDoc.trim())
      return mostrarError("Escribe el nombre del documento.");
    if (tieneVencimiento && !fechaVenc)
      return mostrarError("Ingresa la fecha de vencimiento.");

    setErrorModal(null);
    const fd = new FormData();
    fd.append("file", archivo);
    fd.append("empresa_id", idEmpresa);
    fd.append("categoria_id", categoriaId);
    fd.append("nombre_documento", nombreDoc.trim());
    fd.append("vence", tieneVencimiento ? "1" : "0");
    fd.append("fecha_vencimiento", tieneVencimiento ? fechaVenc : "");
    fd.append("fecha_emision", fechaEmision);
    fd.append("notas", notas);

    setSubiendo(true);
    try {
      await documentosApi.subir(idEmpleado, fd, setProgreso);
      reset();
      onSuccess();
    } catch (err) {
      const status = err?.response?.status;
      if (status === 413) {
        mostrarError(err?.response?.data?.error || MENSAJE_ARCHIVO_PESADO);
      } else if (status === 400) {
        mostrarError(
          err?.response?.data?.error ||
            "Datos inválidos. Revisa los campos e inténtalo de nuevo.",
        );
      } else if (status === 403) {
        mostrarError(
          "No tienes permisos para subir documentos a este empleado.",
        );
      } else {
        mostrarError(
          err?.response?.data?.error ||
            "Ocurrió un error al subir el archivo. Verifica tu conexión e inténtalo de nuevo.",
        );
      }
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent className="w-[calc(100vw-1rem)] sm:max-w-lg max-h-[92dvh] flex flex-col p-0 gap-0">
        {/* Cabecera fija */}
        <DialogHeader className="px-4 pt-4 pb-3 border-b border-slate-100 flex-shrink-0">
          <DialogTitle className="flex items-center gap-2 text-sm sm:text-base">
            <UploadCloud className="w-4 h-4 flex-shrink-0" /> Cargar documento
          </DialogTitle>
        </DialogHeader>

        {/* Cuerpo con scroll propio */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3.5">
          {/* ── Banner de error interno ── */}
          {errorModal && (
            <div
              id="modal-error-banner"
              className="flex items-start gap-2.5 bg-red-50 border border-red-300 text-red-800 px-3 py-2.5 rounded-lg"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-xs mb-0.5">
                  No se pudo continuar
                </p>
                <p className="text-xs leading-relaxed">{errorModal}</p>
              </div>
              <button
                type="button"
                onClick={() => setErrorModal(null)}
                className="flex-shrink-0"
              >
                <X className="w-4 h-4 text-red-400 hover:text-red-700" />
              </button>
            </div>
          )}

          {/* Dropzone */}
          {!archivo ? (
            <div
              {...getRootProps()}
              className={cn(
                "border border-dashed rounded-[10px] p-4 text-center cursor-pointer transition-all",
                isDragActive
                  ? "border-brand bg-blue-50"
                  : "border-slate-300 hover:border-brand hover:bg-blue-50/30",
              )}
            >
              <input {...getInputProps()} />
              <UploadCloud className="w-7 h-7 mx-auto mb-1.5 text-slate-400" />
              <p className="text-sm text-slate-600 font-medium" role={preparando ? "status" : undefined}>
                {preparando
                  ? TEXTO_PREPARANDO
                  : isDragActive
                  ? "Suelta el archivo aquí"
                  : "Toca para seleccionar archivo"}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                PDF, foto (JPG, PNG, WEBP, HEIC), DOC, DOCX · máx. 10 MB
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-3 border border-brand rounded-[10px] p-3 bg-blue-50/30">
              <ArchivoIcono mimetype={archivo.type} size="lg" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{archivo.name}</p>
                <p className="text-xs text-slate-400">
                  {formatTamano(archivo.size)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setArchivo(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}

          {/* Categoría */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase text-slate-600">
              Categoría <span className="text-red-500">*</span>
            </Label>
            <Select
              value={categoriaId}
              onValueChange={(v) => {
                setCategoriaId(v);
                setErrorModal(null);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar categoría…" />
              </SelectTrigger>
              <SelectContent>
                {categorias.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    <span className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full inline-block flex-shrink-0"
                        style={{ backgroundColor: c.color }}
                      />
                      {c.nombre}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Nombre */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase text-slate-600">
              Nombre del documento <span className="text-red-500">*</span>
            </Label>
            <Input
              value={nombreDoc}
              onChange={(e) => setNombreDoc(e.target.value)}
              placeholder="Ej: INE 2026 vigente"
            />
          </div>

          {/* Vencimiento */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="tiene-venc"
              checked={tieneVencimiento}
              onChange={(e) => setTieneVencimiento(e.target.checked)}
              className="rounded w-4 h-4 cursor-pointer"
            />
            <Label htmlFor="tiene-venc" className="text-sm cursor-pointer">
              Este documento tiene fecha de vencimiento
            </Label>
          </div>
          {tieneVencimiento && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-600">
                  Fecha vencimiento <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="date"
                  value={fechaVenc}
                  onChange={(e) => setFechaVenc(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-600">
                  Fecha emisión
                </Label>
                <Input
                  type="date"
                  value={fechaEmision}
                  onChange={(e) => setFechaEmision(e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Notas */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase text-slate-600">
              Notas
            </Label>
            <Textarea
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Observaciones adicionales…"
              className="resize-none h-16"
              maxLength={500}
            />
          </div>

          {/* Progreso de subida */}
          {subiendo && (
            <div className="space-y-1">
              <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand transition-all"
                  style={{ width: `${progreso}%` }}
                />
              </div>
              <p className="text-xs text-right text-slate-500">{progreso}%</p>
            </div>
          )}
        </div>

        {/* Footer fijo al fondo del modal */}
        <div className="flex-shrink-0 border-t border-slate-100 px-4 py-3 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              reset();
              onClose();
            }}
            disabled={subiendo}
            className="w-full sm:w-auto"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSubir}
            disabled={subiendo || preparando || !archivo}
            className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto"
          >
            {subiendo ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Subiendo…
              </>
            ) : (
              "Subir documento"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Modal: Configurar Categorías ─────────────────────────────────────────────
function ModalCategorias({ open, onClose, idEmpresa, onSuccess, onError }) {
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [nueva, setNueva] = useState({
    nombre: "",
    descripcion: "",
    color: "#2563EB",
  });
  const [creando, setCreando] = useState(false);

  const cargar = useCallback(async () => {
    if (!idEmpresa) return;
    setCargando(true);
    try {
      const data = await categoriasApi.listarTodas(idEmpresa);
      setCategorias(data.categorias || []);
    } finally {
      setCargando(false);
    }
  }, [idEmpresa]);

  useEffect(() => {
    if (open) cargar();
  }, [open, cargar]);

  const handleCrear = async () => {
    if (!nueva.nombre.trim())
      return onError("El nombre de la categoría es requerido");
    setCreando(true);
    try {
      const r = await categoriasApi.crear(idEmpresa, nueva);
      setNueva({ nombre: "", descripcion: "", color: "#2563EB" });
      // (28/11/2026) Art. 133 LFT: si parece prueba de embarazo o de VIH, el backend avisa.
      if (r?.aviso) onError(`Categoría creada. Atención: ${r.aviso}`);
      else onSuccess("Categoría creada");
      cargar();
    } catch (err) {
      onError(err?.response?.data?.error || "Error al crear categoría");
    } finally {
      setCreando(false);
    }
  };

  const handleToggle = async (cat) => {
    try {
      await categoriasApi.actualizar(cat.id, { activo: cat.activo ? 0 : 1 });
      cargar();
    } catch {
      onError("Error al actualizar la categoría");
    }
  };

  const handleEliminar = async (cat) => {
    if (cat.es_sistema)
      return onError("Las categorías del sistema no se pueden eliminar");
    try {
      await categoriasApi.eliminar(cat.id);
      onSuccess("Categoría desactivada");
      cargar();
    } catch {
      onError("Error al eliminar la categoría");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[calc(100vw-1rem)] sm:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="w-4 h-4" /> Configurar categorías
          </DialogTitle>
          {/* (03/12/2026) El catálogo completo (orden, editar, activar) vive en Configuración › Catálogos. */}
          <Link
            href="/panel/catalogos/categorias-expediente"
            data-accion="ver-catalogo-expediente"
            className="w-fit text-[13px] font-semibold text-brand underline-offset-2 hover:underline"
          >
            Ver catálogo
          </Link>
        </DialogHeader>

        {/* Lista de categorías */}
        <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
          {cargando ? (
            <div className="flex justify-center py-6">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            </div>
          ) : (
            categorias.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-100 bg-slate-50"
              >
                <span
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: cat.color }}
                />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium truncate block">
                    {cat.nombre}
                  </span>
                  {cat.es_sistema && (
                    <span className="text-[10px] text-slate-400">
                      Sistema (no eliminable)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggle(cat)}
                    className={cn(
                      "text-xs px-2 py-0.5 rounded-full font-medium transition-colors",
                      cat.activo
                        ? "bg-green-100 text-green-700 hover:bg-green-200"
                        : "bg-slate-100 text-slate-500 hover:bg-gray-200",
                    )}
                  >
                    {cat.activo ? "Activa" : "Inactiva"}
                  </button>
                  {!cat.es_sistema && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="w-6 h-6 text-slate-400 hover:text-red-500"
                      onClick={() => handleEliminar(cat)}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Formulario nueva categoría */}
        <div className="border-t border-slate-100 pt-4 space-y-3">
          <p className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Nueva categoría
          </p>
          <div className="flex gap-2">
            <div className="flex-1 space-y-1">
              <Label className="text-xs">Nombre</Label>
              <Input
                value={nueva.nombre}
                onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })}
                placeholder="Ej: Permisos"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Color</Label>
              <input
                type="color"
                value={nueva.color}
                onChange={(e) => setNueva({ ...nueva, color: e.target.value })}
                className="w-12 h-9 rounded-md cursor-pointer border border-slate-200 p-0.5"
              />
            </div>
          </div>
          <Input
            value={nueva.descripcion}
            onChange={(e) =>
              setNueva({ ...nueva, descripcion: e.target.value })
            }
            placeholder="Descripción (opcional)"
          />
          <Button
            type="button"
            onClick={handleCrear}
            disabled={creando}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 text-white w-full"
          >
            {creando ? (
              <Loader2 className="w-4 h-4 animate-spin mr-1" />
            ) : (
              <Plus className="w-4 h-4 mr-1" />
            )}
            Crear categoría
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function ArchivoIcono({ mimetype, size = "sm" }) {
  const cls = size === "lg" ? "w-9 h-9" : "w-7 h-7";
  const ic = size === "lg" ? "w-4 h-4" : "w-3.5 h-3.5";
  if (typeof mimetype === "string" && mimetype.includes("pdf")) {
    return (
      <div
        className={cn(
          "rounded-lg flex items-center justify-center bg-red-100 flex-shrink-0",
          cls,
        )}
      >
        <FileText className={cn("text-red-600", ic)} />
      </div>
    );
  }
  if (typeof mimetype === "string" && mimetype.startsWith("image/")) {
    return (
      <div
        className={cn(
          "rounded-lg flex items-center justify-center bg-green-100 flex-shrink-0",
          cls,
        )}
      >
        <ImageIcon className={cn("text-green-600", ic)} />
      </div>
    );
  }
  return (
    <div
      className={cn(
        "rounded-lg flex items-center justify-center bg-blue-100 flex-shrink-0",
        cls,
      )}
    >
      <File className={cn("text-blue-600", ic)} />
    </div>
  );
}

function formatTamano(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
