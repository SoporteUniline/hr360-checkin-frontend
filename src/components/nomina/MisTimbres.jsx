"use client";

// «Mis timbres» (29/11/2026) · dueño y RH: saldo de timbres de nómina, consumo del mes, comprar (paquetes que arma el
// administrador de ADAMIA y, si lo permite, una cantidad libre de múltiplo en múltiplo) e historial. Mockup del dueño
// «Timbres.dc.html» en estilo ADAMIA (docs/sistema-diseno.md §0). Backend: /checador/nomina/timbrado/venta
// (hr360-checkin-backend/docs/timbrado-nomina.md §6). El TOTAL lo calcula el servidor; aquí se manda el que se vio para
// que rechace si el precio cambió. El saldo se acredita cuando Stripe confirma el pago (webhook). En la app nativa no se
// compra (como los créditos de Adamia AI).
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useSearchParams } from "next/navigation";
import { useSnackbar } from "notistack";
import { History, ShoppingCart, Ticket } from "lucide-react";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { EncabezadoPagina, EtiquetaEstado, PaginaFormulario } from "@/components/formulario";
import TarjetaAdamia, { CajaBlanca } from "@/components/formulario/TarjetaAdamia";
import Aviso from "@/components/nomina/AvisoTimbrado";
import { SelectorEmpresa, mensajeError, useEmpresaNomina } from "@/components/nomina/comun";
import { isNativeClient } from "@/lib/native-app";
import {
  avisoSaldo, cantidadConSigno, configVenta, cuerpoCompra, debeEsperar, mensajeRegreso, miles, mxn, pasoCantidad, tipoMovimiento,
  totalCantidad, validarCantidad,
} from "@/lib/nomina/timbres.mjs";
import { mesTexto } from "@/lib/nomina/timbrado.mjs";

const get = (url) => axios.get(url).then((r) => r.data);
const fecha = (f) => {
  if (!f) return "";
  const d = new Date(`${String(f).replace(" ", "T")}${/Z|[+-]\d\d:\d\d$/.test(String(f)) ? "" : "Z"}`);
  return Number.isNaN(d.getTime()) ? String(f) : d.toLocaleDateString("es-MX", { timeZone: "America/Mexico_City", day: "numeric", month: "short", year: "numeric" });
};

function Saldo({ data }) {
  const aviso = avisoSaldo(data);
  const mes = data.consumo_mes;
  return (
    <TarjetaAdamia titulo="Tu saldo" icono={Ticket} data-seccion="saldo">
      <CajaBlanca className="grid gap-4 p-4 lg:p-[22px]">
        <p className="m-0 font-titulo text-[56px] font-bold leading-none text-brand lg:text-[64px]" data-saldo>
          {miles(data.saldo)} <span className="font-sans text-[22px] font-semibold text-texto-apagado">{data.saldo === 1 ? "timbre" : "timbres"}</span>
        </p>
        <dl className="m-0 grid grid-cols-2 gap-3">
          <div><dt className="text-etiqueta text-texto-apagado">Usados en {mesTexto(mes?.mes)}</dt><dd className="m-0 text-[20px] font-bold" data-usados>{miles(mes?.timbrados ?? 0)}</dd></div>
          <div><dt className="text-etiqueta text-texto-apagado">Cancelados en el mes</dt><dd className="m-0 text-[20px] font-bold">{miles(mes?.cancelados ?? 0)}</dd></div>
        </dl>
        {aviso ? <Aviso tono={aviso.tono}>{aviso.texto}</Aviso> : (
          <p className="m-0 rounded-[10px] bg-amber-50 px-3 py-2.5 font-semibold text-amber-900" data-chico>Te avisamos cuando te queden menos de {data.umbral_bajo ?? 50} timbres.</p>
        )}
        <p className="m-0 text-texto-apagado">Cada recibo timbrado usa 1 timbre. Un recibo cancelado ante el SAT <strong>no devuelve</strong> el timbre: Facturama lo cobra igual.</p>
      </CajaBlanca>
    </TarjetaAdamia>
  );
}

