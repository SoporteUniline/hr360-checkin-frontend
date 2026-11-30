"use client";

// Vista de detalle del permiso, SOLO LECTURA (28/11/2026, ESTILO ADAMIA, mockup «EstiloDetalle», como el detalle del
// contrato). Antes era la ventana PermisoViewDialog (el ícono del ojo); las funciones son las mismas (datos, PDF e
// imprimir) más las acciones que ya existían en la lista: Aprobar y Rechazar (si está Pendiente), Editar y Eliminar.
//   Encabezado: la persona, su estado (etiqueta redonda), el tipo y las fechas; las acciones a la derecha (una sola
//   azul: Aprobar si está pendiente; si no, Editar). En celular, barra fija abajo con «Más acciones».
//   Tarjetas: Persona · Razón y goce · Cuándo (los días hábiles o las horas en grande) · Observaciones y seguimiento
//   (quién lo cambió por última vez y cuándo, solicitado el…).
// Los datos salen de GET /solicitudes-permiso/:id (revisa la empresa y da el goce DEL PERMISO, INC-PERMISO-001 del
// backend). Los días, de src/lib/permisosDias.js; el texto de las horas, de src/lib/asistencia/permisoHoras.mjs.
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR, { useSWRConfig } from "swr";
import { useSnackbar } from "notistack";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { CalendarDays, CircleUser, Download, Loader2, MessageSquareText, MoreHorizontal, Printer, StickyNote, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { BarraAccionesMovil, BotonAccion, EspacioBarraMovil } from "@/components/detalle";
import SeccionDetalle, { DatoDetalle, DatoDestacado, ListaDetalle } from "@/components/detalle/SeccionDetalle";
import { EncabezadoPagina, EtiquetaEstado } from "@/components/formulario";
import { NombreEmpleado } from "@/components/empleado/FichaEmpleado";
import { fetcherWithToken } from "@/lib/fetcher";
import { formatDateDMY, formatDateDMYTime } from "@/lib/formatDate";
import { permisosApi } from "@/lib/permisosApi";
import { calcDiasTotalesYHabiles } from "@/lib/permisosDias";
import { HORAS_TXT, goceDe } from "@/lib/asistencia/tiposGoce.mjs";
import { horarioPermiso } from "@/lib/asistencia/permisoHoras.mjs";
import { rutaDeRegreso } from "@/lib/formulario/rutaRegreso.mjs";
import { RUTA_PERMISOS, rutaEditarPermiso, rutaDetallePermiso } from "@/lib/permisos/paginaPermiso.mjs";
import { datoDestacado, folio, nombreTipo, tonoEstado } from "@/lib/permisos/detallePermiso.mjs";
import usePermisoAEditar from "../formulario/usePermisoAEditar";
import PermisoDeleteDialog from "../PermisoDeleteDialog";
import { construirPdfPermiso, imprimirPDF, useMarcaPermiso } from "../pdfPermiso";
import IconoTipo from "../IconoTipo";
dayjs.extend(utc);
dayjs.extend(timezone);

const ZONA = "America/Mexico_City";
const fechaHora = (v) => (v ? formatDateDMYTime(dayjs.tz(v, ZONA)) : null);
const rango = (p) => {
  if (!p?.fecha_inicio) return "—";
  const fin = p.fecha_fin && String(p.fecha_fin).slice(0, 10) !== String(p.fecha_inicio).slice(0, 10) ? p.fecha_fin : null;
  return fin ? `Del ${formatDateDMY(p.fecha_inicio)} al ${formatDateDMY(fin)}` : `El ${formatDateDMY(p.fecha_inicio)}`;
};

export default function DetallePermiso({ id }) {
  const router = useRouter();
  const q = useSearchParams();
  const volverA = rutaDeRegreso(q.get("volver"), RUTA_PERMISOS);
  const { enqueueSnackbar } = useSnackbar();
  const { mutate } = useSWRConfig();
  const { dataUser } = useAuth() ?? {};
  const { cargando, permiso: p, error, recargar } = usePermisoAEditar(id);
  const [cambiando, setCambiando] = useState(null); // "Aprobado" | "Rechazado" mientras se manda
  const [borrar, setBorrar] = useState(false);
  const [pdf, setPdf] = useState(null); // "descargar" | "imprimir"
  const { empresaData, logoDataUrl } = useMarcaPermiso(p, dataUser);

  // Festivos de la empresa del permiso (los días hábiles, igual que la tabla y el PDF).
  const { data: festivosResp } = useSWR(p?.id_empresa ? `/checador/holidays/${p.id_empresa}?page=1&limit=5000&filter=` : null, fetcherWithToken);
  const festivosSet = useMemo(() => new Set((festivosResp?.festivos || []).filter((x) => x?.fecha).map((x) => String(x.fecha).slice(0, 10))), [festivosResp]);
  const esVacaciones = /vacacion/i.test(String(p?.tipo_permiso_nombre ?? ""));
  // Saldo de vacaciones (si el permiso es de vacaciones): el mismo endpoint que usa la app del jefe.
  const { data: saldoResp } = useSWR(p && esVacaciones ? `/checador/vacaciones/saldo/${p.id_empleado}` : null, fetcherWithToken);

  const refrescarListas = () => mutate((clave) => typeof clave === "string" && clave.startsWith("/checador/solicitudes-permiso"));
  const cambiarEstado = async (estado) => {
    if (cambiando) return;
    setCambiando(estado);
    try {
      // El mismo endpoint y lo mismo que manda la lista (aprobar o rechazar en un clic).
      await permisosApi.actualizarEstado(p.id, estado, dataUser?.id_usuario ?? null);
      enqueueSnackbar(estado === "Aprobado" ? "Permiso aprobado" : "Permiso rechazado", { variant: "success" });
      recargar();
      refrescarListas();
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.error || "No se pudo actualizar el permiso", { variant: "error" });
    } finally {
      setCambiando(null);
    }
  };
  const hacerPdf = async (modo) => {
    setPdf(modo);
    try {
      await new Promise((r) => setTimeout(r, 0)); // que se pinte «Preparando…»
      const { doc, nombreArchivo } = await construirPdfPermiso({ item: p, empresaData, logoDataUrl, dataUser, festivosSet });
      if (modo === "imprimir") await imprimirPDF(doc, nombreArchivo);
      else doc.save(nombreArchivo);
    } catch (e) {
      console.error(e);
      enqueueSnackbar("No se pudo preparar el PDF.", { variant: "error" });
    } finally {
      setPdf(null);
    }
  };

  if (cargando) {
    return <div className="flex items-center justify-center gap-2 py-24 text-cuerpo text-texto-secundario" role="status"><Loader2 className="size-6 animate-spin" aria-hidden="true" /> Cargando permiso…</div>;
  }
  if (error || !p) {
    const st = error?.response?.status;
    return (
      <div className="mx-auto flex max-w-xl flex-col items-start gap-3 py-16 text-cuerpo text-texto" role="alert" data-vista="detalle-permiso-error">
        <h1 className="m-0 font-titulo text-[24px] font-bold text-navy">{st === 404 ? "No encontramos este permiso" : st === 403 ? "No tienes acceso a este permiso" : "No se pudo abrir el permiso"}</h1>
        <p className="m-0 text-texto-secundario">{st === 404 ? "Puede que se haya borrado o que sea de otra empresa." : error?.response?.data?.error || "Intenta de nuevo en un momento."}</p>
        <Link href={volverA} className="inline-flex min-h-12 items-center font-semibold text-brand">‹ Volver a Permisos</Link>
      </div>
    );
  }

  const pendiente = p.estado === "Pendiente";
  const nombre = String(p.empleado_nombre ?? "").trim() || `Empleado ${p.id_empleado}`;
  const empresa = (dataUser?.empresas_detalle ?? []).find((e) => String(e.id_empresa) === String(p.id_empresa))?.nombre ?? empresaData?.nombre_empresa ?? p.empresa_nombre;
  const porHoras = p.modalidad === "horas";
  const dias = calcDiasTotalesYHabiles({ fechaInicio: p.fecha_inicio, fechaFin: p.fecha_fin, festivosSet, diasTrabajo: p.dias_trabajo });
  const destacado = datoDestacado(p, dias);
  const goce = goceDe(p.goce ?? p.goce_sueldo);
  const saldo = saldoResp?.saldo && String(saldoResp.saldo.id_empleado ?? p.id_empleado) === String(p.id_empleado) ? saldoResp.saldo : null;
  const aqui = rutaDetallePermiso(p.id);

  // Acciones que ya existían (lista y ventana): una sola principal azul.
  const aprobar = pendiente ? { clave: "aprobar", texto: "Aprobar", tipo: "primaria", onClick: () => cambiarEstado("Aprobado"), cargando: cambiando === "Aprobado", deshabilitada: Boolean(cambiando) } : null;
  const rechazar = pendiente ? { clave: "rechazar", texto: "Rechazar", tipo: "contorno", onClick: () => cambiarEstado("Rechazado"), cargando: cambiando === "Rechazado", deshabilitada: Boolean(cambiando) } : null;
  const editar = { clave: "editar", texto: "Editar", tipo: pendiente ? "contorno" : "primaria", href: rutaEditarPermiso(p.id, { volver: aqui }) };
  const descargar = { clave: "descargar-pdf", texto: pdf === "descargar" ? "Preparando…" : "Descargar PDF", tipo: "contorno", onClick: () => hacerPdf("descargar"), cargando: pdf === "descargar", deshabilitada: Boolean(pdf) };
  const imprimir = { clave: "imprimir", texto: pdf === "imprimir" ? "Preparando…" : "Imprimir", tipo: "contorno", onClick: () => hacerPdf("imprimir"), cargando: pdf === "imprimir", deshabilitada: Boolean(pdf) };
  const eliminar = { clave: "eliminar", texto: "Eliminar", tipo: "peligro", onClick: () => setBorrar(true) };
  // En escritorio, a la vista: Editar, Rechazar y Aprobar; PDF, imprimir y eliminar en «Más» (el título no se aprieta).
  const escritorio = [editar.tipo === "primaria" ? null : editar, rechazar, aprobar ?? editar].filter(Boolean);
  const principal = aprobar ?? editar;

  const linea = (
    <>
      Folio <b className="text-texto">{folio(p.id)}</b> · <span data-tipo-encabezado>{nombreTipo(p)}</span> · {rango(p)}
      {porHoras ? <> · {horarioPermiso(p)}</> : null}
    </>
  );

  return (
    <div className="-m-5 flex min-h-[calc(100dvh-4rem)] flex-col gap-5 bg-white px-4 pb-6 pt-5 text-cuerpo text-texto lg:gap-[22px] lg:px-10 lg:pt-7" data-vista="detalle-permiso" data-estilo="adamia">
      <EncabezadoPagina
        volver={{ href: volverA, texto: volverA === RUTA_PERMISOS ? "Permisos" : "Volver" }}
        titulo={nombre}
        junto={<EtiquetaEstado tono={tonoEstado(p.estado)} data-estado-permiso={p.estado}>{p.estado || "—"}</EtiquetaEstado>}
        descripcion={linea}
        acciones={(
          <div role="toolbar" aria-label="Acciones del permiso" className="hidden flex-wrap items-center gap-2.5 lg:flex lg:justify-end">
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" data-accion="mas" disabled={Boolean(pdf)}>
                  {pdf ? <Loader2 className="animate-spin" aria-hidden="true" /> : <MoreHorizontal aria-hidden="true" />} {pdf ? "Preparando…" : "Más"}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-52">
                <DropdownMenuItem onSelect={() => hacerPdf("descargar")} className="min-h-11 text-[15px]" data-accion="descargar-pdf"><Download aria-hidden="true" /> Descargar PDF</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => hacerPdf("imprimir")} className="min-h-11 text-[15px]" data-accion="imprimir"><Printer aria-hidden="true" /> Imprimir</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setBorrar(true)} className="min-h-11 text-[15px] text-peligro-texto focus:text-peligro-texto" data-accion="eliminar"><Trash2 aria-hidden="true" /> Eliminar</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {escritorio.map((a) => <BotonAccion key={a.clave} accion={a} />)}
          </div>
        )}
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <SeccionDetalle titulo="Persona" subtitulo="A quién se le dio el permiso" icono={CircleUser} data-tarjeta="persona"
          accion={<Link href={`/panel/empleados?id=${p.id_empleado}`} className="inline-flex min-h-boton items-center font-semibold text-brand no-underline hover:text-brand-hover">Ver ficha →</Link>}>
          <ListaDetalle columnas={2}>
            <DatoDetalle etiqueta="Nombre"><NombreEmpleado id={p.id_empleado}>{nombre}</NombreEmpleado></DatoDetalle>
            <DatoDetalle etiqueta="Empresa" valor={empresa} />
            <DatoDetalle etiqueta="Puesto" valor={p.puesto && p.puesto !== "—" ? p.puesto : null} />
            <DatoDetalle etiqueta="Área" valor={p.departamento} />
          </ListaDetalle>
        </SeccionDetalle>

        <SeccionDetalle titulo="Razón y goce" subtitulo="Qué pasó y si se paga" icono={MessageSquareText} data-tarjeta="razon">
          <ListaDetalle columnas={2}>
            <DatoDetalle etiqueta="Qué pasó">
              <span className="inline-flex items-center gap-2"><IconoTipo permiso={p} />{nombreTipo(p)}</span>
            </DatoDetalle>
            <DatoDetalle etiqueta="Motivo" valor={p.motivo_permiso} />
            <DatoDetalle etiqueta="Goce del día" data-goce-detalle>
              {goce ? <EtiquetaEstado tono={goce === "con" ? "exito" : "neutro"}>{goce === "con" ? "Con goce" : "Sin goce"}</EtiquetaEstado> : null}
            </DatoDetalle>
            {porHoras ? (
              <DatoDetalle etiqueta="Horas no trabajadas"
                valor={p.horas_no_trabajadas ? HORAS_TXT[p.horas_no_trabajadas] : p.tratamiento === "rebaja" ? "Se rebajan" : p.tratamiento === "repone" ? "Se reponen" : null} />
            ) : null}
          </ListaDetalle>
        </SeccionDetalle>

        <SeccionDetalle titulo="Cuándo" subtitulo={porHoras ? "Unas horas de un día" : "Días que cubre"} icono={CalendarDays} data-tarjeta="cuando">
          <DatoDestacado etiqueta={porHoras ? "Permiso por horas" : "Días hábiles"} valor={destacado.valor} sufijo={destacado.sufijo} data-dias-destacado
            pastilla={saldo?.dias_disponibles != null ? { tono: Number(saldo.dias_disponibles) < 0 ? "error" : "info", texto: `Le quedan ${saldo.dias_disponibles} días de vacaciones` } : null} />
          <ListaDetalle columnas={2}>
            <DatoDetalle etiqueta={porHoras ? "Día" : "Inicio"} valor={p.fecha_inicio ? formatDateDMY(p.fecha_inicio) : null} />
            {porHoras ? <DatoDetalle etiqueta="Horario" valor={horarioPermiso(p)} /> : <DatoDetalle etiqueta="Fin" valor={p.fecha_fin ? formatDateDMY(p.fecha_fin) : null} />}
            {porHoras ? null : <DatoDetalle etiqueta="Días totales" valor={String(dias.diasTotales)} />}
          </ListaDetalle>
        </SeccionDetalle>

        <SeccionDetalle titulo="Observaciones y seguimiento" subtitulo="Lo que se anotó y quién lo movió" icono={StickyNote} data-tarjeta="seguimiento">
          <ListaDetalle columnas={2}>
            <DatoDetalle etiqueta="Observaciones" className="@[22rem]:col-span-2" valor={p.motivo ? <span className="whitespace-pre-wrap">{p.motivo}</span> : null} />
            {p.notas ? <DatoDetalle etiqueta="Nota interna" className="@[22rem]:col-span-2" valor={<span className="whitespace-pre-wrap">{p.notas}</span>} /> : null}
            <DatoDetalle etiqueta="Solicitado el" valor={fechaHora(p.marca_tiempo)} />
            <DatoDetalle etiqueta={p.estado === "Aprobado" ? "Último cambio (aprobado)" : p.estado === "Rechazado" ? "Último cambio (rechazado)" : "Último cambio"}
              valor={p.actualizado_por_nombre || p.fecha_actualizacion ? [p.actualizado_por_nombre?.trim(), fechaHora(p.fecha_actualizacion)].filter(Boolean).join(" · ") : null} data-ultimo-cambio />
          </ListaDetalle>
        </SeccionDetalle>
      </div>
      <EspacioBarraMovil />

      <BarraAccionesMovil
        primaria={principal}
        secundaria={pendiente ? rechazar : descargar}
        mas={[pendiente ? editar : null, pendiente ? descargar : null, imprimir, eliminar].filter(Boolean)}
      />

      <PermisoDeleteDialog open={borrar} setOpen={setBorrar} deleteId={p.id}
        onDeleted={() => { refrescarListas(); router.push(volverA); }} />
    </div>
  );
}
