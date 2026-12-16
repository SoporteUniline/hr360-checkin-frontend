"use client";

// Mi suscripción: estado de cuenta, facturas y pagos de ADAMIA (GET /stripe/mi-suscripcion). Pagar abre la factura en
// Stripe (hosted_invoice_url); el PDF, el de Stripe (invoice_pdf).
// (01/12/2026, homologación: docs/homologacion.md) Antes: 4 StatCard grandes y tarjetas (Card) con cajas por dato. Ahora:
// EncabezadoPagina → fila compacta de cifras (FranjaDatos) → aviso de facturas pendientes (AvisoFicha, con «Pagar» de
// cada una) → secciones planas a todo el ancho (13 px) → facturas y pagos en tablas del estándar; «Pagar/Ver» y «PDF» en
// la columna fija de acciones (AccionesFila). Misma llamada, mismos enlaces de Stripe.
// (03/12/2026, maqueta aprobada «Precios ADAMIA», pantalla 5) «Lo que pagas este mes y por qué»: desglose del mes
// (activos × precio, archivados × precio, módulos con costo, cupón −, total), próximo cobro, precio especial con su
// vigencia y cupón con los meses que le quedan. Viene en la misma respuesta (desglose); sin él, la página es la de antes.
import useSWR from "swr";
import { fetcherWithToken } from "@/lib/fetcher";
import { useState } from "react";
import { Building2, CalendarCheck, CreditCard, ExternalLink, LayoutGrid, RefreshCw } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// (18/01/2027) Cobranza: saldo a la fecha, «Ya transferí», comprobantes enviados e invitación al pago automático.
import FormaDePago from "@/components/cobranza/FormaDePago";
import YaTransferi from "@/components/cobranza/YaTransferi";
import { lector } from "@/lib/cobranza/api";
import { ESTADO_COMPROBANTE, fechaLarga, hoyCDMX } from "@/lib/cobranza/reglas.mjs";
import LoadingTable from "@/components/LoadingTable";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import { AvisoFicha, Campo, Campos, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";

function formatMXN(value) {
  if (value == null || value === "") return "—";
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

const TONO_FACTURA = { Pendiente: "aviso", Vencida: "error", "Pagada Stripe": "exito", "Pagada Externa": "exito", Cancelada: "neutro", Compensada: "info", Reembolsada: "neutro" };
const TONO_CUENTA = { "Al corriente": "exito", "Con adeudo": "aviso", "En segundo adeudo": "aviso", Suspendido: "error" };
const estadoFacturaBadge = (estado) => <span className={etiqueta(TONO_FACTURA[estado] ?? "neutro")}>{estado || "Sin estado"}</span>;
const estadoCuentaBadge = (estado) => <span className={etiqueta(TONO_CUENTA[estado] ?? "neutro")}>{estado || "Sin estado"}</span>;
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaCorta = (iso) => (iso ? String(iso).slice(0, 10).split("-").reverse().join("/") : "—");
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// Desglose del mes (GET /stripe/mi-suscripcion → desglose; hr360-checkin-backend/docs/precios-adamia.md).
function Desglose({ d }) {
  const mes = MESES[Number(String(d.periodo_inicio).slice(5, 7)) - 1] ?? "";
  const precio = d.especial
    ? `Especial${d.especial.vigencia_fin ? ` hasta ${fechaCorta(d.especial.vigencia_fin)}` : ""}`
    : "Lista general";
  const cupon = d.cupon
    ? `${d.cupon.codigo || "Cupón"}${d.cupon.meses_restantes != null ? ` · ${d.cupon.meses_restantes === 0 ? "último mes" : `quedan ${plural(d.cupon.meses_restantes, "mes", "meses")}`}` : d.cupon.duracion === "siempre" ? " · para siempre" : ""}`
    : "Sin cupón";
  return (
    <SeccionFicha titulo="Lo que pagas este mes" data-desglose>
      <FranjaDatos data-cifras-desglose datos={[
        { etiqueta: `Total de ${mes}`, valor: formatMXN(d.total), destacado: true, dato: "total-mes" },
        { etiqueta: "Próximo cobro", valor: fechaCorta(d.proximo_cobro), dato: "proximo-cobro" },
        { etiqueta: "Precio", valor: precio, dato: "precio" },
        { etiqueta: "Cupón", valor: cupon, dato: "cupon" },
      ]} />
      <div className="mt-3">
        <Tabla etiqueta="Desglose del mes" minimo={560} columnas={[{ titulo: "Concepto" }, { titulo: "Cantidad", clase: "text-right" }, { titulo: "Precio", clase: "text-right" }, { titulo: "Importe", clase: "text-right" }]}>
          {d.lineas.map((l) => (
            <tr key={l.clave} className={FILA} data-linea={l.clave}>
              <td className={`${CELDA_NOMBRE} ${l.importe < 0 ? "!text-green-700" : ""}`}>{l.concepto}</td>
              <td className="text-right tabular-nums">{l.cantidad ?? ""}</td>
              <td className="text-right tabular-nums">{l.precio != null ? formatMXN(l.precio) : ""}</td>
              <td className={`text-right tabular-nums ${l.importe < 0 ? "font-semibold text-green-700" : ""}`}>{l.importe < 0 ? `−${formatMXN(-l.importe)}` : formatMXN(l.importe)}</td>
            </tr>
          ))}
          <tr className={`${FILA} border-t-2 border-slate-900`} data-linea="total">
            <td className={`${CELDA_NOMBRE} !font-bold text-slate-900`}>Total del mes</td>
            <td /><td />
            <td className="text-right font-bold tabular-nums text-slate-900">{formatMXN(d.total)}</td>
          </tr>
        </Tabla>
      </div>
      <p className="mt-2 text-[13px] text-slate-700">
        Un empleado archivado es quien está Inactivo o de Baja: guarda su expediente e historial, a menor precio. Precios en
        MXN, más IVA si aplica. Si das de alta a alguien a mitad de mes, se cobra la parte proporcional.
      </p>
    </SeccionFicha>
  );
}

const pendiente = (factura) => ["Pendiente", "Vencida"].includes(factura.estado);
const externo = { target: "_blank", rel: "noreferrer" };

// Pestañas con subrayado azul (igual que /panel/cuenta y PestanasFicha): 14 px, 2 px, sin fondo.
const clasePestana =
  "-mb-px h-auto flex-none rounded-none border-0 border-b-2 border-transparent bg-transparent px-3 pb-2.5 pt-1 text-[14px] font-normal text-slate-500 shadow-none hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-[#2563eb]/30 data-[state=active]:border-[#2563eb] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#2563eb] data-[state=active]:shadow-none";

// Tabla del estándar (primera columna fija, acciones a la derecha).
function Tabla({ etiqueta: nombre, columnas, acciones = false, minimo = 720, children }) {
  return (
    <div className={TARJETA_TABLA} aria-label={nombre} role="region">
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" style={{ minWidth: minimo }}>
          <thead>
            <tr className={FILA_ENCABEZADO}>
              {columnas.map((c, i) => <th key={c.titulo} scope="col" className={`${i === 0 ? TH_NOMBRE : TH} ${c.clase ?? ""}`}>{c.titulo}</th>)}
              {acciones ? <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th> : null}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}

export default function MiSuscripcionPage() {
  const { data, isLoading, error, mutate } = useSWR(
    "/stripe/mi-suscripcion",
    fetcherWithToken,
  );
  // (18/01/2027, cobranza) Comprobantes enviados y fecha estimada de suspensión. Servidor sin cobranza: no se muestran.
  const { data: cobro, mutate: mutarCobro } = useSWR("/cobranza/cliente/detalle", lector, { shouldRetryOnError: false, revalidateOnFocus: false });
  const [transferi, setTransferi] = useState(false);
  const [pestana, setPestana] = useState("cuenta");
  const actualizar = () => { mutate(); mutarCobro(); };

  if (isLoading) return <LoadingTable rows={6} />;

  if (error) {
    return (
      <div className="space-y-5 p-1">
        <Header onRefresh={actualizar} />
        <AvisoFicha tono="error">Error al cargar tu estado de cuenta.</AvisoFicha>
      </div>
    );
  }

  const { suscripcion, resumen = {}, facturas = [], pagos = [], desglose = null } = data || {};

  if (!suscripcion) {
    return (
      <div className="space-y-5 p-1">
        <Header onRefresh={actualizar} />
        <p className={SIN_DATOS}>No tienes ninguna contratación registrada.</p>
      </div>
    );
  }

  const facturasPendientes = facturas.filter(pendiente);
  // La más antigua primero (las facturas llegan de la más nueva a la más vieja).
  const conPago = facturasPendientes.filter((f) => f.hosted_invoice_url)
    .sort((a, b) => String(a.periodo_inicio ?? "").localeCompare(String(b.periodo_inicio ?? "")) || a.id - b.id);
  const hoy = hoyCDMX();
  const vencida = (f) => f.estado === "Vencida" || (pendiente(f) && f.fecha_vencimiento && String(f.fecha_vencimiento).slice(0, 10) < hoy);
  const saldoVencido = facturasPendientes.filter(vencida).reduce((t, f) => t + Number(f.total || 0), 0);
  const saldoPorVencer = Number(resumen.saldo_pendiente || 0) - saldoVencido;
  const proximo = facturasPendientes.filter((f) => !vencida(f)).map((f) => String(f.fecha_vencimiento || "").slice(0, 10)).filter(Boolean).sort()[0];
  const comprobantes = cobro?.comprobantes ?? [];
  const enRevision = comprobantes.some((c) => c.estado === "en_revision" || c.estado === "validado_ia");

  // (12/12/2026) Tres pestañas: Estado de cuenta, Facturas, Forma de pago. La alerta de pago vive arriba (global); aquí
  // «Saldo a la fecha» con Pagar/Ya transferí queda siempre en la primera pestaña, visible al entrar.
  const totalPendientes = facturasPendientes.length;

  return (
    <div className="space-y-5 p-1 text-[13px] text-slate-700" data-vista="mi-suscripcion">
      <Header onRefresh={actualizar} />

      <Tabs value={pestana} onValueChange={setPestana} className="w-full gap-5">
        <div className="-mt-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none]">
          <TabsList aria-label="Secciones de mi suscripción" className="h-auto w-max min-w-full justify-start gap-1 rounded-none bg-transparent p-0">
            <TabsTrigger value="cuenta" className={clasePestana}>Estado de cuenta</TabsTrigger>
            <TabsTrigger value="facturas" className={clasePestana}>
              Facturas
              {totalPendientes > 0 ? <span className="ml-2 inline-flex min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1.5 text-[11px] font-bold text-white" data-pendientes>{totalPendientes}</span> : null}
            </TabsTrigger>
            <TabsTrigger value="pago" className={clasePestana}>Forma de pago</TabsTrigger>
          </TabsList>
        </div>

        {/* ── Estado de cuenta ── */}
        <TabsContent value="cuenta" forceMount className="mt-0 space-y-5 data-[state=inactive]:hidden">
      {/* (18/01/2027, cobranza) Saldo a la fecha: grande, con lo vencido y lo por vencer. */}
      <SeccionFicha primera titulo="Saldo a la fecha" id="saldo">
        <div className="flex flex-wrap items-end justify-between gap-4" data-saldo-fecha>
          <div>
            <p className={`m-0 text-[34px] font-bold leading-none tabular-nums ${saldoVencido > 0 ? "text-red-700" : "text-slate-900"}`} data-saldo-total>{formatMXN(resumen.saldo_pendiente)}</p>
            <p className="mb-0 mt-2 text-[13px] text-slate-700">
              <span data-saldo-vencido className={saldoVencido > 0 ? "font-semibold text-red-700" : ""}>Vencido {formatMXN(saldoVencido)}</span>
              {" · "}
              <span data-saldo-por-vencer>Por vencer {formatMXN(saldoPorVencer)}{proximo ? ` (vence el ${fechaLarga(proximo, { dia: true, anio: false })})` : ""}</span>
            </p>
            {cobro?.suspension_estimada && saldoVencido > 0 ? (
              <p className="m-0 text-[13px] text-red-700" data-saldo-suspension>
                {cobro.meses_con_saldo >= 2 ? "Si no se paga, la cuenta se suspende el " : "Si se junta con la siguiente mensualidad sin pagar, la cuenta se suspende el "}
                {fechaLarga(cobro.suspension_estimada, { anio: false })}.
              </p>
            ) : null}
            {enRevision ? <p className="m-0 text-[13px] text-sky-800" data-comprobante-revision>Recibimos tu comprobante, lo estamos confirmando.</p> : null}
          </div>
          {facturasPendientes.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {cobro ? <BotonTexto variante="secundario" Icono={Building2} onClick={() => setTransferi(true)} data-ya-transferi>Ya transferí</BotonTexto> : null}
              {conPago.length === 1 ? (
                <BotonTexto variante="primario" Icono={CreditCard} href={conPago[0].hosted_invoice_url} {...externo}>Pagar {formatMXN(conPago[0].total)}</BotonTexto>
              ) : conPago.length > 1 ? (
                <BotonTexto variante="primario" Icono={CreditCard} href={conPago[0].hosted_invoice_url} {...externo}>Pagar la más antigua · {formatMXN(conPago[0].total)}</BotonTexto>
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="mt-4">
          <FranjaDatos data-cifras-suscripcion datos={[
            { etiqueta: "Estado financiero", valor: estadoCuentaBadge(resumen.estatus_financiero), dato: "estado" },
            { etiqueta: "Saldo pendiente", valor: formatMXN(resumen.saldo_pendiente), destacado: true, dato: "saldo" },
            { etiqueta: "Total pagado", valor: formatMXN(resumen.total_pagado), destacado: true, dato: "pagado" },
            { etiqueta: "Facturas pendientes", valor: resumen.facturas_pendientes || 0, destacado: true, dato: "pendientes" },
          ]} />
        </div>
      </SeccionFicha>

      {facturasPendientes.length > 0 && (
        <AvisoFicha>
          <b>Tienes facturas pendientes.</b> Puedes abrir cada factura en Stripe para pagarla en línea. Si ya pagaste por
          transferencia, sube tu comprobante con «Ya transferí» y lo confirmamos.
          {conPago.length > 1 ? (
            <span className="mt-2 flex flex-wrap gap-2">
              {conPago.map((factura) => (
                <BotonTexto key={factura.id} variante="primario" Icono={ExternalLink} href={factura.hosted_invoice_url} {...externo}>
                  Pagar {formatMXN(factura.total)}
                </BotonTexto>
              ))}
            </span>
          ) : null}
        </AvisoFicha>
      )}

      {/* (18/01/2027) Invitación al cobro domiciliado: cambia a la pestaña «Forma de pago». */}
      <button type="button" onClick={() => setPestana("pago")} data-invitacion-domiciliado
        className="flex w-full flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-left text-[13px] text-slate-900 hover:border-blue-300">
        <CalendarCheck className="h-5 w-5 shrink-0 text-[#2563eb]" aria-hidden="true" />
        <span className="min-w-[200px] flex-1">
          <b className="block text-[14px]">Activa el pago automático y olvídate de pagar cada mes</b>
          Se cobra solo el día 1 a tu tarjeta y te llega el recibo por correo. Lo puedes quitar cuando quieras.
        </span>
        <span className="font-semibold text-[#2563eb]">Ver forma de pago →</span>
      </button>

      {desglose?.lineas ? <Desglose d={desglose} /> : null}

      <SeccionFicha titulo="Resumen de suscripción">
        <Campos columnas={4}>
          <Campo etiqueta="Empresa" valor={suscripcion.nombre_empresa} vacio="—" />
          <Campo etiqueta="Contrato" valor={suscripcion.contrato_id} vacio="—" />
          <Campo etiqueta="Estado empresa" valor={suscripcion.estado_empresa} vacio="—" />
          <Campo etiqueta="Estado contrato" valor={suscripcion.estado_contrato} vacio="—" />
          <Campo etiqueta="Mensualidad actual" valor={formatMXN(suscripcion.mensualidad_actual)} />
          <Campo etiqueta="Vencimiento" valor={formatDate(suscripcion.fecha_vencimiento)} />
          <Campo etiqueta="Empleados Activos" valor={suscripcion.empleados_activos} vacio="—" />
          <Campo etiqueta="Empleados archivados (Inactivo y Baja)" valor={suscripcion.empleados_archivados} vacio="—" />
          <Campo etiqueta="Tarifa mensual por Activo" valor={formatMXN(suscripcion.precio_empleado_activo)} />
          <Campo etiqueta="Tarifa mensual por archivado" valor={formatMXN(suscripcion.precio_empleado_archivado)} />
          <Campo etiqueta="Origen" valor={suscripcion.origen || "—"} />
        </Campos>
      </SeccionFicha>
        </TabsContent>

        {/* ── Facturas ── */}
        <TabsContent value="facturas" forceMount className="mt-0 space-y-5 data-[state=inactive]:hidden">
      <SeccionFicha primera titulo="Facturas" id="facturas">
        {facturas.length === 0 ? (
          <p className="m-0 text-slate-500">Aún no tienes facturas registradas.</p>
        ) : (
          <Tabla etiqueta="Facturas" acciones columnas={[{ titulo: "Periodo" }, { titulo: "Concepto" }, { titulo: "Monto", clase: "text-right" }, { titulo: "Estado" }, { titulo: "Vencimiento" }]}>
            {facturas.map((factura) => (
              <tr key={factura.id} className={FILA} data-factura={factura.id}>
                <td className={CELDA_NOMBRE}>{formatDate(factura.periodo_inicio)} - {formatDate(factura.periodo_fin)}</td>
                <td className="max-w-xs truncate">{factura.concepto || "Factura Adamia"}</td>
                <td className="text-right">{formatMXN(factura.total)}</td>
                <td>{estadoFacturaBadge(vencida(factura) ? "Vencida" : factura.estado)}</td>
                <td>{formatDate(factura.fecha_vencimiento)}</td>
                <td className={CELDA_ACCIONES}>
                  <AccionesFila acciones={[
                    factura.hosted_invoice_url
                      ? { accion: "ver", etiqueta: pendiente(factura) ? "Pagar" : "Ver", Icono: pendiente(factura) ? CreditCard : undefined, href: factura.hosted_invoice_url, ...externo }
                      : null,
                    factura.invoice_pdf ? { accion: "descargar", etiqueta: "PDF", href: factura.invoice_pdf, ...externo } : null,
                  ]} />
                </td>
              </tr>
            ))}
          </Tabla>
        )}
      </SeccionFicha>

      <SeccionFicha titulo="Pagos recibidos">
        {pagos.length === 0 ? (
          <p className="m-0 text-slate-500">Aún no hay pagos registrados.</p>
        ) : (
          <Tabla etiqueta="Pagos recibidos" columnas={[{ titulo: "Fecha" }, { titulo: "Método" }, { titulo: "Referencia" }, { titulo: "Periodo" }, { titulo: "Monto", clase: "text-right" }]}>
            {pagos.map((pago) => (
              <tr key={pago.id} className={FILA}>
                <td className={CELDA_NOMBRE}>{formatDate(pago.fecha_pago)}</td>
                <td>{pago.metodo_pago || <span className={SECUNDARIO}>—</span>}</td>
                <td>{pago.referencia || <span className={SECUNDARIO}>—</span>}</td>
                <td>{pago.periodo_cubierto || <span className={SECUNDARIO}>—</span>}</td>
                <td className="text-right">{formatMXN(pago.monto)}</td>
              </tr>
            ))}
          </Tabla>
        )}
      </SeccionFicha>

      {cobro ? (
        <SeccionFicha titulo="Comprobantes enviados" id="comprobantes">
          {comprobantes.length === 0 ? (
            <p className="m-0 text-slate-500">Cuando pagues por transferencia, sube tu comprobante con «Ya transferí» y aparecerá aquí.</p>
          ) : (
            <Tabla etiqueta="Comprobantes enviados" minimo={560} columnas={[{ titulo: "Enviado" }, { titulo: "Monto", clase: "text-right" }, { titulo: "Referencia" }, { titulo: "Estado" }]}>
              {comprobantes.map((c) => (
                <tr key={c.id} className={FILA} data-comprobante={c.estado}>
                  <td className={CELDA_NOMBRE}>{formatDate(c.creado_en)}</td>
                  <td className="text-right">{c.monto != null ? formatMXN(c.monto) : <span className={SECUNDARIO}>—</span>}</td>
                  <td>{c.referencia || <span className={SECUNDARIO}>—</span>}</td>
                  <td>
                    <span className={etiqueta(ESTADO_COMPROBANTE[c.estado]?.tono)}>{ESTADO_COMPROBANTE[c.estado]?.texto ?? c.estado}</span>
                    {c.motivo_rechazo ? <span className="ml-2 text-slate-500">{c.motivo_rechazo}</span> : null}
                  </td>
                </tr>
              ))}
            </Tabla>
          )}
        </SeccionFicha>
      ) : null}
        </TabsContent>

        {/* ── Forma de pago ── */}
        <TabsContent value="pago" forceMount className="mt-0 data-[state=inactive]:hidden">
          {/* (19/01/2027) Cobro domiciliado opcional: componente propio (src/components/cobranza/FormaDePago.jsx). */}
          <div id="forma-de-pago" className="scroll-mt-20" data-forma-de-pago>
            <FormaDePago onCambio={mutate} />
          </div>
        </TabsContent>
      </Tabs>

      {transferi ? (
        <YaTransferi abierta={transferi} alCambiar={setTransferi} saldo={resumen.saldo_pendiente}
          facturas={facturasPendientes.map((f) => ({ id: f.id, periodo: `${formatDate(f.periodo_inicio)} - ${formatDate(f.periodo_fin)}`, total: f.total }))}
          alListo={() => mutarCobro()} />
      ) : null}
    </div>
  );
}

function Header({ onRefresh }) {
  return (
    <EncabezadoPagina
      titulo="Mi suscripción"
      subtitulo="Lo que pagas este mes y por qué. Tu estado de cuenta, facturas y pagos de Adamia."
      acciones={(
        <div className="flex flex-wrap gap-2">
          <BotonTexto Icono={LayoutGrid} href="/panel/modulos">Agregar módulos</BotonTexto>
          <BotonTexto Icono={RefreshCw} onClick={() => onRefresh?.()}>Actualizar</BotonTexto>
        </div>
      )}
    />
  );
}
