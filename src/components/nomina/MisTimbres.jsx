"use client";

// «Mis timbres» (29/11/2026) · dueño y RH: saldo de timbres de nómina, consumo del mes, comprar (paquetes que arma el
// administrador de ADAMIA y, si lo permite, una cantidad libre de múltiplo en múltiplo) e historial. Mockup del dueño
// «Timbres.dc.html» en estilo ADAMIA (docs/sistema-diseno.md §0). Backend: /checador/nomina/timbrado/venta
// (hr360-checkin-backend/docs/timbrado-nomina.md §6). El TOTAL lo calcula el servidor; aquí se manda el que se vio para
// que rechace si el precio cambió. El saldo se acredita cuando Stripe confirma el pago (webhook). En la app nativa no se
// compra (como los créditos de Adamia AI).
// (01/12/2026, homologación: docs/homologacion.md, «Páginas de configuración») Secciones planas a todo el ancho
// (SeccionFicha) en lugar de tarjetas azul-gris con caja blanca, texto de 13 px, cifras de 15 px en negritas (sin números
// de 34–64 px), botones de 36 px, avisos con el trazo de AvisoFicha y el historial con las clases de las listas.
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useSearchParams } from "next/navigation";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { EncabezadoPagina, PaginaFormulario } from "@/components/formulario";
import { SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA, TH, etiqueta } from "@/components/tabla/estandar/estilos";
import { AvisoNomina as Aviso } from "@/components/nomina/AvisoTimbrado";
import { BOTON_NOMINA, SelectorEmpresa, mensajeError, useEmpresaNomina } from "@/components/nomina/comun";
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
    <SeccionFicha primera titulo="Tu saldo" data-seccion="saldo">
      <div className="grid gap-3">
        <dl className="m-0 grid grid-cols-3 gap-x-8 gap-y-3">
          <div><dt className="text-slate-500">Saldo</dt><dd className="m-0 mt-0.5 text-[15px] font-bold tabular-nums text-[#2563eb]" data-saldo>{miles(data.saldo)} <span className="font-semibold text-slate-500">{data.saldo === 1 ? "timbre" : "timbres"}</span></dd></div>
          <div><dt className="text-slate-500">Usados en {mesTexto(mes?.mes)}</dt><dd className="m-0 mt-0.5 text-[15px] font-bold tabular-nums text-slate-900" data-usados>{miles(mes?.timbrados ?? 0)}</dd></div>
          <div><dt className="text-slate-500">Cancelados en el mes</dt><dd className="m-0 mt-0.5 text-[15px] font-bold tabular-nums text-slate-900">{miles(mes?.cancelados ?? 0)}</dd></div>
        </dl>
        {aviso ? <Aviso tono={aviso.tono}>{aviso.texto}</Aviso> : (
          <p className="m-0 text-slate-500" data-chico>Te avisamos cuando te queden menos de {data.umbral_bajo ?? 50} timbres.</p>
        )}
        <p className="m-0 text-slate-500">Cada recibo timbrado usa 1 timbre. Un recibo cancelado ante el SAT <strong>no devuelve</strong> el timbre: Facturama lo cobra igual.</p>
      </div>
    </SeccionFicha>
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
    <SeccionFicha titulo="Comprar timbres" data-seccion="comprar">
      <div className="grid gap-4">
        {nativa ? <p className="m-0">Las compras se hacen desde el navegador en adamia.com.mx, con la misma cuenta.</p> : (
          <>
            {cfg.paquetes.length ? (
              <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3" aria-label="Paquetes" data-paquetes>
                {cfg.paquetes.map((p) => {
                  const activo = paquete?.id === p.id;
                  return (
                    <li key={p.id}>
                      <button type="button" onClick={() => { setElegido({ paquete: p.id }); setError(""); }} aria-pressed={activo} data-paquete={p.id}
                        className={`grid h-full w-full gap-0.5 rounded-xl border px-4 py-3 text-left transition-colors ${activo ? "border-[#2563eb] bg-blue-50 ring-1 ring-[#2563eb]" : "border-slate-200 bg-white hover:border-[#2563eb]"}`}>
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">{p.nombre}</span>
                          {p.etiqueta ? <span className={etiqueta("info")} data-estado="info">{p.etiqueta}</span> : null}
                        </span>
                        <span className="text-[15px] font-bold tabular-nums text-slate-900">{miles(p.cantidad)} <span className="text-[13px] font-semibold text-slate-500">timbres</span></span>
                        <span className="text-[15px] font-bold tabular-nums text-[#2563eb]">{mxn(p.total_mxn)}</span>
                        <span className="text-slate-500">{mxn(p.precio_por_timbre_mxn)} por timbre{p.ahorro_mxn > 0 ? ` · ahorras ${mxn(p.ahorro_mxn)}` : ""}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            {cfg.libre ? (
              <div className={`grid gap-3 rounded-xl ${cfg.paquetes.length ? `border px-4 py-3 ${paquete ? "border-slate-200" : "border-[#2563eb] ring-1 ring-[#2563eb]"}` : ""}`} data-cantidad-libre>
                {cfg.paquetes.length ? <p className="m-0 font-bold text-slate-900">O elige cuántos timbres (de {miles(cfg.multiplo)} en {miles(cfg.multiplo)})</p> : null}
                <div className="flex flex-wrap gap-2" role="group" aria-label="Atajos de cantidad">
                  {cfg.atajos.map((n) => (
                    <Button key={n} variant="outline" onClick={() => fijar(n)} aria-pressed={!paquete && v?.cantidad === n}
                      className={`${BOTON_NOMINA} ${!paquete && v?.cantidad === n ? "border-[#2563eb] text-[#1d4ed8] ring-1 ring-[#2563eb]" : ""}`}>{miles(n)}</Button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="outline" size="icon" className="size-9 rounded-xl lg:size-9" aria-label={`Quitar ${miles(cfg.multiplo)}`} onClick={() => fijar(pasoCantidad(v?.cantidad ?? cfg.minimo, -1, cfg))}>−</Button>
                  <label className="grid min-w-[130px] text-center">
                    <span className="sr-only">Cantidad de timbres</span>
                    <input value={texto} inputMode="numeric" onChange={(e) => { setElegido({ cantidad: e.target.value }); setTexto(e.target.value); setError(""); }}
                      onFocus={() => setElegido({ cantidad: texto })} aria-invalid={!paquete && !v?.ok} data-cantidad
                      className="h-9 w-full rounded-xl border border-slate-200 bg-white text-center text-[15px] font-bold tabular-nums text-slate-900 outline-none focus:border-[#2563eb]" data-compacto />
                    <span className="text-[12px] text-slate-500">timbres</span>
                  </label>
                  <Button variant="outline" size="icon" className="size-9 rounded-xl lg:size-9" aria-label={`Agregar ${miles(cfg.multiplo)}`} onClick={() => fijar(pasoCantidad(v?.cantidad ?? cfg.minimo, 1, cfg))}>+</Button>
                </div>
                {!paquete && v && !v.ok ? <p className="m-0 font-semibold text-red-700" role="alert">{v.error}</p> : null}
              </div>
            ) : !cfg.paquetes.length ? <p className="m-0">Por ahora no hay timbres a la venta. Escríbenos.</p> : null}

            <div className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4">
              <div className="grid">
                <span className="text-slate-500">Total (IVA incluido)</span>
                <span className="text-[15px] font-bold tabular-nums text-[#2563eb]" data-total>{cuenta ? mxn(cuenta.total) : "—"}</span>
                <span className="text-slate-500">{paquete ? `${paquete.nombre} · ${miles(paquete.cantidad)} timbres` : `${mxn(cfg.precio)} por timbre`}</span>
              </div>
              <Button onClick={pagar} loading={ocupado} disabled={!cuenta} className={`${BOTON_NOMINA} max-sm:w-full`}>Pagar con tarjeta</Button>
            </div>
            {error ? <Aviso tono="rojo">{error}</Aviso> : null}
            <p className="m-0 text-slate-500">Pago seguro con Stripe (tarjeta y, si está activo, OXXO o transferencia). Los timbres se agregan en cuanto se confirma el pago. El recibo de compra no es una factura (CFDI).</p>
          </>
        )}
      </div>
    </SeccionFicha>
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
    <SeccionFicha titulo="Movimientos" subtitulo="Compras, timbres usados, regalos y ajustes" data-seccion="movimientos">
      {lista.length === 0 ? <p className="m-0 text-slate-500">Todavía no hay movimientos. Tu primera compra aparecerá aquí.</p> : (
        <section className={TARJETA_TABLA} aria-label="Movimientos de timbres">
          <div className={`max-lg:hidden ${DESPLAZA_TABLA}`}>
            <table className="w-full border-collapse" data-tabla-adamia>
              <thead><tr className={FILA_ENCABEZADO}><th scope="col" className={TH}>Fecha</th><th scope="col" className={TH}>Movimiento</th><th scope="col" className={TH}>Detalle</th><th scope="col" className={`${TH} text-right`}>Timbres</th><th scope="col" className={`${TH} text-right`}>Saldo</th></tr></thead>
              <tbody data-historial>
                {lista.map((m) => {
                  const t = tipoMovimiento(m.tipo);
                  return (
                    <tr key={m.id} className={FILA}>
                      <td>{fecha(m.creado_en)}</td>
                      <td><span className={etiqueta(t.tono)} data-estado={t.tono}>{t.texto}</span></td>
                      <td className="max-w-[420px] truncate" title={m.concepto ?? undefined}>{m.concepto ?? "—"}</td>
                      <td className={`text-right font-bold ${m.cantidad > 0 ? "text-emerald-700" : "text-slate-900"}`}>{cantidadConSigno(m.cantidad)}</td>
                      <td className="text-right">{miles(m.saldo_despues)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <ul className="m-0 grid list-none p-0 lg:hidden" data-historial-movil>
            {lista.map((m) => {
              const t = tipoMovimiento(m.tipo);
              return (
                <li key={m.id} className="grid gap-1 border-t border-gray-100 px-4 py-3 text-[13px] first:border-t-0">
                  <div className="flex items-center justify-between gap-3"><span className={etiqueta(t.tono)} data-estado={t.tono}>{t.texto}</span><span className={`font-bold tabular-nums ${m.cantidad > 0 ? "text-emerald-700" : ""}`}>{cantidadConSigno(m.cantidad)}</span></div>
                  <p className="m-0 break-all">{m.concepto ?? "—"}</p>
                  <p className="m-0 text-slate-500">{fecha(m.creado_en)} · saldo {miles(m.saldo_despues)}</p>
                </li>
              );
            })}
          </ul>
          {hayMas ? <div className="border-t border-slate-100 px-4 py-3"><Button variant="outline" className={BOTON_NOMINA} onClick={anteriores} loading={cargando}>Ver anteriores</Button></div> : null}
        </section>
      )}
    </SeccionFicha>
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
      <div className="space-y-5 text-[13px] text-slate-700">
        {isLoading || !empresa.idEmpresa ? <p role="status" className="text-slate-500">Cargando…</p> : null}
        {error ? <Aviso tono="rojo">{mensajeError(error, "No se pudieron cargar tus timbres.")}</Aviso> : null}
        {data && !data.disponible ? <Aviso titulo="Falta preparar la venta de timbres">El equipo de ADAMIA debe correr la migración de la venta de timbres. Mientras, tus recibos se timbran sin descontar.</Aviso> : null}
        {data?.disponible ? (
          <>
            {mensaje ? <Aviso tono={mensaje.tono}>{mensaje.texto}</Aviso> : null}
            <Saldo data={data} />
            <Comprar key={empresa.idEmpresa} data={data} idEmpresa={empresa.idEmpresa} nativa={nativa} alComprar={() => mutate()} />
            <Movimientos idEmpresa={empresa.idEmpresa} inicial={data.movimientos} hayMas={data.hay_mas} />
          </>
        ) : null}
      </div>
    </PaginaFormulario>
  );
}
