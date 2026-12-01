"use client";

// Ficha del contrato, SOLO LECTURA. (01/12/2026) Estándar de fichas ADAMIA (docs/estandar-fichas.md, maqueta «Empleados
// homologado»): EncabezadoFicha («← Contratos», persona, estado calculado, «Contrato folio · tipo · puesto»; a la vista
// Terminar y Editar; lo demás en «⋯») → FranjaDatos (folio, empleado, empresa, tipo, inicio, fin, vigencia y sueldo) →
// AvisoFicha (vencido o por vencer con «Renovar», lo que necesita atención y los avisos del servidor) → PestanasFicha
// (Contrato · Documento · Firmas · Convenios de sueldo · Historial) → SeccionFicha + Campos/Campo (13 px).
// Antes (28/11/2026, mockup «EstiloDetalle») eran cuatro tarjetas con el dato principal en grande y una barra de acciones
// en celular; las funciones, los diálogos, la API y las reglas son las mismas (docs/vistas-de-detalle.md).
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { Banknote, Copy, FileText, FileX, Loader2, PenLine, Send } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import EvidenciaFirma from "@/components/firma/EvidenciaFirma";
import {
  AvisoFicha, Campo, Campos, EncabezadoFicha, FranjaDatos, PestanasFicha, SeccionFicha,
} from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO, TH, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { contratosApi } from "@/lib/contratosApi";
import { htmlToPdf } from "@/lib/htmlToPdf";
import { nombreArchivoPdf } from "@/lib/nombreArchivo.mjs";
import { limpiarHtmlContrato } from "@/lib/contratos/htmlContrato.mjs";
import {
  TIPOS, estaCerrado, vigenciaTexto, firmaResumen, firmantes, accionPrimaria, ETIQUETA_ACCION, lineaDeTiempo, estadoCalculado, avisosDetalle,
  sueldoTarjeta, sueldoDesglose, dinero, porPeriodo, fechaCorta, mensajeDeError, iniciales,
} from "@/lib/contratos/detalleContrato.mjs";
import { partirHorario } from "@/lib/contratos/formularioContrato.mjs";
import { revisarSalarioMinimo } from "@/lib/contratos/condicionesContrato.mjs";
import useSalarioMinimo from "../useSalarioMinimo";
import { etiquetaVigencia } from "../ContratosTable";
import { ConvenioDialog, RenovarDialog, TerminarDialog, FirmarEmpresaDialog, MandarAFirmarDialog } from "./DialogosContrato";

const separarPrestaciones = (t) => String(t ?? "").split(/\s*(?:,|;|\n|\by\b)\s*/i).map((x) => x.trim()).filter(Boolean);
const hoyMx = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
const mayuscula = (t) => (t ? `${String(t).charAt(0).toUpperCase()}${String(t).slice(1)}` : "");
const LINK = "font-semibold text-[#2563eb] hover:underline";
const AYUDA = "mb-3 text-[13px] text-slate-500";
const FIRMA = { firmado: ["Firmado", "exito"], enviado: ["Enviado", "info"], pendiente: ["Pendiente", "aviso"] };
// Pastilla junto al valor de un campo (p. ej. «La ley pide 16»).
const pastilla = (p) => (p ? <span className={`ml-2 ${etiqueta(p.tono)}`} data-pastilla-dato>{p.texto}</span> : null);

