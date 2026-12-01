"use client";

// Nómina › Configuración (R3, nómina formal). El interruptor «Manejar nómina formal» (solo el dueño), los datos
// fiscales de la empresa, el estado de las tablas fiscales del año y «Lo que falta para nómina formal».
// Backend: /checador/nomina/fiscal/* (hr360-checkin-backend/docs/nomina-formal.md). Es una página, no una ventana.
// (01/12/2026, homologación: docs/homologacion.md, «Páginas de configuración») Antes eran tarjetas azul-gris con caja
// blanca adentro y letra de 16–17 px; ahora son secciones planas a todo el ancho (SeccionFicha), texto de 13 px, campos y
// botones de 36 px, los avisos en AvisoFicha y las personas con datos por completar en una tabla del estándar con
// «Completar datos» en la columna de acciones. Mismas llamadas, mismos permisos y la confirmación sigue en la página.
// (01/12/2026, homologación de formularios, parte 2; docs/estandar-editar.md) Los campos son «en línea» (sin caja, solo
// una línea abajo, 36 px) con la etiqueta negra arriba, en 3 columnas sin renglones a medias: RFC | Régimen fiscal | CP de
// expedición ; Registro patronal | Prima de riesgo | Zona del salario mínimo. «Exenciones con» y las dos posturas van en
// un renglón de 3. La confirmación de encender/apagar ya no va en caja.
import { useEffect, useState } from "react";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { SelectorEmpresa, mensajeError, useEmpresaNomina } from "@/components/nomina/comun";
import { ModuloNomina, Cargando, ErrorCarga } from "@/components/nomina/ModuloNomina";
import { AvisoFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { SECUNDARIO, etiqueta } from "@/components/tabla/estandar/estilos";
import { CeldaAcciones, CeldaNombre, FILA_NOMINA, Tabla } from "@/components/nomina/ModuloNomina";
import { BASES_EXENCIONES, avisosVencimiento, cambiosDe, fechaLarga, motivosParaNoEncender, valorCampo } from "@/lib/nomina/formal.mjs";

const get = (url) => axios.get(url).then((r) => r.data);
// Campo y etiqueta del estándar (36 px, 13 px). PiezasFormal (48 px, 16 px) lo siguen usando la ficha fiscal de cada
// persona y las tablas fiscales del administrador, que no son de esta pantalla.
const CAMPO = "block h-9 w-full min-w-0 rounded-none border-0 border-b border-[#cbd5e1] bg-transparent px-0.5 text-[16px] text-slate-900 outline-none focus:border-[#2563eb] focus:shadow-[inset_0_-1px_0_0_#2563eb] disabled:cursor-not-allowed disabled:border-dashed disabled:text-slate-500 md:text-[13px]";
// Las listas nativas «en línea» dibujan su flecha con data-variante="linea" (globals.css).
const LINEA = { "data-variante": "linea" };
const TONO = { verde: "exito", ambar: "aviso", rojo: "error", gris: "neutro" };
const Etiqueta = ({ tono = "gris", children }) => <span className={etiqueta(TONO[tono])}>{children}</span>;
function Campo({ etiqueta: texto, ayuda, children, htmlFor }) {
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-slate-900">{texto}</label>
      {children}
      {ayuda ? <p className="m-0 text-[12.5px] text-slate-700">{ayuda}</p> : null}
    </div>
  );
}
const CAMPOS = ["registro_patronal", "prima_riesgo", "rfc", "regimen_fiscal", "cp_expedicion", "zona_salario_minimo"];

