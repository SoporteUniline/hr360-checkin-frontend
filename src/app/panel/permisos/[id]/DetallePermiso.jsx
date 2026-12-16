"use client";

// Ficha del permiso, ESTÁNDAR DE FICHAS ADAMIA (01/12/2026, docs/estandar-fichas.md; maqueta «Empleados homologado»).
// Antes: tarjetas Persona · Razón y goce · Cuándo · Observaciones (28/11/2026). Las funciones son las mismas: datos,
// PDF (descargar e imprimir), Aprobar y Rechazar (si está Pendiente), Editar y Eliminar.
//   EncabezadoFicha: «← Permisos / Persona», iniciales, nombre, estado (etiqueta) y el tipo con folio y fechas.
//     A la vista: Aprobar y Rechazar (solo Pendiente) y Editar (primario); en «⋯»: Descargar PDF, Imprimir y Eliminar.
//   FranjaDatos: Tipo, Inicio/Día, Fin u Horario, Días totales, Días hábiles (o la duración por horas), Unidad y
//     Departamento.
//   (02/12/2026, maqueta «¿A qué sales?») «Sale y regresa» aprobado con `tiempo_real`: la franja dice Pidió / Salió /
//     Fuera / A su cuenta de horas y la sección «Su día» dibuja la línea (pidió, estuvo fuera, comida).
//   Secciones planas (SeccionFicha + Campos/Campo, 13 px): Persona · Motivo y goce · Fechas y horario ·
//     Observaciones y seguimiento (quién lo cambió por última vez y cuándo, solicitado el…).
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
import { Loader2, Printer } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { Campo, Campos, EncabezadoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { etiqueta } from "@/components/tabla/estandar/estilos";
import { NombreEmpleado } from "@/components/empleado/FichaEmpleado";
import { fetcherWithToken } from "@/lib/fetcher";
import { formatDateDMY, formatDateDMYTime } from "@/lib/formatDate";
import { permisosApi, rutaFestivosPermisos } from "@/lib/permisosApi";
import { calcDiasTotalesYHabiles } from "@/lib/permisosDias";
import { HORAS_TXT, goceDe } from "@/lib/asistencia/tiposGoce.mjs";
import { franjaTiempoReal, horarioPermiso } from "@/lib/asistencia/permisoHoras.mjs";
import { rutaDeRegreso } from "@/lib/formulario/rutaRegreso.mjs";
import { RUTA_PERMISOS, rutaEditarPermiso, rutaDetallePermiso } from "@/lib/permisos/paginaPermiso.mjs";
import { datoDestacado, folio, nombreTipo, tonoEstado } from "@/lib/permisos/detallePermiso.mjs";
import usePermisoAEditar from "../formulario/usePermisoAEditar";
import PermisoDeleteDialog from "../PermisoDeleteDialog";
import { construirPdfPermiso, imprimirPDF, useMarcaPermiso } from "../pdfPermiso";
import IconoTipo from "../IconoTipo";
import LineaDiaPermiso from "./LineaDiaPermiso";
import { mensajeDeAccion } from "@/lib/cargaSegura.mjs"; // (16/12/2026, INC descargas cortadas)
dayjs.extend(utc);
dayjs.extend(timezone);

const ZONA = "America/Mexico_City";
const fechaHora = (v) => (v ? formatDateDMYTime(dayjs.tz(v, ZONA)) : null);
const rango = (p) => {
  if (!p?.fecha_inicio) return "—";
  const fin = p.fecha_fin && String(p.fecha_fin).slice(0, 10) !== String(p.fecha_inicio).slice(0, 10) ? p.fecha_fin : null;
  return fin ? `Del ${formatDateDMY(p.fecha_inicio)} al ${formatDateDMY(fin)}` : `El ${formatDateDMY(p.fecha_inicio)}`;
};

// Unidad del permiso (los mismos campos que la columna Unidad de la tabla).
const unidadDe = (p) => p?.unidad_negocio || p?.nombre_sucursal || p?.sucursal || p?.nombre_empresa || p?.empresa_nombre || "";
const iniciales = (nombre) => String(nombre).split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();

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
  const { data: festivosResp } = useSWR(p?.id_empresa ? rutaFestivosPermisos(p.id_empresa) : null, fetcherWithToken);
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
      enqueueSnackbar(mensajeDeAccion(e, "No se pudo preparar el PDF."), { variant: "error" });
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
  const unidad = unidadDe(p);
  const departamento = p.departamento && p.departamento !== "—" ? p.departamento : null;
  const horario = porHoras ? horarioPermiso(p) : "";
  const horasNoTrabajadas = p.horas_no_trabajadas ? HORAS_TXT[p.horas_no_trabajadas] : p.tratamiento === "rebaja" ? "Se rebajan" : p.tratamiento === "repone" ? "Se reponen" : null;
  const ultimoCambio = p.actualizado_por_nombre || p.fecha_actualizacion
    ? [p.actualizado_por_nombre?.trim(), fechaHora(p.fecha_actualizacion)].filter(Boolean).join(" · ") : null;
  const real = porHoras ? franjaTiempoReal(p, p.tiempo_real) : null;
  const duracion = destacado.valor && destacado.valor !== "—"
    ? <span data-dias-destacado>{destacado.valor}{destacado.sufijo ? ` ${destacado.sufijo}` : ""}</span> : null;

  // A la vista: Aprobar y Rechazar (solo si está Pendiente) y Editar (primario). Lo demás en «⋯».
  const acciones = (
    <>
      {pendiente ? (
        <>
          <BotonTexto accion="aprobar" onClick={() => cambiarEstado("Aprobado")} disabled={Boolean(cambiando)} data-accion="aprobar">
            {cambiando === "Aprobado" ? "Aprobando…" : "Aprobar"}
          </BotonTexto>
          <BotonTexto accion="rechazar" onClick={() => cambiarEstado("Rechazado")} disabled={Boolean(cambiando)} data-accion="rechazar">
            {cambiando === "Rechazado" ? "Rechazando…" : "Rechazar"}
          </BotonTexto>
        </>
      ) : null}
      <BotonTexto accion="editar" variante="primario" href={rutaEditarPermiso(p.id, { volver: aqui })} data-accion="editar" />
      {pdf ? <span className="inline-flex items-center gap-1.5 text-[13px] text-slate-500" role="status"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Preparando PDF…</span> : null}
    </>
  );
  const menu = [
    { accion: "descargar", etiqueta: "Descargar PDF", onClick: () => hacerPdf("descargar"), disabled: Boolean(pdf) },
    { accion: "imprimir", etiqueta: "Imprimir", Icono: Printer, onClick: () => hacerPdf("imprimir"), disabled: Boolean(pdf) },
    { accion: "eliminar", onClick: () => setBorrar(true) },
  ];

  return (
    <div className="space-y-5 text-slate-800" data-vista="detalle-permiso" data-estilo="ficha-estandar" data-estado-permiso={p.estado || ""}>
      <EncabezadoFicha
        volver={{ href: volverA, texto: volverA === RUTA_PERMISOS ? "Permisos" : "Volver" }}
        titulo={nombre}
        iniciales={iniciales(nombre)}
        estado={{ tono: tonoEstado(p.estado), texto: p.estado || "—" }}
        subtitulo={<><span data-tipo-encabezado>{nombreTipo(p)}</span> · Folio {folio(p.id)} · {rango(p)}{horario ? <> · {horario}</> : null}</>}
        acciones={acciones}
        menu={menu}
      />

      {real ? <FranjaDatos datos={real} data-franja-tiempo-real /> : <FranjaDatos datos={[
        { etiqueta: "Tipo", valor: nombreTipo(p) },
        { etiqueta: porHoras ? "Día" : "Inicio", valor: p.fecha_inicio ? formatDateDMY(p.fecha_inicio) : null },
        porHoras ? { etiqueta: "Horario", valor: horario || null } : { etiqueta: "Fin", valor: p.fecha_fin ? formatDateDMY(p.fecha_fin) : null },
        porHoras ? null : { etiqueta: "Días totales", valor: String(dias.diasTotales), destacado: true },
        { etiqueta: porHoras ? "Duración" : "Días hábiles", valor: porHoras ? duracion : <span data-dias-destacado>{dias.diasHabiles}</span>, destacado: true },
        { etiqueta: "Unidad", valor: unidad || null },
        { etiqueta: "Departamento", valor: departamento },
      ]} />}

      <div className="space-y-5" data-secciones-permiso>
        {real ? (
          <SeccionFicha titulo="Su día" primera data-su-dia
            subtitulo="Cuenta lo que realmente estuvo fuera, con el tratamiento del permiso. Su comida no cuenta.">
            <LineaDiaPermiso permiso={p} tiempoReal={p.tiempo_real} />
          </SeccionFicha>
        ) : null}
        <SeccionFicha titulo="Persona" primera={!real}
          acciones={<Link href={`/panel/empleados?id=${p.id_empleado}`} className="text-[13px] font-semibold text-[#2563eb] hover:underline">Ver ficha →</Link>}>
          <Campos columnas={4}>
            <Campo etiqueta="Nombre"><NombreEmpleado id={p.id_empleado}>{nombre}</NombreEmpleado></Campo>
            <Campo etiqueta="Empresa" valor={empresa} />
            <Campo etiqueta="Puesto" valor={p.puesto && p.puesto !== "—" ? p.puesto : null} />
            <Campo etiqueta="Departamento" valor={departamento} />
          </Campos>
        </SeccionFicha>

        <SeccionFicha titulo="Motivo y goce">
          <Campos columnas={4}>
            <Campo etiqueta="Qué pasó">
              <span className="inline-flex items-center gap-2"><IconoTipo permiso={p} className="h-4 w-4" />{nombreTipo(p)}</span>
            </Campo>
            <Campo etiqueta="Motivo" valor={p.motivo_permiso} />
            <Campo etiqueta="Goce del día">
              {goce ? <span className={etiqueta(goce === "con" ? "exito" : "neutro")} data-goce-detalle>{goce === "con" ? "Con goce" : "Sin goce"}</span> : null}
            </Campo>
            {porHoras ? <Campo etiqueta="Horas no trabajadas" valor={horasNoTrabajadas} /> : null}
          </Campos>
        </SeccionFicha>

        <SeccionFicha titulo={porHoras ? "Fecha y horario" : "Fechas"}>
          <Campos columnas={4}>
            <Campo etiqueta={porHoras ? "Día" : "Inicio"} valor={p.fecha_inicio ? formatDateDMY(p.fecha_inicio) : null} />
            {porHoras ? <Campo etiqueta="Horario" valor={horario || null} /> : <Campo etiqueta="Fin" valor={p.fecha_fin ? formatDateDMY(p.fecha_fin) : null} />}
            {porHoras
              ? <Campo etiqueta="Duración" valor={destacado.valor !== "—" ? [destacado.valor, destacado.sufijo].filter(Boolean).join(" ") : null} />
              : <Campo etiqueta="Días hábiles" valor={[destacado.valor, destacado.sufijo, destacado.detalle].filter(Boolean).join(" ")} />}
            {saldo?.dias_disponibles != null ? (
              <Campo etiqueta="Saldo de vacaciones" tono={Number(saldo.dias_disponibles) < 0 ? "error" : null}>
                <span data-saldo-vacaciones>Le quedan {saldo.dias_disponibles} días</span>
              </Campo>
            ) : null}
          </Campos>
        </SeccionFicha>

        <SeccionFicha titulo="Observaciones y seguimiento">
          <Campos columnas={2}>
            <Campo etiqueta="Observaciones" valor={p.motivo ? <span className="whitespace-pre-wrap">{p.motivo}</span> : null} />
            {p.notas ? <Campo etiqueta="Nota interna" valor={<span className="whitespace-pre-wrap">{p.notas}</span>} /> : null}
            <Campo etiqueta="Solicitado el" valor={fechaHora(p.marca_tiempo)} />
            <Campo etiqueta={p.estado === "Aprobado" ? "Último cambio (aprobado)" : p.estado === "Rechazado" ? "Último cambio (rechazado)" : "Último cambio"}
              valor={ultimoCambio ? <span data-ultimo-cambio>{ultimoCambio}</span> : null} />
          </Campos>
        </SeccionFicha>
      </div>

      <PermisoDeleteDialog open={borrar} setOpen={setBorrar} deleteId={p.id}
        onDeleted={() => { refrescarListas(); router.push(volverA); }} />
    </div>
  );
}
