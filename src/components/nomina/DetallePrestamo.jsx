"use client";

// Detalle de un préstamo (Nómina R2): saldo, avance, historial de abonos y las acciones según su estado.
// D-9: RH o el dueño aprueba. (19/12/2026, decisión del dueño) Cancelar uno vigente con saldo: RH o el dueño, con motivo y
// una casilla obligatoria «Entiendo que el saldo de $X ya no se cobrará». El backend vuelve a validar todo.
// (27/11/2026) Plan «6 quincenas de $833.33 · la última de $833.35» y calendario «Primer descuento · Último» (del
// servidor); al aprobar se ajusta en cuántos pagos (o el abono, como opción).
// (01/12/2026, homologación: docs/estandar-fichas.md) La página es una ficha del estándar: EncabezadoFicha con las
// acciones del estado (Aprobar / Rechazar / Generar acuerdo / Registrar abono a la vista, Cancelar como destructiva),
// FranjaDatos (prestado, abono, saldo, pagos restantes, avance), AvisoFicha para lo pendiente y secciones planas: Plan de
// pagos, Datos e Historial (tabla con las clases de las listas). Texto de 13 px y botones de 36 px. Los campos del
// formulario de aprobar/abonar son los de PlanPrestamo (compartidos con Mi espacio) y no se tocan.
// (01/12/2026, homologación de formularios, parte 2; docs/estandar-editar.md) En la página, el formulario de aprobar,
// rechazar, cancelar o abonar va con los campos del estándar de editar (TOKENS_ESTANDAR, «en línea», etiqueta de 13 px
// arriba) en 3 columnas sin renglones a medias: Monto | ¿En cuántos pagos? (2) ; Importe | Nota (2) ; Motivo a lo ancho.
import { NombreEmpleado } from "@/components/empleado/FichaEmpleado";
import { useEffect, useState } from "react";
import useSWR from "swr";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { textoMovimiento, PRESTAMO, abonoPor, avancePrestamo, dinero, fechaCorta, palabraPeriodo, resumenPlan } from "@/lib/nomina/nomina.mjs";
import { FileSignature, HandCoins, X } from "lucide-react";
import { BOTON_NOMINA, Chip, mensajeError } from "./comun";
import { CAMPO, CAMPO_LINEA, ETIQUETA, ETIQUETA_ESTANDAR, CalendarioPagos, CamposPlan, ResumenSimulacion, cuerpoPlan, useSimulacionPrestamo } from "./PlanPrestamo";
import { TOKENS_ESTANDAR } from "@/components/formulario/estandar";
import { AvisoFicha, Campo, Campos, EncabezadoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA, TH } from "@/components/tabla/estandar/estilos";

const get = (url) => axios.get(url).then((r) => r.data);
const BOTON = BOTON_NOMINA;
const fechaHora = (v) => (v ? new Date(v).toLocaleDateString("es-MX", { timeZone: "America/Mexico_City", day: "2-digit", month: "short", year: "numeric" }) : "—");
const FIRMA = { pendiente: "Esperando su firma en Mi espacio", abierto: "Abrió el acuerdo, falta que firme", firmado: "Firmado", expirado: "El enlace venció", cancelado: "La firma se canceló" };

function Dato({ titulo, valor, clase = "" }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3">
      <p className="m-0 text-[15px] font-semibold uppercase tracking-wide text-[#4B5563]" data-chico>{titulo}</p>
      <p className={`m-0 text-[19px] font-bold tabular-nums text-[#111827] ${clase}`}>{valor}</p>
    </div>
  );
}

