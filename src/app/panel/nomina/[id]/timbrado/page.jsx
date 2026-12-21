"use client";

// Timbrar los recibos de una nómina AUTORIZADA (28/11/2026): botón «Timbrar recibos» (deshabilitado con la razón a la
// vista), lo que falta y a quién, el avance del lote (un recibo a la vez en el servidor) y por recibo: UUID, XML, PDF,
// reenviar y cancelar con el motivo del SAT (o sustituir). Estilo ADAMIA (docs/sistema-diseno.md §0); se confirma en la
// página, no en una ventana. Backend: /checador/nomina/timbrado (hr360-checkin-backend/docs/timbrado-nomina.md).
// (01/12/2026, homologación: docs/homologacion.md) Secciones planas a todo el ancho (SeccionFicha + Campos, 13 px), avisos
// con el trazo de AvisoFicha (AvisoNomina), botones de 36 px y los recibos —antes tarjetas repetidas— en una tabla del
// estándar, una línea por persona, con XML / PDF / Acuse / Reenviar / Cancelar en la columna de acciones; el error, lo que
// falta, la cancelación y la confirmación de «Cancelar» van en un renglón debajo de su persona.
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { Ban, FileCode2, FileText, Mail } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { EncabezadoPagina, EtiquetaEstado, PaginaFormulario, CampoFormulario } from "@/components/formulario";
import { Campo, Campos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { BOTON_NOMINA, descargar, mensajeError } from "@/components/nomina/comun";
import { AvisoNomina as Aviso } from "@/components/nomina/AvisoTimbrado";
import { MOTIVOS, accionesTimbre, agruparFaltantes, avance, dinero, estadoDe, fechaCorta, fechaHora, vigenciaCsd } from "@/lib/nomina/timbrado.mjs";
import { RUTA_TIMBRES, UMBRAL_BAJO, miles, textoFaltan } from "@/lib/nomina/timbres.mjs";

const get = (url) => axios.get(url).then((r) => r.data);

function Cancelar({ timbre, alTerminar, alCerrar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [motivo, setMotivo] = useState("02");
  const [ocupado, setOcupado] = useState(false);
  const [rechazo, setRechazo] = useState(null);
  const elegido = MOTIVOS.find((m) => m.clave === motivo);
  const hacer = async () => {
    setOcupado(true);
    setRechazo(null);
    try {
      const { data } = motivo === "01"
        ? await axios.post(`/checador/nomina/timbrado/timbres/${timbre.id}/sustituir`)
        : await axios.post(`/checador/nomina/timbrado/timbres/${timbre.id}/cancelar`, { motivo });
      // (19/12/2026, INC-NOMINA-CFDI-001) Sin confirmación del SAT el recibo sigue vigente: no se dice «cancelado».
      if (data?.sin_confirmar) {
        enqueueSnackbar(motivo === "01"
          ? "Se timbró el recibo que lo sustituye, pero el SAT aún no confirma la cancelación del anterior: sigue vigente. Vuelve a intentarlo más tarde."
          : "El SAT aún no confirma la cancelación: el recibo sigue vigente. Vuelve a intentarlo más tarde.", { variant: "warning" });
      } else enqueueSnackbar(motivo === "01" ? "Se timbró el recibo que lo sustituye y este quedó cancelado." : "Recibo cancelado ante el SAT.", { variant: "success" });
      alTerminar();
    } catch (e) {
      setRechazo(mensajeError(e, "No se pudo cancelar."));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <div className="grid max-w-xl gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3" data-cancelar={timbre.id}>
      <p className="m-0 font-semibold text-slate-900">¿Cancelar este recibo ante el SAT?</p>
      <CampoFormulario id={`motivo-${timbre.id}`} etiqueta="Motivo de cancelación" ayuda={elegido?.ayuda}>
        {(p) => (
          <select {...p} value={motivo} onChange={(e) => setMotivo(e.target.value)}>
            {MOTIVOS.map((m) => <option key={m.clave} value={m.clave}>{m.texto}</option>)}
          </select>
        )}
      </CampoFormulario>
      {rechazo ? <Aviso tono="rojo">{rechazo}</Aviso> : null}
      <div className="flex flex-wrap gap-2">
        <Button variant="destructive" className={BOTON_NOMINA} loading={ocupado} onClick={hacer}>{motivo === "01" ? "Timbrar el que lo sustituye y cancelar" : "Sí, cancelar ante el SAT"}</Button>
        <Button variant="outline" className={BOTON_NOMINA} disabled={ocupado} onClick={alCerrar}>Volver</Button>
      </div>
    </div>
  );
}

function Recibo({ r, cancelando, setCancelando, alCambiar }) {
  const { enqueueSnackbar } = useSnackbar();
  const t = r.timbre;
  const e = estadoDe(t);
  const a = accionesTimbre(t);
  const bajar = (tipo) => descargar(axios, `/checador/nomina/timbrado/timbres/${t.id}/${tipo}`, `${t.llave}${tipo === "acuse" ? "-acuse.xml" : `.${tipo}`}`)
    .catch(() => enqueueSnackbar(`No se pudo descargar el ${tipo.toUpperCase()}.`, { variant: "error" }));
  const reenviar = async () => {
    try {
      await axios.post(`/checador/nomina/timbrado/timbres/${t.id}/reenviar`);
      enqueueSnackbar(`Recibo reenviado a ${r.nombre}.`, { variant: "success" });
      alCambiar();
    } catch (err) {
      enqueueSnackbar(mensajeError(err, "No se pudo reenviar."), { variant: "error" });
    }
  };
  const detalle = (t?.estado === "error" && t.error) || (!t && r.faltantes.length) || t?.cancelacion?.en || (t?.estado === "timbrado" && t.cancelacion?.motivo) || (t?.avisos ?? []).length || cancelando === t?.id;
  return (
    <tbody data-recibo={r.id_recibo}>
      <tr className={FILA}>
        <td className={CELDA_NOMBRE}>{r.nombre}</td>
        <td>{dinero(r.neto)}{t?.version > 1 ? <span className={SECUNDARIO}> · versión {t.version}</span> : null}</td>
        <td><span className={etiqueta(e.tono)} data-estado={e.tono}>{e.texto}</span></td>
        <td className="font-mono" data-uuid={t?.uuid ? "" : undefined}>{t?.uuid ?? <span className={`font-sans ${SECUNDARIO}`}>—</span>}</td>
        <td>{t?.uuid ? `${fechaHora(t.fecha_timbrado)} · ${t.pac}${t.pac_ambiente === "sandbox" ? " (pruebas)" : ""}` : <span className={SECUNDARIO}>—</span>}</td>
        <td className={CELDA_ACCIONES}>
          <AccionesFila max={5} acciones={[
            a.descargar ? { accion: "descargar", Icono: FileCode2, etiqueta: `Descargar XML de ${r.nombre}`, onClick: () => bajar("xml") } : null,
            a.descargar ? { accion: "descargar", Icono: FileText, etiqueta: `Descargar PDF de ${r.nombre}`, onClick: () => bajar("pdf") } : null,
            a.acuse ? { accion: "descargar", etiqueta: "Acuse de cancelación", onClick: () => bajar("acuse") } : null,
            a.reenviar ? { accion: "reenviar", Icono: Mail, etiqueta: "Reenviar por correo", onClick: reenviar, disabled: !r.correo } : null,
            a.cancelar && cancelando !== t.id ? { accion: "cancelar", Icono: Ban, tono: "rojo", etiqueta: `Cancelar el recibo de ${r.nombre}`, onClick: () => setCancelando(t.id) } : null,
          ]} />
        </td>
      </tr>
      {detalle ? (
        <tr className="border-b border-gray-100 bg-slate-50/50">
          <td colSpan={6} className="px-3 py-3 text-[13px]">
            <div className="grid max-w-4xl gap-2">
              {t?.estado === "error" && t.error ? <Aviso tono="rojo" titulo="No se timbró">{t.error}</Aviso> : null}
              {!t && r.faltantes.length ? <p className="m-0 text-slate-600">Le falta: {r.faltantes.map((f) => f.texto).join(" ")}</p> : null}
              {t?.estado === "timbrado" && t.cancelacion?.motivo ? <Aviso titulo="Cancelación sin confirmar" data-cancelacion-pendiente>Pediste cancelarlo (motivo {t.cancelacion.motivo}) y el SAT aún no lo confirma{t.cancelacion.estado ? ` (respuesta: ${t.cancelacion.estado})` : ""}. Sigue vigente: vuelve a pedir la cancelación más tarde.</Aviso> : null}
              {t?.cancelacion?.en ? <p className="m-0 text-slate-600">Cancelado el {fechaHora(t.cancelacion.en)} (motivo {t.cancelacion.motivo}){t.cancelacion.por ? ` por ${t.cancelacion.por}` : ""}.</p> : null}
              {(t?.avisos ?? []).length ? <Aviso titulo="Revisar">{t.avisos.map((x) => <p key={x}>{x}</p>)}</Aviso> : null}
              {cancelando === t?.id ? <Cancelar timbre={t} alCerrar={() => setCancelando(null)} alTerminar={() => { setCancelando(null); alCambiar(); }} /> : null}
            </div>
          </td>
        </tr>
      ) : null}
    </tbody>
  );
}

export default function TimbrarNomina() {
  const { id } = useParams();
  const { enqueueSnackbar } = useSnackbar();
  const { data, error, isLoading, mutate } = useSWR(`/checador/nomina/timbrado/periodos/${id}`, get, {
    refreshInterval: (d) => (d?.en_curso || d?.resumen?.pendientes ? 1500 : 0),
  });
  const [ocupado, setOcupado] = useState(false);
  const [bajando, setBajando] = useState(null);
  const [cancelando, setCancelando] = useState(null);
  const volver = { href: `/panel/nomina/${id}`, texto: "Detalle de la nómina" };

  const timbrar = async () => {
    setOcupado(true);
    try {
      await axios.post(`/checador/nomina/timbrado/periodos/${id}/timbrar`);
      enqueueSnackbar("Timbrando los recibos uno por uno…", { variant: "info" });
    } catch (e) {
      // (29/11/2026) 402 SIN_TIMBRES: el saldo no alcanza para el lote (el servidor dice cuántos faltan).
      enqueueSnackbar(mensajeError(e, "No se pudo empezar el timbrado."), { variant: e?.response?.data?.codigo === "SIN_TIMBRES" ? "warning" : "error" });
    } finally {
      setOcupado(false);
      mutate();
    }
  };
  // (29/11/2026) «Descargar todo (ZIP)»: una carpeta por persona con su XML y su PDF; y la vista previa del PDF con el logo.
  const bajarZip = async () => {
    setBajando("zip");
    try { await descargar(axios, `/checador/nomina/timbrado/periodos/${id}/zip`, `Recibos-timbrados-N${id}.zip`); }
    catch (e) { enqueueSnackbar(e?.response?.status === 404 ? "Esta nómina todavía no tiene recibos timbrados." : "No se pudo descargar el ZIP.", { variant: "error" }); }
    finally { setBajando(null); }
  };
  const vistaPrevia = async () => {
    setBajando("vista");
    try { await descargar(axios, `/checador/nomina/timbrado/configuracion/${data.periodo.id_empresa}/vista-previa`, "vista-previa-recibo.pdf", true); }
    catch { enqueueSnackbar("No se pudo abrir la vista previa del recibo.", { variant: "error" }); }
    finally { setBajando(null); }
  };

  const sinConfigurar = error?.response?.data?.codigo === "FALTA_CONFIGURAR";
  if (error && !sinConfigurar) return <PaginaFormulario data-vista="timbrado-periodo" encabezado={<EncabezadoPagina completo volver={volver} titulo="Timbrar recibos" />}><Aviso tono="rojo">{mensajeError(error, "No se pudo cargar el timbrado.")}</Aviso></PaginaFormulario>;
  if (sinConfigurar) {
    return (
      <PaginaFormulario data-vista="timbrado-periodo" encabezado={<EncabezadoPagina completo volver={volver} titulo="Timbrar recibos" />}>
        <Aviso titulo="Falta configurar el timbrado">{error.response.data.error}</Aviso>
      </PaginaFormulario>
    );
  }
  if (isLoading || !data) return <PaginaFormulario data-vista="timbrado-periodo" encabezado={<EncabezadoPagina completo volver={volver} titulo="Timbrar recibos" />}><p role="status">Cargando…</p></PaginaFormulario>;

  const { periodo, resumen } = data;
  const grupos = agruparFaltantes(data);
  const v = vigenciaCsd(data.csd);
  const enCurso = data.en_curso || resumen.pendientes > 0;
  const t = data.timbres ?? {};
  const sinTimbres = data.codigo_razon === "SIN_TIMBRES";
  return (
    <PaginaFormulario data-vista="timbrado-periodo" ancho="completo"
      encabezado={(
        <EncabezadoPagina completo volver={volver} titulo="Timbrar recibos"
          descripcion={`Nómina del ${fechaCorta(periodo.fecha_inicio)} al ${fechaCorta(periodo.fecha_fin)} · ${periodo.periodicidad} · CFDI de nómina ante el SAT`}
          junto={<EtiquetaEstado tono={resumen.total && resumen.timbrados === resumen.total ? "exito" : enCurso ? "info" : "neutro"}>{enCurso ? "Timbrando…" : avance(resumen)}</EtiquetaEstado>}
          acciones={(
            <div className="flex flex-wrap items-center gap-2.5 max-sm:w-full">
              <Button variant="outline" className={BOTON_NOMINA} onClick={bajarZip} loading={bajando === "zip"} disabled={!resumen.timbrados} data-zip>Descargar todo (ZIP)</Button>
              {sinTimbres && !enCurso ? <Button asChild variant="outline-brand" className={BOTON_NOMINA} data-comprar><Link href={RUTA_TIMBRES}>Comprar timbres</Link></Button> : null}
              <Button className={BOTON_NOMINA} onClick={timbrar} disabled={!data.puede_timbrar || enCurso} loading={ocupado} aria-describedby={data.razon ? "razon-timbrar" : undefined}>Timbrar recibos</Button>
            </div>
          )}
        />
      )}>
      <div className="space-y-5 text-[13px] text-slate-700">
        {data.razon && !enCurso ? (
          <div id="razon-timbrar" data-razon data-codigo={data.codigo_razon ?? undefined}>
            <Aviso tono={data.puede_timbrar ? "azul" : "ambar"} titulo={sinTimbres ? textoFaltan(t.faltan) : "Por qué no se puede timbrar"}>
              <p>{data.razon}</p>
              {sinTimbres ? <p>Tienes {miles(t.saldo)} {t.saldo === 1 ? "timbre" : "timbres"}{t.apartados ? ` (${miles(t.apartados)} apartados por otro timbrado en curso)` : ""}. <Link href={RUTA_TIMBRES} className="font-semibold text-brand underline">Comprar timbres</Link></p> : null}
            </Aviso>
          </div>
        ) : null}
        {t.disponible && t.cobro_activo && !sinTimbres && t.saldo < UMBRAL_BAJO ? <Aviso titulo="Te quedan pocos timbres">Tienes {miles(t.saldo)}. <Link href={RUTA_TIMBRES} className="font-semibold text-brand underline">Comprar timbres</Link></Aviso> : null}
        {data.pac?.ambiente === "sandbox" ? <Aviso tono="azul" titulo="Ambiente de pruebas (sandbox)">Estos recibos no tienen validez ante el SAT.</Aviso> : null}

        <SeccionFicha primera titulo="Avance" subtitulo="Un recibo a la vez; si uno falla, los demás sí se timbran" data-seccion="avance">
          <Campos columnas={4}>
            <Campo etiqueta="Timbrados">
              <span className="font-semibold tabular-nums" data-valor-destacado>{resumen.timbrados} de {resumen.total}</span>
              {resumen.errores ? <span className={`${etiqueta("error")} ml-2`} data-pastilla-dato>{resumen.errores} con error</span> : null}
            </Campo>
            <Campo etiqueta="En proceso" valor={String(resumen.pendientes)} />
            <Campo etiqueta="Cancelados" valor={String(resumen.cancelados)} />
            <Campo etiqueta="Sello digital" valor={`${v.texto}${data.csd?.rfc ? ` · ${data.csd.rfc}` : ""}`} />
            <Campo etiqueta="Listos para timbrar" valor={String(data.listos)} />
            {t.disponible ? <Campo etiqueta="Timbres disponibles" valor={`${miles(t.saldo)}${t.cobro_activo ? "" : " · el cobro aún no está activo"}`} data-saldo-periodo /> : null}
          </Campos>
        </SeccionFicha>

        {grupos.length ? (
          <SeccionFicha titulo="Lo que falta y quién lo completa" subtitulo="Sin esto el recibo no se timbra" data-seccion="falta">
            <ul className="m-0 grid gap-3 p-0" data-faltantes>
              {grupos.map((g) => (
                <li key={g.clave} className="grid list-none gap-1" data-grupo={g.clave}>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="m-0 font-semibold text-slate-900">{g.titulo}</p>
                    {g.enlace ? <Link href={g.enlace} className="font-semibold text-[#2563eb] hover:underline">Completar</Link> : null}
                  </div>
                  <ul className="m-0 grid list-disc gap-0.5 pl-5 text-slate-600">{g.textos.map((x) => <li key={x}>{x}</li>)}</ul>
                </li>
              ))}
            </ul>
          </SeccionFicha>
        ) : null}

        <SeccionFicha titulo="Recibos" subtitulo="Estado ante el SAT de cada persona. El PDF es el recibo de ADAMIA con el logo de tu empresa" data-seccion="recibos"
          acciones={<Button variant="outline-brand" className={BOTON_NOMINA} onClick={vistaPrevia} loading={bajando === "vista"} data-vista-previa>Vista previa del PDF</Button>}>
          {data.recibos.length ? (
            <section className={TARJETA_TABLA} aria-label="Recibos de la nómina">
              <div className={DESPLAZA_TABLA}>
                <table className="w-full min-w-[980px] border-collapse">
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th scope="col" className={TH_NOMBRE}>Persona</th>
                      <th scope="col" className={TH}>Neto</th>
                      <th scope="col" className={TH}>Estado</th>
                      <th scope="col" className={TH}>Folio fiscal (UUID)</th>
                      <th scope="col" className={TH}>Timbrado</th>
                      <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                    </tr>
                  </thead>
                  {data.recibos.map((r) => <Recibo key={r.id_recibo} r={r} cancelando={cancelando} setCancelando={setCancelando} alCambiar={() => mutate()} />)}
                </table>
              </div>
            </section>
          ) : <p className="m-0 text-slate-500">Esta nómina no tiene recibos vigentes.</p>}
        </SeccionFicha>
      </div>
    </PaginaFormulario>
  );
}
