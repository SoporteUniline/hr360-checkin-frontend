"use client";

// Dashboard › Cobranza › Por cobrar (18/01/2027, maqueta aprobada «cobranza», pestaña 3). Solo administradores de ADAMIA.
// Todas las empresas con saldo (y las suspendidas), ordenadas por atraso, con las acciones a la mano. Estándar de listas
// (docs/estandar-listas.md): EncabezadoPagina → ResumenFranja (los 5 indicadores filtran) → filtros → TARJETA_TABLA con
// BarraTabla (Exportar, 10/50/100, páginas) → una línea por empresa con «⋯». En celular, renglones compactos.
// Backend: GET /cobranza/admin/por-cobrar. El pago se registra con los endpoints de siempre: POST
// /stripe/facturas/:id/pago-externo (transferencia, también al confirmar un comprobante) y POST /stripe/pago-parcial.
import { useEffect, useState } from "react";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { BellOff, BellRing, Building2, CheckCircle2, Coins, CreditCard, FileSearch, MessageCircle, ReceiptText, RotateCcw, Search, Send } from "lucide-react";
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { BotonTexto, MenuAcciones } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, FILA_FILTROS,
  SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { lector, pedir } from "@/lib/cobranza/api";
import { SITUACIONES, csvCartera, dineroCorto, enlaceWhatsapp, situacionFila, textoPago, textoUltimoAviso } from "@/lib/cobranza/reglas.mjs";
import { Pausar, PagoParcial, RegistrarTransferencia, RevisarComprobante } from "./Ventanas";

const SELECT = "h-9 min-w-0 rounded-xl border border-slate-200 bg-white pl-3 pr-7 text-[16px] font-semibold text-slate-700 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 lg:text-[13px]";
const BOTON_FILA = "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[12.5px] font-semibold";
const Vacio = () => <span className={VACIO}>—</span>;