export default function DetallePrestamo({ id, onCerrar, onCambio = () => {}, pagina = false }) {
  const { data, error, mutate } = useSWR(id ? `/checador/nomina/prestamos/${id}` : null, get);
  const [accion, setAccion] = useState(null);
  const [f, setF] = useState({});
  const [aviso, setAviso] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const p = data?.prestamo;
  useEffect(() => { setAccion(null); setAviso(null); }, [id]);

  const abrir = (a) => {
    setAviso(null);
    setAccion(a);
    setF(a === "aprobar" ? { monto: String(Number(p.monto)), modo: "pagos", num_pagos: String(data.plan?.num_pagos ?? ""), abono: String(Number(p.abono)) } : {});
  };
  // Al aprobar se ve el plan nuevo mientras se ajusta (simular con la persona del préstamo).
  const planAprobar = accion === "aprobar" ? cuerpoPlan(f) : null;
  const simulacion = useSimulacionPrestamo("/checador/nomina/prestamos", planAprobar && p ? { id_empleado: p.id_empleado, ...planAprobar } : null);

  const enviar = async (ruta, cuerpo, exito) => {
    setOcupado(true);
    setAviso(null);
    try {
      const r = await axios.post(`/checador/nomina/prestamos/${p.id}/${ruta}`, { version: p.version, ...cuerpo });
      setAccion(null);
      setAviso(r.data?.aviso_acuerdo ? { tono: "ambar", texto: r.data.aviso_acuerdo } : { tono: "verde", texto: exito });
      await mutate();
      onCambio();
    } catch (e) {
      setAviso({ tono: "rojo", texto: mensajeError(e) });
    } finally {
      setOcupado(false);
    }
  };

  const plan = data?.plan ?? null;
  const av = p ? avancePrestamo(p, plan) : null;
  const periodo = plan?.periodo_pago ?? null;
  const est = p ? PRESTAMO[p.estado] ?? PRESTAMO.solicitado : null;
  const sinFirmaActiva = p?.estado === "por_firmar" && !["pendiente", "abierto", "firmado"].includes(p.firma_estatus);
  const puedeCancelar = p && (["solicitado", "por_firmar"].includes(p.estado) || (p.estado === "vigente" && data.puede_cancelar_vigente));

  const titulo = p ? <span className="flex flex-wrap items-center gap-2"><NombreEmpleado id={p.id_empleado}>{p.empleado}</NombreEmpleado> <Chip tono={est.tono}>{est.texto}</Chip></span> : "Préstamo";
  // En la página: encabezado de las vistas de detalle (letra 17/16 px, título 700, pastilla de estado).
  const TONO_DETALLE = { ambar: "aviso", azul: "info", verde: "exito", gris: "neutro", rojo: "error" };
  const iniciales = (p?.empleado ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase() || "P";
  const origen = p ? `${p.origen === "empleado" ? "lo pidió desde Mi espacio" : `registrado por ${p.solicitado_por_nombre ?? "RH"}`} el ${fechaHora(p.creado_en)}` : "";
  const descripcion = p ? `Préstamo P-${p.id} · ${origen}` : "Cargando…";
  const campo = pagina ? CAMPO_LINEA : CAMPO;
  const etiqueta = pagina ? ETIQUETA_ESTANDAR : ETIQUETA;
  const grilla = pagina ? "grid grid-cols-1 gap-x-5 gap-y-4 md:grid-cols-3" : "grid gap-4 sm:grid-cols-2";
  const ancho2 = pagina ? "md:col-span-2" : "";
  const formAccion = p ? (
  <form
    className={pagina ? `grid gap-4 ${TOKENS_ESTANDAR}` : "grid gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3"}
    onSubmit={(e) => {
      e.preventDefault();
      if (accion === "aprobar") {
        if (!planAprobar) { setAviso({ tono: "rojo", texto: f.modo === "abono" ? "Escribe el monto y el abono." : "Escribe el monto y en cuántos pagos (un número entero, 1 o más)." }); return; }
        enviar("aprobar", planAprobar, "Aprobado. Se envió el acuerdo para que lo firme en Mi espacio.");
      }
      if (accion === "rechazar") enviar("rechazar", { motivo: f.motivo }, "Solicitud rechazada.");
      if (accion === "cancelar") enviar("cancelar", { motivo: f.motivo }, "Préstamo cancelado.");
      if (accion === "abono") enviar("abono", { importe: Number(f.importe), nota: f.nota }, "Abono registrado.");
    }}
  >
    {accion === "aprobar" ? (
      <>
        <div className={grilla}>
          <label className={etiqueta}>Monto<input className={campo} type="number" min="0.01" step="0.01" required value={f.monto} onChange={(e) => setF({ ...f, monto: e.target.value })} /></label>
          <CamposPlan valor={f} onCambio={(v) => setF({ ...f, ...v })} periodo={periodo} idBase="aprobar-prestamo" estandar={pagina} className={ancho2} />
        </div>
        <ResumenSimulacion simulacion={simulacion} onUsarPagos={(n) => setF({ ...f, modo: "pagos", num_pagos: String(n) })} estandar={pagina} />
      </>
    ) : null}
    {accion === "abono" ? (
      <div className={grilla}>
        <label className={etiqueta}>Importe<input className={campo} type="number" min="0.01" max={p.saldo} step="0.01" required value={f.importe ?? ""} onChange={(e) => setF({ ...f, importe: e.target.value })} /></label>
        <label className={`${etiqueta} ${ancho2}`}>Nota (opcional)<input className={campo} maxLength={200} value={f.nota ?? ""} onChange={(e) => setF({ ...f, nota: e.target.value })} /></label>
      </div>
    ) : null}
    {["rechazar", "cancelar"].includes(accion) ? (
      <label className={etiqueta}>
        Motivo
        <input className={campo} required maxLength={300} value={f.motivo ?? ""} onChange={(e) => setF({ ...f, motivo: e.target.value })} />
      </label>
    ) : null}
    {accion === "cancelar" && p.estado === "vigente" ? (
      <label className={`flex items-start gap-2 text-[13px] font-semibold ${pagina ? "text-amber-800" : "text-[#9A3412]"}`} data-confirmar-cancelar>
        <input type="checkbox" required className="mt-0.5 h-4 w-4 shrink-0" checked={Boolean(f.confirmo)} onChange={(e) => setF({ ...f, confirmo: e.target.checked })} />
        <span>Entiendo que el saldo de {dinero(p.saldo)} ya no se cobrará. Queda registrado quién lo canceló y por qué.</span>
      </label>
    ) : null}
    <div className="flex flex-wrap gap-2">
      <Button className={BOTON} type="submit" disabled={ocupado} variant={["rechazar", "cancelar"].includes(accion) ? "destructive" : "default"}>
        {ocupado ? "Guardando…" : { aprobar: "Aprobar y enviar acuerdo", rechazar: "Rechazar", cancelar: "Cancelar préstamo", abono: "Registrar abono" }[accion]}
      </Button>
      <Button className={BOTON} type="button" variant="outline" onClick={() => setAccion(null)}>Volver</Button>
    </div>
  </form>
  ) : null;
  const historial = p ? (data.movimientos.length === 0 ? (
    <p className="text-[13px] text-slate-500">Aún no hay abonos.</p>
  ) : (
    <section className={TARJETA_TABLA} aria-label="Movimientos del préstamo">
      <div className={DESPLAZA_TABLA}>
        <table className="w-full min-w-[620px] border-collapse">
          <thead><tr className={FILA_ENCABEZADO}>{["Fecha", "Movimiento", "Importe", "Saldo", "Detalle"].map((h) => <th key={h} scope="col" className={TH}>{h}</th>)}</tr></thead>
          <tbody>
            {data.movimientos.map((m) => (
              <tr key={m.id} className={FILA}>
                <td>{fechaHora(m.creado_en)}</td>
                <td>{textoMovimiento(m)}</td>
                <td className={`font-semibold ${m.tipo === "reverso" ? "text-amber-700" : "text-emerald-700"}`}>{m.tipo === "reverso" ? "+" : "−"}{dinero(m.importe)}</td>
                <td>{dinero(m.saldo_despues)}</td>
                <td className="text-slate-500">{[m.periodo_inicio ? `Nómina ${fechaCorta(m.periodo_inicio)} – ${fechaCorta(m.periodo_fin)}` : m.nota, m.registrado_por_nombre].filter(Boolean).join(" · ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )) : null;
  const botonesAccion = p && !accion ? (
    <>
      {p.estado === "solicitado" ? <><BotonTexto accion="aprobar" variante="primario" onClick={() => abrir("aprobar")}>Aprobar</BotonTexto><BotonTexto accion="rechazar" onClick={() => abrir("rechazar")}>Rechazar</BotonTexto></> : null}
      {sinFirmaActiva ? <BotonTexto variante="primario" Icono={FileSignature} disabled={ocupado} onClick={() => enviar("aprobar", {}, "Acuerdo enviado para firma.")}>Generar acuerdo</BotonTexto> : null}
      {p.estado === "vigente" ? <BotonTexto variante="primario" Icono={HandCoins} onClick={() => abrir("abono")}>Registrar abono en efectivo</BotonTexto> : null}
      {puedeCancelar ? <BotonTexto variante="peligro" Icono={X} onClick={() => abrir("cancelar")}>Cancelar préstamo</BotonTexto> : null}
    </>
  ) : null;
  const TITULO_FORM = { aprobar: "Aprobar el préstamo", rechazar: "Rechazar la solicitud", cancelar: "Cancelar el préstamo", abono: "Registrar abono en efectivo" };
  const contenido = (
    <>
        {error ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-[17px] text-red-700 lg:text-[16px]">{mensajeError(error, "No se pudo cargar el préstamo.")}</p> : null}
        {p ? (
          <div className="grid gap-4 text-[17px] text-[#111827] lg:text-[16px]">
            <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-4">
              <Dato titulo="Prestado" valor={dinero(p.monto)} />
              <Dato titulo={abonoPor(periodo)} valor={dinero(p.abono)} />
              <Dato titulo="Saldo" valor={dinero(p.saldo)} clase={Number(p.saldo) > 0 ? "text-[#1E40C4]" : ""} />
              <Dato titulo="Pagos restantes" valor={av.pagosRestantes != null ? (periodo ? palabraPeriodo(periodo, av.pagosRestantes) : av.pagosRestantes) : "—"} />
            </div>
            {plan?.num_pagos ? (
              <div className="grid gap-1.5 rounded-xl bg-[#EEF2FF] px-4 py-3 text-[#1E3A8A]" data-plan-detalle>
                <p className="m-0">Acordado en <b>{resumenPlan(plan)}</b>{plan.num_pagos_calculado ? <span className="text-[#374151]"> (calculado con el abono)</span> : null}.</p>
                {p.estado === "vigente" && plan.pagos_restantes > 1 && plan.ultimo_restante != null && Math.round(plan.ultimo_restante * 100) !== Math.round(Number(p.abono) * 100)
                  ? <p className="m-0">El último descuento será de <b>{dinero(plan.ultimo_restante)}</b>{plan.ultimo_restante > Number(p.abono) ? " para cuadrar los centavos" : ", lo que falta del saldo"}.</p> : null}
                <CalendarioPagos calendario={data.calendario} pasado={p.estado === "liquidado"} />
              </div>
            ) : null}
            <div>
              <div className="flex justify-between text-[#374151]"><span>Pagado {dinero(av.pagado)}</span><span>{av.porcentaje} %</span></div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuenow={av.porcentaje} aria-valuemin={0} aria-valuemax={100} aria-label="Avance del pago">
                <div className="h-full rounded-full bg-[#2c56e8]" style={{ width: `${av.porcentaje}%` }} />
              </div>
            </div>
            {p.motivo ? <p><span className="text-gray-500">Motivo:</span> {p.motivo}</p> : null}
            {p.estado === "por_firmar" ? <p className="rounded-lg bg-blue-50 p-3 text-blue-950"><b>Acuerdo:</b> {FIRMA[p.firma_estatus] ?? "Sin enviar"}. No se descuenta nada hasta que firme.</p> : null}
            {p.motivo_cierre ? <p className="rounded-lg bg-gray-50 p-3"><b>{p.estado === "rechazado" ? "Rechazado" : "Cancelado"}</b> por {p.cerrado_por_nombre}: {p.motivo_cierre}</p> : null}
            {data.avisos?.length && ["solicitado", "por_firmar"].includes(p.estado) ? data.avisos.map((a) => <p key={a} className="rounded-lg bg-amber-50 p-3 text-amber-900">{a}</p>) : null}

            {aviso ? <p role="status" className={`rounded-lg p-3 ${aviso.tono === "rojo" ? "bg-red-50 text-red-700" : aviso.tono === "ambar" ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-800"}`}>{aviso.texto}</p> : null}

            {!accion ? (
              <div className="flex flex-wrap gap-2">
                {p.estado === "solicitado" ? <><Button className={BOTON} onClick={() => abrir("aprobar")}>Aprobar</Button><Button className={BOTON} variant="outline" onClick={() => abrir("rechazar")}>Rechazar</Button></> : null}
                {sinFirmaActiva ? <Button className={BOTON} disabled={ocupado} onClick={() => enviar("aprobar", {}, "Acuerdo enviado para firma.")}>Generar acuerdo</Button> : null}
                {p.estado === "vigente" ? <Button className={BOTON} onClick={() => abrir("abono")}>Registrar abono en efectivo</Button> : null}
                {puedeCancelar ? <Button className={`${BOTON} text-red-700`} variant="outline" onClick={() => abrir("cancelar")}>Cancelar préstamo</Button> : null}
              </div>
            ) : formAccion}

            <section aria-label="Historial de abonos">
              <h3 className="mb-1.5 text-[15px] font-bold text-slate-900">Historial</h3>
              {historial}
            </section>
          </div>
        ) : null}
    </>
  );

  // En el módulo Nómina el detalle es una página (clic en el renglón); la ventana queda para otros usos.
  if (pagina) {
    const tonoAviso = (t) => (t === "rojo" ? "error" : "aviso");
    return (
      <div className="space-y-5" data-estilo="adamia" data-ficha-prestamo>
        <EncabezadoFicha volver={{ href: "/panel/nomina/prestamos", texto: "Préstamos" }} iniciales={iniciales} migas={p ? `Préstamo P-${p.id}` : "Préstamo"}
          titulo={p?.empleado ?? "Préstamo"}
          subtitulo={p ? <>{descripcion} · <NombreEmpleado id={p.id_empleado}>Ver ficha</NombreEmpleado></> : "Cargando…"}
          estado={est ? { texto: est.texto, tono: TONO_DETALLE[est.tono] ?? "neutro", dato: p.estado } : null}
          acciones={botonesAccion} />
        {error ? <AvisoFicha tono="error">{mensajeError(error, "No se pudo cargar el préstamo.")}</AvisoFicha> : null}
        {p ? (
          <>
            <FranjaDatos datos={[
              { etiqueta: "Prestado", valor: dinero(p.monto), destacado: true },
              { etiqueta: abonoPor(periodo), valor: dinero(p.abono), destacado: true },
              // (19/12/2026) Lo que no se ha entregado (por aprobar) o se rechazó no es deuda: sin saldo.
              { etiqueta: "Saldo", valor: ["solicitado", "rechazado"].includes(p.estado) ? null : dinero(p.saldo), destacado: true, dato: "saldo" },
              { etiqueta: "Pagos restantes", valor: av.pagosRestantes != null ? (periodo ? palabraPeriodo(periodo, av.pagosRestantes) : av.pagosRestantes) : null },
              { etiqueta: "Pagado", valor: `${dinero(av.pagado)} · ${av.porcentaje} %` },
            ]} />
            {aviso ? (aviso.tono === "verde"
              ? <p role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-[13px] text-green-800">{aviso.texto}</p>
              : <AvisoFicha tono={tonoAviso(aviso.tono)}>{aviso.texto}</AvisoFicha>) : null}
            {p.estado === "por_firmar" ? <AvisoFicha><b>Acuerdo:</b> {FIRMA[p.firma_estatus] ?? "Sin enviar"}. No se descuenta nada hasta que firme.</AvisoFicha> : null}
            {p.motivo_cierre ? <AvisoFicha tono="error"><b>{p.estado === "rechazado" ? "Rechazado" : "Cancelado"}</b> por {p.cerrado_por_nombre}: {p.motivo_cierre}</AvisoFicha> : null}
            {data.avisos?.length && ["solicitado", "por_firmar"].includes(p.estado) ? data.avisos.map((x) => <AvisoFicha key={x}>{x}</AvisoFicha>) : null}

            {accion ? (
              <SeccionFicha primera titulo={TITULO_FORM[accion]} data-form-prestamo={accion}>
                {formAccion}
              </SeccionFicha>
            ) : null}

            <SeccionFicha primera={!accion} titulo="Plan de pagos" data-plan-detalle>
              <div className="grid gap-3 text-[13px] text-slate-700">
                {plan?.num_pagos ? (
                  <>
                    <p className="m-0">Acordado en <b className="text-slate-900">{resumenPlan(plan)}</b>{plan.num_pagos_calculado ? <span className="text-slate-500"> (calculado con el abono)</span> : null}.</p>
                    {p.estado === "vigente" && plan.pagos_restantes > 1 && plan.ultimo_restante != null && Math.round(plan.ultimo_restante * 100) !== Math.round(Number(p.abono) * 100)
                      ? <p className="m-0">El último descuento será de <b className="text-slate-900">{dinero(plan.ultimo_restante)}</b>{plan.ultimo_restante > Number(p.abono) ? " para cuadrar los centavos" : ", lo que falta del saldo"}.</p> : null}
                    {/* CalendarioPagos es de PlanPrestamo (compartido con Mi espacio, 16–17 px): aquí se lleva a 13 px. */}
                    <div className="[&_[data-calendario]]:!text-[13px] [&_[data-calendario]]:!text-slate-700">
                      <CalendarioPagos calendario={data.calendario} pasado={p.estado === "liquidado"} />
                    </div>
                  </>
                ) : <p className="m-0 text-slate-500">Sin plan acordado todavía.</p>}
                {/* (19/12/2026) «Pagado $X · N %» ya está en la franja de arriba: aquí solo la barra, sin repetir la cifra. */}
                <div className="max-w-xl">
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={av.porcentaje} aria-valuemin={0} aria-valuemax={100} aria-label="Avance del pago">
                    <div className="h-full rounded-full bg-[#2563eb]" style={{ width: `${av.porcentaje}%` }} />
                  </div>
                </div>
              </div>
            </SeccionFicha>

            <SeccionFicha titulo="Datos">
              <Campos>
                <Campo etiqueta="Folio" valor={`P-${p.id}`} />
                <Campo etiqueta="Motivo" valor={p.motivo || null} />
                <Campo etiqueta="Origen" valor={origen.charAt(0).toUpperCase() + origen.slice(1)} />
              </Campos>
            </SeccionFicha>

            <SeccionFicha titulo="Historial" aria-label="Historial de abonos">
              {historial}
            </SeccionFicha>
          </>
        ) : null}
      </div>
    );
  }
  return (
    <Dialog open={Boolean(id)} onOpenChange={(v) => !v && onCerrar()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descripcion}</DialogDescription>
        </DialogHeader>
        {contenido}
      </DialogContent>
    </Dialog>
  );
}
