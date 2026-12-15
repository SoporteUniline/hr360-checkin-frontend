"use client";

// Timbres de nómina · panel del administrador de ADAMIA (29/11/2026, amplía /dashboard/timbres). Backend:
// /checador/nomina/timbrado/admin/* (hr360-checkin-backend/docs/timbrado-nomina.md §6). Solo tipo_usuario Admin.
// - Cobro de timbres: el mismo interruptor que Adamia AI (CobroInterruptor con otra ruta y textos).
// - Precio de venta y paquetes: «Deja a mi poder poner en cuánto quiero vender el timbre y armar paquetes». Advertencia si
//   el precio por timbre queda por debajo del costo de Facturama. Las compras pasadas guardaron su precio.
// - Del mes: ventas, consumo por empresa, costo estimado de Facturama (por confirmar), margen, regalos y ajustes.
// - Costos de Facturama (configurables) y el historial por mes de antes.
import { useMemo, useState } from "react";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { BadgeDollarSign, Boxes, Building2, Calculator, Gift, ReceiptText } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { CampoFormulario, EtiquetaEstado } from "@/components/formulario";
import TarjetaAdamia, { CajaBlanca } from "@/components/formulario/TarjetaAdamia";
import CobroInterruptor from "@/components/ia/CobroInterruptor";
import Aviso from "@/components/nomina/AvisoTimbrado";
import { claveFormulario, mesesRecientes, nombreMes } from "@/lib/ia/creditos.mjs";
import { dinero, mesTexto } from "@/lib/nomina/timbrado.mjs";
import { cuentaPaquete, miles, mxn, validarMovimientoTimbres, validarPaquete, validarPrecio } from "@/lib/nomina/timbres.mjs";

const get = (url) => axios.get(url).then((r) => r.data);
const errorDe = (e, d) => e?.response?.data?.error || d;
const RUTA = "/checador/nomina/timbrado/admin";
const TEXTOS_COBRO = {
  titulo: "Cobro de timbres de nómina",
  tituloEncender: "Encender el cobro de timbres",
  tituloApagar: "Apagar el cobro de timbres",
  encender: "Desde ese momento cada recibo timbrado descuenta 1 timbre y, si el saldo no alcanza para la nómina, no se deja timbrar. Revisa las advertencias.",
  apagar: "Los recibos se siguen contando, pero no descuentan timbres ni se bloquea a nadie. Los saldos se conservan.",
  encendido: "Cada recibo timbrado descuenta 1 timbre; sin timbres suficientes no se timbra.",
  apagado: "Se cuenta cada recibo, pero no se descuenta ni se bloquea. Las compras sí acreditan.",
  sinMigracion: "Falta preparar la base de datos de la venta de timbres (migración 20270107).",
};

function Kpi({ etiqueta, valor, nota = null, tono = "" }) {
  return (
    <div className="min-w-0 rounded-[14px] bg-white p-4" data-kpi={etiqueta}>
      <p className="m-0 text-etiqueta text-texto-apagado">{etiqueta}</p>
      <p className={`m-0 font-titulo text-[26px] font-bold tabular-nums ${tono || "text-navy"}`}>{valor}</p>
      {nota ? <p className="m-0 text-texto-apagado" data-chico>{nota}</p> : null}
    </div>
  );
}

