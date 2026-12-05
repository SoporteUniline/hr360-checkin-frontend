"use client";

// Documentos generados con el ESTÁNDAR DE LISTAS ADAMIA (01/12/2026, docs/estandar-listas.md y docs/homologacion.md):
// EncabezadoPagina («+ Generar documento») → ResumenFranja (total del servidor; Borrador · Emitido · Firmado · Anulado
// cuentan lo de la página, como las 4 tarjetas de antes, y FILTRAN por estatus) → fila de filtros (buscador, Estatus,
// Limpiar) → TARJETA_TABLA con BarraTabla arriba (10/50/100 con el `limit` de siempre del servidor; antes 20 fijo y
// paginación abajo) y una línea por documento con Ver documento y Eliminar (AccionesFila). La ventana del documento
// (PDF, firma digital) y la de eliminar no cambian.

import { Suspense, useEffect, useState } from "react";
import useSWR, { mutate } from "swr";
import { useAuth } from "@/context/AuthContext";
import { fetcherWithToken } from "@/lib/fetcher";
import { docGeneradosApi } from "@/lib/gestionDocumentalApi";
import { firmaDigitalAdminApi } from "@/lib/firmaDigitalApi";
import EvidenciaFirma from "@/components/firma/EvidenciaFirma";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  DialogDescription,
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
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Search,
  Download,
  Plus,
  RotateCcw,
  FileSignature,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { EncabezadoPagina } from "@/components/formulario";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO,
  FILA_FILTROS, SECUNDARIO, SELECT_FILTRO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { useRouter, useSearchParams } from "next/navigation";
import { useSnackbar } from "notistack";
import { htmlToPdf } from "@/lib/htmlToPdf";
import { nombreArchivoPdf } from "@/lib/nombreArchivo.mjs";
import { empresasDocumentales } from "@/lib/plantillasAdamia";
import { limpiarHtmlContrato } from "@/lib/contratos/htmlContrato.mjs";

/* ─── Constantes ─── */
// Estatus con el tono de la etiqueta estándar y el color de su segmento en la franja (colores de Asistencias).
const ESTATUSES = [
  { value: "borrador", label: "Borrador", tono: "aviso", franja: "#eab308" },
  { value: "emitido",  label: "Emitido",  tono: "info",  franja: "#3b82f6" },
  { value: "firmado",  label: "Firmado",  tono: "exito", franja: "#22c55e" },
  { value: "anulado",  label: "Anulado",  tono: "error", franja: "#ef4444" },
];

// Nombre del PDF: plantilla, folio y número de empleado (nombre_documento
// lleva el nombre del empleado, así que no se usa para el archivo).
function nombreArchivoDocumento(doc) {
  return nombreArchivoPdf({
    documento: doc?.nombre_plantilla || "Documento",
    folio: doc?.folio || doc?.id_documento,
    empleado: doc,
  });
}

function getEstatusInfo(e) {
  return ESTATUSES.find((s) => s.value === e) || ESTATUSES[0];
}

/* ─── Fila de documento (una línea, estándar de listas) ─── */
function DocRow({ doc, onView, onDelete }) {
  const est = getEstatusInfo(doc.estatus);
  return (
    <tr className={FILA} data-documento={doc.id_documento}>
      <td className={CELDA_NOMBRE}><span className="block max-w-[280px] truncate" title={doc.nombre_documento}>{doc.nombre_documento}</span></td>
      <td className={`font-mono ${SECUNDARIO}`}>{doc.folio}</td>
      <td>{doc.nombre_empleado}</td>
      <td><span className="block max-w-[220px] truncate" title={doc.nombre_plantilla}>{doc.nombre_plantilla}</span></td>
      <td><span className={etiqueta(est.tono)}>{est.label}</span></td>
      <td>{doc.fecha_creacion}</td>
      <td className={CELDA_ACCIONES}>
        <AccionesFila acciones={[
          { accion: "ver", etiqueta: "Ver documento", onClick: () => onView(doc) },
          { accion: "eliminar", onClick: () => onDelete(doc) },
        ]} />
      </td>
    </tr>
  );
}

