"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSnackbar } from "notistack";
import { useSWRConfig } from "swr";
import { Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { BarraAccionesFormulario, CampoFormulario, EncabezadoFormulario, Nota, PaginaFormulario, SeccionFormulario } from "@/components/formulario";
import { BotonAccion, BotonTexto } from "@/components/tabla/estandar/Acciones";
import { plantillasApi } from "@/lib/gestionDocumentalApi";
import {
  ACUSE_POLITICAS, crearHtmlAcusePoliticas, empresasDocumentales,
  guardarCopiaPoliticas, prepararPlantillaPoliticas, validarAcusePoliticas,
} from "@/lib/plantillasAdamia";

const nuevaPolitica = (id) => ({ id, nombre: "", version: "", referencia: "" });

export default function LecturaPoliticasPage() {
  const { dataUser } = useAuth();
  const empresas = empresasDocumentales(dataUser);
  const [empresaElegida, setEmpresaElegida] = useState("");
  const empresa = empresaElegida || (empresas.length === 1 ? empresas[0].id : "");
  const [datos, setDatos] = useState({ lugar: "", medio: "", contacto: "", politicas: [nuevaPolitica(1)] });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const nextId = useRef(2);
  const guardandoRef = useRef(false);
  const errorRef = useRef(null);
  const { enqueueSnackbar } = useSnackbar();
  const { mutate } = useSWRConfig();
  const router = useRouter();

  const actualizar = (campo, valor) => setDatos((prev) => ({ ...prev, [campo]: valor }));
  const actualizarPolitica = (id, campo, valor) => setDatos((prev) => ({
    ...prev, politicas: prev.politicas.map((p) => p.id === id ? { ...p, [campo]: valor } : p),
  }));

  const guardar = async (event) => {
    event.preventDefault();
    if (guardandoRef.current) return;
    const mensaje = !empresas.some((e) => e.id === empresa)
      ? "Selecciona la empresa donde guardarás la plantilla."
      : validarAcusePoliticas(datos);
    if (mensaje) {
      setError(mensaje);
      requestAnimationFrame(() => errorRef.current?.focus());
      return;
    }
    guardandoRef.current = true;
    setGuardando(true);
    setError("");
    try {
      const payload = await prepararPlantillaPoliticas(empresa, datos);
      const guardada = await guardarCopiaPoliticas(plantillasApi, empresa, payload);
      await mutate((key) => typeof key === "string" && key.startsWith("/checador/gestion-documental/plantillas"));
      enqueueSnackbar("Plantilla lista en tu empresa. Selecciona al empleado para generar el acuse.", { variant: "success" });
      router.push(`/panel/gestion-documental/generar?empresa=${encodeURIComponent(empresa)}&plantilla=${encodeURIComponent(guardada.id_plantilla)}&codigo=${encodeURIComponent(guardada.codigo)}`);
    } catch (err) {
      setError(err?.response?.data?.error || err.message || "No se pudo guardar la plantilla. Intenta nuevamente.");
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      setGuardando(false);
      guardandoRef.current = false;
    }
  };

  // (01/12/2026) Estándar de editar ADAMIA (docs/estandar-editar.md): PaginaFormulario + EncabezadoFormulario, secciones
  // planas con campos de 36 px y 13 px, y la barra de guardar pegada abajo («Guardar copia y usar» envía el formulario).
  // La vista previa del acuse conserva su hoja.
  // (01/12/2026, homologación, parte 3) Sin renglones a medias en la mitad izquierda: Empresa | Lugar ; Medio | Contacto,
  // y en cada política Nombre a lo ancho ; Versión | Archivo o ubicación.
  return (
    <PaginaFormulario data-vista="lectura-politicas"
      encabezado={(
        <EncabezadoFormulario
          volver={{ href: "/panel/gestion-documental/plantillas", texto: "Plantillas" }}
          migas="Plantilla ADAMIA"
          titulo={ACUSE_POLITICAS.nombre}
          estado={{ tono: "info", texto: `Versión ${ACUSE_POLITICAS.version}` }}
          subtitulo="Identifica los documentos que entregarás. El nombre del empleado y la empresa se completan al generar cada acuse."
        />
      )}
      barra={(
        <BarraAccionesFormulario
          etiqueta="Guardar o cancelar"
          cancelar={{ onClick: () => router.push("/panel/gestion-documental/plantillas"), deshabilitado: guardando }}
          principal={{ type: "submit", form: "form-politicas", texto: guardando ? "Preparando plantilla..." : "Guardar copia y usar", cargando: guardando, deshabilitado: !empresa }}
        />
      )}>
      <div className="grid gap-x-10 gap-y-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <form id="form-politicas" onSubmit={guardar} className="min-w-0 space-y-6">
          {error ? <div ref={errorRef} role="alert" tabIndex={-1} className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">{error}</div> : null}
          <fieldset disabled={guardando} className="m-0 flex min-w-0 flex-col gap-6 border-0 p-0 disabled:opacity-70">
            <SeccionFormulario titulo="Datos de la entrega" columnas={2} className="items-end">
              <CampoFormulario id="empresa-politicas" etiqueta="Empresa" obligatorio
                aviso={!empresas.length ? "Tu sesión debe tener una empresa asignada para guardar una copia." : null}>
                {(p) => (
                  <select {...p} value={empresa} onChange={(e) => setEmpresaElegida(e.target.value)} required>
                    <option value="">Selecciona una empresa</option>{empresas.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                  </select>
                )}
              </CampoFormulario>
              <CampoFormulario id="lugar-politicas" etiqueta="Lugar o centro de trabajo" obligatorio>
                {(p) => <input {...p} required maxLength={500} placeholder="Ej. Sucursal Centro, Autlán de Navarro, Jalisco" value={datos.lugar} onChange={(e) => actualizar("lugar", e.target.value)} />}
              </CampoFormulario>
              <CampoFormulario id="medio-politicas" etiqueta="Medio de entrega" obligatorio>
                {(p) => <input {...p} required maxLength={500} placeholder="Ej. Copia digital enviada por correo al empleado" value={datos.medio} onChange={(e) => actualizar("medio", e.target.value)} />}
              </CampoFormulario>
              <CampoFormulario id="contacto-politicas" etiqueta="Contacto para dudas u observaciones" obligatorio>
                {(p) => <input {...p} required maxLength={500} placeholder="Ej. Recursos Humanos · rh@tuempresa.mx" value={datos.contacto} onChange={(e) => actualizar("contacto", e.target.value)} />}
              </CampoFormulario>
            </SeccionFormulario>

            <SeccionFormulario titulo="Políticas que se entregan" descripcion="Incluye solo documentos disponibles para el trabajador. Usa su versión o fecha de emisión para distinguirlos." columnas={1}>
              {datos.politicas.map((p, index) => (
                <div key={p.id} className="grid gap-x-5 gap-y-4 border-b border-slate-100 pb-4 last:border-0 md:grid-cols-2 md:items-end" data-politica={index + 1}>
                  <div className="flex items-center justify-between md:col-span-2">
                    <span className="text-[13px] font-semibold text-slate-900">Documento {index + 1}</span>
                    <BotonAccion data-tamano="icon" accion="eliminar" etiqueta={`Quitar documento ${index + 1}`} disabled={datos.politicas.length === 1} onClick={() => actualizar("politicas", datos.politicas.filter((item) => item.id !== p.id))} />
                  </div>
                  <CampoFormulario id={`politica-${p.id}`} etiqueta="Nombre de la política" obligatorio className="md:col-span-2">
                    {(c) => <input {...c} required maxLength={500} value={p.nombre} placeholder="Ej. Política de asistencia y puntualidad" onChange={(e) => actualizarPolitica(p.id, "nombre", e.target.value)} />}
                  </CampoFormulario>
                  <CampoFormulario id={`version-${p.id}`} etiqueta="Versión o fecha de emisión" obligatorio>
                    {(c) => <input {...c} required maxLength={500} value={p.version} placeholder="Ej. Versión 2 · 01/10/2026" onChange={(e) => actualizarPolitica(p.id, "version", e.target.value)} />}
                  </CampoFormulario>
                  <CampoFormulario id={`referencia-${p.id}`} etiqueta="Archivo, anexo o ubicación de consulta" obligatorio>
                    {(c) => <input {...c} required maxLength={500} value={p.referencia} placeholder="Ej. Manual entregado, páginas 5–9" onChange={(e) => actualizarPolitica(p.id, "referencia", e.target.value)} />}
                  </CampoFormulario>
                </div>
              ))}
              <div>
                <BotonTexto variante="secundario" Icono={Plus} disabled={datos.politicas.length >= 20} onClick={() => actualizar("politicas", [...datos.politicas, nuevaPolitica(nextId.current++)])}>Agregar política</BotonTexto>
              </div>
            </SeccionFormulario>
            <Nota>Entrega las políticas y permite su lectura antes de solicitar la firma. Este formato no sustituye el Reglamento Interior de Trabajo ni su depósito y difusión. <a className="font-semibold text-[#2563eb] underline" href={ACUSE_POLITICAS.fuente} target="_blank" rel="noopener noreferrer">Consultar LFT</a>.</Nota>
          </fieldset>
        </form>

        <section aria-labelledby="titulo-vista-previa-acuse" className="flex min-w-0 flex-col gap-3 self-start border-slate-100 max-xl:border-t max-xl:pt-6 xl:sticky xl:top-5">
          <div>
            <h2 id="titulo-vista-previa-acuse" className="m-0 text-[15px] font-bold text-slate-900">Vista previa</h2>
            <p className="m-0 mt-0.5 text-[13px] text-slate-700">Los campos entre llaves se llenan al seleccionar al empleado.</p>
          </div>
          {/* Hoja del acuse (se conserva). */}
          <div aria-label="Vista previa del acuse" className="max-h-[900px] overflow-auto rounded-xl border border-slate-200 bg-white p-5 sm:p-8 [&_td]:border-b [&_td]:border-slate-200 [&_td]:p-2 [&_td]:align-top [&_th]:border-b [&_th]:border-slate-300 [&_th]:p-2 [&_th]:text-left [&_p]:mb-3 [&_table]:break-words" dangerouslySetInnerHTML={{ __html: crearHtmlAcusePoliticas(datos) }} />
        </section>
      </div>
    </PaginaFormulario>
  );
}
