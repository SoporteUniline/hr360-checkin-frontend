"use client";

// Vista de detalle del contrato, SOLO LECTURA. (28/11/2026, ESTILO ADAMIA aprobado por el dueño, mockup «EstiloDetalle»)
// Página blanca; encabezado con la persona, el ESTADO CALCULADO con la fecha de fin (Vigente, Por vencer ≤ 30 días,
// Vencido, Terminado), folio, tipo, vigencia y firma, y a la derecha las acciones que YA existían (ver documento, editar,
// firmar, descargar, terminar y renovar; una sola principal azul). Debajo, la franja «Este contrato necesita atención»
// SOLO si aplica (vencido, sin firmar, sueldo menor al mínimo, vacaciones bajo la ley y los avisos del servidor), las
// cuatro tarjetas (Persona y puesto · Sueldo y pago · Jornada y horario · Prestaciones) con el dato principal en grande y,
// abajo, pestañas: Historial, Firmas, Convenios de sueldo y Documento. Antes (27/11/2026, maqueta «Main») eran tarjetas
// blancas en tres columnas con el documento a la derecha; las funciones son las mismas (docs/vistas-de-detalle.md).
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { AlertTriangle, Banknote, CircleUser, Clock, Gift, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { BarraAccionesMovil, BotonAccion, EspacioBarraMovil, LineaDeTiempo, EstadoFirma } from "@/components/detalle";
import SeccionDetalle, { DatoDetalle, DatoDestacado, ListaDetalle } from "@/components/detalle/SeccionDetalle";
import { EncabezadoPagina, EtiquetaEstado } from "@/components/formulario";
import EvidenciaFirma from "@/components/firma/EvidenciaFirma";
import { contratosApi } from "@/lib/contratosApi";
import { htmlToPdf } from "@/lib/htmlToPdf";
import { nombreArchivoPdf } from "@/lib/nombreArchivo.mjs";
import { limpiarHtmlContrato } from "@/lib/contratos/htmlContrato.mjs";
import {
  TIPOS, estaCerrado, vigenciaTexto, firmaResumen, firmantes, accionPrimaria, ETIQUETA_ACCION, lineaDeTiempo, estadoCalculado, avisosDetalle,
  sueldoTarjeta, sueldoDesglose, dinero, porPeriodo, fechaCorta, mensajeDeError,
} from "@/lib/contratos/detalleContrato.mjs";
import { partirHorario } from "@/lib/contratos/formularioContrato.mjs";
import { revisarSalarioMinimo } from "@/lib/contratos/condicionesContrato.mjs";
import { cn } from "@/lib/utils";
import useSalarioMinimo from "../useSalarioMinimo";
import { ConvenioDialog, RenovarDialog, TerminarDialog, FirmarEmpresaDialog, MandarAFirmarDialog } from "./DialogosContrato";

const separarPrestaciones = (t) => String(t ?? "").split(/\s*(?:,|;|\n|\by\b)\s*/i).map((x) => x.trim()).filter(Boolean);
const hoyMx = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
const mayuscula = (t) => (t ? `${String(t).charAt(0).toUpperCase()}${String(t).slice(1)}` : "");
const PESTANAS = [
  { clave: "historial", texto: "Historial" },
  { clave: "firmas", texto: "Firmas" },
  { clave: "convenios", texto: "Convenios de sueldo" },
  { clave: "documento", texto: "Documento" },
];
const LINK = "font-semibold text-brand underline underline-offset-2 hover:text-brand-hover";

export default function DetalleContrato({ id }) {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const { dataUser } = useAuth() ?? {};
  const [dialogo, setDialogo] = useState(null);
  const [descargando, setDescargando] = useState(false);
  const [pestana, setPestana] = useState("historial");
  const pestanas = useRef(null);
  const { data, error, isLoading, mutate } = useSWR(id ? ["contrato-detalle", id] : null, () => contratosApi.detalle(id), { revalidateOnFocus: false });
  const { data: doc, mutate: mutarDoc } = useSWR(id ? ["contrato-documento", id] : null, () => contratosApi.documento(id), { revalidateOnFocus: false });

  const c = data?.contrato;
  const firma = data?.firma;
  const hoy = hoyMx();
  const minimo = useSalarioMinimo(c?.id_empresa, hoy);
  const quien = [dataUser?.nombre, dataUser?.apellido_paterno].filter(Boolean).join(" ") || null;
  const actualizar = (mensaje) => {
    setDialogo(null);
    if (mensaje) enqueueSnackbar(mensaje, { variant: "success" });
    mutate();
    mutarDoc();
  };
  // «Ver documento» (también desde el formulario: /panel/contratos/[id]#documento) abre la pestaña Documento.
  const verDocumento = () => {
    setPestana("documento");
    requestAnimationFrame(() => pestanas.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  useEffect(() => {
    if (c && typeof window !== "undefined" && window.location.hash === "#documento") verDocumento();
  }, [c?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const descargar = async () => {
    setDescargando(true);
    try {
      if (c?.tiene_pdf) {
        const r = await contratosApi.urlPdf(c.id);
        if (r?.url) { window.open(r.url, "_blank", "noopener"); return; }
      }
      if (!doc?.html) throw new Error("Este contrato todavía no tiene documento: elige una plantilla.");
      await htmlToPdf(doc.html, `Contrato ${c.folio}`, { nombreArchivo: nombreArchivoPdf({ documento: "Contrato", folio: c.folio, empleado: c.id_empleado }) });
    } catch (e) {
      enqueueSnackbar(mensajeDeError(e, "No se pudo descargar el PDF."), { variant: "error" });
    } finally {
      setDescargando(false);
    }
  };

  const estado = c ? estadoCalculado(c, hoy) : null;
  // Acciones: las que ya existían. Una sola principal (azul): renovar si venció o está por vencer; si no, la de la firma
  // (firmar como empresa → mandar a firmar → volver a mandar → descargar el PDF).
  const acciones = useMemo(() => {
    if (!c) return {};
    const cerrado = estaCerrado(c.estatus);
    const vigente = String(c.estatus).toLowerCase() === "activo";
    const firmaPrincipal = accionPrimaria({ contrato: c, firma });
    const renovarPrimero = !cerrado && ["vencido", "por_vencer"].includes(estado?.clave);
    const principal = renovarPrimero ? "renovar" : firmaPrincipal;
    const definiciones = {
      firmar_empresa: { onClick: () => setDialogo("firmar_empresa") },
      mandar_firmar: { onClick: () => setDialogo("mandar_firmar") },
      reenviar: { onClick: () => setDialogo("reenviar") },
      descargar: { onClick: descargar, cargando: descargando },
    };
    const accion = (clave, extra = {}) => ({ clave, texto: ETIQUETA_ACCION[clave], ...definiciones[clave], ...extra });
    const firmaSecundaria = firmaPrincipal === "firmar_empresa" && !firma?.empleado?.firmado
      ? (firma?.solicitud && ["pendiente", "abierto"].includes(firma.solicitud.estatus) ? "reenviar" : "mandar_firmar")
      : !["mandar_firmar", "reenviar", "firmar_empresa"].includes(firmaPrincipal) && !cerrado && !firma?.empleado?.firmado ? "mandar_firmar" : null;
    const renovar = !cerrado ? { clave: "renovar", texto: renovarPrimero ? "Renovar contrato" : "Renovar", onClick: () => setDialogo("renovar") } : null;
    const editar = {
      // (27/11/2026) Se edita en su página (antes, una ventana que se veía con campos en blanco).
      clave: "editar", texto: "Editar", href: `/panel/contratos/${c.id}/editar`, deshabilitada: c.congelado || cerrado,
      ayuda: c.congelado ? "Ya se mandó a firmar o está firmado: su texto no cambia. Usa «Cambiar sueldo (convenio)» o «Renovar»." : cerrado ? "Este contrato ya terminó." : undefined,
    };
    const lista = [
      { clave: "ver-documento", texto: "Ver documento", onClick: verDocumento },
      editar,
      renovarPrimero ? accion(firmaPrincipal) : null,
      firmaSecundaria ? accion(firmaSecundaria) : null,
      firmaPrincipal !== "descargar" ? accion("descargar") : null,
      vigente ? { clave: "convenio", texto: "Cambiar sueldo (convenio)", onClick: () => setDialogo("convenio") } : null,
      !cerrado ? { clave: "terminar", texto: "Terminar", tipo: "peligro", onClick: () => setDialogo("terminar") } : null,
      renovarPrimero ? null : renovar,
    ].filter(Boolean).filter((a) => a.clave !== principal);
    const primera = principal === "renovar" ? { ...renovar, tipo: "primaria" } : accion(principal, { tipo: "primaria" });
    return { lista: [...lista, primera], principal: primera, resto: lista.filter((a) => a.clave !== "ver-documento") };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c, firma, descargando, doc?.html, estado?.clave]);

  if (isLoading) {
    return <div className="flex items-center justify-center gap-2 py-24 text-cuerpo text-texto-secundario"><Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" /> Cargando contrato…</div>;
  }
  if (error || !c) {
    const st = error?.response?.status;
    return (
      <div className="mx-auto flex max-w-xl flex-col items-start gap-3 py-16 text-cuerpo text-texto">
        <h1 className="m-0 font-titulo text-[24px] font-bold">{st === 404 ? "No encontramos este contrato" : st === 403 ? "No tienes acceso a este contrato" : "No se pudo abrir el contrato"}</h1>
        <p className="m-0 text-texto-secundario">{mensajeDeError(error, "Intenta de nuevo en un momento.")}</p>
        <Link href="/panel/contratos" className="inline-flex min-h-12 items-center font-semibold text-brand">‹ Volver a Contratos</Link>
      </div>
    );
  }

  const cerrado = estaCerrado(c.estatus);
  const resumenFirma = firmaResumen(firma);
  const sueldo = sueldoTarjeta(data.sueldo);
  const { pago, diario } = sueldoDesglose(data.sueldo);
  const bajoMinimo = cerrado ? null : revisarSalarioMinimo({ salario: diario, periodicidad: "Diario", minimo });
  const prestaciones = separarPrestaciones(c.prestaciones_superiores);
  const ley = Number(data.vacaciones_ley) || null;
  const diasVacaciones = Number(c.dias_vacaciones) || 0;
  const servicios = c.tipo_contrato === "prestacion_servicios";
  const horas = partirHorario(c.horario);
  const avisos = avisosDetalle({ contrato: c, estado, firma, minimo: bajoMinimo, vacaciones: { dias: diasVacaciones, ley } });
  // Los avisos del servidor (sueldo distinto a la ficha, periodicidad por confirmar, otro contrato vigente) van en la misma franja.
  const avisosServidor = [
    data.sueldo?.diferencia_ficha && data.sueldo.es_el_vigente ? {
      clave: "diferencia", tono: "aviso",
      texto: <>La ficha dice {dinero(data.sueldo.diferencia_ficha.sueldo_ficha, { centavos: "siempre" })} {porPeriodo(data.sueldo.diferencia_ficha.periodo_ficha)} y el contrato {dinero(data.sueldo.diferencia_ficha.contrato_en_periodo_ficha, { centavos: "siempre" })}. Mientras no lo resuelvas no se autoriza la nómina. <Link href="/panel/contratos/revisar-sueldos" className={LINK}>Revisar sueldos</Link></>,
    } : null,
    data.sueldo?.periodicidad_por_confirmar ? {
      clave: "periodicidad", tono: "aviso",
      texto: <>Este contrato dice que se paga «{data.sueldo.periodicidad_por_confirmar.guardada ?? "sin periodicidad"}» y los cálculos lo están pagando como <b>mensual</b>. Confírmalo en <Link href="/panel/contratos/revisar-sueldos" className={LINK}>Revisar sueldos</Link>; mientras tanto no se autoriza la nómina.</>,
    } : null,
    data.otros_vigentes?.length ? {
      clave: "duplicado", tono: "error",
      texto: <>Esta persona tiene otro contrato vigente ({data.otros_vigentes.map((o) => o.folio).join(", ")}). Solo puede haber uno: <Link href="/panel/contratos/revisar-sueldos" className={LINK}>elige cuál se queda</Link>.</>,
    } : null,
  ].filter(Boolean);
  const hayAvisos = avisos.length || avisosServidor.length;
  const franjaRoja = [...avisos, ...avisosServidor].some((a) => a.tono === "error");

  const plantilla = doc?.plantilla;
  const enlacePlantilla = plantilla?.id_plantilla
    ? `/panel/gestion-documental/plantillas/editor?id=${plantilla.id_plantilla}`
    : "/panel/gestion-documental/plantillas?pestana=contratos";
  const datosLinea = (
    <>
      Contrato <b className="text-texto">{c.folio}</b> · {TIPOS[c.tipo_contrato] ?? c.tipo_contrato ?? "—"} · {vigenciaTexto(c)} ·{" "}
      <span data-firma-resumen className={cn("font-semibold", resumenFirma.tono === "exito" ? "text-estado-exito-texto" : "text-estado-aviso-texto")}>{resumenFirma.texto}</span>
    </>
  );

  const paneles = {
    historial: (
      <div className="flex flex-col gap-3" data-tarjeta="historial">
        <LineaDeTiempo eventos={lineaDeTiempo(data.eventos ?? [])} vacio="Todavía no hay movimientos registrados." />
        {data.cadena?.anterior ? <p className="m-0 text-texto-secundario">Renovación de <Link className={LINK} href={`/panel/contratos/${data.cadena.anterior.id}`}>{data.cadena.anterior.folio}</Link></p> : null}
        {data.cadena?.siguiente ? <p className="m-0 text-texto-secundario">Se renovó con <Link className={LINK} href={`/panel/contratos/${data.cadena.siguiente.id}`}>{data.cadena.siguiente.folio}</Link></p> : null}
        {data.migracion === false ? <p className="m-0 rounded-seccion bg-estado-info px-4 py-3 text-estado-info-texto">El historial, los convenios y la firma desde el panel se activan cuando ADAMIA termine de actualizar tu cuenta.</p> : null}
      </div>
    ),
    firmas: (
      <div className="flex flex-col gap-3" data-tarjeta="firmas">
        <EstadoFirma firmantes={firmantes(firma, c.nombre_empleado)} />
        {firma?.solicitud?.estatus === "firmado" ? <EvidenciaFirma idSolicitud={firma.solicitud.id} idEmpresa={c.id_empresa} /> : null}
      </div>
    ),
    convenios: (
      <div data-tarjeta="convenios">
        {data.convenios?.length ? (
          <ul className="m-0 flex list-none flex-col p-0">
            {data.convenios.map((v) => (
              <li key={v.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-borde py-3 last:border-0">
                <span className="font-semibold">{dinero(v.salario_anterior, { centavos: "siempre" })} → {dinero(v.salario_nuevo, { centavos: "siempre" })}</span>
                <span className="text-texto-secundario">Desde el {fechaCorta(v.fecha_efectiva)}{v.nombre_usuario ? ` · ${v.nombre_usuario}` : ""}</span>
              </li>
            ))}
          </ul>
        ) : <p className="m-0 text-texto-secundario">Sin convenios de sueldo. El sueldo se cambia con «Cambiar sueldo (convenio)» para que quede aquí.</p>}
      </div>
    ),
    documento: (
      <div className="flex flex-col gap-3" data-tarjeta="documento">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {plantilla?.nombre ? <Link href={enlacePlantilla} className="inline-flex min-h-12 items-center font-semibold text-brand no-underline lg:min-h-0">Plantilla: «{plantilla.nombre}»</Link> : <span />}
          <BotonAccion accion={{ clave: "descargar-documento", texto: "Descargar PDF", tipo: "contorno", onClick: descargar, cargando: descargando }} />
        </div>
        {doc?.faltantes?.length ? (
          <p role="status" className="m-0 rounded-seccion bg-estado-aviso px-4 py-3 text-estado-aviso-texto" data-faltantes>
            Faltan datos para poder firmarlo: {doc.faltantes.map((f) => f.etiqueta).join(", ")}. <Link href={`/panel/empleados?id=${c.id_empleado}`} className="font-semibold text-estado-aviso-texto underline">Complétalos en la ficha</Link>.
          </p>
        ) : null}
        {doc?.congelado ? <p className="m-0 text-texto-secundario">Texto fijo desde que se mandó a firmar: cambiar la plantilla ya no lo cambia.</p> : null}
        {doc?.html ? (
          <div className="max-h-[560px] min-h-0 overflow-y-auto overflow-x-hidden break-words rounded-seccion border border-borde bg-white px-5 py-4 text-cuerpo leading-relaxed text-texto-boton [&_h1]:text-[18px] [&_h1]:font-bold [&_h2]:text-[17px] [&_h2]:font-bold [&_p]:my-2 [&_table]:w-full [&_table]:table-fixed"
            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }} data-documento dangerouslySetInnerHTML={{ __html: limpiarHtmlContrato(doc.html) }} />
        ) : doc?.sin_plantilla ? (
          <p className="m-0 text-texto-secundario">No hay plantilla para este tipo de contrato. <Link href="/panel/gestion-documental/plantillas?pestana=contratos" className={LINK}>Crea una en Plantillas</Link>.</p>
        ) : <p className="m-0 text-texto-secundario">Preparando el documento…</p>}
      </div>
    ),
  };
  const moverPestana = (e) => {
    const i = PESTANAS.findIndex((p) => p.clave === pestana);
    const j = e.key === "ArrowRight" ? (i + 1) % PESTANAS.length : e.key === "ArrowLeft" ? (i - 1 + PESTANAS.length) % PESTANAS.length : null;
    if (j == null) return;
    e.preventDefault();
    setPestana(PESTANAS[j].clave);
    document.getElementById(`pestana-${PESTANAS[j].clave}`)?.focus();
  };

  return (
    <div className="-m-5 flex min-h-[calc(100dvh-4rem)] flex-col gap-5 bg-white px-4 pb-6 pt-5 text-cuerpo text-texto lg:gap-[22px] lg:px-10 lg:pt-7" data-vista="detalle-contrato" data-estilo="adamia">
      <EncabezadoPagina
        volver={{ href: "/panel/contratos", texto: "Contratos" }}
        titulo={c.nombre_empleado}
        junto={<EtiquetaEstado tono={estado.tono} data-estado-contrato={estado.clave}>{estado.texto}</EtiquetaEstado>}
        descripcion={datosLinea}
        acciones={(
          <div role="toolbar" aria-label="Acciones del contrato" className="hidden flex-wrap items-center gap-2.5 lg:flex lg:justify-end">
            {acciones.lista.map((a) => <BotonAccion key={a.clave} accion={a.tipo === "primaria" ? a : { ...a, tipo: a.tipo ?? "contorno" }} />)}
          </div>
        )}
      />

      {hayAvisos ? (
        <section aria-label="Avisos" data-avisos-contrato={franjaRoja ? "error" : "aviso"}
          className={cn("flex items-start gap-4 rounded-[16px] border px-4 py-4 lg:px-5", franjaRoja ? "border-[#FECACA] bg-peligro-suave" : "border-[#FDE68A] bg-[#FFFBEB]")}>
          <span aria-hidden="true" className={cn("flex size-10 flex-none items-center justify-center rounded-full bg-white", franjaRoja ? "text-peligro" : "text-revisar")}>
            <AlertTriangle className="size-[22px]" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className={cn("m-0 font-bold", franjaRoja ? "text-estado-error-texto" : "text-estado-aviso-texto")}>Este contrato necesita atención</p>
            {avisos.length ? (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {avisos.map((a) => (
                  <li key={a.clave} data-aviso={a.clave} data-chico
                    className={cn("rounded-full border bg-white px-3 py-1 text-[15px] font-semibold", a.tono === "error" ? "border-[#FECACA] text-estado-error-texto" : "border-[#FDE68A] text-estado-aviso-texto")}>
                    {a.texto}
                  </li>
                ))}
              </ul>
            ) : null}
            {avisosServidor.map((a) => <p key={a.clave} data-aviso={a.clave} className={cn("m-0", a.tono === "error" ? "text-estado-error-texto" : "text-estado-aviso-texto")}>{a.texto}</p>)}
          </div>
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <SeccionDetalle titulo="Persona y puesto" subtitulo="Quién firma y qué hace" icono={CircleUser} data-tarjeta="persona"
          accion={<Link href={`/panel/empleados?id=${c.id_empleado}`} className="inline-flex min-h-boton items-center font-semibold text-brand no-underline hover:text-brand-hover">Ver ficha →</Link>}>
          <ListaDetalle columnas={3}>
            <DatoDetalle etiqueta="Empresa" valor={c.empresa} />
            <DatoDetalle etiqueta="Puesto" valor={c.puesto} />
            <DatoDetalle etiqueta="Área" valor={c.departamento} />
            <DatoDetalle etiqueta="Jefe inmediato" valor={c.nombre_jefe?.trim() || "Sin jefe directo"} apagado={!c.nombre_jefe?.trim()} />
            <DatoDetalle etiqueta="Lugar de trabajo" valor={c.lugar_trabajo || c.sucursal} />
            <DatoDetalle etiqueta="Modalidad" valor={mayuscula(c.modalidad_trabajo)} />
          </ListaDetalle>
        </SeccionDetalle>

        <SeccionDetalle titulo="Sueldo y pago" subtitulo={data.sueldo?.es_el_vigente ? "Lo que usan la nómina, los finiquitos y los aguinaldos" : cerrado ? "Ya no está vigente: la nómina usa el contrato vigente o la ficha" : "Lo que dice este contrato"}
          icono={Banknote} data-tarjeta="sueldo"
          accion={String(c.estatus).toLowerCase() === "activo" ? <button type="button" onClick={() => setDialogo("convenio")} className="inline-flex min-h-boton items-center rounded-boton px-1 font-semibold text-brand hover:text-brand-hover" data-accion="convenio-tarjeta">Cambiar sueldo →</button> : null}>
          {sueldo ? (
            <DatoDestacado etiqueta="Sueldo mensual" tono="dinero" data-sueldo-destacado valor={sueldo.principal} sufijo={sueldo.sufijo}
              pastilla={bajoMinimo ? { tono: "error", texto: `Menor al mínimo (${dinero(minimo.monto * 30)} al mes)` } : null} />
          ) : <p className="m-0 text-texto-secundario">Sin sueldo registrado.</p>}
          <ListaDetalle columnas={2}>
            <DatoDetalle etiqueta="Pago" valor={pago?.periodicidad ?? c.periodicidad_pago} />
            {pago && pago.periodicidad !== "Mensual" ? <DatoDetalle etiqueta={mayuscula(porPeriodo(pago.periodicidad))} valor={dinero(pago.monto, { centavos: "siempre" })} /> : null}
            <DatoDetalle etiqueta="Diario" valor={diario != null ? dinero(diario, { centavos: "siempre" }) : null} />
            <DatoDetalle etiqueta="Moneda" valor={c.moneda || "MXN"} />
          </ListaDetalle>
          {sueldo ? <p className="sr-only" data-sueldo-detalle>{sueldo.detalle}</p> : null}
        </SeccionDetalle>

        <SeccionDetalle titulo="Jornada y horario" subtitulo="Cuándo trabaja" icono={Clock} data-tarjeta="jornada">
          <DatoDestacado etiqueta="Horario" valor={horas.reconocido ? `${horas.hora_entrada} – ${horas.hora_salida}` : c.horario || "—"} data-horario />
          <ListaDetalle columnas={2}>
            <DatoDetalle etiqueta="Jornada" valor={mayuscula(c.tipo_jornada)} />
            <DatoDetalle etiqueta="Horas" valor={c.horas_semanales ? `${Number(c.horas_semanales)} a la semana` : null} />
            <DatoDetalle etiqueta="Comida" valor={horas.hora_comida_inicio ? `${horas.hora_comida_inicio} – ${horas.hora_comida_fin}` : horas.reconocido ? "Sin horario de comida" : null} apagado={horas.reconocido && !horas.hora_comida_inicio} />
            <DatoDetalle etiqueta="Descanso" valor={mayuscula(c.descanso)} />
          </ListaDetalle>
        </SeccionDetalle>

        <SeccionDetalle titulo="Prestaciones" subtitulo="Lo de ley o más" icono={Gift} data-tarjeta="prestaciones">
          {servicios ? (
            <p className="m-0 text-texto-secundario">La prestación de servicios no es una relación laboral: no lleva vacaciones, prima vacacional ni aguinaldo de ley.</p>
          ) : (
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 @[22rem]:grid-cols-3">
                <DatoDestacado etiqueta="Vacaciones" valor={diasVacaciones || "—"} sufijo="días" data-vacaciones
                  pastilla={ley && diasVacaciones < ley ? { tono: "aviso", texto: `La ley pide ${ley}` } : ley ? { tono: "exito", texto: "De ley" } : null} />
                <DatoDestacado etiqueta="Aguinaldo" valor={Number(c.aguinaldo_dias) || 15} sufijo="días"
                  pastilla={(Number(c.aguinaldo_dias) || 15) < 15 ? { tono: "aviso", texto: "La ley pide 15" } : { tono: "exito", texto: "De ley" }} />
                <DatoDestacado etiqueta="Prima vacacional" valor={Number(c.prima_vacacional) || 25} sufijo="%"
                  pastilla={(Number(c.prima_vacacional) || 25) < 25 ? { tono: "aviso", texto: "La ley pide 25 %" } : { tono: "exito", texto: "De ley" }} />
              </div>
              {prestaciones.length ? (
                <ul aria-label="Otras prestaciones" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                  {prestaciones.map((p) => <li key={p}><EtiquetaEstado tono="info">{p}</EtiquetaEstado></li>)}
                </ul>
              ) : null}
            </div>
          )}
        </SeccionDetalle>
      </div>

      <section ref={pestanas} id="documento" aria-label="Historial, firmas, convenios y documento" className="scroll-mt-4 overflow-hidden rounded-tarjeta border border-borde" data-pestanas-contrato>
        <div role="tablist" aria-label="Más del contrato" onKeyDown={moverPestana} className="flex gap-1 overflow-x-auto border-b border-borde bg-white px-2 lg:px-5">
          {PESTANAS.map((p) => (
            <button key={p.clave} id={`pestana-${p.clave}`} type="button" role="tab" aria-selected={pestana === p.clave} aria-controls={`panel-${p.clave}`}
              tabIndex={pestana === p.clave ? 0 : -1} onClick={() => setPestana(p.clave)} data-pestana={p.clave}
              className={cn("h-[50px] shrink-0 border-b-[3px] px-3.5 text-boton whitespace-nowrap", pestana === p.clave ? "border-brand font-bold text-seleccion-texto" : "border-transparent font-medium text-texto-apagado hover:text-texto")}>
              {p.texto}
            </button>
          ))}
        </div>
        {PESTANAS.map((p) => (
          <div key={p.clave} id={`panel-${p.clave}`} role="tabpanel" aria-labelledby={`pestana-${p.clave}`} hidden={pestana !== p.clave} className="px-4 py-4 lg:px-5">
            {paneles[p.clave]}
          </div>
        ))}
      </section>
      <EspacioBarraMovil />

      <BarraAccionesMovil
        primaria={acciones.principal}
        secundaria={{ clave: "ver-documento", texto: "Ver el documento", onClick: verDocumento }}
        mas={acciones.resto}
      />

      <FirmarEmpresaDialog abierto={dialogo === "firmar_empresa"} alCerrar={() => setDialogo(null)} contrato={c} quien={quien} alGuardar={actualizar} />
      <MandarAFirmarDialog abierto={dialogo === "mandar_firmar" || dialogo === "reenviar"} soloEnlace={dialogo === "reenviar"} alCerrar={() => setDialogo(null)} contrato={c}
        alGuardar={() => { mutate(); mutarDoc(); }} />
      <ConvenioDialog abierto={dialogo === "convenio"} alCerrar={() => setDialogo(null)} contrato={c} alGuardar={actualizar} />
      <RenovarDialog abierto={dialogo === "renovar"} alCerrar={() => setDialogo(null)} contrato={c}
        alGuardar={(nuevo) => { setDialogo(null); enqueueSnackbar(`Contrato renovado: ${nuevo.folio}.`, { variant: "success" }); router.push(`/panel/contratos/${nuevo.id}`); }} />
      <TerminarDialog abierto={dialogo === "terminar"} alCerrar={() => setDialogo(null)} contrato={c} alGuardar={actualizar} />
    </div>
  );
}
