"use client";

// Detalle de una nómina (R1): totales, recibos por persona, edición en borrador y flujo
// borrador → por autorizar → autorizada (solo el dueño) | cancelada (con motivo). Backend: /checador/nomina.
// (01/12/2026, homologación: docs/estandar-fichas.md) Ficha del estándar: EncabezadoFicha (a la vista la acción
// principal —Enviar a autorizar / Autorizar y enviar recibos / Timbrar— y «Cancelar nómina»; Recalcular, Regresar a
// borrador, Reintentar envíos y Excel de pagos en «⋯»), FranjaDatos con los totales, AvisoFicha para lo pendiente,
// PestanasFicha (Prenómina / Asistencia y pago) y secciones planas. La tabla de asistencia y pago usa las clases de las
// listas, una línea por persona (puesto, horas y días en columnas propias) y «Ver recibo» en la columna de acciones.
// (04/12/2026) AvisoFueraDelPeriodo: «No entraron N personas a esta nómina», con el motivo de cada una y su arreglo.
// (04/12/2026) AvisoExtraPorAutorizar: horas extra del periodo sin decidir (no se pagan hasta autorizarlas en Asistencias;
// luego «Recalcular»). Puesto: si el recibo se guardó sin puesto, el de hoy de la ficha (`puesto_actual`, solo se muestra).
// (05/12/2026) Los enlaces que salen de aquí (avisos, «Revisar sueldos») llevan ?volver=/panel/nomina/<id>: esa pantalla
// muestra «← Volver a la nómina». Nómina autorizada: «Ajustar» en un día de falta o permiso (Asistencia y pago) guarda un
// ajuste que se paga en la siguiente nómina (components/nomina/AjusteNomina.jsx) y aquí queda su nota. ?ajuste=<id>:<fecha>
// (desde Asistencias, cuando el día ya está en una nómina autorizada) abre ese ajuste.
import { NombreEmpleado } from "@/components/empleado/FichaEmpleado";
import { Fragment, useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import useSWR, { useSWRConfig } from "swr";
import { useSnackbar } from "notistack";
import { RefreshCw, RotateCcw, Send, Stamp, Undo2, X } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AvisoFicha, Campo, Campos, EncabezadoFicha, FranjaDatos, PestanasFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, SECUNDARIO, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { Chip, FranjaCifras, descargar, mensajeError, tonoEstandar } from "@/components/nomina/comun";
import EditorRecibo from "@/components/nomina/EditorRecibo";
import AsistenciaRecibo from "@/components/nomina/AsistenciaRecibo";
import AvisoSueldosPorRevisar from "@/components/nomina/AvisoSueldosPorRevisar";
import AvisoFueraDelPeriodo from "@/components/nomina/AvisoFueraDelPeriodo";
import AvisoExtraPorAutorizar from "@/components/nomina/AvisoExtraPorAutorizar";
import EditarDiaAsistencia from "@/app/panel/registro-asistencia/EditarDiaAsistencia";
import { AvisoAjustes, DialogoAjuste } from "@/components/nomina/AjusteNomina";
import AvisoCfdiVigentes from "@/components/nomina/AvisoCfdiVigentes";
import { ENVIOS, ESTADOS, acciones, dinero, fechaCorta, horas } from "@/lib/nomina/nomina.mjs";
import { tarjetasFormal } from "@/lib/nomina/formal.mjs";
import Prenomina from "@/components/nomina/Prenomina";

const get = (url) => axios.get(url).then((r) => r.data);

export default function DetalleNomina() {
  const { id } = useParams();
  const { enqueueSnackbar } = useSnackbar();
  const { mutate: mutarClave } = useSWRConfig();
  const { data, error, isLoading, mutate: mutarDetalle } = useSWR(`/checador/nomina/periodos/${id}`, get, {
    // Mientras se envían los recibos, se actualiza solo para ver el avance.
    refreshInterval: (d) => (d?.recibos?.some((r) => r.envio_estado === "pendiente") ? 3000 : 0),
  });
  // Al cambiar algo (recalcular, editar un recibo, enviar…) se refrescan el detalle y la prenómina.
  const mutate = () => { mutarClave(`/checador/nomina/periodos/${id}/prenomina`); return mutarDetalle(); };
  const [abierto, setAbierto] = useState(null);
  const [desplegado, setDesplegado] = useState(null); // fila con su asistencia abierta
  const [confirmar, setConfirmar] = useState(null); // "autorizar" | "cancelar" | "enviar"
  const [cfdiBloqueo, setCfdiBloqueo] = useState(null); // conteo de CFDI que impiden cancelar (INC-NOMINA-CFDI-001)
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  // «Corregir» abre aquí mismo la ventana de edición de Asistencias de ese día; al guardar se recalcula sola.
  const [editarDia, setEditarDia] = useState(null); // { idEmpleado, nombre, fecha }
  // (29/11/2026) Prenómina (docs/nomina/dashboard.md): vista principal; la tabla de asistencia y pago sigue en su pestaña.
  // ?filtro= llega desde «Antes de autorizar» del dashboard; ?paso=autorizar (botón «Autorizar y timbrar») abre la
  // confirmación de siempre si la acción se puede (enviar o autorizar): no se duplica la lógica.
  const params = useSearchParams();
  const [vistaDetalle, setVistaDetalle] = useState("prenomina");
  const pasoHecho = useRef(false);
  // (05/12/2026) Ajuste de la nómina pagada: { idEmpleado, nombre, fecha, estadoDia }.
  const [ajuste, setAjuste] = useState(null);
  const ajusteHecho = useRef(false);
  useEffect(() => {
    const m = /^(\d+):(\d{4}-\d{2}-\d{2})$/.exec(params.get("ajuste") ?? "");
    if (ajusteHecho.current || !m || !data?.periodo || data.periodo.estado !== "autorizado" || !data.ajustes_disponible) return;
    ajusteHecho.current = true;
    const r = (data.recibos ?? []).find((x) => Number(x.id_empleado) === Number(m[1]));
    const dia = (r?.datos?.dias ?? []).find((x) => x.fecha === m[2]);
    if (r) setAjuste({ idEmpleado: r.id_empleado, nombre: r.datos?.empleado?.nombre ?? "", fecha: m[2], estadoDia: dia?.estado ?? "falta" });
  }, [data, params]);
  useEffect(() => {
    if (pasoHecho.current || params.get("paso") !== "autorizar" || !data?.periodo) return;
    pasoHecho.current = true;
    const ac = acciones(data.periodo.estado, data.puede_autorizar);
    const sinNegativos = !(data.recibos ?? []).some((r) => Number(r.neto) < 0);
    if (ac.autorizar && !(data.sueldos_por_revisar ?? []).length) setConfirmar("autorizar");
    else if (ac.enviar && sinNegativos) setConfirmar("enviar");
  }, [data, params]);

  if (error) return <p role="alert" className="m-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">{mensajeError(error, "No se pudo cargar la nómina.")}</p>;
  if (isLoading || !data) return <p role="status" className="m-4 text-[13px] text-slate-500">Cargando…</p>;

  const { periodo, recibos, puede_autorizar: puedeAutorizar } = data;
  const est = ESTADOS[periodo.estado] ?? ESTADOS.borrador;
  const a = acciones(periodo.estado, puedeAutorizar);
  const conAvisos = recibos.filter((r) => (r.datos?.alertas ?? []).length).length;
  const negativos = recibos.filter((r) => Number(r.neto) < 0).length;
  const recibo = recibos.find((r) => r.id === abierto) ?? null;
  const sueldosPorRevisar = (data.sueldos_por_revisar ?? []).length > 0;

  const volverAqui = `/panel/nomina/${id}`;
  const ajustar = periodo.estado === "autorizado" && data.ajustes_disponible
    ? (r) => (fecha, estadoDia) => setAjuste({ idEmpleado: r.id_empleado, nombre: r.datos?.empleado?.nombre ?? "", fecha, estadoDia })
    : null;
  const corregir = a.recalcular
    ? (r) => (fecha) => setEditarDia({ idEmpleado: r.id_empleado, nombre: r.datos?.empleado?.nombre ?? "", fecha })
    : null;

  const accion = async (ruta, cuerpo, ok) => {
    setOcupado(true);
    try {
      await axios.post(`/checador/nomina/periodos/${id}/${ruta}`, { version: periodo.version, ...cuerpo });
      enqueueSnackbar(ok, { variant: "success" });
      setConfirmar(null);
      setMotivo("");
    } catch (e) {
      // CFDI vigentes, en cancelación o sin confirmar: no se cancela; se explica con el conteo (nada cambió).
      if (e?.response?.data?.codigo === "CFDI_VIGENTES") {
        setConfirmar(null);
        setCfdiBloqueo(e.response.data.cfdi ?? {});
      } else enqueueSnackbar(mensajeError(e), { variant: "error" });
    } finally {
      setOcupado(false);
      mutate();
    }
  };
  const recalcular = () => accion("calcular", {}, "Nómina recalculada con la asistencia actual.");
  const excel = () => descargar(axios, `/checador/nomina/periodos/${id}/excel`, `nomina-${periodo.fecha_inicio}.xlsx`).catch(() => enqueueSnackbar("No se pudo descargar el Excel.", { variant: "error" }));

  // Encabezado: a la vista la acción principal y la destructiva; lo demás en «⋯» (docs/estandar-fichas.md).
  const accionesEncabezado = (
    <>
      {a.enviar ? <BotonTexto variante="primario" Icono={Send} disabled={ocupado || negativos > 0} onClick={() => setConfirmar("enviar")}>Enviar a autorizar</BotonTexto> : null}
      {a.autorizar ? <BotonTexto accion="aprobar" variante="primario" disabled={ocupado || sueldosPorRevisar} onClick={() => setConfirmar("autorizar")}>Autorizar y enviar recibos</BotonTexto> : null}
      {/* (28/11/2026) Timbrado CFDI (docs/timbrado-nomina.md del backend): su página dice si se puede y por qué no. */}
      {periodo.estado === "autorizado" ? <BotonTexto variante="primario" Icono={Stamp} href={`/panel/nomina/${id}/timbrado`} data-ir-timbrado>Timbrar recibos (CFDI)</BotonTexto> : null}
      {a.cancelar ? <BotonTexto variante="peligro" Icono={X} onClick={() => (data.cfdi?.bloquea ? setCfdiBloqueo(data.cfdi) : setConfirmar("cancelar"))}>Cancelar nómina</BotonTexto> : null}
    </>
  );
  const menu = [
    a.recalcular ? { accion: "recalcular", etiqueta: "Recalcular", Icono: RefreshCw, disabled: ocupado, onClick: recalcular } : null,
    a.regresar ? { accion: "regresar", etiqueta: "Regresar a borrador", Icono: Undo2, disabled: ocupado, onClick: () => accion("regresar", {}, "Regresó a borrador.") } : null,
    a.reenviar && recibos.some((r) => ["error", null].includes(r.envio_estado)) ? { accion: "reenviar", etiqueta: "Reintentar envíos", Icono: RotateCcw, onClick: () => accion("reenviar", {}, "Reintentando los envíos.") } : null,
    { accion: "descargar", etiqueta: "Excel de pagos", onClick: excel },
  ].filter(Boolean);

  const suma = (k) => recibos.reduce((t, r) => t + (Number(r.datos?.resumen?.[k]) || 0), 0);
  const extraTotal = suma("minDobles") + suma("minTriples");

  return (
    <div className="space-y-5" data-estilo="adamia" data-ficha-nomina>
      <EncabezadoFicha
        volver={{ href: "/panel/nomina/nominas", texto: "Nóminas" }}
        titulo={`Nómina del ${fechaCorta(periodo.fecha_inicio)} al ${fechaCorta(periodo.fecha_fin)}`}
        subtitulo={`${periodo.periodicidad}${periodo.creado_por_nombre ? ` · Creó ${periodo.creado_por_nombre}` : ""}${periodo.autorizado_por_nombre ? ` · Autorizó ${periodo.autorizado_por_nombre}` : ""}`}
        estado={{ texto: est.texto, tono: tonoEstandar(est.tono), dato: periodo.estado }}
        acciones={accionesEncabezado}
        menu={menu}
      />

      <FranjaDatos datos={[
        { etiqueta: "Periodicidad", valor: periodo.periodicidad },
        { etiqueta: "Personas", valor: `${recibos.length}${conAvisos ? ` · ${conAvisos} con avisos` : ""}`, destacado: true },
        { etiqueta: "Neto a pagar", valor: dinero(periodo.total_neto), destacado: true, dato: "neto" },
        { etiqueta: "Por transferencia", valor: dinero(periodo.total_transferencia), destacado: true },
        { etiqueta: "En efectivo", valor: dinero(periodo.total_efectivo), destacado: true },
        { etiqueta: "Creó", valor: periodo.creado_por_nombre ?? null },
        { etiqueta: "Autorizó", valor: periodo.autorizado_por_nombre ?? null },
      ]} />

      {periodo.estado === "cancelado" && periodo.motivo_cancelacion ? (
        <AvisoFicha tono="error">Cancelada por {periodo.cancelado_por_nombre ?? "—"}: {periodo.motivo_cancelacion}</AvisoFicha>
      ) : null}
      {/* (27/11/2026) Ver la nómina se puede; autorizarla no, mientras haya sueldos por revisar. */}
      <AvisoSueldosPorRevisar personas={data.sueldos_por_revisar ?? []} accion="autorizar" volver={volverAqui} />
      {/* (04/12/2026) Quién de la empresa no entró a esta nómina y por qué, con el enlace para arreglarlo; después de
          corregir, «Recalcular» (borrador) los mete. Las reglas son del backend (nominaDatos.fueraDelPeriodo). */}
      <AvisoFueraDelPeriodo personas={data.fuera_del_periodo ?? []} estado={periodo.estado} dentro={recibos.length}
        alRecalcular={a.recalcular ? recalcular : null} ocupado={ocupado} volver={volverAqui} />
      <AvisoExtraPorAutorizar extra={data.extra_por_autorizar} periodo={periodo} alRecalcular={a.recalcular ? recalcular : null} ocupado={ocupado} volver={volverAqui} />
      <AvisoAjustes ajustes={data.ajustes ?? []} alCambiar={() => mutate()} />
      {["borrador", "por_autorizar"].includes(periodo.estado) && data.formal_empresa != null && Boolean(data.formal_empresa) !== (Number(periodo.formal) === 1) ? (
        <AvisoFicha accion={a.recalcular ? { texto: "Recalcular", onClick: recalcular } : null}>
          {data.formal_empresa ? "La empresa encendió la nómina formal después de calcular esta nómina: recalcúlala para que lleve ISR e IMSS." : "La empresa apagó la nómina formal después de calcular esta nómina: recalcúlala."}
        </AvisoFicha>
      ) : null}
      {periodo.estado === "por_autorizar" && !puedeAutorizar ? <AvisoFicha>Enviada al dueño de la cuenta para su autorización.</AvisoFicha> : null}
      {negativos ? <AvisoFicha tono="error">Hay {negativos} recibo(s) con neto negativo: corrígelos antes de enviar.</AvisoFicha> : null}

      <PestanasFicha etiqueta="Vista de la nómina" valor={vistaDetalle} onElegir={setVistaDetalle}
        pestanas={[{ id: "prenomina", texto: "Prenómina" }, { id: "asistencia", texto: "Asistencia y pago", n: recibos.length, aviso: conAvisos > 0 }]} />

      {/* (27/11/2026) Nómina formal: totales de ISR e IMSS y quién quedó sin calcular. */}
      {Number(periodo.formal) === 1 ? (
        <SeccionFicha primera titulo="Nómina formal: lleva ISR e IMSS" aria-label="Nómina formal" data-nomina-formal
          acciones={<span className={etiqueta("neutro")}>Pre-nómina, no timbrada</span>}>
          <Campos>
            {tarjetasFormal(data.fiscal).map((t) => (
              <Campo key={t.titulo} etiqueta={t.titulo}>
                <span className="font-semibold tabular-nums">{t.valor}</span>
                {t.nota ? <span className={`block ${SECUNDARIO}`}>{t.nota}</span> : null}
              </Campo>
            ))}
          </Campos>
          {(data.fiscal?.sin_calcular ?? []).length ? (
            <div className="mt-4">
              <AvisoFicha tono="error" accion={{ texto: "Completar en Configuración › Nómina", href: "/panel/nomina/configuracion" }}>
                <b>Sin ISR ni IMSS (no se puede enviar ni autorizar): {data.fiscal.sin_calcular.map((x) => x.nombre).join(", ")}.</b>
              </AvisoFicha>
            </div>
          ) : null}
        </SeccionFicha>
      ) : null}

      {vistaDetalle === "prenomina" ? (
        <SeccionFicha primera={Number(periodo.formal) !== 1} titulo="Prenómina">
          <Prenomina idPeriodo={id} filtroInicial={params.get("filtro") ?? ""} fechaInicio={periodo.fecha_inicio} alAbrir={(idRecibo) => setAbierto(idRecibo)} />
        </SeccionFicha>
      ) : (
        <SeccionFicha primera={Number(periodo.formal) !== 1} titulo="Asistencia y pago">
          {/* (29/11/2026) Las cifras de asistencia y pago van solo en esta pestaña: en «Prenómina» repetían personas y neto. */}
          <FranjaCifras className="mb-4" items={[
            { clave: "personas", etiqueta: "Personas", valor: recibos.length, nota: conAvisos ? `${conAvisos} con avisos por revisar` : "sin avisos" },
            { clave: "neto", etiqueta: "Neto a pagar", valor: dinero(periodo.total_neto), tono: "dinero" },
            { clave: "transferencia", etiqueta: "Por transferencia", valor: dinero(periodo.total_transferencia) },
            { clave: "efectivo", etiqueta: "En efectivo", valor: dinero(periodo.total_efectivo) },
            { clave: "faltas", etiqueta: "Faltas", valor: suma("faltas"), tono: suma("faltas") ? "error" : null },
            { clave: "retardos", etiqueta: "Retardos", valor: suma("retardos"), nota: "no descuentan sueldo", tono: suma("retardos") ? "aviso" : null },
            { clave: "extra", etiqueta: "Horas extra", valor: horas(extraTotal), nota: suma("minTriples") ? `${horas(suma("minTriples"))} al triple` : null },
          ]} />
          {recibos.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-[13px] text-slate-500">Nadie entra en esta nómina. Revisa que tus empleados tengan «{periodo.periodicidad}» como periodo de pago y que no estén ya en otra nómina de esas fechas.</p>
          ) : (
            <section className={TARJETA_TABLA} aria-label="Asistencia del periodo y pago">
              <div className={DESPLAZA_TABLA}>
                <table className="w-full min-w-[1400px] border-collapse">
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th scope="col" className={TH_NOMBRE}>Empleado</th>
                      {["Puesto", "Trabajó", "Horas", "Faltas", "Retardos", "Horas extra", "Días pagados", "Percepciones", "Descuentos", "Neto", "Transferencia", "Efectivo"].map((h) => <th key={h} scope="col" className={TH}>{h}</th>)}
                      <th scope="col" className={TH}>{periodo.estado === "autorizado" ? "Envío" : "Avisos"}</th>
                      <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {recibos.map((r) => {
                      const avisos = r.datos?.alertas ?? [];
                      const envio = ENVIOS[r.envio_estado];
                      const res = r.datos?.resumen ?? {};
                      const extra = (res.minDobles ?? 0) + (res.minTriples ?? 0);
                      const nombre = r.datos?.empleado?.nombre ?? "la persona";
                      const abiertoFila = desplegado === r.id;
                      return (
                        <Fragment key={r.id}>
                        <tr className={`${FILA_CLIC} ${abiertoFila ? "bg-blue-50/60" : ""}`} onClick={() => setDesplegado(abiertoFila ? null : r.id)} data-recibo={r.id}>
                          <td className={CELDA_NOMBRE}>
                            <span className="flex items-center gap-1.5">
                              <button type="button" aria-expanded={abiertoFila} aria-label={`Ver asistencia de ${nombre}`} className="grid size-6 place-items-center rounded text-slate-400 hover:bg-slate-100" onClick={(e) => { e.stopPropagation(); setDesplegado(abiertoFila ? null : r.id); }}>
                                <span aria-hidden="true" className={`inline-block text-[10px] transition-transform ${abiertoFila ? "rotate-90" : ""}`}>▶</span>
                              </button>
                              <NombreEmpleado id={r.id_empleado}>{r.datos?.empleado?.nombre ?? r.id_empleado}</NombreEmpleado>
                            </span>
                          </td>
                          <td>{r.datos?.empleado?.puesto || r.puesto_actual || <span className={SECUNDARIO}>—</span>}</td>
                          <td>{res.diasTrabajados == null ? "—" : `${res.diasTrabajados} d`}</td>
                          <td>{res.minTrabajados ? horas(res.minTrabajados) : <span className={SECUNDARIO}>—</span>}</td>
                          <td className={res.faltas ? "font-semibold text-red-700" : SECUNDARIO}>{res.faltas ?? "—"}</td>
                          <td className={res.retardos ? "font-semibold text-amber-700" : SECUNDARIO}>{res.retardos ?? "—"}</td>
                          <td>{extra ? <>{horas(extra)}{res.minTriples ? <span className="text-red-700"> · {horas(res.minTriples)} triples</span> : null}</> : <span className={SECUNDARIO}>—</span>}</td>
                          <td className="font-semibold">{res.diasPagados ?? "—"}{res.diasRango ? <span className={`font-normal ${SECUNDARIO}`}> / {res.diasRango}</span> : null}</td>
                          <td>{dinero(r.total_percepciones)}</td>
                          <td>{dinero(r.total_descuentos)}</td>
                          <td className={`font-bold ${Number(r.neto) < 0 ? "text-red-700" : "text-slate-900"}`}>{dinero(r.neto)}</td>
                          <td>{dinero(r.transferencia)}</td>
                          <td>{dinero(r.efectivo)}</td>
                          <td className="max-w-[240px]">
                            {periodo.estado === "autorizado" ? (envio ? <Chip tono={envio.tono}>{envio.texto}</Chip> : "—") : avisos.length ? (
                              <span className="block truncate text-amber-800" title={avisos.join("\n")}>⚠ {avisos[0]}{avisos.length > 1 ? ` (+${avisos.length - 1})` : ""}</span>
                            ) : <span className={SECUNDARIO}>—</span>}
                          </td>
                          <td className={CELDA_ACCIONES}><AccionesFila acciones={[{ accion: "ver", etiqueta: `Ver recibo de ${nombre}`, onClick: () => setAbierto(r.id) }]} /></td>
                        </tr>
                        {abiertoFila ? (
                          <tr className="bg-blue-50/30">
                            <td colSpan={15} className="px-3 pb-4 pt-1">
                              <AsistenciaRecibo recibo={r} onEditar={() => setAbierto(r.id)} onCorregir={corregir?.(r)} onAjustar={ajustar?.(r)} />
                            </td>
                          </tr>
                        ) : null}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </SeccionFicha>
      )}

      {editarDia ? (
        <EditarDiaAsistencia
          idEmpresa={periodo.id_empresa}
          {...editarDia}
          onCerrar={(huboCambios) => {
            setEditarDia(null);
            if (huboCambios) accion("calcular", {}, "Asistencia corregida: la nómina se recalculó. Lo que ajustaste a mano se conserva.");
          }}
        />
      ) : null}
      {ajuste ? <DialogoAjuste periodo={periodo} {...ajuste} alCerrar={() => setAjuste(null)} alCreado={() => mutate()} /> : null}
      {recibo ? <EditorRecibo recibo={recibo} periodo={periodo} editable={a.editar} idEmpresa={periodo.id_empresa} alCambiar={() => mutate()} alCerrar={() => setAbierto(null)} onCorregir={corregir?.(recibo)} /> : null}

      <AvisoCfdiVigentes cfdi={cfdiBloqueo} idPeriodo={id} alCerrar={() => setCfdiBloqueo(null)} />
      <Dialog open={Boolean(confirmar)} onOpenChange={(v) => !v && setConfirmar(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{confirmar === "autorizar" ? "Autorizar la nómina" : confirmar === "enviar" ? "Enviar a autorizar" : "Cancelar la nómina"}</DialogTitle>
            <DialogDescription>
              {confirmar === "autorizar"
                ? `Se cierra el periodo (ya no se podrán editar las checadas de esas fechas) y se envía a cada persona su recibo en PDF por correo para firmarlo. Neto total: ${dinero(periodo.total_neto)}.`
                : confirmar === "enviar"
                  ? "El dueño de la cuenta la revisará y autorizará. Mientras tanto ya no se puede editar; si hace falta, se regresa a borrador."
                  : periodo.estado === "autorizado"
                    ? "Los recibos quedan cancelados, sus firmas pendientes se anulan y las checadas de esas fechas se pueden volver a corregir."
                    : "La nómina queda cancelada. Podrás crear otra para esas fechas."}
            </DialogDescription>
          </DialogHeader>
          {confirmar === "cancelar" ? (
            <label className="grid gap-1.5 text-sm font-medium">Motivo<textarea className="min-h-20 rounded-lg border border-gray-300 p-2" value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmar(null)}>Volver</Button>
            {confirmar === "autorizar" ? <Button disabled={ocupado} onClick={() => accion("autorizar", {}, "Nómina autorizada. Enviando recibos…")}>Autorizar</Button> : null}
            {confirmar === "enviar" ? <Button disabled={ocupado} onClick={() => accion("enviar", {}, "Enviada a autorizar.")}>Enviar</Button> : null}
            {confirmar === "cancelar" ? <Button className="bg-red-600 hover:bg-red-700" disabled={ocupado || !motivo.trim()} onClick={() => accion("cancelar", { motivo }, "Nómina cancelada.")}>Cancelar nómina</Button> : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