function Precio({ precio, alGuardar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [f, setF] = useState({ precio: String(precio.precio_con_iva), minimo: String(precio.minimo), multiplo: String(precio.multiplo), libre: precio.cantidad_libre });
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const guardar = async (e) => {
    e.preventDefault();
    const v = validarPrecio(f);
    setError(v.error ?? null);
    if (v.error) return;
    setOcupado(true);
    try {
      const { data } = await axios.put(`${RUTA}/venta/precio`, v.datos);
      enqueueSnackbar(data.precio.advertencia ? "Precio guardado, pero queda por debajo del costo." : "Precio guardado. Las compras de antes conservan su precio.", { variant: data.precio.advertencia ? "warning" : "success" });
      await alGuardar();
    } catch (err) { setError(errorDe(err, "No se pudo guardar el precio.")); } finally { setOcupado(false); }
  };
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  return (
    <TarjetaAdamia titulo="Precio de venta" subtitulo="Con IVA incluido. Lo ven las empresas en «Mis timbres»" icono={BadgeDollarSign} data-seccion="precio">
      <CajaBlanca className="p-4 lg:p-5">
        <form onSubmit={guardar} className="grid gap-4" noValidate>
          <div className="grid gap-4 md:grid-cols-3">
            <CampoFormulario id="precio-timbre" etiqueta="Precio por timbre (con IVA)">{(p) => <input {...p} inputMode="decimal" {...campo("precio")} />}</CampoFormulario>
            <CampoFormulario id="precio-minimo" etiqueta="Cantidad mínima">{(p) => <input {...p} inputMode="numeric" {...campo("minimo")} />}</CampoFormulario>
            <CampoFormulario id="precio-multiplo" etiqueta="Múltiplo de compra">{(p) => <input {...p} inputMode="numeric" {...campo("multiplo")} />}</CampoFormulario>
          </div>
          <label className="flex items-center gap-3 font-semibold">
            <input type="checkbox" className="size-5" checked={f.libre} onChange={(e) => setF({ ...f, libre: e.target.checked })} data-cantidad-libre />
            Permitir cantidad libre (si se apaga, solo se venden paquetes)
          </label>
          {precio.advertencia ? <Aviso tono="rojo" titulo="Margen negativo">{precio.advertencia.texto}</Aviso> : null}
          {error ? <Aviso tono="rojo">{error}</Aviso> : null}
          <p className="m-0 text-texto-apagado">{precio.actualizado_por ? `Último cambio: ${precio.actualizado_por}.` : "Valores por omisión: $1.16, de 100 en 100."} Cambiar el precio no altera las compras pasadas.</p>
          <Button type="submit" variant="outline" className="w-fit" loading={ocupado}>Guardar precio</Button>
        </form>
      </CajaBlanca>
    </TarjetaAdamia>
  );
}

const PAQUETE_VACIO = { nombre: "", cantidad: "", total: "", etiqueta: "", orden: "0", activo: true };

function Paquetes({ paquetes, precio, costoFolio, alGuardar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [f, setF] = useState(PAQUETE_VACIO);
  const [editando, setEditando] = useState(null);
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const cuenta = cuentaPaquete({ cantidad: f.cantidad, total: f.total, precio: precio.precio_con_iva, costoFolio });
  const editar = (p) => { setEditando(p.id); setF({ nombre: p.nombre, cantidad: String(p.cantidad), total: String(p.total_mxn), etiqueta: p.etiqueta ?? "", orden: String(p.orden), activo: p.activo }); setError(null); };
  const guardar = async (e) => {
    e.preventDefault();
    const v = validarPaquete(f);
    setError(v.error ?? null);
    if (v.error) return;
    setOcupado(true);
    try {
      const { data } = editando ? await axios.put(`${RUTA}/venta/paquetes/${editando}`, v.datos) : await axios.post(`${RUTA}/venta/paquetes`, v.datos);
      enqueueSnackbar(data.paquete?.advertencia ? "Paquete guardado, pero queda por debajo del costo." : "Paquete guardado.", { variant: data.paquete?.advertencia ? "warning" : "success" });
      setF(PAQUETE_VACIO); setEditando(null);
      await alGuardar();
    } catch (err) { setError(errorDe(err, "No se pudo guardar el paquete.")); } finally { setOcupado(false); }
  };
  const alternar = async (p) => {
    try { await axios.put(`${RUTA}/venta/paquetes/${p.id}`, { activo: !p.activo }); await alGuardar(); }
    catch (err) { enqueueSnackbar(errorDe(err, "No se pudo cambiar el paquete."), { variant: "error" }); }
  };
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });
  return (
    <TarjetaAdamia titulo="Paquetes" subtitulo="Precio total con IVA; puede llevar descuento contra el precio por timbre" icono={Boxes} data-seccion="paquetes">
      <CajaBlanca className="grid gap-5 p-4 lg:p-5">
        {paquetes.length ? (
          <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2 2xl:grid-cols-3" data-lista-paquetes>
            {paquetes.map((p) => (
              <li key={p.id} className={`grid gap-1.5 rounded-[14px] border p-4 ${p.activo ? "border-borde" : "border-dashed border-borde-campo"}`} data-paquete-admin={p.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-navy">{p.nombre}</span>
                  <span className="flex flex-wrap gap-1.5">
                    {p.etiqueta ? <EtiquetaEstado tono="info">{p.etiqueta}</EtiquetaEstado> : null}
                    <EtiquetaEstado tono={p.activo ? "exito" : "neutro"}>{p.activo ? "Activo" : "Inactivo"}</EtiquetaEstado>
                  </span>
                </div>
                <p className="m-0">{miles(p.cantidad)} timbres · <strong>{mxn(p.total_mxn)}</strong></p>
                <p className="m-0 text-texto-apagado">{mxn(p.precio_por_timbre_mxn)} por timbre{p.ahorro_mxn > 0 ? ` · ahorro ${mxn(p.ahorro_mxn)} (${p.descuento_pct} %)` : ""}</p>
                {p.advertencia ? <p className="m-0 font-semibold text-red-800" data-advertencia-margen>{p.advertencia.texto}</p> : null}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button variant="outline" onClick={() => editar(p)}>Editar</Button>
                  <Button variant="outline" onClick={() => alternar(p)}>{p.activo ? "Desactivar" : "Activar"}</Button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="m-0">Todavía no hay paquetes: las empresas compran por cantidad al precio por timbre.</p>}
        <form onSubmit={guardar} className="grid gap-4 rounded-[14px] bg-suave p-4" noValidate data-form-paquete>
          <p className="m-0 font-bold text-navy">{editando ? "Editar paquete" : "Nuevo paquete"}</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <CampoFormulario id="paq-nombre" etiqueta="Nombre">{(p) => <input {...p} maxLength={80} {...campo("nombre")} />}</CampoFormulario>
            <CampoFormulario id="paq-cantidad" etiqueta="Timbres">{(p) => <input {...p} inputMode="numeric" {...campo("cantidad")} />}</CampoFormulario>
            <CampoFormulario id="paq-total" etiqueta="Precio total (con IVA)">{(p) => <input {...p} inputMode="decimal" {...campo("total")} />}</CampoFormulario>
            <CampoFormulario id="paq-etiqueta" etiqueta="Etiqueta (opcional)" ayuda="Por ejemplo «Más vendido».">{(p) => <input {...p} maxLength={40} {...campo("etiqueta")} />}</CampoFormulario>
          </div>
          {cuenta ? (
            <p className={`m-0 font-semibold ${cuenta.debajoDelCosto ? "text-red-800" : ""}`} data-cuenta-paquete>
              {mxn(cuenta.porTimbre)} por timbre{cuenta.ahorro > 0 ? ` · ahorro de ${mxn(cuenta.ahorro)} (${cuenta.descuento} %) contra ${mxn(precio.precio_con_iva)} c/u` : ""}
              {cuenta.debajoDelCosto ? ` · por debajo del costo de Facturama (${mxn(costoFolio)})` : ""}
            </p>
          ) : null}
          {error ? <Aviso tono="rojo">{error}</Aviso> : null}
          <div className="flex flex-wrap gap-2.5">
            <Button type="submit" variant="outline" loading={ocupado}>{editando ? "Guardar paquete" : "Agregar paquete"}</Button>
            {editando ? <Button type="button" variant="outline" onClick={() => { setEditando(null); setF(PAQUETE_VACIO); }}>Cancelar</Button> : null}
          </div>
        </form>
      </CajaBlanca>
    </TarjetaAdamia>
  );
}

function Movimiento({ empresa, alGuardar, alCerrar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [f, setF] = useState({ tipo: "regalo", cantidad: "", motivo: "" });
  const [clave] = useState(claveFormulario);
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const guardar = async (e) => {
    e.preventDefault();
    const v = validarMovimientoTimbres(f);
    setError(v.error ?? null);
    if (v.error) return;
    setOcupado(true);
    try {
      await axios.post(`${RUTA}/venta/empresas/${empresa.id_empresa}/movimientos`, { ...v.datos, clave });
      enqueueSnackbar(`Movimiento registrado en ${empresa.empresa}.`, { variant: "success" });
      await alGuardar();
      alCerrar();
    } catch (err) { setError(errorDe(err, "No se pudo registrar.")); } finally { setOcupado(false); }
  };
  return (
    <form onSubmit={guardar} className="grid gap-3 rounded-[14px] border border-borde bg-white p-4" noValidate data-form-movimiento={empresa.id_empresa}>
      <p className="m-0 font-bold">Regalo o ajuste de timbres · {empresa.empresa}</p>
      <div className="grid gap-3 md:grid-cols-3">
        <CampoFormulario id={`mov-tipo-${empresa.id_empresa}`} etiqueta="Tipo">
          {(p) => <select {...p} value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}><option value="regalo">Regalo</option><option value="ajuste">Ajuste (+ o −)</option><option value="reembolso">Reembolso (resta)</option></select>}
        </CampoFormulario>
        <CampoFormulario id={`mov-cant-${empresa.id_empresa}`} etiqueta="Timbres">{(p) => <input {...p} inputMode="numeric" value={f.cantidad} onChange={(e) => setF({ ...f, cantidad: e.target.value })} />}</CampoFormulario>
        <CampoFormulario id={`mov-motivo-${empresa.id_empresa}`} etiqueta="Motivo (lo ve el cliente)">{(p) => <input {...p} maxLength={300} value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} />}</CampoFormulario>
      </div>
      {error ? <Aviso tono="rojo">{error}</Aviso> : null}
      <div className="flex flex-wrap gap-2.5"><Button type="submit" variant="outline" loading={ocupado}>Registrar</Button><Button type="button" variant="outline" onClick={alCerrar}>Cancelar</Button></div>
    </form>
  );
}

function Costos({ costos, alGuardar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [tramos, setTramos] = useState(costos.tramos.map((t) => ({ hasta: t.hasta == null ? "" : String(t.hasta), precio: String(t.precio) })));
  const [modulo, setModulo] = useState(String(costos.modulo_anual));
  const [confirmado, setConfirmado] = useState(costos.confirmado);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const guardar = async (e) => {
    e.preventDefault();
    setOcupado(true);
    try {
      await axios.put(`${RUTA}/venta/costos`, { tramos: tramos.map((t, i) => ({ hasta: i === tramos.length - 1 ? null : Number(t.hasta), precio: Number(t.precio) })), modulo_anual: Number(modulo), con_iva: costos.con_iva, confirmado, fuente: costos.fuente, consultado: costos.consultado, motivo });
      enqueueSnackbar("Costos guardados.", { variant: "success" });
      setMotivo("");
      await alGuardar();
    } catch (err) { enqueueSnackbar(errorDe(err, "No se pudieron guardar los costos."), { variant: "error" }); } finally { setOcupado(false); }
  };
  return (
    <TarjetaAdamia titulo="Costo de Facturama" subtitulo="Solo lo ve ADAMIA. Para el costo estimado, el margen y la advertencia de precio" icono={Calculator} data-seccion="costos">
      <CajaBlanca className="p-4 lg:p-5">
        <form onSubmit={guardar} className="grid gap-4" noValidate>
          {!costos.confirmado ? <Aviso titulo="Por confirmar">Tomados de {costos.fuente ?? "Facturama"} el {costos.consultado ?? "—"}. Confírmalos con la cuenta real.</Aviso> : null}
          <div className="grid gap-4 md:grid-cols-4">
            {tramos.map((t, i) => (
              <CampoFormulario key={i} id={`tramo-${i}`} etiqueta={i === tramos.length - 1 ? `Más de ${miles(tramos[i - 1]?.hasta ?? 0)} folios` : `Hasta ${miles(t.hasta)} folios`}>
                {(p) => <input {...p} inputMode="decimal" value={t.precio} onChange={(e) => setTramos(tramos.map((x, j) => (j === i ? { ...x, precio: e.target.value } : x)))} />}
              </CampoFormulario>
            ))}
            <CampoFormulario id="modulo-anual" etiqueta="Módulo anual">{(p) => <input {...p} inputMode="decimal" value={modulo} onChange={(e) => setModulo(e.target.value)} />}</CampoFormulario>
          </div>
          <label className="flex items-center gap-3 font-semibold"><input type="checkbox" className="size-5" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} /> Confirmados con Facturama</label>
          <CampoFormulario id="costos-motivo" etiqueta="Motivo del cambio (bitácora)">{(p) => <input {...p} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} />}</CampoFormulario>
          <p className="m-0 text-texto-apagado">Precios por folio {costos.con_iva ? "con" : "sin"} IVA. El estimado del mes usa el tramo del total de folios de la plataforma y el módulo anual entre 12.</p>
          <Button type="submit" variant="outline" className="w-fit" loading={ocupado}>Guardar costos</Button>
        </form>
      </CajaBlanca>
    </TarjetaAdamia>
  );
}

function Historial() {
  const { data, error } = useSWR(`${RUTA}/consumo`, get);
  const meses = data?.meses ?? [];
  const total = meses.reduce((t, m) => ({ timbrados: t.timbrados + m.timbrados, cancelados: t.cancelados + m.cancelados, importe: t.importe + m.importe }), { timbrados: 0, cancelados: 0, importe: 0 });
  return (
    <TarjetaAdamia titulo="Historial por mes" subtitulo="Recibos timbrados por empresa y mes con la cuenta de Facturama de ADAMIA; las cancelaciones van aparte" icono={ReceiptText} data-seccion="historial">
      <CajaBlanca className="grid gap-4 p-4 lg:p-5">
        {error ? <Aviso tono="rojo">{errorDe(error, "No se pudo cargar el historial.")}</Aviso> : !data ? <p role="status">Cargando…</p> : (
          <>
            {!data.cobro_activo ? <Aviso tono="azul" titulo="Todavía no se cobra">Precio por timbre: {dinero(data.precio)}. El importe es informativo mientras el cobro de timbres esté apagado.</Aviso> : null}
            {!data.pac?.configurado ? <Aviso titulo="Falta configurar la cuenta del PAC">Faltan en el servidor: {(data.pac?.faltan ?? []).join(", ") || "—"}.</Aviso> : (
              <p className="m-0 flex flex-wrap items-center gap-2">Cuenta del PAC <EtiquetaEstado tono={data.pac.ambiente === "produccion" ? "exito" : "info"}>{data.pac.ambiente === "produccion" ? "Producción" : data.pac.ambiente === "sandbox" ? "Pruebas (sandbox)" : "Otra URL"}</EtiquetaEstado></p>
            )}
            {meses.length === 0 ? <p className="m-0">Ninguna empresa ha timbrado todavía.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] tabular-nums" data-tabla-adamia>
                  <thead><tr className="bg-suave text-left">{["Mes", "Empresa", "Timbres", "Cancelaciones", "Importe"].map((h) => <th key={h} className="px-4 py-2.5">{h}</th>)}</tr></thead>
                  <tbody>
                    {meses.map((m) => (
                      <tr key={`${m.mes}-${m.id_empresa}`} className="border-t border-borde" data-consumo={`${m.mes}-${m.id_empresa}`}>
                        <td className="px-4 py-3 capitalize">{mesTexto(m.mes)}</td><td className="px-4 py-3 font-semibold">{m.empresa}</td>
                        <td className="px-4 py-3">{m.timbrados}</td><td className="px-4 py-3">{m.cancelados}</td><td className="px-4 py-3">{dinero(m.importe)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr className="border-t-2 border-borde font-semibold"><td className="px-4 py-3" colSpan={2}>Total</td><td className="px-4 py-3">{total.timbrados}</td><td className="px-4 py-3">{total.cancelados}</td><td className="px-4 py-3">{dinero(total.importe)}</td></tr></tfoot>
                </table>
              </div>
            )}
          </>
        )}
      </CajaBlanca>
    </TarjetaAdamia>
  );
}

export default function TimbresAdmin() {
  const meses = useMemo(() => mesesRecientes(new Date(), 12), []);
  const [mes, setMes] = useState(meses[0]);
  const [movimiento, setMovimiento] = useState(null);
  const { data, error, mutate } = useSWR(`${RUTA}/venta?mes=${mes}`, get, { shouldRetryOnError: false });
  const sinMigracion = error?.response?.data?.codigo === "SIN_MIGRACION";
  const costoFolio = data ? Math.max(...data.costos.tramos.map((t) => t.precio)) * (data.costos.con_iva ? 1 : 1.16) : null;
  const t = data?.totales;
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-5 text-cuerpo text-navy" data-pagina="timbres-admin" data-vista="timbres-admin">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <h1 className="m-0 font-titulo text-titulo-pagina font-bold">Timbres de nómina</h1>
          <p className="m-0 text-texto-apagado">Venta de timbres a las empresas, consumo, costo de Facturama y margen. Precio y paquetes los pones tú.</p>
        </div>
        <label className="grid gap-1 font-semibold text-texto-apagado">Mes
          <select className="h-campo rounded-boton border border-borde-campo bg-white px-3 text-navy" value={mes} onChange={(e) => setMes(e.target.value)} data-mes>
            {meses.map((m) => <option key={m} value={m}>{nombreMes(m)}</option>)}
          </select>
        </label>
      </header>

      <CobroInterruptor estilo="adamia" ruta={`${RUTA}/venta/cobro`} textos={TEXTOS_COBRO} alCambiar={() => mutate()} />

      {sinMigracion ? <Aviso titulo="Falta preparar la base de datos">{error.response.data.error}</Aviso> : error ? <Aviso tono="rojo">{errorDe(error, "No se pudo cargar la venta de timbres.")}</Aviso> : !data ? <p role="status">Cargando…</p> : (
        <>
          <TarjetaAdamia titulo={`Resumen de ${nombreMes(data.mes)}`} subtitulo="Costo y margen sin IVA; el costo es un estimado con la tabla de Facturama" icono={Calculator} data-seccion="resumen">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Kpi etiqueta="Ventas (con IVA)" valor={mxn(t.ventas_total_mxn)} nota={`${miles(t.compras)} compras · ${miles(t.comprados)} timbres`} />
              <Kpi etiqueta="Timbres usados" valor={miles(t.emitidos)} nota={`${miles(t.cobrados)} cobrados · ${miles(t.cancelados)} cancelados`} />
              <Kpi etiqueta="Costo estimado" valor={mxn(t.costo_sin_iva_mxn)} nota={`${mxn(t.precio_folio)} por folio · módulo ${mxn(t.costo_modulo_sin_iva_mxn)}/mes`} />
              <Kpi etiqueta="Margen" valor={mxn(t.margen_mxn)} tono={t.margen_mxn < 0 ? "text-red-800" : "text-brand"} nota={`Ingreso ${mxn(t.ingreso_sin_iva_mxn)}${t.no_cubiertos ? ` · ${miles(t.no_cubiertos)} sin saldo` : ""}`} />
              <Kpi etiqueta="Regalados" valor={miles(t.regalados)} nota="Sin ingreso" />
              <Kpi etiqueta="Ajustes y reembolsos" valor={miles(t.ajustes)} />
              <Kpi etiqueta="Saldo de las empresas" valor={miles(t.saldo)} nota="Timbres por usar" />
              <Kpi etiqueta="Cobro" valor={data.cobro_activo ? "Encendido" : "Apagado"} tono={data.cobro_activo ? "text-emerald-800" : "text-navy"} />
            </div>
          </TarjetaAdamia>

          <div className="grid gap-5 min-[1800px]:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <Precio key={JSON.stringify(data.precio)} precio={data.precio} alGuardar={() => mutate()} />
            <Paquetes paquetes={data.paquetes} precio={data.precio} costoFolio={costoFolio} alGuardar={() => mutate()} />
          </div>

          <TarjetaAdamia titulo="Por empresa" subtitulo="Consumo, compras, regalos y ajustes del mes; costo y margen estimados" icono={Building2} data-seccion="empresas">
            <CajaBlanca className="grid gap-4 p-4 lg:p-5">
              {data.empresas.length === 0 ? <p className="m-0">Sin movimientos este mes.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] tabular-nums" data-tabla-adamia>
                    <thead><tr className="bg-suave text-left">{["Empresa", "Usados", "Cobrados", "Cancelados", "Comprados", "Regalos", "Ajustes", "Ventas", "Saldo", "Costo", "Margen", ""].map((h) => <th key={h || "acc"} className="px-3 py-2.5">{h}</th>)}</tr></thead>
                    <tbody>
                      {data.empresas.map((e) => (
                        <tr key={e.id_empresa} className="border-t border-borde" data-empresa-timbres={e.id_empresa}>
                          <td className="px-3 py-3 font-semibold">{e.empresa}</td>
                          <td className="px-3 py-3">{miles(e.emitidos)}</td><td className="px-3 py-3">{miles(e.cobrados)}</td><td className="px-3 py-3">{miles(e.cancelados)}</td>
                          <td className="px-3 py-3">{miles(e.comprados)}</td><td className="px-3 py-3">{miles(e.regalados)}</td><td className="px-3 py-3">{miles(e.ajustes)}</td>
                          <td className="px-3 py-3">{mxn(e.ventas_total_mxn)}</td><td className="px-3 py-3 font-semibold">{miles(e.saldo)}</td>
                          <td className="px-3 py-3">{mxn(e.costo_sin_iva_mxn)}</td><td className={`px-3 py-3 font-semibold ${e.margen_mxn < 0 ? "text-red-800" : ""}`}>{mxn(e.margen_mxn)}</td>
                          <td className="px-3 py-3"><Button variant="outline" size="sm" onClick={() => setMovimiento(e)} aria-label={`Regalo o ajuste a ${e.empresa}`}><Gift /> Regalo o ajuste</Button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {movimiento ? <Movimiento key={movimiento.id_empresa} empresa={movimiento} alGuardar={() => mutate()} alCerrar={() => setMovimiento(null)} /> : null}
            </CajaBlanca>
          </TarjetaAdamia>

          <Costos key={JSON.stringify(data.costos)} costos={data.costos} alGuardar={() => mutate()} />
        </>
      )}
      <Historial />
    </div>
  );
}
