"use client";

// (05/12/2026) Paso 2 «Revisar asistencia» del asistente «Nueva nómina»: SOLO los días con algo por decidir del periodo
// (backend: GET /checador/nomina/periodos/pendientes), cada uno con su acción de un clic y su efecto en el pago, y a la
// derecha «Así se pagaría hoy» (el mismo cálculo de la nómina, sin guardar nada). Nada bloquea: «Continuar» siempre.
// Las acciones usan los MISMOS endpoints que Asistencias (lo corregido aquí queda en Asistencias, con historial):
//   - Horas extra «Autorizar»: GET/PUT /checador/horas-extra/empleado/:id (la propuesta del reloj de ese día, como el panel
//     del día). «Deshacer»: el mismo PUT quitando el registro.
//   - Sin salida «Poner salida»: POST /checador/asistencias/masivo/horario-normal (cierra a la salida de su horario).
//   - Falta «Permiso con goce / Incapacidad / Vacaciones»: PUT /checador/asistencias/:id/estado-dia (con el motivo de la
//     corrección; la incapacidad pide folio).
//   - «Dejar como falta», «Dejar así», «No pagar»: solo una marca de quien revisa (no cambia nada en Asistencias).
//   - Lo demás (no autorizar en el reloj, justificar un retardo): «Reloj del día» abre aquí mismo la ventana de Asistencias
//     (EditarDiaAsistencia) y «Ver el día» lleva a Asistencias con «← Volver a la nómina».
import { useMemo, useState } from "react";
import Link from "next/link";
import { useSnackbar } from "notistack";
import { Clock, ExternalLink } from "lucide-react";
import axios from "@/lib/axios";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { etiqueta } from "@/components/tabla/estandar/estilos";
import { mensajeError } from "@/components/nomina/comun";
import EditarDiaAsistencia from "@/app/panel/registro-asistencia/EditarDiaAsistencia";
import { FORMAS_PAGO } from "@/lib/asistencia/horasExtra.mjs";
import { duracion } from "@/lib/nomina/extraPorAutorizar.mjs";
import {
  FILTROS, TIPO, cifrasPago, cuerpoAutorizarExtra, diaTexto, enlaceAsistencias, enlaceDia, filtrar, hora12, notaSinResolver, textoPendiente,
} from "@/lib/nomina/asistente.mjs";

const MOTIVO = "Corregido al revisar la nómina";
const CHICO = "!h-8 !px-2.5 text-[12.5px]";
const leerLocal = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const guardarLocal = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

function Fila({ p, hecho, marca, acciones, volver, onReloj, onDeshacer, ocupado, folio }) {
  const t = TIPO[p.tipo];
  const txt = textoPendiente(p);
  const resuelto = hecho || marca;
  return (
    <li className={`grid gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 sm:grid-cols-[136px_minmax(0,1fr)] lg:grid-cols-[136px_minmax(0,1fr)_auto] lg:items-center ${resuelto ? "opacity-70" : ""}`}
      data-pendiente={p.clave} data-tipo={p.tipo} data-resuelto={resuelto ? "1" : "0"}>
      <div className="min-w-0">
        <span className={etiqueta(t.tono)}>{t.texto}</span>
        <b className="mt-1 block truncate text-[13.5px] text-slate-900">{p.nombre}</b>
        <span className="text-[12.5px] text-slate-600">{diaTexto(p.fecha)}</span>
      </div>
      <div className="min-w-0 text-[13px] text-slate-800">
        {txt.detalle}
        <span className="block text-[12.5px] text-slate-600">{txt.efecto}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 sm:col-span-2 lg:col-span-1 lg:justify-end">
        {resuelto ? (
          <>
            <span className="text-[13px] font-semibold text-green-700" data-hecho>✓ {hecho?.texto ?? marca}</span>
            {hecho?.deshacer || marca ? <BotonTexto Icono={false} className={CHICO} disabled={ocupado} onClick={onDeshacer} data-deshacer>Deshacer</BotonTexto> : null}
          </>
        ) : (
          <>
            {acciones.map((a, i) => (
              <BotonTexto key={a.texto} Icono={false} variante={i === 0 ? "primario" : "secundario"} className={CHICO} disabled={ocupado} onClick={a.onClick} data-accion={a.id}>{a.texto}</BotonTexto>
            ))}
            {folio}
            <BotonTexto Icono={Clock} className={CHICO} disabled={ocupado} onClick={onReloj} data-reloj-dia title="Abrir aquí el reloj del día de Asistencias">Reloj del día</BotonTexto>
            <Link href={enlaceDia(p, volver)} className="inline-flex h-8 items-center gap-1 rounded-xl px-2 text-[12.5px] font-semibold text-[#2563eb] hover:underline" data-ver-dia>
              Ver el día <ExternalLink className="size-3.5" aria-hidden="true" />
            </Link>
          </>
        )}
      </div>
    </li>
  );
}

