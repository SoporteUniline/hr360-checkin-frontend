"use client";

// (29/11/2026, estilo ADAMIA) Contactos de emergencia en una tarjeta #F5F6FB con ícono (SeccionFicha): campos «en línea»,
// botones del sistema de diseño (contorno; el azul relleno es solo el Guardar de la página), etiqueta «Principal» redonda
// y sin cuadros de colores. Se usa en el formulario (pestaña Personal) y en el detalle del empleado. La lógica no cambió:
// en un empleado nuevo son borradores que se guardan al registrarlo; en uno guardado se guardan al momento.
import { Button, buttonVariants } from "@/components/ui/button";
import { EtiquetaEstado, claseControl } from "@/components/formulario";
import SeccionFicha from "../formulario/SeccionFicha";
import { SeccionFicha as SeccionFichaEstandar } from "@/components/ficha/estandar/Ficha";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import { DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TH, VACIO as VACIO_CELDA, etiqueta } from "@/components/tabla/estandar/estilos";
import { useEffect, useState } from "react";
import axios from "@/lib/axios";
import { useSnackbar } from "notistack";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  Plus, Pencil, Trash2, Phone, Mail, Star,
  ChevronLeft, ChevronRight, X, Save, Loader2, Siren,
} from "lucide-react";

const VACIO = {
  nombre: "",
  parentesco: "",
  telefono: "",
  celular: "",
  correo: "",
  direccion: "",
  observaciones: "",
  es_principal: false,
};

const CAMPOS = [
  ["nombre", "Nombre completo", true],
  ["parentesco", "Parentesco", true],
  ["telefono", "Teléfono", false],
  ["celular", "Celular", false],
  ["correo", "Correo electrónico", false],
  ["direccion", "Dirección", false],
  ["observaciones", "Observaciones", false],
];

const base = `${process.env.NEXT_PUBLIC_RUTA_BACKEND}/checador/empleados`;

