"use client";

// Empresas › <empresa> › Cupones (17/12/2026, mockups aprobados «CuponVistaPrevia», «CuponExcepcion», «CuponHistorial»,
// «CuponCelular»). Solo el Super Admin. Un cupón vigente a la vez.
//   1. Escribir el código → «Ver impacto» (no guarda nada): precio original, descuento, vigencia, cada cobro con su
//      importe final, facturas ya emitidas (el cupón NO las modifica), próximo cobro y ahorro total.
//   2. «Aplicar cupón» si cumple la regla «empresa nueva»; si no, «Aplicar como excepción…» con motivo obligatorio y
//      confirmación (queda quién y cuándo).
//   3. Beneficio vigente, historial de beneficios y cómo cuenta cada factura para la regla.
// Backend: /checador/precios/empresas/:id/cupones, …/cupon/vista-previa y …/cupon (hr360-checkin-backend/docs/cupones-y-stripe.md).
import { useState } from "react";
import useSWR from "swr";
import Cookies from "js-cookie";
import { enqueueSnackbar } from "notistack";
import { Check, Clock, Eye, ShieldCheck } from "lucide-react";
import axiosInstance from "@/lib/axios";
import { fetcherWithToken } from "@/lib/fetcher";
import { useAuth } from "@/context/AuthContext";
import CampoFormulario, { EstiloCampos } from "@/components/formulario/CampoFormulario";
import EtiquetaEstado from "@/components/formulario/EtiquetaEstado";
import VentanaChica from "@/components/formulario/VentanaChica";
import { Nota } from "@/components/formulario/PiezasFormulario";
import { AvisoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { CELDA_NOMBRE, FILA, SECUNDARIO } from "@/components/tabla/estandar/estilos";
import TablaEstandar from "@/components/precios/TablaEstandar";
import LoadingTable from "@/components/LoadingTable";
import {
  CUENTA_COMO, TONO_CLASE, TONO_ORIGEN, dinero, etiquetaRegla, explicacionRegla, fechaCorta, fechaHora, mensajeError,
  notaPeriodo, textoPeriodo, textoVigencia, totalesVista, validarExcepcion, MOTIVO_MAX,
} from "@/lib/precios/cupones.mjs";

const auth = () => ({ headers: { Authorization: `Bearer ${Cookies.get("token")}` } });
const NUM = "text-right tabular-nums";

export default function CuponesEmpresa({ idEmpresa, nombreEmpresa = null, alVerFacturas = null }) {
  const base = `/checador/precios/empresas/${idEmpresa}`;
  const { data, error, isLoading, mutate } = useSWR(`${base}/cupones`, fetcherWithToken);
  const { dataUser } = useAuth();
  const [codigo, setCodigo] = useState("");
  const [vista, setVista] = useState(null);
  const [errorCodigo, setErrorCodigo] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [excepcion, setExcepcion] = useState(null); // { motivo, confirmo, error }

  if (isLoading) return <LoadingTable rows={5} />;
  if (error || !data) return <AvisoFicha tono="error">{mensajeError(error, "No se pudieron cargar los cupones de esta empresa.")}</AvisoFicha>;

  const nombre = nombreEmpresa || "esta empresa";
  const cambiarCodigo = (v) => {
    setCodigo(v.toUpperCase().replace(/\s+/g, ""));
    setVista(null);
    setErrorCodigo(null);
  };

  const verImpacto = async () => {
    if (!codigo.trim()) return;
    setOcupado(true);
    setErrorCodigo(null);
    try {
      const { data: v } = await axiosInstance.post(`${base}/cupon/vista-previa`, { codigo }, auth());
      setVista(v);
    } catch (err) {
      setVista(null);
      setErrorCodigo(mensajeError(err, "No se pudo calcular el impacto del cupón."));
    } finally {
      setOcupado(false);
    }
  };

  const aplicar = async (extra = {}) => {
    setOcupado(true);
    try {
      const { data: r } = await axiosInstance.post(`${base}/cupon`, { codigo: vista.cupon.codigo, ...extra }, auth());
      enqueueSnackbar(r.message || "Cupón aplicado.", { variant: "success" });
      setExcepcion(null);
      setVista(null);
      setCodigo("");
      await mutate(r.beneficios, { revalidate: false });
    } catch (err) {
      const texto = mensajeError(err, "No se pudo aplicar el cupón.");
      if (excepcion) setExcepcion((x) => ({ ...x, error: texto }));
      else setErrorCodigo(texto);
    } finally {
      setOcupado(false);
    }
  };

  const guardarExcepcion = () => {
    const e = validarExcepcion(excepcion);
    if (e) return setExcepcion((x) => ({ ...x, error: e.texto, campo: e.campo }));
    return aplicar({ excepcion: true, confirmo: true, motivo: excepcion.motivo.trim() });
  };

  const regla = etiquetaRegla(vista);
  const totales = vista ? totalesVista(vista.periodos) : null;
  const pendiente = vista?.facturas_pendientes?.[0];
  const ahora = new Date();
  const registro = `${[dataUser?.nombre, dataUser?.apellido_paterno].filter(Boolean).join(" ") || "Tú"} (Super Admin) · ${ahora.toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" })} ${ahora.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false })}`;

  return (
    <div className="space-y-5 text-[13px] text-slate-700" data-cupones-empresa={idEmpresa}>
      <div>
        <h2 className="m-0 font-titulo text-[22px] font-bold text-slate-900">Cupones · {nombre}</h2>
        <p className="mt-1 text-slate-700">Un cupón vigente a la vez. Antes de aplicarlo ves exactamente qué le pasará a cada cobro.</p>
      </div>

      <SeccionFicha primera titulo="Beneficio vigente" data-beneficio-vigente>
        {data.vigente ? (
          <p className="m-0 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-slate-900">
            <b className="font-mono">{data.vigente.codigo}</b> · {data.vigente.beneficio} · {fechaCorta(data.vigente.fecha_inicio)} → {data.vigente.fecha_fin ? fechaCorta(data.vigente.fecha_fin) : "sin fecha fin"}
            <EtiquetaEstado tono={TONO_ORIGEN[data.vigente.origen] || "neutro"}>{data.vigente.como}</EtiquetaEstado>
          </p>
        ) : <p className={`m-0 ${SECUNDARIO}`}>Sin cupón vigente.</p>}
      </SeccionFicha>

      <SeccionFicha titulo="Aplicar un cupón" subtitulo="Escribe el código y revisa el impacto. Nada se aplica hasta que confirmes.">
        <EstiloCampos variante="linea">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <CampoFormulario id="cupon-codigo" etiqueta="Código del cupón" className="sm:w-72">
              {(p) => <input {...p} autoComplete="off" className={`${p.className ?? ""} font-mono uppercase`} placeholder="Ej. BIENVENIDA" value={codigo}
                onChange={(e) => cambiarCodigo(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); verImpacto(); } }} data-campo="codigo-cupon" />}
            </CampoFormulario>
            <BotonTexto variante="azul" Icono={Eye} onClick={verImpacto} disabled={ocupado || !codigo.trim() || !data.contratacion_id} data-accion="ver-impacto">Ver impacto</BotonTexto>
          </div>
        </EstiloCampos>
        {!data.contratacion_id ? <div className="mt-3"><Nota tono="aviso">La empresa no tiene contratación: el cupón se aplica a su contratación.</Nota></div> : null}
        {errorCodigo ? <div className="mt-3" data-error-cupon><Nota tono="error" role="alert">{errorCodigo}</Nota></div> : null}
      </SeccionFicha>

      {vista ? (
        <SeccionFicha data-impacto-cupon={vista.cupon.codigo}
          titulo={<span className="inline-flex flex-wrap items-center gap-2">Impacto de {vista.cupon.codigo} {regla ? <EtiquetaEstado tono={regla.tono} data-regla={regla.tono}>{regla.texto}</EtiquetaEstado> : null}</span>}
          subtitulo={explicacionRegla(vista)}>
          <div className="space-y-3">
            {vista.bloqueo ? <AvisoFicha tono="error">{vista.bloqueo}</AvisoFicha> : null}
            <FranjaDatos data-franja-cupon datos={[
              { etiqueta: "Precio original", valor: vista.precio_original == null ? "—" : `${dinero(vista.precio_original)} / mes`, destacado: true, dato: "precio-original" },
              { etiqueta: "Descuento", valor: vista.cupon.beneficio, destacado: true, dato: "beneficio" },
              { etiqueta: "Vigencia", valor: textoVigencia(vista), destacado: true, ajustar: true, dato: "vigencia" },
              { etiqueta: "Ahorro total", valor: dinero(vista.ahorro_total), destacado: true, dato: "ahorro" },
            ]} />
            <TablaEstandar nombre="Impacto por periodo" minimo={860} data-tabla-impacto
              columnas={[{ titulo: "Periodo" }, { titulo: "Factura" }, { titulo: "Precio original", clase: NUM }, { titulo: "Descuento", clase: NUM }, { titulo: "Importe final", clase: NUM }, { titulo: "Qué pasa" }]}>
              {vista.periodos.map((p) => {
                const proximo = vista.proximo_cobro && p.tipo === "futuro" && p.periodo_inicio === vista.proximo_cobro.fecha;
                return (
                  <tr key={`${p.tipo}-${p.periodo_inicio}-${p.factura_id ?? ""}`} className={FILA} data-periodo={p.tipo}>
                    <td className={CELDA_NOMBRE}>
                      <span className="inline-flex items-center gap-2">{textoPeriodo(p.periodo_inicio, p.periodo_fin)}{proximo ? <EtiquetaEstado tono="info">Próximo cobro</EtiquetaEstado> : null}</span>
                    </td>
                    <td>{p.tipo === "emitida" ? <EtiquetaEstado tono="aviso">Ya emitida · {p.estado}</EtiquetaEstado> : `Se emite el ${fechaCorta(p.periodo_inicio)}`}</td>
                    <td className={NUM}>{dinero(p.original)}</td>
                    <td className={`${NUM} ${p.descuento > 0 ? "text-green-700" : "text-slate-400"}`}>{p.descuento > 0 ? `−${dinero(p.descuento)}` : "—"}</td>
                    <td className={`${NUM} ${proximo ? "font-semibold text-slate-900" : ""}`}>{dinero(p.final)}</td>
                    <td className="whitespace-normal">{notaPeriodo(p, vista)}</td>
                  </tr>
                );
              })}
              <tr className={`${FILA} bg-slate-50 font-semibold text-slate-900`} data-total-impacto>
                <td className={`${CELDA_NOMBRE} bg-slate-50`}>Total</td>
                <td />
                <td className={NUM}>{dinero(totales.original)}</td>
                <td className={NUM}>{totales.descuento > 0 ? `−${dinero(totales.descuento)}` : "—"}</td>
                <td className={NUM}>{dinero(totales.final)}</td>
                <td className="whitespace-normal">Ahorro del cliente: {dinero(vista.ahorro_total)}</td>
              </tr>
            </TablaEstandar>
            <p className={`m-0 ${SECUNDARIO}`}>{vista.nota_calculo}</p>
            {pendiente ? (
              <AvisoFicha accion={alVerFacturas ? { texto: "Ver opciones en Facturas", onClick: alVerFacturas } : null}>
                <b>Tiene {vista.facturas_pendientes.length === 1 ? "1 factura pendiente" : `${vista.facturas_pendientes.length} facturas pendientes`}: {textoPeriodo(pendiente.periodo_inicio, pendiente.periodo_fin)} · {dinero(pendiente.total)}.</b>{" "}
                El cupón no la modifica. Si quieres regularizarla, hazlo por separado en Facturas: la decisión y cualquier movimiento de dinero se hacen allá, no aquí.
              </AvisoFicha>
            ) : null}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <BotonTexto variante="secundario" Icono={false} onClick={() => { setVista(null); setErrorCodigo(null); }} disabled={ocupado} data-accion="cancelar-cupon">Cancelar</BotonTexto>
              {vista.requiere_excepcion ? (
                <BotonTexto variante="primario" Icono={ShieldCheck} onClick={() => setExcepcion({ motivo: "", confirmo: false, error: null })} disabled={ocupado || Boolean(vista.bloqueo)} data-accion="aplicar-excepcion">Aplicar como excepción…</BotonTexto>
              ) : (
                <BotonTexto variante="primario" Icono={Check} onClick={() => aplicar()} disabled={ocupado || Boolean(vista.bloqueo)} data-accion="aplicar-cupon">Aplicar cupón</BotonTexto>
              )}
            </div>
          </div>
        </SeccionFicha>
      ) : null}

      <SeccionFicha titulo="Historial de beneficios" subtitulo="Todo cupón aplicado a esta empresa, cómo se aplicó, por qué y cuánto ha ahorrado el cliente." data-historial-beneficios>
        {data.beneficios?.length ? (
          <TablaEstandar nombre="Historial de beneficios" minimo={980}
            columnas={[{ titulo: "Fecha y hora" }, { titulo: "Cupón" }, { titulo: "Beneficio" }, { titulo: "Vigencia" }, { titulo: "Cómo se aplicó" }, { titulo: "Motivo" }, { titulo: "Quién" }, { titulo: "Ahorro", clase: NUM }]}>
            {data.beneficios.map((b) => (
              <tr key={`${b.fuente}-${b.id}`} className={FILA}>
                <td className={CELDA_NOMBRE}>{fechaHora(b.aplicado_en)}</td>
                <td className="font-mono font-semibold text-slate-900">{b.codigo || "—"}</td>
                <td>{b.beneficio}</td>
                <td>{fechaCorta(b.fecha_inicio)} → {b.fecha_fin ? fechaCorta(b.fecha_fin) : "sin fin"}</td>
                <td><EtiquetaEstado tono={TONO_ORIGEN[b.origen] || "neutro"}>{b.como}</EtiquetaEstado></td>
                <td className="min-w-[200px] max-w-[280px] whitespace-normal">{b.motivo || "—"}</td>
                <td>{b.quien || (b.origen === "contratacion" ? "El cliente" : "—")}</td>
                <td className={`${NUM} ${b.ahorro > 0 ? "text-green-700" : ""}`}>{dinero(b.ahorro)}</td>
              </tr>
            ))}
          </TablaEstandar>
        ) : <p className={`m-0 ${SECUNDARIO}`}>Esta empresa no ha tenido cupones.</p>}
      </SeccionFicha>

      <SeccionFicha titulo="Cómo cuentan las facturas para la regla" data-facturas-regla
        subtitulo="«Pago efectivo» = factura pagada con dinero por más de $0. Lo cubierto al 100 % por un cupón no cuenta como pago, y lo anulado o reembolsado nunca cuenta como deuda.">
        {data.facturas?.length ? (
          <TablaEstandar nombre="Cómo cuentan las facturas" minimo={720}
            columnas={[{ titulo: "Factura" }, { titulo: "Periodo" }, { titulo: "Total", clase: NUM }, { titulo: "Estado" }, { titulo: "¿Cuenta como…?" }]}>
            {data.facturas.map((f) => (
              <tr key={f.id} className={FILA} data-clase-factura={f.clase.clave}>
                <td className={CELDA_NOMBRE}>#{f.id}</td>
                <td>{textoPeriodo(f.periodo_inicio, f.periodo_fin)}</td>
                <td className={NUM}>{dinero(f.total)}</td>
                <td><EtiquetaEstado tono={TONO_CLASE[f.clase.clave] || "neutro"}>{f.clase.texto}</EtiquetaEstado></td>
                <td>{CUENTA_COMO[f.clase.clave] || "—"}</td>
              </tr>
            ))}
          </TablaEstandar>
        ) : <p className={`m-0 ${SECUNDARIO}`}>Sin facturas.</p>}
      </SeccionFicha>

      <VentanaChica abierta={Boolean(excepcion)} alCambiar={(a) => { if (!a && !ocupado) setExcepcion(null); }}
        titulo={vista ? `Aplicar ${vista.cupon.codigo} como excepción` : "Aplicar como excepción"}
        descripcion={vista ? `Esta empresa no cumple la regla para empresas nuevas: ${(vista.regla?.razones || []).map((r) => r.texto).join(" ")} Como Super Admin puedes aplicarlo de todos modos.` : null}
        textoGuardar="Aplicar como excepción" alGuardar={guardarExcepcion} guardando={ocupado}>
        {vista && excepcion ? (
          <>
            <dl className="m-0 grid grid-cols-1 gap-x-6 gap-y-2 rounded-xl border border-slate-200 p-4 sm:grid-cols-2" data-resumen-excepcion>
              <div><dt className="font-semibold text-slate-900">Descuento</dt><dd className="m-0">{vista.cupon.beneficio}</dd></div>
              <div><dt className="font-semibold text-slate-900">Vigencia</dt><dd className="m-0">{textoVigencia(vista)}</dd></div>
              <div><dt className="font-semibold text-slate-900">Próximo cobro</dt><dd className="m-0">{vista.proximo_cobro ? `${fechaCorta(vista.proximo_cobro.fecha)} · ${dinero(vista.proximo_cobro.importe)} (antes ${dinero(vista.proximo_cobro.original)})` : "—"}</dd></div>
              <div><dt className="font-semibold text-slate-900">Ahorro total</dt><dd className="m-0 font-semibold">{dinero(vista.ahorro_total)}</dd></div>
              {pendiente ? <div className="sm:col-span-2"><dt className="font-semibold text-slate-900">Facturas pendientes</dt><dd className="m-0">{vista.facturas_pendientes.length} · {textoPeriodo(pendiente.periodo_inicio, pendiente.periodo_fin)} · {dinero(pendiente.total)} — <b>no cambia</b></dd></div> : null}
            </dl>
            <CampoFormulario id="cupon-motivo" etiqueta="Motivo" obligatorio ayuda="Queda en el historial del beneficio y en la bitácora de la empresa."
              error={excepcion.campo === "motivo" ? excepcion.error : null}>
              {(p) => <input {...p} maxLength={MOTIVO_MAX} placeholder="Ej. Compensación por falla del servicio, autorizada por Dirección" value={excepcion.motivo}
                onChange={(e) => setExcepcion((x) => ({ ...x, motivo: e.target.value, error: null, campo: null }))} data-campo="motivo-excepcion" />}
            </CampoFormulario>
            <label className="flex min-h-11 items-start gap-2.5 text-slate-900">
              <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#2563eb]" checked={excepcion.confirmo}
                onChange={(e) => setExcepcion((x) => ({ ...x, confirmo: e.target.checked, error: null, campo: null }))} data-campo="confirmo-excepcion" />
              Confirmo que aplico este cupón fuera de la regla para empresas nuevas.
            </label>
            <p className={`m-0 flex items-center gap-1.5 ${SECUNDARIO}`}><Clock className="h-3.5 w-3.5" aria-hidden="true" />Se registrará: {registro}</p>
            {excepcion.error && excepcion.campo !== "motivo" ? <Nota tono="error" role="alert" data-error-excepcion>{excepcion.error}</Nota> : null}
          </>
        ) : null}
      </VentanaChica>
    </div>
  );
}