export default function PasoRevisar({ estado, idEmpresa, volver, pendientes, marcas, marcar, hechos, setHechos, sinResolver, alContinuar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [filtro, setFiltro] = useState("todos");
  const [ocupado, setOcupado] = useState(null); // clave de la fila en curso
  const [reloj, setReloj] = useState(null);
  const [folio, setFolio] = useState(null); // { p, opcion, valor }
  const [autoriza, setAutorizaEstado] = useState(() => leerLocal("adamia:nomina-autoriza", ""));
  const [forma, setFormaEstado] = useState(() => leerLocal("adamia:nomina-forma", FORMAS_PAGO[0]));
  const setAutoriza = (v) => { setAutorizaEstado(v); guardarLocal("adamia:nomina-autoriza", v); };
  const setForma = (v) => { setFormaEstado(v); guardarLocal("adamia:nomina-forma", v); };
  const d = pendientes.data;
  const tiposFalta = d?.tipos_falta ?? [];
  const autorizadores = d?.autorizadores ?? [];
  const autorizaValido = autorizadores.some((a) => String(a.id) === String(autoriza)) ? String(autoriza) : "";

  // Lo que manda el servidor más lo resuelto aquí (ya no viene en la lista, pero se ve como hecho con «Deshacer»).
  const todos = useMemo(() => {
    const vistos = new Map((d?.pendientes ?? []).map((p) => [p.clave, p]));
    for (const h of Object.values(hechos)) if (!vistos.has(h.item.clave)) vistos.set(h.item.clave, h.item);
    return [...vistos.values()].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre, "es"));
  }, [d, hechos]);
  const visibles = filtrar(todos, filtro);
  const conteoSin = sinResolver.reduce((c, p) => ({ ...c, [p.tipo]: (c[p.tipo] ?? 0) + 1 }), {});
  const hayExtra = todos.some((p) => p.tipo === "extra");

  const correr = async (p, fn) => {
    setOcupado(p.clave);
    try {
      await fn();
      await pendientes.mutate();
    } catch (e) {
      enqueueSnackbar(mensajeError(e, "No se pudo guardar. Intenta de nuevo o ábrelo en el reloj del día."), { variant: "error" });
    } finally {
      setOcupado(null);
    }
  };
  const hecho = (p, texto, deshacer = null) => setHechos((h) => ({ ...h, [p.clave]: { item: p, texto, deshacer } }));

  const autorizarExtra = (p) => correr(p, async () => {
    if (!autorizaValido) {
      enqueueSnackbar("Elige arriba quién autoriza las horas extra.", { variant: "warning" });
      document.querySelector("[data-campo='autoriza']")?.focus();
      return;
    }
    const { data } = await axios.get(`/checador/horas-extra/empleado/${p.id_empleado}`, { params: { desde: p.fecha, hasta: p.fecha } });
    const propuesta = (data?.propuestas ?? []).find((x) => String(x.fecha).slice(0, 10) === p.fecha);
    if (!propuesta) {
      enqueueSnackbar("El reloj no propone horas extra después de su salida ese día: decídelo en el reloj del día.", { variant: "info" });
      setReloj(p);
      return;
    }
    const r = await axios.put(`/checador/horas-extra/empleado/${p.id_empleado}`, cuerpoAutorizarExtra(propuesta, { autoriza: autorizaValido, forma }));
    const nuevos = (r.data?.registros ?? []).filter((x) => String(x.fecha).slice(0, 10) === p.fecha && String(x.desde) === String(propuesta.desde)).map((x) => x.id);
    hecho(p, `Autorizadas (${duracion(propuesta.minutos)})`, nuevos.length
      ? () => axios.put(`/checador/horas-extra/empleado/${p.id_empleado}`, { registros: [], quitar: nuevos }) : null);
  });
  const ponerSalida = (p) => correr(p, async () => {
    const r = await axios.post("/checador/asistencias/masivo/horario-normal", { ids: [p.id_asistencia], motivo: `${MOTIVO}: se puso la salida de su horario` });
    if (!r.data?.aplicados) throw { response: { data: { error: r.data?.omitidos?.[0]?.razon ?? "No se pudo poner la salida." } } };
    hecho(p, `Salida ${hora12(p.hora_salida)} registrada`);
  });
  const justificar = (p, o, numFolio = "") => correr(p, async () => {
    await axios.put(`/checador/asistencias/${p.id_asistencia}/estado-dia`, {
      id_tipo_permiso: o.id, motivo: `${o.nombre} (${MOTIVO.toLowerCase()})`, motivo_correccion: MOTIVO, ...(o.pide_folio ? { folio: numFolio } : {}),
    });
    setFolio(null);
    hecho(p, o.nombre);
  });

  const accionesDe = (p) => {
    const lista = [];
    if (p.tipo === "extra") {
      lista.push({ id: "autorizar", texto: "Autorizar", onClick: () => autorizarExtra(p) });
      lista.push({ id: "no-pagar", texto: "No pagar", onClick: () => marcar(p.clave, "No se pagan") });
    } else if (p.tipo === "sin_salida" && p.id_asistencia && p.hora_salida) {
      lista.push({ id: "poner-salida", texto: `Poner ${hora12(p.hora_salida)}`, onClick: () => ponerSalida(p) });
    } else if (p.tipo === "falta") {
      if (p.id_asistencia) {
        for (const o of tiposFalta) {
          lista.push({ id: `falta-${o.clase}`, texto: o.clase === "con_goce" ? "Permiso con goce" : o.nombre,
            onClick: () => (o.pide_folio ? setFolio({ p, opcion: o, valor: "" }) : justificar(p, o)) });
        }
      }
      lista.push({ id: "dejar-falta", texto: "Dejar como falta", onClick: () => marcar(p.clave, "Falta confirmada") });
    } else if (p.tipo === "retardo") {
      lista.push({ id: "dejar-asi", texto: "Dejar así", onClick: () => marcar(p.clave, "Se queda así") });
    }
    return lista;
  };
  const deshacer = (p) => {
    if (marcas[p.clave]) { marcar(p.clave, null); return; }
    const h = hechos[p.clave];
    if (!h?.deshacer) return;
    correr(p, async () => {
      await h.deshacer();
      setHechos((x) => { const n = { ...x }; delete n[p.clave]; return n; });
    });
  };

  const asi = d?.asi_se_pagaria ?? {};
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]" data-paso-revisar>
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar pendientes">
          {FILTROS.map((f) => {
            const n = f.id === "todos" ? todos.length : todos.filter((p) => p.tipo === f.id).length;
            return (
              <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)} data-filtro={f.id}
                className={`inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-[12.5px] font-semibold ${filtro === f.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"}`}>
                {f.texto} <span className="tabular-nums opacity-80">{n}</span>
              </button>
            );
          })}
        </div>

        {hayExtra ? (
          <div className="mb-3 grid gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 sm:grid-cols-2" data-autoriza-extra>
            <label className="grid gap-1 text-[13px] font-semibold text-slate-900">
              Autoriza las horas extra
              <select data-campo="autoriza" value={autorizaValido} onChange={(e) => setAutoriza(e.target.value)} className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-[13px] font-normal">
                <option value="">Elige quién autoriza</option>
                {autorizadores.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-[13px] font-semibold text-slate-900">
              Se pagan como
              <select data-campo="forma" value={forma} onChange={(e) => setForma(e.target.value)} className="h-9 rounded-xl border border-slate-300 bg-white px-2.5 text-[13px] font-normal">
                {FORMAS_PAGO.map((f) => <option key={f}>{f}</option>)}
              </select>
            </label>
          </div>
        ) : null}

        {pendientes.error ? (
          <p role="alert" className="m-0 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">{mensajeError(pendientes.error, "No se pudo revisar la asistencia del periodo.")}</p>
        ) : !d ? (
          <p role="status" className="m-0 text-[13px] text-slate-600">Revisando la asistencia del periodo…</p>
        ) : visibles.length === 0 ? (
          <p className="m-0 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-[13px] text-slate-700" data-sin-pendientes>
            {todos.length ? "Sin pendientes de este tipo." : "Nada que decidir en este periodo: la asistencia está completa."}
          </p>
        ) : (
          <ul className="m-0 grid list-none gap-2 p-0" aria-label="Pendientes del periodo" data-lista-pendientes>
            {visibles.map((p) => (
              <Fila key={p.clave} p={p} hecho={hechos[p.clave]} marca={marcas[p.clave]} acciones={accionesDe(p)} volver={volver}
                ocupado={ocupado === p.clave} onReloj={() => setReloj(p)} onDeshacer={() => deshacer(p)}
                folio={folio?.p.clave === p.clave ? (
                  <form className="flex items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); if (folio.valor.trim()) justificar(p, folio.opcion, folio.valor.trim()); }} data-folio>
                    <input autoFocus aria-label="Folio de la incapacidad" placeholder="Folio" value={folio.valor} onChange={(e) => setFolio({ ...folio, valor: e.target.value })}
                      className="h-8 w-28 rounded-lg border border-slate-300 px-2 text-[13px]" maxLength={40} />
                    <BotonTexto Icono={false} variante="primario" className={CHICO} disabled={!folio.valor.trim()} onClick={() => justificar(p, folio.opcion, folio.valor.trim())}>Guardar</BotonTexto>
                  </form>
                ) : null} />
            ))}
          </ul>
        )}
        <p className="mt-3 text-[12.5px] text-slate-700">
          Solo aparecen los días con algo por decidir. Lo que corrijas aquí se guarda en Asistencias, igual que si lo hicieras allá.{" "}
          <Link href={enlaceAsistencias(estado, volver)} className="font-semibold text-[#2563eb] hover:underline" data-abrir-asistencias>Abrir Asistencias completo</Link>
        </p>
      </div>

      <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 lg:sticky lg:top-4" aria-label="Así se pagaría hoy" data-asi-se-pagaria>
        <h3 className="m-0 mb-2 text-[15px] font-bold text-slate-900">Así se pagaría hoy</h3>
        <dl className="m-0">
          {cifrasPago(asi, sinResolver.length).map((c) => (
            <div key={c.clave} className="flex items-baseline justify-between gap-3 border-b border-slate-100 py-1.5 text-[13px] last:border-0" data-cifra={c.clave}>
              <dt className="text-slate-700">{c.etiqueta}</dt>
              <dd className={`m-0 font-bold tabular-nums ${c.grande ? "text-[19px] text-[#2563eb]" : "text-slate-900"}`}>{d ? c.valor : "…"}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[12.5px] text-slate-700" data-nota-pendientes>{notaSinResolver(conteoSin)}</p>
        {pendientes.isValidating && d ? <p role="status" className="m-0 text-[12px] text-slate-500">Actualizando…</p> : null}
        <BotonTexto variante="primario" Icono={false} className="mt-2 w-full justify-center" onClick={alContinuar} data-continuar="3">Continuar →</BotonTexto>
      </aside>

      {reloj ? (
        <EditarDiaAsistencia idEmpresa={idEmpresa} idEmpleado={reloj.id_empleado} nombre={reloj.nombre} fecha={reloj.fecha}
          onCerrar={(cambios) => { setReloj(null); if (cambios) pendientes.mutate(); }} />
      ) : null}
    </div>
  );
}