export default function DetalleContrato({ id }) {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const { dataUser } = useAuth() ?? {};
  const [dialogo, setDialogo] = useState(null);
  const [descargando, setDescargando] = useState(false);
  const [pestana, setPestana] = useState("contrato");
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
    requestAnimationFrame(() => document.getElementById("documento")?.scrollIntoView({ behavior: "smooth", block: "start" }));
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
  // «⋯» del encabezado: las acciones que ya existían (las de la firma con la misma regla de antes: firmar como
  // empresa → mandar a firmar / volver a mandar). «Terminar» va a la vista junto a «Editar».
  const menu = useMemo(() => {
    if (!c) return [];
    const cerrado = estaCerrado(c.estatus);
    const vigente = String(c.estatus).toLowerCase() === "activo";
    const principal = accionPrimaria({ contrato: c, firma });
    const enviado = firma?.solicitud && ["pendiente", "abierto"].includes(firma.solicitud.estatus);
    const firmarEmpresa = principal === "firmar_empresa";
    const mandar = !cerrado && !firma?.empleado?.firmado ? (enviado ? "reenviar" : "mandar_firmar") : null;
    return [
      { accion: "ver-documento", etiqueta: "Ver documento", Icono: FileText, onClick: verDocumento },
      { accion: "descargar", etiqueta: descargando ? "Descargando PDF…" : ETIQUETA_ACCION.descargar, onClick: descargar, disabled: descargando },
      firmarEmpresa ? { accion: "firmar_empresa", etiqueta: ETIQUETA_ACCION.firmar_empresa, Icono: PenLine, onClick: () => setDialogo("firmar_empresa") } : null,
      mandar ? { accion: mandar, etiqueta: ETIQUETA_ACCION[mandar], Icono: Send, onClick: () => setDialogo(mandar) } : null,
      vigente ? { accion: "convenio", etiqueta: "Cambiar sueldo (convenio)", Icono: Banknote, onClick: () => setDialogo("convenio") } : null,
      !cerrado ? { accion: "renovar", etiqueta: "Renovar", Icono: Copy, onClick: () => setDialogo("renovar") } : null,
    ].filter(Boolean);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c, firma, descargando, doc?.html]);

  if (isLoading) {
    return <div className="flex items-center justify-center gap-2 py-24 text-[13px] text-slate-500"><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Cargando contrato…</div>;
  }
  if (error || !c) {
    const st = error?.response?.status;
    return (
      <div className="mx-auto flex max-w-xl flex-col items-start gap-3 py-16 text-[13px] text-slate-700">
        <h1 className="m-0 font-titulo text-[22px] font-extrabold text-[#0b1437]">{st === 404 ? "No encontramos este contrato" : st === 403 ? "No tienes acceso a este contrato" : "No se pudo abrir el contrato"}</h1>
        <p className="m-0 text-slate-500">{mensajeDeError(error, "Intenta de nuevo en un momento.")}</p>
        <Link href="/panel/contratos" className={LINK}>← Volver a Contratos</Link>
      </div>
    );
  }

  const cerrado = estaCerrado(c.estatus);
  const vigente = String(c.estatus).toLowerCase() === "activo";
  const tipo = TIPOS[c.tipo_contrato] ?? c.tipo_contrato;
  const resumenFirma = firmaResumen(firma);
  const sueldo = sueldoTarjeta(data.sueldo);
  const { pago, diario } = sueldoDesglose(data.sueldo);
  const bajoMinimo = cerrado ? null : revisarSalarioMinimo({ salario: diario, periodicidad: "Diario", minimo });
  const prestaciones = separarPrestaciones(c.prestaciones_superiores);
  const ley = Number(data.vacaciones_ley) || null;
  const diasVacaciones = Number(c.dias_vacaciones) || 0;
  const aguinaldo = Number(c.aguinaldo_dias) || 15;
  const prima = Number(c.prima_vacacional) || 25;
  const servicios = c.tipo_contrato === "prestacion_servicios";
  const horas = partirHorario(c.horario);
  const fichaEmpleado = c.id_empleado ? `/panel/empleados?id=${c.id_empleado}` : null;
  const editable = !c.congelado && !cerrado;
  const ayudaEditar = c.congelado ? "Ya se mandó a firmar o está firmado: su texto no cambia. Usa «Cambiar sueldo (convenio)» o «Renovar»." : cerrado ? "Este contrato ya terminó." : undefined;
  const hrefEditar = editable ? `/panel/contratos/${c.id}/editar` : undefined;

  // Avisos: el de vencimiento lleva «Renovar»; los demás (mínimo, firma, vacaciones) van juntos con la acción de firma.
  const avisos = avisosDetalle({ contrato: c, estado, firma, minimo: bajoMinimo, vacaciones: { dias: diasVacaciones, ley } });
  const avisoVence = avisos.find((a) => a.clave === "vencido" || a.clave === "por_vencer");
  const otrosAvisos = avisos.filter((a) => a !== avisoVence);
  const firmaPendiente = menu.find((a) => ["firmar_empresa", "mandar_firmar", "reenviar"].includes(a.accion));
  const avisosServidor = [
    data.sueldo?.diferencia_ficha && data.sueldo.es_el_vigente ? {
      clave: "diferencia", tono: "aviso",
      texto: <>La ficha dice {dinero(data.sueldo.diferencia_ficha.sueldo_ficha, { centavos: "siempre" })} {porPeriodo(data.sueldo.diferencia_ficha.periodo_ficha)} y el contrato {dinero(data.sueldo.diferencia_ficha.contrato_en_periodo_ficha, { centavos: "siempre" })}. Mientras no lo resuelvas no se autoriza la nómina.</>,
      accion: { href: "/panel/contratos/revisar-sueldos", texto: "Revisar sueldos" },
    } : null,
    data.sueldo?.periodicidad_por_confirmar ? {
      clave: "periodicidad", tono: "aviso",
      texto: <>Este contrato dice que se paga «{data.sueldo.periodicidad_por_confirmar.guardada ?? "sin periodicidad"}» y los cálculos lo están pagando como <b>mensual</b>. Confírmalo; mientras tanto no se autoriza la nómina.</>,
      accion: { href: "/panel/contratos/revisar-sueldos", texto: "Revisar sueldos" },
    } : null,
    data.otros_vigentes?.length ? {
      clave: "duplicado", tono: "error",
      texto: <>Esta persona tiene otro contrato vigente ({data.otros_vigentes.map((o) => o.folio).join(", ")}). Solo puede haber uno.</>,
      accion: { href: "/panel/contratos/revisar-sueldos", texto: "Elige cuál se queda" },
    } : null,
  ].filter(Boolean);
  const hayAvisos = avisos.length || avisosServidor.length;
  const avisoRojo = [...avisos, ...avisosServidor].some((a) => a.tono === "error");

  const plantilla = doc?.plantilla;
  const enlacePlantilla = plantilla?.id_plantilla
    ? `/panel/gestion-documental/plantillas/editor?id=${plantilla.id_plantilla}`
    : "/panel/gestion-documental/plantillas?pestana=contratos";
  const eventos = lineaDeTiempo(data.eventos ?? []);
  const convenios = data.convenios ?? [];

  const PESTANAS = [
    { id: "contrato", texto: "Contrato", aviso: Boolean(bajoMinimo) || otrosAvisos.some((a) => a.clave === "vacaciones") },
    { id: "documento", texto: "Documento", aviso: Boolean(doc?.faltantes?.length) },
    { id: "firmas", texto: "Firmas", aviso: !cerrado && resumenFirma.tono !== "exito" },
    { id: "convenios", texto: "Convenios de sueldo", n: convenios.length },
    { id: "historial", texto: "Historial", n: eventos.length },
  ];

  const paneles = {
    contrato: (
      <div className="space-y-5">
        <SeccionFicha primera titulo="Datos del contrato" hrefEditar={hrefEditar}>
          <div data-tarjeta="datos">
            <Campos columnas={4}>
              <Campo etiqueta="Folio" valor={c.folio} />
              <Campo etiqueta="Tipo" valor={tipo} />
              <Campo etiqueta="Estatus" valor={<span className={etiqueta(estado.tono)}>{estado.texto}</span>} />
              <Campo etiqueta="Vigencia" valor={vigenciaTexto(c)} />
              <Campo etiqueta="Inicio" valor={fechaCorta(c.fecha_inicio)} />
              <Campo etiqueta="Fin" valor={c.fecha_fin ? fechaCorta(c.fecha_fin) : null} vacio="Sin fecha de término" />
              <Campo etiqueta="Firma" valor={<span data-firma-resumen className={etiqueta(resumenFirma.tono === "exito" ? "exito" : "aviso")}>{resumenFirma.texto}</span>} />
              {c.motivo_terminacion ? <Campo etiqueta="Motivo de terminación" valor={c.motivo_terminacion} /> : null}
            </Campos>
          </div>
        </SeccionFicha>

        <SeccionFicha titulo="Persona y puesto" hrefEditar={hrefEditar}
          acciones={fichaEmpleado ? <Link href={fichaEmpleado} className={`text-[13px] ${LINK}`}>Ver ficha del empleado →</Link> : null}>
          <div data-tarjeta="persona">
            <Campos columnas={4}>
              <Campo etiqueta="Empleado" valor={c.nombre_empleado} />
              <Campo etiqueta="Empresa" valor={c.empresa} />
              <Campo etiqueta="Puesto" valor={c.puesto} />
              <Campo etiqueta="Área" valor={c.departamento} />
              <Campo etiqueta="Jefe inmediato" valor={c.nombre_jefe?.trim() || null} vacio="Sin jefe directo" />
              <Campo etiqueta="Lugar de trabajo" valor={c.lugar_trabajo || c.sucursal} />
              <Campo etiqueta="Modalidad" valor={mayuscula(c.modalidad_trabajo)} />
            </Campos>
          </div>
        </SeccionFicha>

        <SeccionFicha titulo="Sueldo y prestaciones" onEditar={vigente ? () => setDialogo("convenio") : undefined} textoEditar="Cambiar sueldo (convenio)">
          <div data-tarjeta="sueldo">
            <p className={AYUDA}>{data.sueldo?.es_el_vigente ? "Lo que usan la nómina, los finiquitos y los aguinaldos" : cerrado ? "Ya no está vigente: la nómina usa el contrato vigente o la ficha" : "Lo que dice este contrato"}</p>
            <Campos columnas={4}>
              <Campo etiqueta="Sueldo mensual" vacio="Sin sueldo registrado">
                {sueldo ? <><span className="font-semibold tabular-nums" data-sueldo-destacado>{sueldo.principal} {sueldo.sufijo}</span>
                  {pastilla(bajoMinimo ? { tono: "error", texto: `Menor al mínimo (${dinero(minimo.monto * 30)} al mes)` } : null)}</> : null}
              </Campo>
              <Campo etiqueta="Pago" valor={pago?.periodicidad ?? c.periodicidad_pago} />
              {pago && pago.periodicidad !== "Mensual" ? <Campo etiqueta={mayuscula(porPeriodo(pago.periodicidad))} valor={<span className="tabular-nums">{dinero(pago.monto, { centavos: "siempre" })}</span>} /> : null}
              <Campo etiqueta="Diario" valor={diario != null ? <span className="tabular-nums">{dinero(diario, { centavos: "siempre" })}</span> : null} />
              <Campo etiqueta="Moneda" valor={c.moneda || "MXN"} />
            </Campos>
            {sueldo ? <p className="sr-only" data-sueldo-detalle>{sueldo.detalle}</p> : null}
          </div>
          <div className="mt-5" data-tarjeta="prestaciones">
            {servicios ? (
              <p className="text-[13px] text-slate-500">La prestación de servicios no es una relación laboral: no lleva vacaciones, prima vacacional ni aguinaldo de ley.</p>
            ) : (
              <Campos columnas={4}>
                <Campo etiqueta="Vacaciones">
                  <span data-vacaciones>{diasVacaciones ? `${diasVacaciones} días` : "—"}
                    {pastilla(ley && diasVacaciones < ley ? { tono: "aviso", texto: `La ley pide ${ley}` } : ley ? { tono: "exito", texto: "De ley" } : null)}</span>
                </Campo>
                <Campo etiqueta="Aguinaldo">
                  {aguinaldo} días{pastilla(aguinaldo < 15 ? { tono: "aviso", texto: "La ley pide 15" } : { tono: "exito", texto: "De ley" })}
                </Campo>
                <Campo etiqueta="Prima vacacional">
                  {prima} %{pastilla(prima < 25 ? { tono: "aviso", texto: "La ley pide 25 %" } : { tono: "exito", texto: "De ley" })}
                </Campo>
                <Campo etiqueta="Otras prestaciones" vacio="Ninguna">
                  {prestaciones.length ? (
                    <ul aria-label="Otras prestaciones" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                      {prestaciones.map((p) => <li key={p} className={etiqueta("info")}>{p}</li>)}
                    </ul>
                  ) : null}
                </Campo>
              </Campos>
            )}
          </div>
        </SeccionFicha>

        <SeccionFicha titulo="Jornada y horario" hrefEditar={hrefEditar}>
          <div data-tarjeta="jornada">
            <Campos columnas={4}>
              <Campo etiqueta="Horario" valor={<span data-horario className="tabular-nums">{horas.reconocido ? `${horas.hora_entrada} – ${horas.hora_salida}` : c.horario || "—"}</span>} />
              <Campo etiqueta="Jornada" valor={mayuscula(c.tipo_jornada)} />
              <Campo etiqueta="Horas" valor={c.horas_semanales ? `${Number(c.horas_semanales)} a la semana` : null} />
              <Campo etiqueta="Comida" valor={horas.hora_comida_inicio ? `${horas.hora_comida_inicio} – ${horas.hora_comida_fin}` : null}
                vacio={horas.reconocido ? "Sin horario de comida" : "Sin capturar"} />
              <Campo etiqueta="Descanso" valor={mayuscula(c.descanso)} />
            </Campos>
          </div>
        </SeccionFicha>
      </div>
    ),
    documento: (
      <SeccionFicha primera titulo="Documento"
        acciones={<BotonTexto accion="descargar" etiqueta={descargando ? "Descargando…" : "Descargar PDF"} onClick={descargar} disabled={descargando} />}>
        <div className="space-y-3 text-[13px]" data-tarjeta="documento">
          <Campos columnas={2}>
            <Campo etiqueta="Plantilla" vacio="Sin plantilla">
              {plantilla?.nombre ? <Link href={enlacePlantilla} className={LINK}>«{plantilla.nombre}»</Link> : null}
            </Campo>
            {doc?.congelado ? <Campo etiqueta="Texto" valor="Fijo desde que se mandó a firmar: cambiar la plantilla ya no lo cambia." /> : null}
          </Campos>
          {doc?.faltantes?.length ? (
            <div data-faltantes>
              <AvisoFicha accion={fichaEmpleado ? { href: fichaEmpleado, texto: "Complétalos en la ficha" } : null}>
                Faltan datos para poder firmarlo: {doc.faltantes.map((f) => f.etiqueta).join(", ")}.
              </AvisoFicha>
            </div>
          ) : null}
          {doc?.html ? (
            <div className="max-h-[560px] min-h-0 overflow-y-auto overflow-x-hidden break-words rounded-xl border border-slate-200 bg-white px-5 py-4 text-[14px] leading-relaxed text-slate-800 [&_h1]:text-[17px] [&_h1]:font-bold [&_h2]:text-[15px] [&_h2]:font-bold [&_p]:my-2 [&_table]:w-full [&_table]:table-fixed"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }} data-documento dangerouslySetInnerHTML={{ __html: limpiarHtmlContrato(doc.html) }} />
          ) : doc?.sin_plantilla ? (
            <p className="text-slate-500">No hay plantilla para este tipo de contrato. <Link href="/panel/gestion-documental/plantillas?pestana=contratos" className={LINK}>Crea una en Plantillas</Link>.</p>
          ) : <p className="text-slate-500">Preparando el documento…</p>}
        </div>
      </SeccionFicha>
    ),
    firmas: (
      <SeccionFicha primera titulo="Firmas"
        acciones={firmaPendiente ? <BotonTexto accion={firmaPendiente.accion} Icono={firmaPendiente.Icono} etiqueta={firmaPendiente.etiqueta} onClick={firmaPendiente.onClick} /> : null}>
        <div className="space-y-4" data-tarjeta="firmas">
          <div className={`${DESPLAZA_TABLA} rounded-xl border border-slate-200`}>
            <table className="w-full border-collapse" aria-label="Firmas del documento">
              <thead><tr className={FILA_ENCABEZADO}><th className={TH}>Firmante</th><th className={TH}>Estado</th><th className={TH}>Detalle</th></tr></thead>
              <tbody>
                {firmantes(firma, c.nombre_empleado).map((f) => {
                  const [texto, tono] = FIRMA[f.estado] ?? FIRMA.pendiente;
                  return (
                    <tr key={f.rol} className={FILA} data-firma={f.estado}>
                      <td className="font-semibold text-slate-800">{f.rol}</td>
                      <td><span className={etiqueta(tono)}>{texto}</span></td>
                      <td className={SECUNDARIO}>{f.detalle}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {firma?.solicitud?.estatus === "firmado" ? <EvidenciaFirma idSolicitud={firma.solicitud.id} idEmpresa={c.id_empresa} /> : null}
        </div>
      </SeccionFicha>
    ),
    convenios: (
      <SeccionFicha primera titulo="Convenios de sueldo" onEditar={vigente ? () => setDialogo("convenio") : undefined} textoEditar="Cambiar sueldo (convenio)">
        <div data-tarjeta="convenios">
          {convenios.length ? (
            <div className={`${DESPLAZA_TABLA} rounded-xl border border-slate-200`}>
              <table className="w-full border-collapse">
                <thead><tr className={FILA_ENCABEZADO}><th className={TH}>Sueldo anterior</th><th className={TH}>Sueldo nuevo</th><th className={TH}>Desde</th><th className={TH}>Registró</th></tr></thead>
                <tbody>
                  {convenios.map((v) => (
                    <tr key={v.id} className={FILA}>
                      <td>{dinero(v.salario_anterior, { centavos: "siempre" })}</td>
                      <td className="font-semibold text-slate-800">{dinero(v.salario_nuevo, { centavos: "siempre" })}</td>
                      <td>{fechaCorta(v.fecha_efectiva)}</td>
                      <td>{v.nombre_usuario || <span className={SECUNDARIO}>—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-[13px] text-slate-500">Sin convenios de sueldo. El sueldo se cambia con «Cambiar sueldo (convenio)» para que quede aquí.</p>}
        </div>
      </SeccionFicha>
    ),
    historial: (
      <SeccionFicha primera titulo="Historial">
        <div className="space-y-3 text-[13px]" data-tarjeta="historial">
          {eventos.length ? (
            <div className={`${DESPLAZA_TABLA} rounded-xl border border-slate-200`}>
              <table className="w-full border-collapse">
                <thead><tr className={FILA_ENCABEZADO}><th className={TH}>Movimiento</th><th className={TH}>Fecha y usuario</th></tr></thead>
                <tbody>
                  {eventos.map((e, i) => (
                    <tr key={e.id ?? i} className={FILA}>
                      <td className={e.destacado ? "font-semibold text-slate-800" : undefined}>{e.titulo}</td>
                      <td className={SECUNDARIO}>{e.detalle || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-slate-500">Todavía no hay movimientos registrados.</p>}
          {data.cadena?.anterior || data.cadena?.siguiente ? (
            <Campos columnas={2}>
              {data.cadena?.anterior ? <Campo etiqueta="Renovación de" valor={<Link className={LINK} href={`/panel/contratos/${data.cadena.anterior.id}`}>{data.cadena.anterior.folio}</Link>} /> : null}
              {data.cadena?.siguiente ? <Campo etiqueta="Se renovó con" valor={<Link className={LINK} href={`/panel/contratos/${data.cadena.siguiente.id}`}>{data.cadena.siguiente.folio}</Link>} /> : null}
            </Campos>
          ) : null}
          {data.migracion === false ? <AvisoFicha>El historial, los convenios y la firma desde el panel se activan cuando ADAMIA termine de actualizar tu cuenta.</AvisoFicha> : null}
        </div>
      </SeccionFicha>
    ),
  };

  return (
    <div className="space-y-5" data-vista="detalle-contrato">
      <EncabezadoFicha
        volver={{ href: "/panel/contratos", texto: "Contratos" }}
        titulo={c.nombre_empleado || `Contrato ${c.folio}`}
        iniciales={iniciales(c.nombre_empleado)}
        estado={{ tono: estado.tono, texto: <span data-estado-contrato={estado.clave}>{estado.texto}</span> }}
        subtitulo={[`Contrato ${c.folio}`, tipo, c.puesto].filter(Boolean).join(" · ")}
        acciones={(
          <div role="toolbar" aria-label="Acciones del contrato" className="flex flex-wrap items-center gap-2">
            {!cerrado ? <BotonTexto accion="terminar" etiqueta="Terminar" Icono={FileX} variante="peligro" onClick={() => setDialogo("terminar")} data-accion="terminar" /> : null}
            <span title={ayudaEditar}>
              <BotonTexto accion="editar" variante="primario" href={hrefEditar} disabled={!editable} data-accion="editar" />
            </span>
          </div>
        )}
        menu={menu}
      />

      <FranjaDatos datos={[
        { etiqueta: "Folio", valor: c.folio, destacado: true },
        { etiqueta: "Empleado", valor: c.nombre_empleado, href: fichaEmpleado },
        { etiqueta: "Empresa / Unidad", valor: [c.empresa, c.sucursal || c.lugar_trabajo].filter(Boolean).join(" · ") || null },
        { etiqueta: "Tipo", valor: tipo },
        { etiqueta: "Inicio", valor: fechaCorta(c.fecha_inicio) || null },
        { etiqueta: "Fin", valor: c.fecha_fin ? fechaCorta(c.fecha_fin) : "Sin fecha" },
        { etiqueta: "Vigencia", valor: etiquetaVigencia(c) },
        { etiqueta: "Sueldo", valor: sueldo ? `${sueldo.principal} ${sueldo.sufijo}` : null, destacado: true },
      ]} />

      {hayAvisos ? (
        <div className="space-y-2" aria-label="Avisos" data-avisos-contrato={avisoRojo ? "error" : "aviso"}>
          {avisoVence ? (
            <AvisoFicha tono={avisoVence.tono} accion={!cerrado ? { texto: "Renovar contrato", onClick: () => setDialogo("renovar") } : null}>
              <span data-aviso={avisoVence.clave} data-pastilla-aviso>{avisoVence.texto}</span>
            </AvisoFicha>
          ) : null}
          {otrosAvisos.length ? (
            <AvisoFicha tono={otrosAvisos.some((a) => a.tono === "error") ? "error" : "aviso"}
              accion={firmaPendiente && otrosAvisos.some((a) => a.clave === "firma") ? { texto: firmaPendiente.etiqueta, onClick: firmaPendiente.onClick } : null}>
              Este contrato necesita atención:{" "}
              {otrosAvisos.map((a, i) => <span key={a.clave}>{i ? " · " : ""}<span data-aviso={a.clave} data-pastilla-aviso className="font-semibold">{a.texto}</span></span>)}
            </AvisoFicha>
          ) : null}
          {avisosServidor.map((a) => (
            <AvisoFicha key={a.clave} tono={a.tono} accion={a.accion}><span data-aviso={a.clave}>{a.texto}</span></AvisoFicha>
          ))}
        </div>
      ) : null}

      <div id="documento" className="scroll-mt-4 space-y-5" data-pestanas-contrato>
        <PestanasFicha pestanas={PESTANAS} valor={pestana} onElegir={setPestana} etiqueta="Secciones del contrato" />
        <div role="tabpanel" aria-label={PESTANAS.find((p) => p.id === pestana)?.texto}>
          {paneles[pestana]}
        </div>
      </div>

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
