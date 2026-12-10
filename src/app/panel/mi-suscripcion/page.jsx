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
import { CreditCard, ExternalLink, LayoutGrid, ReceiptText, RefreshCw } from "lucide-react";
import LoadingTable from "@/components/LoadingTable";
import FormaDePago from "@/components/cobranza/FormaDePago";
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

const TONO_FACTURA = { Pendiente: "aviso", Vencida: "error", "Pagada Stripe": "exito", "Pagada Externa": "exito", Cancelada: "neutro" };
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
    <SeccionFicha primera titulo="Lo que pagas este mes" data-desglose>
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

  if (isLoading) return <LoadingTable rows={6} />;

  if (error) {
    return (
      <div className="space-y-5 p-1">
        <Header onRefresh={mutate} />
        <AvisoFicha tono="error">Error al cargar tu estado de cuenta.</AvisoFicha>
      </div>
    );
  }

  const { suscripcion, resumen = {}, facturas = [], pagos = [], desglose = null } = data || {};

  if (!suscripcion) {
    return (
      <div className="space-y-5 p-1">
        <Header onRefresh={mutate} />
        <p className={SIN_DATOS}>No tienes ninguna contratación registrada.</p>
      </div>
    );
  }

  const facturasPendientes = facturas.filter(pendiente);
  const conPago = facturasPendientes.filter((f) => f.hosted_invoice_url);

  return (
    <div className="space-y-5 p-1 text-[13px] text-slate-700" data-vista="mi-suscripcion">
      <Header onRefresh={mutate} />

      <FranjaDatos data-cifras-suscripcion datos={[
        { etiqueta: "Estado financiero", valor: estadoCuentaBadge(resumen.estatus_financiero), dato: "estado" },
        { etiqueta: "Saldo pendiente", valor: formatMXN(resumen.saldo_pendiente), destacado: true, dato: "saldo" },
        { etiqueta: "Total pagado", valor: formatMXN(resumen.total_pagado), destacado: true, dato: "pagado" },
        { etiqueta: "Facturas pendientes", valor: resumen.facturas_pendientes || 0, destacado: true, dato: "pendientes" },
      ]} />

      {facturasPendientes.length > 0 && (
        <AvisoFicha>
          <b>Tienes facturas pendientes.</b> Puedes abrir cada factura en Stripe para pagarla en línea. Si ya pagaste por
          transferencia, espera a que el administrador aplique el pago.
          {conPago.length ? (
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

      {desglose?.lineas ? <Desglose d={desglose} /> : null}

      {/* (19/01/2027) Cobro domiciliado opcional: componente propio (src/components/cobranza/FormaDePago.jsx). */}
      <FormaDePago onCambio={mutate} />

      <SeccionFicha primera={!desglose?.lineas} titulo="Resumen de suscripción">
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

      <SeccionFicha titulo="Facturas" id="facturas">
        {facturas.length === 0 ? (
          <p className="m-0 text-slate-500">Aún no tienes facturas registradas.</p>
        ) : (
          <Tabla etiqueta="Facturas" acciones columnas={[{ titulo: "Periodo" }, { titulo: "Concepto" }, { titulo: "Estado" }, { titulo: "Vencimiento" }, { titulo: "Total", clase: "text-right" }]}>
            {facturas.map((factura) => (
              <tr key={factura.id} className={FILA} data-factura={factura.id}>
                <td className={CELDA_NOMBRE}>{formatDate(factura.periodo_inicio)} - {formatDate(factura.periodo_fin)}</td>
                <td className="max-w-xs truncate">{factura.concepto || "Factura Adamia"}</td>
                <td>{estadoFacturaBadge(factura.estado)}</td>
                <td>{formatDate(factura.fecha_vencimiento)}</td>
                <td className="text-right">{formatMXN(factura.total)}</td>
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

      {pagos.length > 0 && (
        <SeccionFicha titulo="Pagos registrados">
          <Tabla etiqueta="Pagos registrados" columnas={[{ titulo: "Fecha" }, { titulo: "Método" }, { titulo: "Referencia" }, { titulo: "Periodo" }, { titulo: "Monto", clase: "text-right" }]}>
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
        </SeccionFicha>
      )}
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
          <BotonTexto Icono={ReceiptText} href="#facturas">Ver facturas</BotonTexto>
          <BotonTexto Icono={LayoutGrid} href="/panel/modulos">Agregar módulos</BotonTexto>
          <BotonTexto Icono={RefreshCw} onClick={() => onRefresh?.()}>Actualizar</BotonTexto>
        </div>
      )}
    />
  );
}