/* ─── Página ─── */
export default function DocumentosPage() {
  return <Suspense fallback={<p className="p-5 text-sm text-slate-500">Cargando documentos...</p>}><DocumentosPorEmpresa /></Suspense>;
}

function DocumentosPorEmpresa() {
  const { dataUser } = useAuth();
  const params = useSearchParams();
  const empresas = empresasDocumentales(dataUser);
  const [elegida, setElegida] = useState("");
  const empresa = elegida || params.get("empresa") || empresas[0]?.id;
  if (!dataUser) return <p className="p-5 text-sm text-slate-500">Cargando sesión...</p>;
  if (!empresas.some((e) => e.id === empresa)) return <p role="alert" className="p-5 text-sm text-red-700">La empresa solicitada no está disponible en tu sesión.</p>;
  return <div className="space-y-5">
    {empresas.length > 1 ? <select aria-label="Empresa de los documentos" className="h-9 w-full rounded-xl border border-gray-200 bg-white px-3 text-[13px] font-semibold text-gray-700 sm:max-w-sm" value={empresa} onChange={(e) => setElegida(e.target.value)}>{empresas.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}</select> : null}
    <DocumentosContent key={empresa} empresa={empresa} />
  </div>;
}

function DocumentosContent({ empresa }) {
  const { enqueueSnackbar } = useSnackbar();
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [estatus, setEstatus] = useState("todos");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [viewingDoc, setViewingDoc] = useState(null);
  const [deletingDoc, setDeletingDoc] = useState(null);

  const [solicitudFirma, setSolicitudFirma] = useState(null);
  const [estadoFirma, setEstadoFirma] = useState(null);
  const [consultandoFirma, setConsultandoFirma] = useState(false);
  const [solicitandoFirma, setSolicitandoFirma] = useState(false);
  const [abriendoDocumentoFirmado, setAbriendoDocumentoFirmado] =
    useState(false);
  const [errorFirma, setErrorFirma] = useState("");
  const [enlaceCopiado, setEnlaceCopiado] = useState(false);

  const swrKey = `/checador/gestion-documental/documentos?empresa=${empresa}&search=${search}&estatus=${estatus === "todos" ? "" : estatus}&page=${page}&limit=${limit}`;

  const { data, isLoading, error } = useSWR(swrKey, fetcherWithToken, {
    revalidateOnFocus: false,
  });

  const docs = data?.data || [];
  const total = data?.total || 0;

  /* ─── Ver documento ─── */
  const handleView = async (doc) => {
    try {
      const full = await docGeneradosApi.getById(doc.id_documento);
      setViewingDoc(full);
    } catch {
      enqueueSnackbar("Error al cargar el documento", { variant: "error" });
    }
  };

  useEffect(() => {
    setSolicitudFirma(null);
    setEstadoFirma(null);
    setErrorFirma("");
    setEnlaceCopiado(false);

    if (!viewingDoc?.id_documento || !viewingDoc?.id_empresa) return;

    let alive = true;

    const consultarEstadoFirma = async () => {
      setConsultandoFirma(true);

      try {
        const respuesta = await firmaDigitalAdminApi.obtenerEstadoDocumento({
          idEmpresa: viewingDoc.id_empresa,
          tipoDocumento: "DOCUMENTO_GENERADO",
          referenciaId: viewingDoc.id_documento,
        });

        if (alive) {
          setEstadoFirma(respuesta?.solicitud || null);
        }
      } catch (error) {
        if (alive) {
          setErrorFirma(
            error?.response?.data?.error ||
              "No se pudo consultar el estado de la firma.",
          );
        }
      } finally {
        if (alive) {
          setConsultandoFirma(false);
        }
      }
    };

    consultarEstadoFirma();

    return () => {
      alive = false;
    };
  }, [viewingDoc?.id_documento, viewingDoc?.id_empresa]);

  /* ─── Eliminar ─── */
  const confirmDelete = async () => {
    if (!deletingDoc) return;
    try {
      await docGeneradosApi.eliminar(deletingDoc.id_documento);
      enqueueSnackbar("Documento eliminado", { variant: "success" });
      mutate(swrKey);
    } catch {
      enqueueSnackbar("Error al eliminar el documento", { variant: "error" });
    } finally {
      setDeletingDoc(null);
    }
  };

  /* ─── Descargar PDF desde modal ─── */
  const handleDescargar = async () => {
    const htmlContent = viewingDoc?.contenido_html;
    if (!htmlContent) return;
    try {
      await htmlToPdf(htmlContent, viewingDoc?.nombre_documento || "documento", {
        nombreArchivo: nombreArchivoDocumento(viewingDoc),
      });
      enqueueSnackbar("PDF descargado correctamente", { variant: "success" });
    } catch (err) {
      console.error("PDF error:", err);
      enqueueSnackbar("Error al generar el PDF", { variant: "error" });
    }
  };

  const abrirDocumentoFirmado = async () => {
    if (!estadoFirma?.id || !viewingDoc?.id_empresa) return;

    setAbriendoDocumentoFirmado(true);
    setErrorFirma("");

    try {
      const respuesta = await firmaDigitalAdminApi.obtenerDocumentoFirmado({
        idSolicitud: estadoFirma.id,
        idEmpresa: viewingDoc.id_empresa,
      });

      if (!respuesta?.documento_url) {
        throw new Error("No se recibió la URL del documento firmado.");
      }

      window.open(respuesta.documento_url, "_blank", "noopener,noreferrer");
    } catch (error) {
      setErrorFirma(
        error?.response?.data?.error ||
          error?.message ||
          "No se pudo abrir el documento firmado.",
      );
    } finally {
      setAbriendoDocumentoFirmado(false);
    }
  };

  const solicitarFirma = async () => {
    if (
      !viewingDoc?.id_empresa ||
      !viewingDoc?.id_empleado ||
      !viewingDoc?.id_documento ||
      !viewingDoc?.contenido_html
    ) {
      setErrorFirma(
        "No se encontraron los datos necesarios del documento para solicitar la firma.",
      );
      return;
    }

    setSolicitandoFirma(true);
    setErrorFirma("");
    setEnlaceCopiado(false);

    try {
      const documento = await htmlToPdf(
        viewingDoc.contenido_html,
        viewingDoc.nombre_documento || "documento",
        { download: false },
      );

      const solicitud = await firmaDigitalAdminApi.crearSolicitud({
        idEmpresa: viewingDoc.id_empresa,
        idEmpleado: viewingDoc.id_empleado,
        tipoDocumento: "DOCUMENTO_GENERADO",
        referenciaId: viewingDoc.id_documento,
        documento,
        nombreArchivo: nombreArchivoDocumento(viewingDoc),
        expiracionHoras: 72,
      });

      const urlFirmaCompleta = solicitud?.url
        ? new URL(solicitud.url, window.location.origin).toString()
        : solicitud?.token
          ? `${window.location.origin}/firmar/${encodeURIComponent(
              solicitud.token,
            )}`
          : null;

      setSolicitudFirma({
        ...solicitud,
        url_firma_completa: urlFirmaCompleta,
      });

      setEstadoFirma({
        id: solicitud?.id,
        estatus: "pendiente",
        nombre_firmante:
          solicitud?.firmante?.nombre || viewingDoc.nombre_empleado || "",
        tiene_documento_firmado: false,
      });

      enqueueSnackbar("Solicitud de firma creada correctamente", {
        variant: "success",
      });
    } catch (error) {
      setErrorFirma(
        error?.response?.data?.error ||
          error?.message ||
          "No se pudo crear la solicitud de firma.",
      );
    } finally {
      setSolicitandoFirma(false);
    }
  };

  const copiarEnlaceFirma = async () => {
    if (!solicitudFirma?.url_firma_completa) return;

    try {
      await navigator.clipboard.writeText(solicitudFirma.url_firma_completa);
      setEnlaceCopiado(true);
      setTimeout(() => setEnlaceCopiado(false), 2000);
    } catch {
      setErrorFirma("No se pudo copiar el enlace de firma.");
    }
  };

  return (
    <div className="space-y-5" data-vista="documentos-generados" data-estilo="adamia">
      {/* ── Encabezado ── */}
      <EncabezadoPagina
        titulo="Documentos generados"
        descripcion="Historial de todos los documentos emitidos"
        acciones={<BotonTexto accion="generar" Icono={Plus} variante="primario" onClick={() => router.push("/panel/gestion-documental/generar")} data-accion="generar">Generar documento</BotonTexto>}
      />

      {/* ── Franja de indicadores: total del servidor; cada estatus (los de esta página, como las tarjetas de antes) filtra ── */}
      <ResumenFranja
        cifra={total}
        etiqueta={<>Documentos<br />generados</>}
        cargando={isLoading && !data}
        segmentos={ESTATUSES.map((s) => ({
          id: s.value, label: s.label, n: docs.filter((d) => d.estatus === s.value).length, color: s.franja,
          activo: estatus === s.value, onClick: () => { setEstatus(estatus === s.value ? "todos" : s.value); setPage(1); },
        }))}
      />

      {/* ── Filtros ── */}
      <div role="search" aria-label="Filtros de documentos" className={FILA_FILTROS} data-filtros-documentos>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar por folio, nombre o empleado</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input type="search" className={BUSCADOR_CAMPO} placeholder="Buscar por folio, nombre o empleado..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </label>
        <Select value={estatus} onValueChange={(v) => { setEstatus(v); setPage(1); }}>
          <SelectTrigger aria-label="Estatus" className={SELECT_FILTRO}>
            <SelectValue placeholder="Todos los estatus" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los estatus</SelectItem>
            {ESTATUSES.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="ghost" onClick={() => { setSearch(""); setEstatus("todos"); setPage(1); }} disabled={!search && estatus === "todos"} data-accion="limpiar" className={BOTON_LIMPIAR}>
          <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
        </Button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700">
          Error al cargar los documentos
        </div>
      )}

      {/* ── Tabla con BarraTabla arriba (la paginación de abajo se quitó) ── */}
      <section aria-label="Documentos generados" className={TARJETA_TABLA} data-tabla-documentos>
        <BarraTabla page={page} limit={limit} total={total} onPageChange={setPage} onLimitChange={setLimit} />
        {isLoading ? (
          <p role="status" className={SIN_DATOS}>Cargando documentos…</p>
        ) : docs.length === 0 ? (
          <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
            <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><FileText className="h-5 w-5" /></span>
            <p className="m-0 text-[13px] text-slate-500">No hay documentos generados todavía</p>
            <BotonTexto accion="generar" Icono={Plus} className="mt-2" onClick={() => router.push("/panel/gestion-documental/generar")}>Generar el primero</BotonTexto>
          </div>
        ) : (
          <div className={DESPLAZA_TABLA}>
            <table className="w-full border-collapse">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>Documento</th>
                  <th scope="col" className={TH}>Folio</th>
                  <th scope="col" className={TH}>Empleado</th>
                  <th scope="col" className={TH}>Plantilla</th>
                  <th scope="col" className={TH}>Estatus</th>
                  <th scope="col" className={TH}>Fecha</th>
                  <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {docs.map((doc) => (
                  <DocRow key={doc.id_documento} doc={doc} onView={handleView} onDelete={setDeletingDoc} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Modal ver documento ── */}
      <Dialog open={Boolean(viewingDoc)} onOpenChange={(open) => !open && setViewingDoc(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#2563EB]" />
              {viewingDoc?.nombre_documento}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-3">
              <span className="font-mono text-xs">{viewingDoc?.folio}</span>
              <span className="text-gray-300">•</span>
              <span>{viewingDoc?.nombre_empleado}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto border rounded-lg">
            <div
              className="p-8 text-sm text-gray-800 leading-relaxed prose prose-sm max-w-none"
              style={{ fontFamily: "Georgia, serif" }}
              dangerouslySetInnerHTML={{ __html: limpiarHtmlContrato(viewingDoc?.contenido_html || "") }}
            />
          </div>
          {(consultandoFirma ||
            estadoFirma ||
            errorFirma) && (
            <div>
              {consultandoFirma ? (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Consultando estado de firma...
                </div>
              ) : estadoFirma?.estatus === "firmado" ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-emerald-800">
                          Documento firmado
                        </p>
                        <p className="text-sm text-emerald-700">
                          {estadoFirma.nombre_firmante || "El empleado"} completó
                          la firma de este documento.
                        </p>
                      </div>
                    </div>

                    {estadoFirma.tiene_documento_firmado && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={abrirDocumentoFirmado}
                        disabled={abriendoDocumentoFirmado}
                        className="w-full sm:w-auto border-emerald-300 text-emerald-700 hover:bg-emerald-100"
                      >
                        {abriendoDocumentoFirmado ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <ExternalLink className="h-4 w-4 mr-2" />
                        )}
                        {abriendoDocumentoFirmado
                          ? "Abriendo..."
                          : "Ver PDF firmado"}
                      </Button>
                    )}
                    {estadoFirma.tiene_documento_firmado && (
                      <EvidenciaFirma idSolicitud={estadoFirma.id} idEmpresa={viewingDoc.id_empresa} />
                    )}
                  </div>
                </div>
              ) : ["pendiente", "abierto"].includes(estadoFirma?.estatus) ? (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                  <div className="flex items-start gap-3">
                    <FileSignature className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-blue-800">
                        Firma pendiente
                      </p>
                      <p className="text-sm text-blue-700">
                        La solicitud está pendiente de firma por{" "}
                        {estadoFirma.nombre_firmante || "el empleado"}.
                      </p>

                      {solicitudFirma?.url_firma_completa && (
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                          <input
                            type="text"
                            readOnly
                            value={solicitudFirma.url_firma_completa}
                            className="h-9 min-w-0 flex-1 rounded-md border border-blue-200 bg-white px-3 text-xs text-gray-700 outline-none"
                          />

                          <Button
                            type="button"
                            variant="outline"
                            onClick={copiarEnlaceFirma}
                            className="w-full sm:w-auto border-blue-300 text-blue-700 hover:bg-blue-100"
                          >
                            {enlaceCopiado ? (
                              <CheckCircle2 className="h-4 w-4 mr-2" />
                            ) : (
                              <Copy className="h-4 w-4 mr-2" />
                            )}
                            {enlaceCopiado ? "Copiado" : "Copiar enlace"}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : errorFirma ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {errorFirma}
                </div>
              ) : null}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setViewingDoc(null)}>
              Cerrar
            </Button>

            {!consultandoFirma &&
              !errorFirma &&
              !["pendiente", "abierto", "firmado"].includes(
                estadoFirma?.estatus,
              ) && (
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={solicitarFirma}
                  disabled={solicitandoFirma}
                >
                  {solicitandoFirma ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileSignature className="w-4 h-4" />
                  )}
                  {solicitandoFirma ? "Preparando..." : "Solicitar firma"}
                </Button>
              )}

            <Button
              className="bg-[#2563EB] hover:bg-blue-700 text-white gap-2"
              onClick={handleDescargar}
            >
              <Download className="w-4 h-4" /> Descargar PDF
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Confirmar eliminar ── */}
      <AlertDialog open={Boolean(deletingDoc)} onOpenChange={(open) => !open && setDeletingDoc(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar documento?</AlertDialogTitle>
            <AlertDialogDescription>
              El documento <strong>{deletingDoc?.nombre_documento}</strong> será eliminado permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700 text-white" onClick={confirmDelete}>
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
