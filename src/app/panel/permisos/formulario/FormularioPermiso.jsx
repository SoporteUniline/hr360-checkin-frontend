"use client";

// Permiso EN PÁGINA, no en ventana (28/11/2026, pedido del dueño: «pasar a página propia los dos formularios grandes que
// todavía son ventana»; sistema de diseño en docs/sistema-diseno.md). Antes era PermisoDialog.jsx.
// (28/11/2026, ESTILO ADAMIA, pedido del dueño: «hazme Permisos con ese estilo»; quejas: «un formulario terriblemente
// feo, a los lados huecos» y «en empleados solo debe permitir uno a la vez y una lista desplegable») Como el contrato:
// a todo lo ancho, secciones #F5F6FB con ícono y caja blanca, campos EN LÍNEA (también «Qué pasó», «Motivo» y «Goce»,
// con su ícono) y la barra fija abajo con Cancelar, el estado y «Guardar y ver permiso» (lleva al detalle).
//   Persona → Razón del permiso (qué pasó, motivo y goce) → Cuándo (días completos o por horas, con los días hábiles o
//   las horas en grande) → Observaciones.
//   - UNA sola persona, con lista desplegable con buscador (ListaConBuscador), también al crear. ?empleado= la deja puesta.
//   - Editar: además cambia el estado (y al cancelar con días ya pasados pregunta qué tipo de registro les queda, en la
//     ventanita de siempre).
// Cancelar o «← Permisos» regresan a donde estaba la persona (?volver=, por omisión la lista); si hay cambios sin
// guardar, se pregunta antes (useGuardiaSalida). Al guardar con datos faltantes se marcan en rojo, arriba sale la lista y
// el foco va al primero con prepararFocoCampo (INC-012: si la persona ya está en otro campo, no se le mueve).
// La lógica (validar, qué se manda, goce y horas del motivo) es la misma de la ventana: usePermisoFormulario.js.
// (01/12/2026, estándar de editar; docs/estandar-editar.md) TODOS los campos en caja de 36 px (también «Qué pasó»,
// «Motivo», «Horas no trabajadas», «Día» y las horas: variante «caja» de las piezas compartidas con Asistencias, que
// siguen igual) y el resumen de «Cuándo» (días hábiles u horas) como una línea de texto dentro de la sección, sin caja.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR, { useSWRConfig } from "swr";
import { CalendarDays, CircleUser, MessageSquareText, StickyNote } from "lucide-react";
import { useSnackbar } from "notistack";
import { useGuardiaSalida } from "@/components/cambios/CambiosPendientes";
import {
  BarraAccionesFormulario, CampoFormulario, EncabezadoFormulario, ListaConBuscador, Lista, Dato, Nota, PaginaFormulario,
  SeccionFormulario, CLASE_TEXTO_LARGO, RENGLON_COMPLETO, anclaSeccion,
} from "@/components/formulario";
import { CAMPO, ETIQUETA } from "@/components/formulario/estandar";
import { useAuth } from "@/context/AuthContext";
import { rutaFestivosPermisos } from "@/lib/permisosApi";
import { fetcherWithToken } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { prepararFocoCampo } from "@/lib/formulario/focoCampo.mjs";
import { MAXIMO_SIN_BUSCADOR } from "@/lib/formulario/listaConBuscador.mjs";
import { calcDiasTotalesYHabiles } from "@/lib/permisosDias";
import { campoDeError, rutaDetallePermiso } from "@/lib/permisos/paginaPermiso.mjs";
import { datoDestacado, tonoEstado } from "@/lib/permisos/detallePermiso.mjs";
import CamposQuePaso from "../CamposQuePaso";
import CamposPermisoHoras, { datosPermisoHoras } from "../CamposPermisoHoras";
import PermisoCancelacionDiasPasadosDialog from "../PermisoCancelacionDiasPasadosDialog";
import usePermisoFormulario from "./usePermisoFormulario";

const ESTADOS = ["Pendiente", "Aprobado", "Rechazado", "Cancelado"];
const DURACION = [["dias", "Días completos"], ["horas", "Por horas"]];
// Grilla de las secciones: 3 columnas desde 768 px, 1 en celular.
const GRILLA = "md:grid-cols-3";
const datos = (n) => (n === 1 ? "1 dato" : `${n} datos`);

/**
 * editItem: el permiso a editar (null = nuevo). idEmpresa: la unidad elegida en la lista («all» = todas).
 * tiposPermiso: catálogo de tipos de registro. festivosSet: festivos (para la ventanita de días pasados).
 * volverA: ruta a la que se regresa al cancelar. empleadoInicial: ?empleado= (la persona ya elegida).
 */
