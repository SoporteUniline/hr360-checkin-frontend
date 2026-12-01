"use client";
// Comunicados automáticos, CONFIGURACIÓN con el estándar ADAMIA (01/12/2026, docs/homologacion.md). Antes (maqueta
// «Automaticos», 27/11/2026): reglas en una rejilla dentro de tarjeta y «Vista previa de hoy» en una tarjeta a la derecha.
// Ahora, a todo el ancho:
//   - EncabezadoPagina: título, descripción y, a la derecha, empresa, Hora y «Guardar cambios»;
//   - las reglas en una tabla estándar (TARJETA_TABLA, TH, FILA; una línea por regla) con sus controles de siempre:
//     Para (select), Cuándo, Canales (App fija + Push y Correo) y Activo (interruptor Sí/No);
//   - «Vista previa de hoy» como sección plana (SeccionFicha) con lo que se publica hoy en una tabla y lo de mañana.
// Cumpleaños, aniversarios, bienvenida y festivos se publican solos cada día a la hora de la empresa, con las plantillas
// de felicitación de Avisos. Sin duplicados (lo garantiza el servidor).
// Backend (sin cambios): GET|PUT /checador/comunicados/automaticos, GET /automaticos/previa, GET|PUT /config.
import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { EncabezadoPagina } from "@/components/formulario";
import { SelectorEmpresa } from "@/components/nomina/comun";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO, TARJETA_TABLA, TH, TH_NOMBRE } from "@/components/tabla/estandar/estilos";
import axios from "@/lib/axios";
import { RUTA_PLANTILLAS } from "@/lib/avisos/avisos.mjs";
import { API, AUDIENCIAS_AUTO, REGLAS_AUTO, cuandoAuto, errorDe, horaHH, normalizarConfig, publicacionesDelDia, reglasAuto, textoManana } from "@/lib/comunicados/comunicados.mjs";
import PestanasComunicados from "./PestanasComunicados";
import { AvisoError, Mensaje, conEmpresa, get, opcionesSwr, useEmpresa, usePuedeEditar } from "./comun";