export default function PorCobrar() {
  const [texto, setTexto] = useState("");
  const [buscar, setBuscar] = useState("");
  const [situacion, setSituacion] = useState("");
  const [forma, setForma] = useState("");
  const [pagina, setPagina] = useState(1);
  const [limite, setLimite] = useState(10);
  const [ventana, setVentana] = useState(null); // { tipo, fila, comprobanteId }

  useEffect(() => {
    const t = window.setTimeout(() => { setBuscar(texto); setPagina(1); }, 300);
    return () => window.clearTimeout(t);
  }, [texto]);
  // ?comprobante=ID (enlace del correo de «comprobante subido»): abre la revisión.
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("comprobante"));
    if (id > 0) setVentana({ tipo: "comprobante", comprobanteId: id });
  }, []);

  const q = new URLSearchParams({ pagina: String(pagina), limite: String(limite), ...(buscar ? { buscar } : {}), ...(situacion ? { situacion } : {}), ...(forma ? { forma } : {}) });
  const { data, error, isLoading, mutate } = useSWR(`/cobranza/admin/por-cobrar?${q}`, lector, { keepPreviousData: true });
  const { data: todo } = useSWR("/cobranza/admin/por-cobrar?limite=100&pagina=1", lector);
  const filas = data?.filas ?? [];
  const r = data?.resumen;
  const cambiar = (set) => (e) => { set(e.target.value); setPagina(1); };
  const hayFiltros = Boolean(texto || situacion || forma);
  const limpiar = () => { setTexto(""); setBuscar(""); setSituacion(""); setForma(""); setPagina(1); };
  const alCambiar = () => { mutate(); };

  const cuenta = { por_vencer: r?.por_vencer, vencida: r?.vencidas, por_suspender: r?.por_suspender, suspendida: r?.suspendidas, comprobante: r?.comprobantes };
  const segmentos = SITUACIONES.map((s) => ({
    id: s.id, dato: s.id, label: s.texto, n: cuenta[s.id] ?? 0, color: s.color, activo: situacion === s.id,
    onClick: () => { setSituacion((v) => (v === s.id ? "" : s.id)); setPagina(1); },
  }));

  const exportar = () => {
    const blob = new Blob([`﻿${csvCartera(todo?.filas ?? filas)}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `por-cobrar-${data?.hoy ?? "hoy"}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const reenviar = async (f) => {
    try {
      const x = await pedir(`/cobranza/admin/empresas/${f.empresa_id}/reenviar-enlace`, { metodo: "POST" });
      enqueueSnackbar(`Enlace enviado a ${x.destino}.`, { variant: "success" });
      mutate();
    } catch (e) { enqueueSnackbar(e.message, { variant: "error" }); }
  };
  const quitarPausa = async (f) => {
    try {
      await pedir(`/cobranza/admin/empresas/${f.empresa_id}/pausa`, { metodo: "PUT", cuerpo: { pausar: false } });
      enqueueSnackbar("Recordatorios reanudados.", { variant: "success" });
      mutate();
    } catch (e) { enqueueSnackbar(e.message, { variant: "error" }); }
  };
  const reintentar = async (f) => {
    try {
      await pedir(f.domiciliacion.reintentar.ruta, { metodo: f.domiciliacion.reintentar.metodo || "POST" });
      enqueueSnackbar("Se pidió el cargo otra vez a la tarjeta.", { variant: "success" });
      mutate();
    } catch (e) { enqueueSnackbar(e.message, { variant: "error" }); }
  };
  const whatsapp = (f) => window.open(enlaceWhatsapp(f.whatsapp.telefono, f.whatsapp.texto), "_blank", "noopener,noreferrer");

  const acciones = (f) => [
    f.comprobantes.length ? { accion: "comprobante", etiqueta: "Revisar comprobante", Icono: FileSearch, onClick: () => setVentana({ tipo: "comprobante", comprobanteId: f.comprobantes[0].id, fila: f }) } : null,
    f.whatsapp ? { accion: "whatsapp", etiqueta: "WhatsApp", Icono: MessageCircle, onClick: () => whatsapp(f) } : null,
    f.facturas.length ? { accion: "reenviar", etiqueta: "Reenviar enlace de pago", Icono: Send, onClick: () => reenviar(f) } : null,
    f.facturas.length ? { accion: "transferencia", etiqueta: "Registrar transferencia", Icono: CheckCircle2, onClick: () => setVentana({ tipo: "transferencia", fila: f }) } : null,
    f.facturas.some((x) => x.stripe_invoice_id) ? { accion: "parcial", etiqueta: "Pago parcial", Icono: Coins, onClick: () => setVentana({ tipo: "parcial", fila: f }) } : null,
    f.domiciliacion?.reintentar ? { accion: "reintentar", etiqueta: "Reintentar cargo", Icono: CreditCard, onClick: () => reintentar(f) } : null,
    { accion: "facturas", etiqueta: "Ver facturas", Icono: ReceiptText, href: `/dashboard/empresas?empresa=${f.empresa_id}&pestana=facturas` },
    { accion: "empresa", etiqueta: "Ver empresa", Icono: Building2, href: `/dashboard/empresas?empresa=${f.empresa_id}` },
    f.pausa?.vigente
      ? { accion: "reanudar", etiqueta: "Reanudar recordatorios", Icono: BellRing, onClick: () => quitarPausa(f) }
      : { accion: "pausar", etiqueta: "Pausar recordatorios", Icono: BellOff, onClick: () => setVentana({ tipo: "pausa", fila: f }) },
  ].filter(Boolean);
  // Acción rápida de la fila (como la maqueta): confirmar el comprobante, reintentar el cargo o WhatsApp.
  const rapida = (f) => {
    if (f.comprobantes.length) return <button type="button" data-rapida="confirmar" onClick={() => setVentana({ tipo: "comprobante", comprobanteId: f.comprobantes[0].id, fila: f })} className={`${BOTON_FILA} bg-[#2563eb] text-white hover:bg-[#1d4ed8]`}>Confirmar pago</button>;
    if (f.domiciliacion?.reintentar) return <button type="button" data-rapida="reintentar" onClick={() => reintentar(f)} className={`${BOTON_FILA} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}>Reintentar cargo</button>;
    if (f.whatsapp) return <button type="button" data-rapida="whatsapp" onClick={() => whatsapp(f)} className={`${BOTON_FILA} border border-green-600 bg-white text-green-700 hover:bg-green-50`}><MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />WhatsApp</button>;
    return null;
  };
  const Situacion = ({ f }) => {
    const s = situacionFila(f);
    return <span className="inline-flex items-center gap-1"><span className={etiqueta(s.tono)}>{s.texto}</span>{f.pausa?.vigente ? <span title={`Recordatorios en pausa${f.pausa.motivo ? `: ${f.pausa.motivo}` : ""}`} className="text-slate-400"><BellOff className="h-3.5 w-3.5" aria-label="Recordatorios en pausa" /></span> : null}</span>;
  };
  const meses = (f) => (f.facturas.length ? f.facturas.map((x) => x.mes).join(", ") : <Vacio />);

  return (
    <div data-pagina="por-cobrar" className="space-y-5 text-[13px] text-slate-700">
      <EncabezadoPagina
        ruta={[{ texto: "Dashboard", href: "/dashboard" }, { texto: "Cobranza" }, { texto: "Por cobrar" }]}
        titulo="Por cobrar"
        descripcion={<span className="text-[13px] text-slate-700" data-subtitulo>{r ? `Saldo total ${dineroCorto(r.total)} · ${r.empresas} ${r.empresas === 1 ? "empresa" : "empresas"}` : "Cargando…"}</span>}
        acciones={<BotonTexto variante="secundario" accion="descargar" onClick={exportar} disabled={!filas.length}>Exportar</BotonTexto>}
      />

      <ResumenFranja cifra={dineroCorto(r?.total ?? 0)} etiqueta={<>por<br />cobrar</>} cargando={!r} segmentos={segmentos} />

      <div className={FILA_FILTROS} role="search" aria-label="Buscar y filtrar">
        <div className={cn(BUSCADOR, "min-w-[200px] max-sm:min-w-full")}>
          <Search className={BUSCADOR_ICONO} aria-hidden="true" />
          <Input type="search" aria-label="Buscar empresa" className={`${BUSCADOR_CAMPO} h-9 lg:text-[13px]`} placeholder="Buscar empresa…" value={texto} maxLength={100} onChange={(e) => setTexto(e.target.value)} />
        </div>
        <select aria-label="Situación" className={`${SELECT} w-[calc(50%-5px)] sm:w-[200px]`} value={situacion} onChange={cambiar(setSituacion)}>
          <option value="">Todas las situaciones</option>
          {SITUACIONES.map((s) => <option key={s.id} value={s.id}>{s.texto}</option>)}
        </select>
        <select aria-label="Forma de pago" className={`${SELECT} w-[calc(50%-5px)] sm:w-[200px]`} value={forma} onChange={cambiar(setForma)}>
          <option value="">Cualquier forma de pago</option>
          <option value="domiciliado">Domiciliado</option>
          <option value="enlace">Enlace</option>
          <option value="transferencia">Transferencia</option>
        </select>
        {hayFiltros ? (
          <button type="button" onClick={limpiar} className={`${BOTON_LIMPIAR} inline-flex h-9 items-center gap-1.5 px-3 text-[13px] hover:bg-slate-50`}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />Limpiar
          </button>
        ) : null}
      </div>

      {error ? (
        <AvisoFicha tono="error">{error.message || "No se pudo leer la cartera."}</AvisoFicha>
      ) : isLoading && !data ? (
        <div className={TARJETA_TABLA}><p className={SIN_DATOS} role="status">Cargando cartera…</p></div>
      ) : (
        <div className={TARJETA_TABLA} role="region" aria-label="Empresas por cobrar">
          <BarraTabla page={pagina} limit={limite} total={data?.total ?? 0} onPageChange={setPagina} onLimitChange={(n) => { setLimite(n); setPagina(1); }} />
          {filas.length === 0 ? (
            <div className={SIN_DATOS}>
              <p className="m-0 font-semibold text-slate-700">{hayFiltros ? "Ninguna empresa coincide." : "Nadie debe nada."}</p>
              <p className="m-0">Aquí aparecen las empresas con facturas pendientes, vencidas o suspendidas.</p>
            </div>
          ) : (
            <>
              <div className={`${DESPLAZA_TABLA} hidden lg:block`}>
                <table className="w-full border-collapse">
                  <thead>
                    <tr className={FILA_ENCABEZADO}>
                      <th scope="col" className={TH_NOMBRE}>Empresa</th>
                      <th scope="col" className={TH}>Situación</th>
                      <th scope="col" className={TH}>Atraso</th>
                      <th scope="col" className={cn(TH, "text-right")}>Saldo</th>
                      <th scope="col" className={TH}>Facturas</th>
                      <th scope="col" className={TH}>Pago</th>
                      <th scope="col" className={TH}>Último aviso</th>
                      <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filas.map((f) => (
                      <tr key={f.empresa_id} className={FILA} data-empresa-cobro={f.empresa_id}>
                        <td className={`${CELDA_NOMBRE} max-w-[220px] truncate`} title={f.empresa}>{f.empresa}</td>
                        <td><Situacion f={f} /></td>
                        <td>{f.atraso_dias > 0 ? `${f.atraso_dias} ${f.atraso_dias === 1 ? "día" : "días"}` : <Vacio />}</td>
                        <td className="text-right font-semibold text-slate-800">{dineroCorto(f.saldo)}</td>
                        <td>{meses(f)}</td>
                        <td className="text-slate-500" title={f.domiciliacion?.tarjeta || undefined}>{textoPago(f)}</td>
                        <td className="max-w-[200px] truncate text-slate-500">{f.comprobantes.length ? "Subió comprobante" : textoUltimoAviso(f.ultimo_aviso, data?.hoy)}</td>
                        <td className={CELDA_ACCIONES}>
                          <span className="inline-flex items-center gap-1">{rapida(f)}<MenuAcciones acciones={acciones(f)} etiqueta={`Acciones de ${f.empresa}`} /></span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="m-0 list-none divide-y divide-slate-100 p-0 lg:hidden" aria-label="Empresas por cobrar">
                {filas.map((f) => (
                  <li key={f.empresa_id} className="flex items-start gap-2 px-4 py-3 text-[13px]" data-empresa-cobro-movil={f.empresa_id}>
                    <div className="grid min-w-0 flex-1 gap-1">
                      <p className="m-0 flex items-center justify-between gap-2">
                        <span className="truncate font-semibold text-slate-800">{f.empresa}</span>
                        <b className="shrink-0 tabular-nums text-slate-900">{dineroCorto(f.saldo)}</b>
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5"><Situacion f={f} /><span className="text-slate-500">{[f.atraso_dias > 0 ? `${f.atraso_dias} días` : null, f.facturas.map((x) => x.mes).join(", "), textoPago(f)].filter(Boolean).join(" · ")}</span></div>
                      <div>{rapida(f)}</div>
                    </div>
                    <div className="shrink-0"><MenuAcciones acciones={acciones(f)} etiqueta={`Acciones de ${f.empresa}`} /></div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {ventana?.tipo === "comprobante" ? <RevisarComprobante id={ventana.comprobanteId} alCerrar={() => setVentana(null)} alCambiar={alCambiar} /> : null}
      {ventana?.tipo === "transferencia" ? <RegistrarTransferencia fila={ventana.fila} alCerrar={() => setVentana(null)} alCambiar={alCambiar} /> : null}
      {ventana?.tipo === "parcial" ? <PagoParcial fila={ventana.fila} alCerrar={() => setVentana(null)} alCambiar={alCambiar} /> : null}
      {ventana?.tipo === "pausa" ? <Pausar fila={ventana.fila} alCerrar={() => setVentana(null)} alCambiar={alCambiar} /> : null}
    </div>
  );
}