function Comprar({ data, idEmpresa, nativa, alComprar }) {
  const { enqueueSnackbar } = useSnackbar();
  const cfg = configVenta(data);
  const [elegido, setElegido] = useState(() => (cfg.paquetes[0] ? { paquete: cfg.paquetes[0].id } : { cantidad: cfg.atajos.includes(500) ? 500 : cfg.minimo }));
  const [texto, setTexto] = useState(String(elegido.cantidad ?? cfg.minimo));
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const paquete = cfg.paquetes.find((p) => p.id === elegido.paquete) ?? null;
  const v = paquete ? null : validarCantidad(texto, cfg);
  const cuenta = paquete ? { total: paquete.total_mxn } : v?.ok ? totalCantidad(v.cantidad, cfg) : null;
  const fijar = (n) => { setElegido({ cantidad: n }); setTexto(String(n)); setError(""); };

  const pagar = async () => {
    if (!paquete && !v?.ok) { setError(v?.error ?? "Elige cuántos timbres."); return; }
    setOcupado(true); setError("");
    try {
      const { data: r } = await axios.post("/checador/nomina/timbrado/venta/comprar", cuerpoCompra({ empresa: idEmpresa, paquete, cantidad: v?.cantidad, cfg }));
      window.location.assign(r.url);
    } catch (e) {
      const m = mensajeError(e, "No se pudo abrir el pago. Intenta de nuevo.");
      setError(m);
      if (e?.response?.data?.codigo === "TOTAL_CAMBIO") { enqueueSnackbar("El precio cambió: revisa el total.", { variant: "warning" }); alComprar?.(); }
      setOcupado(false);
    }
  };

  return (
    <TarjetaAdamia titulo="Comprar timbres" icono={ShoppingCart} data-seccion="comprar">
      <CajaBlanca className="grid gap-[18px] p-4 lg:p-[22px]">
        {nativa ? <p className="m-0">Las compras se hacen desde el navegador en adamia.com.mx, con la misma cuenta.</p> : (
          <>
            {cfg.paquetes.length ? (
              <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3" aria-label="Paquetes" data-paquetes>
                {cfg.paquetes.map((p) => {
                  const activo = paquete?.id === p.id;
                  return (
                    <li key={p.id}>
                      <button type="button" onClick={() => { setElegido({ paquete: p.id }); setError(""); }} aria-pressed={activo} data-paquete={p.id}
                        className={`grid h-full w-full gap-1 rounded-[14px] border p-4 text-left transition-colors ${activo ? "border-2 border-brand bg-[#EAEFFF]" : "border-borde-campo bg-white hover:border-brand"}`}>
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-navy">{p.nombre}</span>
                          {p.etiqueta ? <EtiquetaEstado tono="info">{p.etiqueta}</EtiquetaEstado> : null}
                        </span>
                        <span className="font-titulo text-[26px] font-bold text-navy">{miles(p.cantidad)} <span className="font-sans text-[17px] font-semibold text-texto-apagado lg:text-[16px]">timbres</span></span>
                        <span className="text-[18px] font-bold text-brand">{mxn(p.total_mxn)}</span>
                        <span className="text-texto-apagado">{mxn(p.precio_por_timbre_mxn)} por timbre{p.ahorro_mxn > 0 ? ` · ahorras ${mxn(p.ahorro_mxn)}` : ""}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            {cfg.libre ? (
              <div className={`grid gap-4 rounded-[14px] ${cfg.paquetes.length ? `border p-4 ${paquete ? "border-borde-campo" : "border-2 border-brand"}` : ""}`} data-cantidad-libre>
                {cfg.paquetes.length ? <p className="m-0 font-bold text-navy">O elige cuántos timbres (de {miles(cfg.multiplo)} en {miles(cfg.multiplo)})</p> : null}
                <div className="flex flex-wrap gap-2.5" role="group" aria-label="Atajos de cantidad">
                  {cfg.atajos.map((n) => (
                    <Button key={n} variant="outline" onClick={() => fijar(n)} aria-pressed={!paquete && v?.cantidad === n}
                      className={!paquete && v?.cantidad === n ? "border-2 border-brand bg-[#EAEFFF] text-brand" : ""}>{miles(n)}</Button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <Button variant="outline" size="icon" aria-label={`Quitar ${miles(cfg.multiplo)}`} onClick={() => fijar(pasoCantidad(v?.cantidad ?? cfg.minimo, -1, cfg))}>−</Button>
                  <label className="grid min-w-[150px] text-center">
                    <span className="sr-only">Cantidad de timbres</span>
                    <input value={texto} inputMode="numeric" onChange={(e) => { setElegido({ cantidad: e.target.value }); setTexto(e.target.value); setError(""); }}
                      onFocus={() => setElegido({ cantidad: texto })} aria-invalid={!paquete && !v?.ok} data-cantidad
                      className="h-14 w-full rounded-[10px] border border-borde-campo bg-white text-center font-titulo text-[34px] font-bold text-navy outline-none focus:border-brand" />
                    <span className="text-texto-apagado">timbres</span>
                  </label>
                  <Button variant="outline" size="icon" aria-label={`Agregar ${miles(cfg.multiplo)}`} onClick={() => fijar(pasoCantidad(v?.cantidad ?? cfg.minimo, 1, cfg))}>+</Button>
                </div>
                {!paquete && v && !v.ok ? <p className="m-0 font-semibold text-red-800" role="alert">{v.error}</p> : null}
              </div>
            ) : !cfg.paquetes.length ? <p className="m-0">Por ahora no hay timbres a la venta. Escríbenos.</p> : null}

            <div className="flex flex-wrap items-end justify-between gap-4 border-t border-borde pt-4">
              <div className="grid">
                <span className="text-texto-apagado">Total (IVA incluido)</span>
                <span className="font-titulo text-[34px] font-bold leading-tight text-brand" data-total>{cuenta ? mxn(cuenta.total) : "—"}</span>
                <span className="text-texto-apagado">{paquete ? `${paquete.nombre} · ${miles(paquete.cantidad)} timbres` : `${mxn(cfg.precio)} por timbre`}</span>
              </div>
              <Button size="lg" onClick={pagar} loading={ocupado} disabled={!cuenta} className="max-sm:w-full">Pagar con tarjeta</Button>
            </div>
            {error ? <Aviso tono="rojo">{error}</Aviso> : null}
            <p className="m-0 text-texto-apagado">Pago seguro con Stripe (tarjeta y, si está activo, OXXO o transferencia). Los timbres se agregan en cuanto se confirma el pago. El recibo de compra no es una factura (CFDI).</p>
          </>
        )}
      </CajaBlanca>
    </TarjetaAdamia>
  );
}

function Movimientos({ idEmpresa, inicial, hayMas: hayMasInicial }) {
  const [extra, setExtra] = useState([]);
  const [hayMas, setHayMas] = useState(hayMasInicial);
  const [cargando, setCargando] = useState(false);
  useEffect(() => { setExtra([]); setHayMas(hayMasInicial); }, [inicial, hayMasInicial]);
  const lista = useMemo(() => [...inicial, ...extra], [inicial, extra]);
  const anteriores = async () => {
    setCargando(true);
    try {
      const { data } = await axios.get(`/checador/nomina/timbrado/venta?empresa=${idEmpresa}&antes=${lista.at(-1).id}`);
      setExtra((x) => [...x, ...data.movimientos]); setHayMas(data.hay_mas);
    } finally { setCargando(false); }
  };
  return (
    <TarjetaAdamia titulo="Movimientos" subtitulo="Compras, timbres usados, regalos y ajustes" icono={History} data-seccion="movimientos">
      <CajaBlanca className="overflow-hidden">
        {lista.length === 0 ? <p className="m-0 p-5">Todavía no hay movimientos. Tu primera compra aparecerá aquí.</p> : (
          <>
            <table className="w-full max-lg:hidden" data-tabla-adamia>
              <thead><tr className="bg-suave text-left"><th className="px-5 py-2.5">Fecha</th><th className="px-3 py-2.5">Movimiento</th><th className="px-3 py-2.5">Detalle</th><th className="px-5 py-2.5 text-right">Timbres</th><th className="px-5 py-2.5 text-right">Saldo</th></tr></thead>
              <tbody data-historial>
                {lista.map((m) => {
                  const t = tipoMovimiento(m.tipo);
                  return (
                    <tr key={m.id} className="border-t border-borde">
                      <td className="px-5 py-3 whitespace-nowrap">{fecha(m.creado_en)}</td>
                      <td className="px-3 py-3"><EtiquetaEstado tono={t.tono}>{t.texto}</EtiquetaEstado></td>
                      <td className="px-3 py-3 break-all">{m.concepto ?? "—"}</td>
                      <td className={`px-5 py-3 text-right font-bold tabular-nums ${m.cantidad > 0 ? "text-emerald-800" : ""}`}>{cantidadConSigno(m.cantidad)}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{miles(m.saldo_despues)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <ul className="m-0 grid list-none p-0 lg:hidden" data-historial-movil>
              {lista.map((m) => {
                const t = tipoMovimiento(m.tipo);
                return (
                  <li key={m.id} className="grid gap-1 border-t border-borde px-4 py-3 first:border-t-0">
                    <div className="flex items-center justify-between gap-3"><EtiquetaEstado tono={t.tono}>{t.texto}</EtiquetaEstado><span className={`font-bold tabular-nums ${m.cantidad > 0 ? "text-emerald-800" : ""}`}>{cantidadConSigno(m.cantidad)}</span></div>
                    <p className="m-0 break-all">{m.concepto ?? "—"}</p>
                    <p className="m-0 text-texto-apagado">{fecha(m.creado_en)} · saldo {miles(m.saldo_despues)}</p>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {hayMas ? <div className="border-t border-borde p-4"><Button variant="outline" onClick={anteriores} loading={cargando}>Ver anteriores</Button></div> : null}
      </CajaBlanca>
    </TarjetaAdamia>
  );
}

export default function MisTimbres() {
  const empresa = useEmpresaNomina();
  const params = useSearchParams();
  const regreso = useMemo(() => ({ compra: params.get("compra"), folio: Number(params.get("folio")) || null, simulada: params.get("simulada") === "1" }), [params]);
  const [intentos, setIntentos] = useState(0);
  const [nativa, setNativa] = useState(false);
  useEffect(() => { setNativa(isNativeClient()); }, []);
  const llave = empresa.idEmpresa ? `/checador/nomina/timbrado/venta?empresa=${empresa.idEmpresa}${regreso.folio ? `&folio=${regreso.folio}` : ""}` : null;
  const esperar = (d) => debeEsperar(regreso, d?.compra?.estado) && intentos < 12;
  const { data, error, isLoading, mutate } = useSWR(llave, get, {
    shouldRetryOnError: false,
    refreshInterval: (d) => (esperar(d) ? 2500 : 0),
    onSuccess: (d) => { if (esperar(d)) setIntentos((n) => n + 1); },
  });
  const mensaje = data ? mensajeRegreso(regreso, data.compra?.estado) : null;
  const volver = { href: "/panel/nomina/timbrado", texto: "Nómina › Timbrado" };
  return (
    <PaginaFormulario data-vista="mis-timbres" ancho="completo"
      encabezado={<EncabezadoPagina completo volver={volver} titulo="Mis timbres" descripcion={`Cada recibo de nómina timbrado usa 1 timbre.${data ? ` ${configVenta(data).libre ? `Compra de ${miles(configVenta(data).multiplo)} en ${miles(configVenta(data).multiplo)} o por paquete.` : "Compra por paquete."}` : ""}`} acciones={<SelectorEmpresa {...empresa} />} />}>
      <div className="grid gap-5">
        {isLoading || !empresa.idEmpresa ? <p role="status">Cargando…</p> : null}
        {error ? <Aviso tono="rojo">{mensajeError(error, "No se pudieron cargar tus timbres.")}</Aviso> : null}
        {data && !data.disponible ? <Aviso titulo="Falta preparar la venta de timbres">El equipo de ADAMIA debe correr la migración de la venta de timbres. Mientras, tus recibos se timbran sin descontar.</Aviso> : null}
        {data?.disponible ? (
          <>
            {mensaje ? <Aviso tono={mensaje.tono}>{mensaje.texto}</Aviso> : null}
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
              <Saldo data={data} />
              <Comprar key={empresa.idEmpresa} data={data} idEmpresa={empresa.idEmpresa} nativa={nativa} alComprar={() => mutate()} />
            </div>
            <Movimientos idEmpresa={empresa.idEmpresa} inicial={data.movimientos} hayMas={data.hay_mas} />
          </>
        ) : null}
      </div>
    </PaginaFormulario>
  );
}
