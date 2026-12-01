"use client";

// Turnos extra: RH arma quién viene a trabajar tiempo extra un día, con avisos de ley, y ve el turno en vivo.
// Backend: /checador/turnos-extra (hr360-checkin-backend/docs/turnos-extra.md).
// Homologación (01/12/2026, docs/homologacion.md): vista maestro-detalle de la semana. Encabezado EncabezadoPagina, semana en
// una fila de filtros estándar, a la izquierda la lista compacta de turnos (tabla estándar, una línea por turno, la elegida
// resaltada) y a la derecha el detalle en vivo como ficha plana (FranjaDatos + SeccionFicha + tabla estándar).
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import axios from "@/lib/axios";
import { EncabezadoPagina } from "@/components/formulario";
import {
  BOTON_FILTRO, BOTON_LIMPIAR, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_CLIC, FILA_ENCABEZADO, FILA_FILTROS, SECUNDARIO, SIN_DATOS,
  TARJETA_TABLA, TH, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { AvisoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import useUnidadesNegocio from "@/hooks/useUnidadesNegocio";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import TurnoExtraDialog from "./TurnoExtraDialog";
import {
  FASES, estadoPersona, faseTurno, textoDia, textoSemana,
} from "@/lib/asistencia/turnosExtra.mjs";
import { semanaDe, sumarDias } from "@/lib/fechaHora.mjs";
import { formatearMinutos } from "@/lib/asistencia/jornada.mjs";

const get = (url) => axios.get(url).then((r) => r.data);
const hoyLocal = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());

// Tonos de la lógica (turnosExtra.mjs) → tonos de etiqueta() del estándar.
const TONO = { gris: "neutro", azul: "info", verde: "exito", ambar: "aviso", rojo: "error" };
const hora = (marca) => (marca ? String(marca).slice(11, 16) : "—");

export default function TurnosExtraPage() {
  const { enqueueSnackbar } = useSnackbar();
  const [semana, setSemana] = useState(() => semanaDe(hoyLocal()));
  const [elegido, setElegido] = useState(null);
  const [dialogo, setDialogo] = useState(null); // { modo: "nuevo" | "editar" }
  const [cancelando, setCancelando] = useState(false);

  const { options } = useUnidadesNegocio();
  const empresas = useMemo(() => {
    const m = new Map();
    for (const o of options) if (o.id_empresa && !m.has(o.id_empresa)) m.set(o.id_empresa, { id: o.id_empresa, nombre: o.empresa_nombre || o.label });
    return [...m.values()];
  }, [options]);

  const lista = useSWR(`/checador/turnos-extra?desde=${semana.inicio}&hasta=${semana.fin}`, get);
  const turnos = useMemo(() => lista.data?.data ?? [], [lista.data]);
  const sinMigracion = lista.error?.response?.data?.codigo === "SIN_MIGRACION";

  useEffect(() => {
    if (!turnos.length) { setElegido(null); return; }
    if (!turnos.some((t) => t.id === elegido)) {
      const ahora = lista.data?.ahora;
      const vivo = turnos.find((t) => faseTurno(t, ahora) === "en_curso")
        ?? turnos.find((t) => faseTurno(t, ahora) === "programado") ?? turnos[0];
      setElegido(vivo.id);
    }
  }, [turnos, elegido, lista.data?.ahora]);

  const detalle = useSWR(elegido ? `/checador/turnos-extra/${elegido}` : null, get, {
    // En curso se refresca cada minuto para ver las checadas del reloj.
    refreshInterval: (d) => (d?.data?.turno?.fase === "en_curso" ? 60000 : 0),
  });
  const d = detalle.data?.data;
  const plantilla = useMemo(() => d?.personas ?? [], [d]);

  const guardado = (id) => {
    lista.mutate();
    if (id) { setElegido(id); detalle.mutate(); }
  };

  const cancelarTurno = async () => {
    try {
      await axios.post(`/checador/turnos-extra/${elegido}/cancelar`);
      enqueueSnackbar("Turno extra cancelado", { variant: "success" });
      lista.mutate(); detalle.mutate();
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.error || "No se pudo cancelar", { variant: "error" });
    } finally {
      setCancelando(false);
    }
  };

  return (
    <div className="space-y-5" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Turnos extra"
        descripcion="Arma quién viene a trabajar tiempo extra; se cuenta como horas extra y se ve en vivo con el reloj"
        acciones={(
          <Button className="rounded-xl" onClick={() => setDialogo({ modo: "nuevo" })} disabled={sinMigracion || !empresas.length}>
            <Plus aria-hidden="true" /> Nuevo turno extra
          </Button>
        )}
      />

      {/* Semana: fila de filtros estándar (controles de 36 px). */}
      <div className={FILA_FILTROS}>
        <Button variant="outline" size="icon" aria-label="Semana anterior" title="Semana anterior" className={`h-9 w-9 ${BOTON_FILTRO}`}
          onClick={() => setSemana((s) => semanaDe(sumarDias(s.inicio, -7)))}><ChevronLeft className="h-4 w-4" /></Button>
        <span className="inline-flex h-9 items-center rounded-xl border border-gray-200 bg-white px-3.5 text-[13px] font-semibold text-gray-700" data-semana>
          {textoSemana(semana)}
        </span>
        <Button variant="outline" size="icon" aria-label="Semana siguiente" title="Semana siguiente" className={`h-9 w-9 ${BOTON_FILTRO}`}
          onClick={() => setSemana((s) => semanaDe(sumarDias(s.inicio, 7)))}><ChevronRight className="h-4 w-4" /></Button>
        <Button variant="ghost" className={`h-9 text-[13px] ${BOTON_LIMPIAR}`} onClick={() => setSemana(semanaDe(hoyLocal()))}>Esta semana</Button>
      </div>

      {sinMigracion ? (
        <AvisoFicha>
          Turnos extra todavía no está activado en el servidor (falta correr la migración <code>20261119_turnos_extra.sql</code>).
        </AvisoFicha>
      ) : lista.error ? (
        <AvisoFicha tono="error">{lista.error?.response?.data?.error || "No se pudieron cargar los turnos extra."}</AvisoFicha>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[440px_minmax(0,1fr)]">
          {/* Maestro: lista compacta de turnos de la semana (una línea por turno; el elegido se resalta como fila seleccionada). */}
          <aside className="min-w-0 space-y-2">
            <div className={TARJETA_TABLA}>
              <div className={DESPLAZA_TABLA}>
                <table className="w-full border-collapse" aria-label="Turnos extra de la semana">
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th scope="col" className={TH}>Día</th>
                      <th scope="col" className={TH}>Turno</th>
                      <th scope="col" className={TH}>Horario</th>
                      <th scope="col" className={`${TH} text-right`} title="Personas">Pers.</th>
                      {empresas.length > 1 ? <th scope="col" className={TH}>Empresa</th> : null}
                      <th scope="col" className={TH}>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lista.isLoading ? (
                      <tr><td colSpan={6} className={SIN_DATOS}>Cargando…</td></tr>
                    ) : null}
                    {turnos.map((t) => {
                      const fase = FASES[faseTurno(t, lista.data?.ahora)];
                      const sel = t.id === elegido;
                      const personas = `${t.personas} ${Number(t.personas) === 1 ? "persona" : "personas"}`;
                      return (
                        <tr key={t.id} aria-selected={sel} data-turno={t.id} tabIndex={0}
                          onClick={() => setElegido(t.id)}
                          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setElegido(t.id); } }}
                          className={`${FILA_CLIC} outline-none focus-visible:bg-blue-50 ${sel ? "bg-blue-50 hover:bg-blue-50 [&>td:first-child]:shadow-[inset_3px_0_0_#2563eb]" : ""}`}>
                          <td className="font-semibold text-[#2563eb]">{textoDia(t.fecha)}</td>
                          <td className="max-w-[150px] truncate font-semibold text-slate-800" title={t.nombre}>{t.nombre}</td>
                          <td>{t.hora_inicio}–{t.hora_fin}</td>
                          <td className="text-right" title={personas}>{t.personas}</td>
                          {empresas.length > 1 ? <td className="max-w-[120px] truncate" title={t.nombre_empresa}>{t.nombre_empresa}</td> : null}
                          <td><span className={etiqueta(TONO[fase.tono])}>{fase.texto}</span></td>
                        </tr>
                      );
                    })}
                    {!lista.isLoading && !turnos.length ? (
                      <tr>
                        <td colSpan={6} className={SIN_DATOS}>
                          No hay turnos extra esta semana.
                          <button type="button" className="mt-2 block w-full font-semibold text-[#2563eb] hover:underline" onClick={() => setDialogo({ modo: "nuevo" })} disabled={!empresas.length}>
                            ＋ Programar uno
                          </button>
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="px-1 text-[13px] text-slate-500">Al día siguiente cada quien vuelve a su turno normal: el turno extra no cambia su horario.</p>
          </aside>

          {d ? <Detalle d={d} onEditar={() => setDialogo({ modo: "editar" })} onCancelar={() => setCancelando(true)} />
            : elegido ? <section className="min-w-0 py-6 text-[13px] text-slate-500">{detalle.error ? "No se pudo cargar el turno." : "Cargando…"}</section>
              : null}
        </div>
      )}

      <TurnoExtraDialog
        open={Boolean(dialogo)}
        onOpenChange={(v) => { if (!v) setDialogo(null); }}
        empresas={empresas}
        turno={dialogo?.modo === "editar" ? d?.turno : null}
        plantilla={dialogo?.modo === "editar" ? plantilla : null}
        fechaInicial={semana.inicio <= hoyLocal() && hoyLocal() <= semana.fin ? hoyLocal() : semana.inicio}
        onGuardado={guardado}
      />

      <AlertDialog open={cancelando} onOpenChange={setCancelando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cancelar «{d?.turno?.nombre}»?</AlertDialogTitle>
            <AlertDialogDescription>
              El turno queda como cancelado (no se borra) y se registra quién lo canceló. Las checadas que ya hicieron se quedan en Asistencias.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No, volver</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={cancelarTurno}>Sí, cancelar turno</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Detalle({ d, onEditar, onCancelar }) {
  const { turno, personas, resumen } = d;
  const fase = FASES[turno.fase] ?? FASES.programado;
  const activo = turno.estado !== "cancelado";
  const creado = String(turno.creado_en ?? "").replace("T", " ");
  const cuando = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(creado) ? `${textoDia(creado.slice(0, 10)).toLowerCase()} ${creado.slice(11, 16)}` : "";
  return (
    // Detalle en vivo como ficha plana: encabezado → FranjaDatos (cifras) → secciones. Sin tarjetas dentro de tarjetas.
    <section className="min-w-0 space-y-5" aria-label="Detalle del turno">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="font-titulo text-[20px] font-extrabold leading-tight tracking-tight text-[#0b1437]">{turno.nombre}</h2>
            <span className={etiqueta(TONO[fase.tono])} data-fase={turno.fase}>{turno.fase === "en_curso" ? "● " : ""}{fase.texto}</span>
          </div>
          <p className="mt-1 text-[13px] text-slate-700">
            {textoDia(turno.fecha)} · <b className="font-semibold">{turno.hora_inicio} – {turno.hora_fin}</b> ({formatearMinutos(turno.duracion)}) · tolerancia {turno.tolerancia_min} min
            {turno.motivo ? ` · Motivo: ${turno.motivo}` : ""}
          </p>
          <p className="text-[13px] text-slate-500">
            {turno.creado_por_nombre ? `Programó ${turno.creado_por_nombre}${cuando ? ` el ${cuando}` : ""} · ` : ""}horas autorizadas como extra al programarlas
            {turno.estado === "cancelado" ? ` · Canceló ${turno.cancelado_por_nombre ?? "—"}` : ""}
          </p>
        </div>
        {activo && turno.fase !== "terminado" ? (
          <div className="flex shrink-0 flex-wrap gap-2">
            <BotonTexto accion="editar" variante="secundario" onClick={onEditar}>Editar / agregar personas</BotonTexto>
            <BotonTexto accion="rechazar" variante="peligro" onClick={onCancelar}>Cancelar turno</BotonTexto>
          </div>
        ) : null}
      </div>

      <FranjaDatos datos={[
        { etiqueta: "Personas", destacado: true, dato: "personas",
          valor: <>{resumen.personas} <span className="font-normal text-slate-400">· {resumen.checaron} checaron · {resumen.sinLlegar} sin llegar</span></> },
        { etiqueta: "Horas extra hasta ahora", destacado: true, dato: "minutos",
          valor: <span title="Se actualiza con cada checada">{formatearMinutos(resumen.minutos)}</span> },
        { etiqueta: "Al doble", destacado: true, dato: "dobles", valor: <span className="text-green-700">{formatearMinutos(resumen.dobles)}</span> },
        { etiqueta: "Al triple", destacado: true, dato: "triples", valor: <span className={resumen.triples ? "text-red-700" : ""}>{formatearMinutos(resumen.triples)}</span> },
      ]} />

      <SeccionFicha titulo="Personas del turno" subtitulo="Las horas extra se actualizan con cada checada del reloj." primera>
        {/* Celular: tarjetas (permitido por el estándar en <768 px). */}
        <ul className="space-y-2 md:hidden" aria-label="Personas del turno">
          {personas.map((p) => {
            const e = estadoPersona(p.vivo);
            const alertas = p.avisos.filter((a) => a.nivel !== "info");
            return (
              <li key={p.id_empleado} className="rounded-xl border border-slate-200 bg-white p-3 text-[13px]">
                <div className="flex items-start justify-between gap-2">
                  <b className="font-semibold text-slate-800">{p.nombre_empleado}</b>
                  <span className={etiqueta(TONO[e.tono])}>{e.texto}</span>
                </div>
                <p className="text-slate-500">
                  Turno {p.horario_dia ?? "sin horario"}{p.vivo.salidaAnterior ? ` · salió ${hora(p.vivo.salidaAnterior)}` : ""}
                </p>
                <p className="mt-1 tabular-nums text-slate-700">
                  {p.vivo.entrada ? `Entró ${hora(p.vivo.entrada)}${p.vivo.salida ? ` · salió ${hora(p.vivo.salida)}` : ""}` : "Sin checada en este turno"}
                  {p.vivo.minutos ? <> · <b className="font-semibold">{formatearMinutos(p.vivo.minutos)}</b> (<span className="text-green-700">{formatearMinutos(p.vivo.dobles)}</span>{p.vivo.triples ? <> · <span className="text-red-700">{formatearMinutos(p.vivo.triples)} triple</span></> : null})</> : null}
                </p>
                {alertas.length ? <div className="mt-1.5 flex flex-wrap gap-1">{alertas.map((a) => <span key={a.codigo} className={etiqueta(a.nivel === "grave" ? "error" : "aviso")}>⚠ {a.mensaje}</span>)}</div> : null}
              </li>
            );
          })}
        </ul>

        {/* Escritorio: tabla estándar (encabezado 12.5 px, datos 13 px, una línea por persona, nombre fijo a la izquierda). */}
        <div className={`hidden md:block ${TARJETA_TABLA}`}>
          <div className={DESPLAZA_TABLA}>
            <table className="w-full min-w-[860px] border-collapse">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  {["Empleado", "Su turno normal", "Entrada", "Salida", "Tiempo extra", "Doble / triple", "Estado", "Alertas de ley"].map((h, i) => <th key={h} scope="col" className={i === 0 ? TH_NOMBRE : TH}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {personas.map((p) => {
                  const e = estadoPersona(p.vivo);
                  const alertas = p.avisos.filter((a) => a.nivel !== "info");
                  return (
                    <tr key={p.id_empleado} className={FILA}>
                      <td className={CELDA_NOMBRE}>{p.nombre_empleado}</td>
                      <td className={SECUNDARIO}>
                        {p.horario_dia ?? "Sin horario"}{p.vivo.salidaAnterior ? ` (salió ${hora(p.vivo.salidaAnterior)})` : ""}
                      </td>
                      <td>{hora(p.vivo.entrada)}</td>
                      <td>{hora(p.vivo.salida)}</td>
                      <td className="font-semibold">{p.vivo.minutos ? formatearMinutos(p.vivo.minutos) : <span className={VACIO}>—</span>}</td>
                      <td>
                        {p.vivo.minutos ? (
                          <><span className="text-green-700">{formatearMinutos(p.vivo.dobles)}</span>
                            {p.vivo.triples ? <> · <span className="text-red-700">{formatearMinutos(p.vivo.triples)}</span></> : null}</>
                        ) : <span className={VACIO}>—</span>}
                      </td>
                      <td><span className={etiqueta(TONO[e.tono])}>{e.texto}</span></td>
                      <td>
                        {alertas.length ? (
                          <div className="flex flex-nowrap gap-1">
                            {alertas.map((a) => (
                              <span key={a.codigo} title={a.mensaje} className={`${etiqueta(a.nivel === "grave" ? "error" : "aviso")} max-w-[300px]`}>
                                <span className="min-w-0 truncate">⚠ {a.mensaje}</span>
                              </span>
                            ))}
                          </div>
                        ) : <span className={VACIO}>—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </SeccionFicha>

      <SeccionFicha titulo="Cómo se ve en el reloj">
        <p className="text-[13px] text-slate-600">
          Por ahora el reloj registra estas checadas como siempre y aquí se calcula el turno con ellas
          (desde {turno.tolerancia_min} min antes de las {turno.hora_inicio}). Pronto el reloj las guardará como tramo de turno extra,
          sin abrir un día nuevo ni cerrar su turno; al día siguiente cada quien checa su turno normal.
        </p>
      </SeccionFicha>
    </section>
  );
}