const HORAS = Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, "0")}:00`);
const reglasDe = (d) => (Array.isArray(d) ? d : d?.automaticos ?? d?.reglas ?? d?.items ?? []);
// Controles de 32–36 px y 13 px (estándar de tablas y botones).
const SELECT = "h-8 rounded-lg border border-slate-300 bg-white px-2 text-[13px] text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-60";

// Interruptor compacto (checkbox con apariencia de switch) para la columna Activo: «Sí» / «No» junto al switch.
function InterruptorFila({ id, checked, onChange }) {
  return (
    <label htmlFor={id} className="inline-flex h-8 cursor-pointer items-center gap-2 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60">
      <input id={id} type="checkbox" className="peer sr-only" checked={Boolean(checked)} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden="true" className="relative h-5 w-9 shrink-0 rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-[#2563EB] peer-checked:after:translate-x-4 peer-focus-visible:ring-2 peer-focus-visible:ring-brand peer-focus-visible:ring-offset-2" />
      <span className="text-[13px] font-semibold text-slate-800">{checked ? "Sí" : "No"}</span>
    </label>
  );
}

export default function Automaticos() {
  const empresa = useEmpresa();
  const editar = usePuedeEditar();
  const listo = empresa.listo;
  const auto = useSWR(listo ? conEmpresa(`${API}/automaticos`, empresa.idEmpresa) : null, get, opcionesSwr);
  const config = useSWR(listo ? conEmpresa(`${API}/config`, empresa.idEmpresa) : null, get, opcionesSwr);
  const previa = useSWR(listo ? conEmpresa(`${API}/automaticos/previa`, empresa.idEmpresa) : null, get, opcionesSwr);
  const [reglas, setReglas] = useState(() => reglasAuto([]));
  const [hora, setHora] = useState("08:00");
  const [mensaje, setMensaje] = useState(null);
  const [guardando, setGuardando] = useState(false);
  useEffect(() => { if (auto.data) setReglas(reglasAuto(reglasDe(auto.data))); }, [auto.data]);
  useEffect(() => { if (config.data) setHora(normalizarConfig(config.data.config ?? config.data).hora_automaticos); }, [config.data]);
  const cambiar = (regla, cambios) => setReglas((rs) => rs.map((r) => (r.regla === regla ? { ...r, ...cambios } : r)));

  const guardar = async () => {
    setGuardando(true); setMensaje(null);
    const e = empresa.idEmpresa ? { empresa: empresa.idEmpresa } : {};
    try {
      await axios.put(`${API}/automaticos`, { ...e, reglas });
      const horaGuardada = normalizarConfig(config.data?.config ?? config.data ?? {}).hora_automaticos;
      if (hora !== horaGuardada) await axios.put(`${API}/config`, { ...e, hora_automaticos: hora });
      setMensaje({ tipo: "ok", texto: "Comunicados automáticos guardados." });
      await Promise.all([auto.mutate(), config.mutate(), previa.mutate()]);
    } catch (err) { setMensaje({ tipo: "error", texto: errorDe(err, "No se pudieron guardar.") }); }
    finally { setGuardando(false); }
  };

  const hoy = publicacionesDelDia(previa.data?.hoy);
  return (
    <div className="space-y-5" data-pantalla="automaticos" data-estilo="adamia">
      <EncabezadoPagina
        titulo="Comunicados automáticos"
        descripcion="Usan las mismas plantillas de felicitación que ya tienes en Avisos. Se publican solos a la hora que elijas."
        acciones={(
          <>
            <SelectorEmpresa {...empresa} />
            <label htmlFor="auto-hora" className="flex items-center gap-2 text-[13px] font-semibold text-slate-700">Hora
              <select id="auto-hora" className={`${SELECT} h-9 w-24 rounded-xl`} value={horaHH(hora)} onChange={(e) => setHora(e.target.value)}>{HORAS.map((h) => <option key={h} value={h}>{h}</option>)}</select>
            </label>
            {editar ? <BotonTexto accion="guardar" variante="primario" disabled={guardando || !auto.data} onClick={guardar}>{guardando ? "Guardando…" : "Guardar cambios"}</BotonTexto> : null}
          </>
        )}
      />
      <PestanasComunicados />
      <Mensaje mensaje={mensaje} />
      <AvisoError error={auto.error} porDefecto="No se pudieron cargar los automáticos." reintentar={auto.mutate} />

      <section aria-label="Reglas automáticas" className={TARJETA_TABLA} data-reglas-automaticas>
        <fieldset disabled={!editar} className="contents">
          <div className={DESPLAZA_TABLA}>
            <table className="w-full border-collapse">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>Qué se publica</th>
                  <th scope="col" className={TH}>Detalle</th>
                  <th scope="col" className={TH}>Para</th>
                  <th scope="col" className={TH}>Cuándo</th>
                  <th scope="col" className={TH}>Canales</th>
                  <th scope="col" className={TH}>Activo</th>
                </tr>
              </thead>
              <tbody>
                {reglas.map((r) => {
                  const base = REGLAS_AUTO.find((x) => x.regla === r.regla);
                  return (
                    <tr key={r.regla} data-regla={r.regla} className={FILA}>
                      <td className={CELDA_NOMBRE}>{base.titulo}</td>
                      <td><span className={`block max-w-[280px] truncate ${SECUNDARIO}`} title={base.detalle}>{base.detalle}</span></td>
                      <td>
                        <select aria-label={`Para quién: ${base.titulo}`} className={SELECT} value={r.audiencia} onChange={(e) => cambiar(r.regla, { audiencia: e.target.value })}>
                          {AUDIENCIAS_AUTO.map((a) => <option key={a.clave} value={a.clave}>{a.texto}</option>)}
                        </select>
                      </td>
                      <td>{cuandoAuto(r.regla, hora)}</td>
                      <td>
                        <span className="inline-flex items-center gap-3" role="group" aria-label={`Canales: ${base.titulo}`}>
                          <span>App</span>
                          {[["push", "Push"], ["correo", "Correo"]].map(([k, t]) => (
                            <label key={k} className="inline-flex h-8 cursor-pointer items-center gap-1.5">
                              <input type="checkbox" className="size-4 accent-[#2563EB]" checked={Boolean(r.canales[k])} onChange={(e) => cambiar(r.regla, { canales: { ...r.canales, [k]: e.target.checked } })} />{t}
                            </label>
                          ))}
                        </span>
                      </td>
                      <td><InterruptorFila id={`auto-${r.regla}`} checked={r.activo} onChange={(v) => cambiar(r.regla, { activo: v })} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </fieldset>
        <p className="m-0 border-t border-slate-100 px-4 py-3 text-[13px] text-slate-500">
          Quien no quiera que se publique su cumpleaños puede ocultarlo desde Mi espacio. <Link href={RUTA_PLANTILLAS} className="font-semibold text-[#2563EB] hover:underline">Editar plantillas de felicitación</Link>
        </p>
      </section>

      <SeccionFicha titulo="Vista previa de hoy" data-previa-hoy>
        <AvisoError error={previa.error} porDefecto="No se pudo cargar la vista previa." />
        {previa.isLoading ? <p role="status" className="text-[13px] text-slate-500">Cargando…</p> : null}
        {previa.data && !hoy.length ? <p className="text-[13px] text-slate-600">Hoy no se publica nada automático.</p> : null}
        {hoy.length ? (
          <div className={`${TARJETA_TABLA} ${DESPLAZA_TABLA}`}>
            <table className="w-full border-collapse">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>Publicación</th>
                  <th scope="col" className={TH}>Texto</th>
                  <th scope="col" className={TH}>Felicitaciones</th>
                </tr>
              </thead>
              <tbody>
                {hoy.map((x, i) => (
                  <tr key={x.id ?? `${x.regla}-${i}`} className={FILA} data-previa-publicacion>
                    <td className={CELDA_NOMBRE}><span className="block max-w-[280px] truncate" title={x.titulo}>{x.titulo}</span></td>
                    {/* Texto de una persona o plantilla: como texto, en una línea; completo en el title. */}
                    <td><span className="block max-w-[420px] truncate" title={String(x.cuerpo ?? "")}>{String(x.cuerpo ?? "")}</span></td>
                    <td>{Number(x.reacciones) ? `${x.reacciones} compañeros felicitaron` : <span className="text-slate-300">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {previa.data ? <p className="mt-3 text-[13px] font-semibold text-slate-700">{textoManana(previa.data.manana)}</p> : null}
      </SeccionFicha>
    </div>
  );
}