export default function TabContactosEmergencia({
  renderCampos = () => null,
  empleadoId,
  soloLectura = false,
  borradores = [],
  setBorradores,
  // (01/12/2026, estándar de fichas) En la ficha de solo lectura: sección plana (título 15 px) y los contactos en una
  // tabla con las clases de las listas y AccionesFila. El formulario de edición sigue igual (sin `estandar`).
  estandar = false,
}) {
  const { enqueueSnackbar } = useSnackbar();
  const [contactos, setContactos] = useState([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [editando, setEditando] = useState(null);
  const [formulario, setFormulario] = useState(null);
  const [contactoAEliminar, setContactoAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const esNuevo = !empleadoId;
  const limite = 20;

  async function cargar(p = pagina) {
    if (!empleadoId) return;
    setCargando(true);
    try {
      const { data } = await axios.get(
        `${base}/${empleadoId}/contactos-emergencia`,
        { params: { page: p, limit: limite } }
      );
      setContactos(data.data || []);
      setTotal(data.total || 0);
    } catch (error) {
      enqueueSnackbar(
        error.response?.data?.error || "No se pudieron cargar los contactos",
        { variant: "error" }
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    if (empleadoId) cargar(1);
  }, [empleadoId]);

  const lista = esNuevo ? borradores : contactos;

  function abrir(contacto = null, indice = null) {
    setEditando(contacto ? (esNuevo ? indice : contacto.id_contacto) : null);
    setFormulario(
      contacto
        ? {
            ...VACIO,
            ...contacto,
            es_principal: Boolean(contacto.es_principal),
          }
        : { ...VACIO }
    );
  }

  function cambiar(campo, valor) {
    setFormulario((actual) => ({ ...actual, [campo]: valor }));
  }

  async function guardar() {
    const datos = {
      ...formulario,
      nombre: formulario.nombre.trim(),
      parentesco: formulario.parentesco.trim(),
      telefono: formulario.telefono?.trim() || "",
      celular: formulario.celular?.trim() || "",
      correo: formulario.correo?.trim() || "",
      es_principal: Boolean(formulario.es_principal),
    };

    if (!datos.nombre || !datos.parentesco) {
      enqueueSnackbar("Nombre y parentesco son obligatorios", {
        variant: "warning",
      });
      return;
    }

    if (!datos.telefono && !datos.celular) {
      enqueueSnackbar("Captura al menos un teléfono o celular", {
        variant: "warning",
      });
      return;
    }

    if (esNuevo) {
      let nuevos = [...borradores];

      if (editando !== null) {
        nuevos[editando] = datos;
      } else {
        nuevos.push(datos);
      }

      if (datos.es_principal) {
        const principal = editando !== null ? editando : nuevos.length - 1;
        nuevos = nuevos.map((c, i) => ({
          ...c,
          es_principal: i === principal,
        }));
      }

      setBorradores(nuevos);
      setFormulario(null);
      return;
    }

    setGuardando(true);

    try {
      const url = `${base}/${empleadoId}/contactos-emergencia`;

      if (editando !== null) {
        await axios.put(`${url}/${editando}`, datos);
      } else {
        await axios.post(url, datos);
      }

      enqueueSnackbar("Contacto guardado correctamente", {
        variant: "success",
      });

      setFormulario(null);
      await cargar(editando === null ? 1 : pagina);
      if (editando === null) setPagina(1);
    } catch (error) {
      enqueueSnackbar(
        error.response?.data?.error || "No se pudo guardar el contacto",
        { variant: "error" }
      );
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar() {
    if (!contactoAEliminar || eliminando || soloLectura) return;
    const { contacto, indice } = contactoAEliminar;

    if (esNuevo) {
      setBorradores((actual) => actual.filter((_, i) => i !== indice));
      setContactoAEliminar(null);
      return;
    }

    setEliminando(true);
    try {
      await axios.delete(
        `${base}/${empleadoId}/contactos-emergencia/${contacto.id_contacto}`
      );

      enqueueSnackbar("Contacto eliminado", { variant: "success" });
      setContactoAEliminar(null);
      const nuevaPagina =
        contactos.length === 1 && pagina > 1 ? pagina - 1 : pagina;
      setPagina(nuevaPagina);
      await cargar(nuevaPagina);
    } catch (error) {
      enqueueSnackbar(
        error.response?.data?.error || "No se pudo eliminar",
        { variant: "error" }
      );
    } finally {
      setEliminando(false);
    }
  }

  const subtitulo = esNuevo
    ? "Los contactos se guardarán al registrar al empleado."
    : `${total} contacto${total === 1 ? "" : "s"} registrado${total === 1 ? "" : "s"}`;
  const ETIQUETA = "text-etiqueta font-semibold text-texto-apagado";

  const celda = (v) => (v ? v : <span className={VACIO_CELDA}>—</span>);

  const contenido = (
    <div className="space-y-5">
      {renderCampos("inicio", true)}
      <AlertDialog
        open={Boolean(contactoAEliminar) && !soloLectura}
        onOpenChange={(open) => {
          if (!open && !eliminando) setContactoAEliminar(null);
        }}
      >
        <AlertDialogContent className="rounded-2xl bg-white sm:max-w-md">
          <AlertDialogHeader className="items-center text-center sm:text-center">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-estado-error text-peligro-texto">
              <Trash2 size={24} aria-hidden="true" />
            </div>
            <AlertDialogTitle>¿Eliminar contacto de emergencia?</AlertDialogTitle>
            <AlertDialogDescription className="break-words text-texto-secundario">
              Vas a eliminar a <strong className="font-semibold text-texto">{contactoAEliminar?.contacto.nombre}</strong> de los contactos de emergencia.
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-2">
            <AlertDialogCancel disabled={eliminando} className={buttonVariants({ variant: "outline" })}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={eliminando}
              onClick={(event) => {
                event.preventDefault();
                eliminar();
              }}
              className={buttonVariants({ variant: "destructive" })}
            >
              {eliminando && <Loader2 size={16} className="animate-spin" />}
              {eliminando ? "Eliminando..." : "Eliminar contacto"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {renderCampos("encabezado", true)}

      {formulario && !soloLectura && (
        <div className="space-y-4 rounded-seccion border border-borde p-4 sm:p-5" data-formulario-contacto>
          <div className="flex items-center justify-between">
            <h3 className="text-cuerpo font-bold text-navy">
              {editando !== null ? "Editar contacto" : "Nuevo contacto"}
            </h3>
            <Button type="button" variant="ghost" size="icon" aria-label="Cerrar el contacto sin guardar" onClick={() => setFormulario(null)}>
              <X size={20} aria-hidden="true" />
            </Button>
          </div>

          <div className="employee-fields">
            {CAMPOS.map(([campo, etiqueta, obligatorio]) => (
              <label
                key={campo}
                // (01/12/2026, homologación de formularios) Nombre (2) | Parentesco ; Teléfono | Celular | Correo ;
                // Dirección y Observaciones a lo ancho: sin renglones a medias en la grilla de 3 columnas.
                className={
                  campo === "direccion" || campo === "observaciones"
                    ? "grid gap-1 sm:col-span-3"
                    : campo === "nombre" ? "grid gap-1 sm:col-span-2" : "grid gap-1"
                }
              >
                <span className={ETIQUETA}>
                  {etiqueta}{obligatorio ? <span className="text-peligro-texto" aria-hidden="true"> *</span> : null}
                </span>
                <input
                  type={campo === "correo" ? "email" : "text"}
                  value={formulario[campo] || ""}
                  maxLength={
                    campo === "observaciones" ? 10000 :
                    campo === "direccion" ? 500 :
                    campo === "nombre" || campo === "correo" ? 150 :
                    campo === "parentesco" ? 80 : 25
                  }
                  onChange={(e) => cambiar(campo, e.target.value)}
                  name={`contacto-${campo}`}
                  data-variante="linea"
                  aria-required={obligatorio || undefined}
                  className={claseControl(null, "", "linea")}
                />
              </label>
            ))}
          </div>

          <label className="flex min-h-12 items-center gap-3 text-cuerpo text-texto lg:min-h-0">
            <input
              type="checkbox"
              checked={formulario.es_principal}
              onChange={(e) => cambiar("es_principal", e.target.checked)}
              className="size-5 accent-brand"
            />
            Marcar como contacto principal
          </label>

          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setFormulario(null)}>
              Cancelar
            </Button>
            <Button type="button" variant="outline" disabled={guardando} onClick={guardar} data-accion="guardar-contacto">
              {guardando ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
              Guardar contacto
            </Button>
          </div>
        </div>
      )}

      {cargando ? (
        <p className="py-8 text-center text-cuerpo text-texto-secundario">
          Cargando contactos...
        </p>
      ) : lista.length === 0 ? (
        <div className="py-6 text-center">
          <Phone className="mx-auto mb-3 text-texto-secundario" size={28} aria-hidden="true" />
          <p className="font-semibold text-texto">Sin contactos registrados</p>
          <p className="mt-1 text-cuerpo text-texto-secundario">
            Agrega a las personas que deban ser notificadas en una emergencia.
          </p>
        </div>
      ) : estandar ? (
        <div className={`${DESPLAZA_TABLA} rounded-xl border border-slate-200`}>
          <table className="w-full caption-bottom">
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th className={TH}>Nombre</th>
                <th className={TH}>Parentesco</th>
                <th className={TH}>Teléfono</th>
                <th className={TH}>Celular</th>
                <th className={TH}>Correo</th>
                <th className={TH}>Dirección</th>
                <th className={TH}>Observaciones</th>
                {!soloLectura ? <th className={`${TH} text-right`}>Acciones</th> : null}
              </tr>
            </thead>
            <tbody>
              {lista.map((contacto, indice) => (
                <tr key={contacto.id_contacto || indice} className={`${FILA} last:border-0`} data-contacto>
                  <td className="font-semibold text-slate-800">
                    <span className="inline-flex items-center gap-2">
                      {contacto.nombre}
                      {Boolean(contacto.es_principal) && <span className={etiqueta("info")}>Principal</span>}
                    </span>
                  </td>
                  <td>{celda(contacto.parentesco)}</td>
                  <td>{celda(contacto.telefono)}</td>
                  <td>{celda(contacto.celular)}</td>
                  <td>{contacto.correo ? <a href={`mailto:${contacto.correo}`} className="hover:text-[#2563eb] hover:underline">{contacto.correo}</a> : celda(null)}</td>
                  <td className="max-w-[260px] truncate" title={contacto.direccion || undefined}>{celda(contacto.direccion)}</td>
                  <td className="max-w-[260px] truncate" title={contacto.observaciones || undefined}>{celda(contacto.observaciones)}</td>
                  {!soloLectura ? (
                    <td className="!py-1.5 text-right">
                      <AccionesFila acciones={[
                        { accion: "editar", onClick: () => abrir(contacto, indice) },
                        { accion: "eliminar", onClick: () => setContactoAEliminar({ contacto, indice }) },
                      ]} />
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="employee-fields employee-fields-compact">
          {lista.map((contacto, indice) => (
            <div
              key={contacto.id_contacto || indice}
              className="rounded-seccion border border-borde bg-white p-4"
              data-contacto
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="break-words text-cuerpo font-bold text-texto">
                      {contacto.nombre}
                    </h3>
                    {Boolean(contacto.es_principal) && (
                      <EtiquetaEstado tono="info">
                        <Star size={13} aria-hidden="true" />
                        Principal
                      </EtiquetaEstado>
                    )}
                  </div>
                  <p className="mt-1 text-cuerpo text-texto-secundario">
                    {contacto.parentesco}
                  </p>
                </div>

                {!soloLectura && (
                  <div className="flex shrink-0 gap-1">
                    <Button type="button" variant="ghost" size="icon" onClick={() => abrir(contacto, indice)} aria-label={`Editar a ${contacto.nombre}`} title="Editar">
                      <Pencil size={16} aria-hidden="true" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" className="text-peligro-texto" onClick={() => setContactoAEliminar({ contacto, indice })} aria-label={`Eliminar a ${contacto.nombre}`} title="Eliminar">
                      <Trash2 size={16} aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </div>

              <div className="mt-3 space-y-1.5 text-cuerpo text-texto">
                {contacto.telefono && (
                  <p className="flex items-center gap-2">
                    <Phone size={15} aria-hidden="true" /> Tel: {contacto.telefono}
                  </p>
                )}
                {contacto.celular && (
                  <p className="flex items-center gap-2">
                    <Phone size={15} aria-hidden="true" /> Cel: {contacto.celular}
                  </p>
                )}
                {contacto.correo && (
                  <p className="flex items-center gap-2 break-all">
                    <Mail size={15} className="shrink-0" aria-hidden="true" />
                    {contacto.correo}
                  </p>
                )}
                {contacto.direccion && <p>{contacto.direccion}</p>}
                {contacto.observaciones && (
                  <p className="text-texto-secundario">{contacto.observaciones}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {renderCampos("contactos", true)}

      {!esNuevo && total > limite && (
        <div className="flex items-center justify-center gap-4">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Página anterior"
            disabled={pagina === 1 || cargando}
            onClick={() => {
              setPagina(pagina - 1);
              cargar(pagina - 1);
            }}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </Button>
          <span className="text-cuerpo text-texto-secundario">
            Página {pagina} de {Math.ceil(total / limite)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Página siguiente"
            disabled={pagina >= Math.ceil(total / limite) || cargando}
            onClick={() => {
              setPagina(pagina + 1);
              cargar(pagina + 1);
            }}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </Button>
        </div>
      )}
      {renderCampos("fin", true)}
    </div>
  );

  if (estandar) {
    return (
      <div data-contactos-emergencia>
        <SeccionFichaEstandar primera titulo="Contactos de emergencia"
          acciones={!soloLectura ? (
            <BotonTexto accion="agregar" etiqueta="Agregar contacto" Icono={Plus} onClick={() => abrir()} data-accion="agregar-contacto" />
          ) : null}>
          <p className="-mt-1 mb-3 text-[13px] text-slate-700">{subtitulo}</p>
          {contenido}
        </SeccionFichaEstandar>
      </div>
    );
  }

  return (
    <SeccionFicha titulo="Contactos de emergencia" subtitulo={subtitulo} icono={Siren} data-contactos-emergencia
      accion={!soloLectura ? (
        <Button type="button" variant="outline" onClick={() => abrir()} data-accion="agregar-contacto">
          <Plus size={17} aria-hidden="true" />
          Agregar contacto
        </Button>
      ) : null}>
      {contenido}
    </SeccionFicha>
  );
}