export default function FormularioPermiso({ editItem = null, idEmpresa = "all", tiposPermiso = [], festivosSet = new Set(), volverA, empleadoInicial = null }) {
  const router = useRouter();
  const { mutate } = useSWRConfig();
  const { enqueueSnackbar } = useSnackbar();
  const { dataUser } = useAuth() ?? {};
  const empresasUsuario = dataUser?.empresas_detalle ?? [];
  const f = usePermisoFormulario({ editItem, idEmpresa, tiposPermiso, empresas: empresasUsuario, empleadoInicial });
  const { isEdit, form, setForm } = f;
  // Se marcan en rojo después de intentar guardar (no mientras se llena).
  const [intento, setIntento] = useState(false);

  // Festivos de la empresa elegida: los días hábiles del dato destacado (la misma cuenta que la tabla y el PDF).
  const { data: festivosEmpresa } = useSWR(f.idEmpresaSeleccionada ? rutaFestivosPermisos(f.idEmpresaSeleccionada) : null, fetcherWithToken);
  const festivos = useMemo(() => {
    const lista = festivosEmpresa?.festivos;
    return Array.isArray(lista) ? new Set(lista.filter((x) => x?.fecha).map((x) => String(x.fecha).slice(0, 10))) : festivosSet;
  }, [festivosEmpresa, festivosSet]);

  // La lista y el calendario de Permisos se vuelven a pedir al regresar (antes lo hacía onSaved de la ventana).
  const refrescarListas = () => mutate((clave) => typeof clave === "string" && clave.startsWith("/checador/solicitudes-permiso"));
  const guardar = async () => {
    setIntento(true);
    const r = await f.guardar();
    if (r.ok) refrescarListas();
    return r;
  };
  // «Guardar y salir» del aviso de salida.
  const confirmarSalida = useGuardiaSalida({ hayCambios: f.sucio, guardar: async () => (await guardar()).ok });
  // Mientras hay cambios, la guardia deja una entrada extra en el historial: se REEMPLAZA en lugar de agregar otra
  // encima (igual que el contrato, FormularioContrato.jsx).
  const irTrasGuardar = (ruta) => (window.history.state?.__cambiosPendientes ? router.replace(ruta) : router.push(ruta));
  const alGuardar = async () => {
    if (f.loading) return;
    // El foco al primer dato con error se prepara AL INICIO (INC-012).
    const enfocar = prepararFocoCampo();
    const r = await guardar();
    if (r.ok) {
      // «Guardar y ver permiso»: al detalle; si el servidor no dio el id, a la lista con el aviso de éxito.
      if (r.id) irTrasGuardar(rutaDetallePermiso(r.id, { volver: volverA !== "/panel/permisos" ? volverA : null }));
      else {
        enqueueSnackbar("Lo encuentras en la lista de permisos.", { variant: "info" });
        irTrasGuardar("/panel/permisos");
      }
      return;
    }
    const primero = (r.errores ?? []).map(campoDeError).find(Boolean);
    if (primero) {
      enfocar(primero, { desplazar: (el) => el.closest("[data-seccion-formulario]")?.scrollIntoView({ behavior: "smooth", block: "start" }) });
    }
  };
  const cancelar = () => confirmarSalida(({ reemplazar }) => (reemplazar ? router.replace(volverA) : router.push(volverA)), { navega: true });

  const empresas = empresasUsuario.map((e) => ({ value: String(e.id_empresa), label: e.nombre }));
  const empresaNombre = empresas.find((e) => e.value === String(f.idEmpresaSeleccionada))?.label ?? editItem?.empresa_nombre ?? "";
  // Después de intentar guardar se revisa en vivo: lo que ya se corrigió deja de marcarse.
  const errores = intento ? f.erroresVivos : [];
  const conError = new Set(errores.map(campoDeError).filter(Boolean));
  const errorDe = (id) => (conError.has(id) ? errores.find((m) => campoDeError(m) === id) : null);
  // Si el permiso está Aprobado, solo se puede pasar a Cancelado (solicitudPermisoController.actualizarEstado sincroniza
  // las asistencias). Su estado actual aparece en la lista para que se lea, pero no es un cambio.
  const aprobado = (editItem?.estado || form.estado) === "Aprobado";
  const estados = aprobado
    ? [{ value: "Aprobado", label: "Aprobado (como está)" }, { value: "Cancelado", label: "Cancelado" }]
    : ESTADOS.map((e) => ({ value: e, label: e }));
  const personas = f.empleados.map((e) => ({ value: e.id, label: e.nombre, detalle: e.puesto || null }));
  const sinEmpresa = !f.idEmpresaSeleccionada;

  // Dato destacado de «Cuándo»: días hábiles (con los días que trabaja la persona y los festivos) o las horas.
  const destacado = f.porHoras
    ? datoDestacado({ modalidad: "horas", ...datosPermisoHoras(form) })
    : datoDestacado({ modalidad: "dias" }, form.fecha_inicio && form.fecha_fin && form.fecha_fin >= form.fecha_inicio
      ? calcDiasTotalesYHabiles({ fechaInicio: form.fecha_inicio, fechaFin: form.fecha_fin, festivosSet: festivos, diasTrabajo: f.empleado?.dias_trabajo })
      : null);

  // «Horas no trabajadas» (permiso por horas de un tipo del catálogo, con motivo): va en el renglón de «Qué pasó».
  const horasNoTrabajadas = f.porHoras && f.parcial && f.ap.motivo ? { valor: f.ap.horas ?? "reponen", bloqueado: !f.ap.r.horasCambian, onChange: f.cambiarHoras } : null;
  // (01/12/2026, homologación de formularios) «Días que cubre» / «Permiso por horas» cierra el último renglón de «Cuándo»:
  // toma las columnas que queden libres (3 si va solo, como en días completos), así no queda un renglón a medias.
  const camposCuando = 1 + (f.porHoras
    ? 1 + (f.parcial ? 0 : 1) + (horasNoTrabajadas ? 1 : 0)
      + (form.tipo_horas && form.tipo_horas !== "llega_tarde" ? 1 : 0) + (form.tipo_horas && form.tipo_horas !== "sale_antes" ? 1 : 0)
    : 2);
  const spanResumen = { 0: "md:col-span-3", 1: "md:col-span-2", 2: "" }[camposCuando % 3];
  // Empresa: dato fijo (una sola o al editar) después de Persona; si se elige, va primero (de ella salen las personas).
  const empresaFija = isEdit || empresas.length <= 1;
  const campoEmpresa = empresaFija ? (
    <Dato etiqueta="Empresa" ayuda={isEdit ? "La empresa de un permiso ya creado no se cambia." : null}>{empresaNombre || "—"}</Dato>
  ) : (
    <CampoFormulario id="permiso-empresa" etiqueta="Empresa" obligatorio>
      {(p) => (empresas.length > MAXIMO_SIN_BUSCADOR
        ? <ListaConBuscador {...p} opciones={empresas} valor={f.idEmpresaSeleccionada} onCambio={f.cambiarEmpresa} vacio="Elige la empresa" buscar="Buscar empresa…" />
        : <Lista {...p} opciones={empresas} valor={f.idEmpresaSeleccionada} onCambio={f.cambiarEmpresa} vacio="Elige la empresa" />)}
    </CampoFormulario>
  );

  const titulo = isEdit ? "Editar permiso" : "Nuevo permiso";
  // (01/12/2026, estándar de editar; docs/estandar-editar.md) «← Permisos / Persona» y título «Editar permiso».
  const encabezado = (
    <EncabezadoFormulario
      volver={{ href: volverA, texto: volverA === "/panel/permisos" ? "Permisos" : "Volver" }}
      migas={isEdit ? (editItem?.empleado_nombre?.trim() || titulo) : "Nuevo"}
      titulo={titulo}
      estado={isEdit && editItem?.estado ? { tono: tonoEstado(editItem.estado), texto: editItem.estado } : null}
      subtitulo={isEdit
        ? `${editItem?.empleado_nombre ? `${editItem.empleado_nombre.trim()} · ` : ""}Actualiza la solicitud y su estado.`
        : "Llena los datos y guarda: al guardar te lleva al detalle del permiso."}
    />
  );
  const estadoBarra = errores.length ? (
    <span className="font-semibold text-red-600" data-estado-barra="errores">Faltan o hay que corregir {datos(errores.length)}</span>
  ) : f.sucio ? (
    <span className="font-semibold text-amber-700" data-sin-guardar data-estado-barra="sin-guardar">Tienes cambios sin guardar</span>
  ) : (
    <span data-estado-barra="listo">{isEdit ? "Sin cambios" : "Elige a la persona, qué pasó y cuándo"}</span>
  );
  const barra = (
    <BarraAccionesFormulario
      etiqueta="Guardar o cancelar"
      enRenglon
      aviso={estadoBarra}
      cancelar={{ onClick: cancelar, deshabilitado: f.loading }}
      // En celular se lee «Guardar» (cabe junto a Cancelar); el nombre accesible es siempre «Guardar y ver permiso».
      principal={{ clave: "guardar", etiqueta: "Guardar y ver permiso", texto: <span>Guardar<span className="max-sm:hidden"> y ver permiso</span></span>, onClick: alGuardar, cargando: f.loading }}
    />
  );

  return (
    <PaginaFormulario data-vista="formulario-permiso" data-modo={isEdit ? "editar" : "nuevo"} ancho="completo" encabezado={encabezado} barra={barra}>
      {errores.length ? (
        <div role="alert" data-errores-permiso className="flex flex-col gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-900">
          <p className="m-0 font-semibold">Corrige lo siguiente:</p>
          <ul className="m-0 list-disc space-y-1 pl-6">
            {errores.map((er, i) => <li key={`err-${i}`}>{er}</li>)}
          </ul>
        </div>
      ) : null}

      {/* (01/12/2026, maqueta «versión A» aprobada por el dueño) Campos «en línea» (solo línea abajo) con la etiqueta arriba,
          en 3 columnas (1 en celular): Persona (2) | Empresa ; Qué pasó | Motivo | Goce del día ; Duración | Fecha inicio o
          Día | Fecha fin, Tipo u Horas no trabajadas ; (por horas) Sale a las | Regresa a las | Permiso por horas ; (días)
          Días que cubre ; la nota a lo ancho ; Observaciones a lo ancho.
          (01/12/2026, homologación de formularios) Sin renglones a medias: en «Salir en medio turno» y los demás parciales
          el tercer lugar de «Razón» es el goce fijo del día (Día con goce) y el texto de «Otro» va a lo ancho; el resumen
          de «Cuándo» (Días que cubre / Permiso por horas) toma las columnas que queden libres en su renglón. */}
      <SeccionFormulario id={anclaSeccion("persona")} titulo="Persona" descripcion="A quién se le da el permiso." icono={CircleUser} columnas={1} className={GRILLA} data-panel="persona">
        {empresaFija ? null : campoEmpresa}
        <CampoFormulario id="permiso-empleado" etiqueta="Persona" obligatorio error={errorDe("permiso-empleado")} className={isEdit ? "" : "md:col-span-2"}
          ayuda={sinEmpresa ? "Primero elige la empresa." : null}>
          {(p) => <ListaConBuscador {...p} disabled={sinEmpresa} opciones={personas} valor={f.empleadoId} onCambio={f.setEmpleadoId}
            cargando={!sinEmpresa && !f.empleadosListos} vacio="Elige a la persona" buscar="Buscar por nombre o puesto…" sinResultados="Nadie con ese nombre." />}
        </CampoFormulario>
        {empresaFija ? campoEmpresa : null}
        {isEdit ? (
          <CampoFormulario id="permiso-estado" etiqueta="Estado de la solicitud"
            ayuda={aprobado ? "Un permiso aprobado solo se puede cancelar." : "Aprobar, rechazar o cancelar se aplica al guardar."}>
            {(p) => <Lista {...p} opciones={estados} valor={form.estado} onCambio={f.handleEstadoChange} />}
          </CampoFormulario>
        ) : null}
      </SeccionFormulario>

      <SeccionFormulario id={anclaSeccion("razon")} titulo="Razón del permiso" icono={MessageSquareText} columnas={1} data-panel="razon"
        descripcion="El motivo dice si el día es con o sin goce y qué pasa con las horas.">
        <CamposQuePaso variante="estandar" tipos={tiposPermiso} idTipo={form.id_tipo_permiso} onTipo={f.elegirTipo} motivos={f.dataMotivos}
          par={form.par} onPar={f.cambiarPar} errorMotivo={conError.has("permiso-motivo")} errorTipo={conError.has("permiso-que-paso")} />
        {errorDe("permiso-que-paso") || errorDe("permiso-motivo") ? (
          <p data-chico className="m-0 text-[12.5px] font-medium text-red-600">{errorDe("permiso-que-paso") ?? errorDe("permiso-motivo")}</p>
        ) : null}
      </SeccionFormulario>

      <SeccionFormulario id={anclaSeccion("cuando")} titulo="Cuándo" icono={CalendarDays} columnas={1} className={GRILLA} data-panel="cuando"
        descripcion={f.parcial ? "Este tipo es por horas: abarca parte del día." : "Días completos o unas horas de un día."}>
        {f.parcial ? (
          <Dato etiqueta="Duración" ayuda="Lo fija el tipo.">Por horas</Dato>
        ) : (
          <div className={CAMPO}>
            <span className={ETIQUETA} aria-hidden="true">Duración</span>
            <div className="flex w-full gap-1 rounded-xl bg-slate-100 p-1" role="radiogroup" aria-label="Duración del permiso" data-duracion>
              {DURACION.map(([valor, texto]) => (
                <button key={valor} type="button" role="radio" aria-checked={form.modalidad === valor}
                  onClick={() => setForm((x) => ({ ...x, modalidad: valor }))}
                  className={cn("h-7 flex-1 whitespace-nowrap rounded-lg px-3 text-[13px] transition-colors",
                    form.modalidad === valor ? "bg-white font-semibold text-slate-900 shadow-[0_1px_2px_rgba(11,16,51,0.08)]" : "font-medium text-slate-700 hover:text-slate-900")}>
                  {texto}
                </button>
              ))}
            </div>
          </div>
        )}
        {f.porHoras ? (
          <CamposPermisoHoras variante="estandar" form={form} setForm={setForm} tipoFijo={f.parcial}
            errores={{ dia: conError.has("permiso-dia"), tipo: conError.has("permiso-tipo-horas"), desde: conError.has("permiso-hora-desde"), hasta: conError.has("permiso-hora-hasta") }}
            horas={horasNoTrabajadas} />
        ) : (
          <>
            <CampoFormulario id="permiso-fecha-inicio" etiqueta="Fecha inicio" obligatorio error={errorDe("permiso-fecha-inicio")}>
              {(p) => <input {...p} type="date" value={form.fecha_inicio} onChange={(e) => setForm((x) => ({ ...x, fecha_inicio: e.target.value }))} />}
            </CampoFormulario>
            <CampoFormulario id="permiso-fecha-fin" etiqueta="Fecha fin" obligatorio error={errorDe("permiso-fecha-fin")}>
              {(p) => <input {...p} type="date" value={form.fecha_fin} min={form.fecha_inicio || undefined} onChange={(e) => setForm((x) => ({ ...x, fecha_fin: e.target.value }))} />}
            </CampoFormulario>
          </>
        )}
        {/* Lo que cubre el permiso (días hábiles u horas) como un dato más de la grilla (antes una caja aparte a la derecha). */}
        <Dato etiqueta={f.porHoras ? "Permiso por horas" : "Días que cubre"} data-dato-permiso className={spanResumen}
          ayuda={[
            destacado.valor !== "—" ? destacado.detalle : (f.porHoras ? "Elige el día y las horas." : "Elige las fechas."),
            !f.porHoras && !f.empleado && destacado.valor !== "—" ? "Sin domingos ni festivos." : null,
          ].filter(Boolean).join(" · ") || null}>
          {destacado.valor !== "—"
            ? <span className="font-semibold tabular-nums" data-valor-destacado>{[destacado.valor, destacado.sufijo].filter(Boolean).join(" ")}</span>
            : <span className="italic text-slate-500">—</span>}
        </Dato>
        {errorDe("permiso-tratamiento") ? <p data-chico className="order-last col-span-full m-0 text-[12.5px] font-medium text-red-600">{errorDe("permiso-tratamiento")}</p> : null}
      </SeccionFormulario>

      <SeccionFormulario id={anclaSeccion("observaciones")} titulo="Observaciones" icono={StickyNote} columnas={1} data-panel="observaciones"
        descripcion="Opcional. Se ve en el detalle y en el PDF del permiso.">
        <CampoFormulario id="permiso-observaciones" etiqueta="Observaciones" className={RENGLON_COMPLETO}>
          {(p) => <textarea {...p} rows={3} className={cn(p.className, CLASE_TEXTO_LARGO)} placeholder="Describe el motivo del permiso…"
            value={form.motivo} onChange={(e) => setForm((x) => ({ ...x, motivo: e.target.value }))} />}
        </CampoFormulario>
        {isEdit && form.estado !== editItem?.estado ? (
          <Nota tono="aviso" data-cambio-estado>Al guardar, el permiso pasa de «{editItem?.estado}» a «{form.estado}».</Nota>
        ) : null}
      </SeccionFormulario>

      {/* Ventanita requerida si se intenta cancelar con días ya pasados (una sola decisión: se queda como ventana). */}
      <PermisoCancelacionDiasPasadosDialog
        open={f.openCancelDiasPasados}
        setOpen={f.cambiarVentanaDiasPasados}
        fechasPasadas={f.fechasPasadasPendientes}
        tiposRegistro={f.tiposRegistro}
        festivosSet={festivos}
        onConfirm={f.confirmarDiasPasados}
      />
    </PaginaFormulario>
  );
}