export default function ConfiguracionNomina() {
  const { enqueueSnackbar } = useSnackbar();
  const empresa = useEmpresaNomina();
  const { data, error, isLoading, mutate } = useSWR(empresa.idEmpresa ? `/checador/nomina/fiscal/configuracion?empresa=${empresa.idEmpresa}` : null, get);
  const [borrador, setBorrador] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [confirmar, setConfirmar] = useState(null); // "encender" | "apagar"
  const [rechazo, setRechazo] = useState(null);
  // (28/11/2026, revisión de la contadora) «Exenciones con: UMA / Salario mínimo»: se guarda aparte.
  const [base, setBase] = useState("uma");
  const cfg = data?.configuracion;

  useEffect(() => {
    if (cfg) setBorrador(Object.fromEntries(CAMPOS.map((k) => [k, valorCampo(cfg[k] ?? (k === "zona_salario_minimo" ? "general" : ""))])));
    if (cfg) setBase(cfg.base_exenciones === "salario_minimo" ? "salario_minimo" : "uma");
  }, [cfg]);
  const baseGuardada = cfg?.base_exenciones === "salario_minimo" ? "salario_minimo" : "uma";
  const baseDisponible = cfg?.base_exenciones_disponible !== false;
  const guardarBase = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await axios.put(`/checador/nomina/fiscal/configuracion/${empresa.idEmpresa}`, { base_exenciones: base });
      enqueueSnackbar("Base de las exenciones guardada. Recalcula las nóminas en borrador.", { variant: "success" });
      await mutate();
    } catch (err) {
      enqueueSnackbar(mensajeError(err, "No se pudo guardar la base de las exenciones."), { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };

  const original = cfg ? Object.fromEntries(CAMPOS.map((k) => [k, cfg[k] ?? (k === "zona_salario_minimo" ? "general" : null)])) : {};
  const cambios = cambiosDe(original, borrador);
  const hayCambios = Object.keys(cambios).length > 0;

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await axios.put(`/checador/nomina/fiscal/configuracion/${empresa.idEmpresa}`, cambios);
      enqueueSnackbar("Datos fiscales guardados.", { variant: "success" });
      await mutate();
    } catch (err) {
      enqueueSnackbar(mensajeError(err, "No se pudieron guardar los datos."), { variant: "error" });
    } finally {
      setGuardando(false);
    }
  };

  const cambiarFormal = async (encender) => {
    setGuardando(true);
    setRechazo(null);
    try {
      await axios.post(`/checador/nomina/fiscal/configuracion/${empresa.idEmpresa}/formal`, { encender });
      enqueueSnackbar(encender ? "Nómina formal encendida. Recalcula las nóminas en borrador." : "Nómina formal apagada.", { variant: "success" });
      setConfirmar(null);
      await mutate();
    } catch (err) {
      setRechazo(mensajeError(err, "No se pudo cambiar la nómina formal."));
    } finally {
      setGuardando(false);
    }
  };

  const campo = (k) => ({ id: `cfg-${k}`, value: borrador[k] ?? "", onChange: (e) => setBorrador({ ...borrador, [k]: e.target.value }) });
  const motivos = motivosParaNoEncender(data);
  const encendida = Number(cfg?.nomina_formal) === 1;
  const vencen = avisosVencimiento(data?.tablas?.vencimientos).filter((v) => v.estado === "vencida" || v.estado === "por_vencer");

  return (
    <ModuloNomina acciones={<SelectorEmpresa {...empresa} />}>
      {error ? (
        <ErrorCarga error={error} texto="No se pudo cargar la configuración de la nómina." />
      ) : isLoading || !data ? (
        <Cargando />
      ) : (
        <div className="space-y-5 text-[13px] text-slate-700" data-pagina="configuracion-nomina">
          <SeccionFicha primera id="titulo-formal" titulo="Manejar nómina formal" acciones={<Etiqueta tono={encendida ? "verde" : "gris"}>{encendida ? "Encendida" : "Apagada"}</Etiqueta>}>
            <div className="grid gap-3">
              <p className="m-0">
                {encendida
                  ? "Cada recibo calcula el ISR (con el subsidio para el empleo) y la cuota del IMSS del trabajador, y muestra el costo del IMSS del patrón como información."
                  : "Hoy la nómina es una pre-nómina: no calcula ISR ni IMSS. Al encenderla, cada recibo calcula el ISR con el subsidio para el empleo y la cuota del IMSS."}
              </p>
              <p className="m-0 text-slate-500">Los recibos siguen sin timbrar: dicen «Pre-nómina, no timbrada». Valida los cálculos con tu contador antes de pagar.</p>
              {!encendida && motivos.length ? (
                <AvisoFicha>
                  <b>Todavía no se puede encender</b>
                  <ul className="mt-1 grid list-disc gap-0.5 pl-5">{motivos.map((m) => <li key={m}>{m}</li>)}</ul>
                </AvisoFicha>
              ) : null}
              {rechazo ? <AvisoFicha tono="error">{rechazo}</AvisoFicha> : null}
              {!data.puede_cambiar_formal ? (
                <p className="m-0 font-semibold text-slate-700">Solo el dueño de la cuenta puede encenderla o apagarla.</p>
              ) : confirmar ? (
                <div className="grid gap-2 border-t border-slate-100 pt-3" data-confirmar-formal>
                  <p className="m-0 font-bold text-slate-900">{confirmar === "encender" ? "¿Encender la nómina formal?" : "¿Apagar la nómina formal?"}</p>
                  <p className="m-0">{confirmar === "encender"
                    ? "Desde la próxima vez que calcules una nómina, sus recibos llevarán ISR e IMSS. Las nóminas en borrador hay que recalcularlas; las autorizadas no cambian."
                    : "Las próximas nóminas que calcules ya no llevarán ISR ni IMSS. Las nóminas autorizadas no cambian."}</p>
                  <div className="flex flex-wrap gap-2">
                    <BotonTexto variante={confirmar === "encender" ? "primario" : "peligro"} disabled={guardando} onClick={() => cambiarFormal(confirmar === "encender")}>
                      {confirmar === "encender" ? "Sí, encender" : "Sí, apagar"}
                    </BotonTexto>
                    <BotonTexto disabled={guardando} onClick={() => setConfirmar(null)}>Cancelar</BotonTexto>
                  </div>
                </div>
              ) : encendida ? (
                <BotonTexto variante="peligro" className="w-fit" onClick={() => setConfirmar("apagar")}>Apagar nómina formal</BotonTexto>
              ) : (
                <BotonTexto variante="primario" className="w-fit" disabled={!data.puede_encender} onClick={() => setConfirmar("encender")}>Encender nómina formal</BotonTexto>
              )}
            </div>
          </SeccionFicha>

          <SeccionFicha id="titulo-empresa" titulo="Datos fiscales de la empresa">
            <form onSubmit={guardar} className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-3">
              <Campo etiqueta="RFC de la empresa" htmlFor="cfg-rfc">
                <input className={CAMPO} maxLength={13} autoComplete="off" {...campo("rfc")} />
              </Campo>
              <Campo etiqueta="Régimen fiscal" htmlFor="cfg-regimen_fiscal">
                <select className={CAMPO} {...LINEA} {...campo("regimen_fiscal")}>
                  <option value="">Elige el régimen…</option>
                  {data.catalogos.regimen_fiscal.map((r) => <option key={r.clave} value={r.clave}>{r.clave} · {r.texto}</option>)}
                </select>
              </Campo>
              <Campo etiqueta="Código postal de expedición" htmlFor="cfg-cp_expedicion">
                <input className={CAMPO} inputMode="numeric" maxLength={5} {...campo("cp_expedicion")} />
              </Campo>
              <Campo etiqueta="Registro patronal (IMSS)" htmlFor="cfg-registro_patronal" ayuda="11 letras y números, sin guiones.">
                <input className={CAMPO} maxLength={14} autoComplete="off" {...campo("registro_patronal")} />
              </Campo>
              <Campo etiqueta="Prima de riesgo de trabajo (%)" htmlFor="cfg-prima_riesgo" ayuda="La de tu última determinación ante el IMSS. Empresas nuevas clase I: 0.54355.">
                <input className={CAMPO} inputMode="decimal" {...campo("prima_riesgo")} />
              </Campo>
              <Campo etiqueta="Zona del salario mínimo" htmlFor="cfg-zona_salario_minimo">
                <select className={CAMPO} {...LINEA} {...campo("zona_salario_minimo")}>
                  <option value="general">Resto del país</option>
                  <option value="zlfn">Zona Libre de la Frontera Norte</option>
                </select>
              </Campo>
              <div className="md:col-span-3">
                <BotonTexto type="submit" variante="primario" disabled={!hayCambios || guardando}>{guardando ? "Guardando…" : "Guardar datos de la empresa"}</BotonTexto>
              </div>
            </form>
          </SeccionFicha>

          <SeccionFicha id="titulo-exenciones" titulo="Exenciones del ISR" subtitulo="Horas extra, prima dominical y prima vacacional (art. 93 LISR)"
            acciones={<Etiqueta tono="gris">{BASES_EXENCIONES.find((b) => b.valor === baseGuardada)?.texto}</Etiqueta>}>
            <form onSubmit={guardarBase} className="grid gap-4" data-exenciones>
              <div className="grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-3">
                <Campo etiqueta="Exenciones con" htmlFor="cfg-base_exenciones" ayuda="Elígelo con tu contador. Cada recibo dice con qué base se calculó.">
                  <select id="cfg-base_exenciones" className={CAMPO} {...LINEA} value={base} disabled={!baseDisponible} onChange={(e) => setBase(e.target.value)}>
                    {BASES_EXENCIONES.map((b) => <option key={b.valor} value={b.valor}>{b.texto}</option>)}
                  </select>
                </Campo>
                <dl className="contents">
                  {BASES_EXENCIONES.map((b) => (
                    <div key={b.valor} className="grid content-start gap-1.5" data-postura={b.valor}>
                      <dt className="text-[13px] font-semibold text-slate-900">{b.texto}</dt>
                      <dd className="m-0 text-slate-700">{b.explicacion}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              {!baseDisponible ? <AvisoFicha>Falta correr la migración 20270106_nomina_contadora.sql: por ahora se usa la UMA.</AvisoFicha> : null}
              <BotonTexto type="submit" variante="primario" className="w-fit" disabled={!baseDisponible || base === baseGuardada || guardando}>Guardar exenciones</BotonTexto>
            </form>
          </SeccionFicha>

          <SeccionFicha id="titulo-tablas" titulo={`Tablas fiscales ${data.tablas.anio}`}
            acciones={<Etiqueta tono={data.tablas.completas ? "verde" : "ambar"}>{data.tablas.completas ? "Confirmadas" : `${data.tablas.pendientes.length} por confirmar`}</Etiqueta>}>
            <div className="grid gap-3">
              <p className="m-0">UMA, salario mínimo, tarifa del ISR, subsidio para el empleo y cuotas del IMSS. Cada valor dice de dónde sale (DOF, SAT o IMSS) y si ya lo confirmó un contador.</p>
              {vencen.length ? (
                <AvisoFicha>
                  <b>Tablas por actualizar</b>
                  <ul className="mt-1 grid list-disc gap-0.5 pl-5" data-vencimientos>
                    {vencen.map((v) => <li key={v.serie}>{v.nombre}: falta desde el {fechaLarga(v.falta_desde)}. Las nóminas formales con días desde esa fecha no se calcularán hasta que ADAMIA la cargue.</li>)}
                  </ul>
                </AvisoFicha>
              ) : null}
              {data.es_admin ? <BotonTexto href="/dashboard/tablas-fiscales" className="w-fit">Revisar y confirmar las tablas</BotonTexto>
                : <p className="m-0 text-slate-500">Las confirma el equipo de ADAMIA. Mientras haya valores por confirmar, la nómina formal no se puede encender.</p>}
            </div>
          </SeccionFicha>

          <SeccionFicha id="titulo-falta" titulo="Lo que falta para nómina formal">
            <div className="grid gap-4">
              {data.faltantes.empresa.bloquea.length || data.faltantes.empresa.avisos.length ? (
                <div className="grid gap-1.5">
                  <h3 className="m-0 text-[13px] font-bold text-slate-900">La empresa</h3>
                  {data.faltantes.empresa.bloquea.length ? <p className="m-0"><Etiqueta tono="rojo">Bloquea el cálculo</Etiqueta> <span className="ml-1">{data.faltantes.empresa.bloquea.join(", ")}</span></p> : null}
                  {data.faltantes.empresa.avisos.length ? <p className="m-0"><Etiqueta tono="ambar">Para timbrar después</Etiqueta> <span className="ml-1">{data.faltantes.empresa.avisos.join(", ")}</span></p> : null}
                </div>
              ) : <p className="m-0 font-semibold text-green-700">A la empresa no le falta nada.</p>}
              <div className="grid gap-2">
                <h3 className="m-0 text-[13px] font-bold text-slate-900">Las personas ({data.faltantes.personas_bloqueadas} sin poder calcular de {data.faltantes.total_personas})</h3>
                {data.faltantes.empleados.length === 0 ? <p className="m-0 font-semibold text-green-700">A nadie le falta nada.</p> : (
                  <Tabla etiqueta="Personas con datos por completar" acciones minimo={900}
                    columnas={[{ titulo: "Persona" }, { titulo: "Puesto" }, { titulo: "Bloquea el cálculo" }, { titulo: "Para timbrar después" }]}>
                    {data.faltantes.empleados.map((p) => {
                      const href = `/panel/nomina/configuracion/personas/${p.id_empleado}`;
                      return (
                        <tr key={p.id_empleado} className={FILA_NOMINA} data-persona={p.id_empleado}>
                          <CeldaNombre>{p.nombre}</CeldaNombre>
                          <td>{p.puesto || <span className={SECUNDARIO}>—</span>}</td>
                          <td className="max-w-[320px] truncate" title={p.bloquea.join(", ") || undefined}>{p.bloquea.length ? <span className="font-semibold text-red-700">{p.bloquea.join(", ")}</span> : <span className={SECUNDARIO}>—</span>}</td>
                          <td className="max-w-[320px] truncate" title={p.avisos.join(", ") || undefined}>{p.avisos.length ? <span className="text-amber-800">{p.avisos.join(", ")}</span> : <span className={SECUNDARIO}>—</span>}</td>
                          <CeldaAcciones acciones={[{ accion: "editar", etiqueta: "Completar datos", href }]} />
                        </tr>
                      );
                    })}
                  </Tabla>
                )}
              </div>
            </div>
          </SeccionFicha>
        </div>
      )}
    </ModuloNomina>
  );
}
