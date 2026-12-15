"use client";

// Créditos de Adamia AI (25/11/2026) · pantalla del dueño y RH: saldo en pesos, recargar (paquetes + IVA con Stripe),
// consumo del mes por función e historial de movimientos. Nunca muestra costo ni margen (el servidor tampoco los manda).
// El saldo se acredita solo cuando Stripe confirma el pago (webhook); al volver del pago la pantalla espera esa confirmación.
// En la app nativa no se ofrece recargar (las compras se hacen desde el navegador, como «Mi suscripción»).
// (25/12/2026) Con el cobro apagado (cobro_activo del servidor) el aviso dice «Gratis por ahora…» (lib/ia/creditos.avisoSaldo).
// (01/12/2026, homologación: docs/homologacion.md) Sin el recuadro grande del saldo (4xl con degradado) ni tarjetas: a todo
// el ancho, el saldo y la última recarga en una fila compacta de cifras (FranjaDatos), avisos de 13 px, y paquetes,
// consumo y movimientos en tablas del estándar dentro de secciones planas (SeccionFicha). «Recargar» sigue igual (Stripe).
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Info, Loader2, TriangleAlert } from "lucide-react";
import { FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE,
} from "@/components/tabla/estandar/estilos";
import axios from "@/lib/axios";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import { SelectorEmpresa, useEmpresaNomina } from "@/components/nomina/comun";
import { isNativeClient } from "@/lib/native-app";
import {
  avisoSaldo, debeEsperarConfirmacion, etiquetaTipo, mensajeRegreso, montoMovimiento, mxn, nombreMes,
} from "@/lib/ia/creditos.mjs";

const get = (url) => axios.get(url).then((r) => r.data);
const errorDe = (e, d) => e?.response?.data?.error || d;
const fecha = (f) => {
  if (!f) return "";
  const d = new Date(String(f).replace(" ", "T") + (String(f).includes("Z") ? "" : "Z"));
  return Number.isNaN(d.getTime()) ? String(f) : d.toLocaleString("es-MX", { timeZone: "America/Mexico_City", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};
const NOTA = "m-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] text-slate-700";
// Tabla del estándar (primera columna fija; acciones a la derecha si las hay).
function Tabla({ etiqueta: nombre, columnas, acciones = false, minimo = 520, pie = null, children, ...resto }) {
  return (
    <div className={TARJETA_TABLA}>
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" style={{ minWidth: minimo }} aria-label={nombre} {...resto}>
          <thead>
            <tr className={FILA_ENCABEZADO}>
              {columnas.map((c, i) => <th key={c.titulo} scope="col" className={`${i === 0 ? TH_NOMBRE : TH} ${c.clase ?? ""}`}>{c.titulo}</th>)}
              {acciones ? <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th> : null}
            </tr>
          </thead>
          <tbody>{children}</tbody>
          {pie ? <tfoot>{pie}</tfoot> : null}
        </table>
      </div>
    </div>
  );
}
const TONOS = {
  exito: { caja: "border-emerald-200 bg-emerald-50 text-emerald-800", Icono: CheckCircle2 },
  info: { caja: "border-blue-200 bg-blue-50 text-blue-800", Icono: Info },
  alerta: { caja: "border-amber-200 bg-amber-50 text-amber-800", Icono: TriangleAlert },
  bajo: { caja: "border-amber-200 bg-amber-50 text-amber-800", Icono: TriangleAlert },
  sin: { caja: "border-red-200 bg-red-50 text-red-800", Icono: TriangleAlert },
};

function Aviso({ tono, children }) {
  const t = TONOS[tono] ?? TONOS.info;
  return (
    <div role={tono === "sin" || tono === "alerta" ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-xl border px-4 py-2.5 text-[13px] ${t.caja}`}>
      <t.Icono className="mt-0.5 size-4 shrink-0" />
      <p className="m-0 min-w-0">{children}</p>
    </div>
  );
}

function Paquetes({ paquetes, idEmpresa, nativa }) {
  const [abriendo, setAbriendo] = useState(null);
  const [error, setError] = useState("");
  const recargar = async (p) => {
    setError(""); setAbriendo(p.id);
    try {
      const { data } = await axios.post("/checador/ia/creditos/recargar", { empresa: idEmpresa, id_paquete: p.id });
      window.location.assign(data.url);
    } catch (e) {
      setError(errorDe(e, "No se pudo abrir el pago. Intenta de nuevo."));
      setAbriendo(null);
    }
  };
  return (
    <SeccionFicha id="seccion-recargar" aria-labelledby="titulo-recargar" titulo={<span id="titulo-recargar">Recargar</span>}
      subtitulo="Se acredita el monto del paquete; el IVA se cobra aparte. Pagas en Stripe (tarjeta u otros medios que ofrezca, como OXXO o transferencia).">
      {nativa ? (
        <p className={NOTA}>Las recargas se hacen desde el navegador en adamia.com.mx, con la misma cuenta.</p>
      ) : paquetes.length === 0 ? (
        <p className="m-0 text-[13px] text-slate-500">No hay paquetes disponibles por ahora.</p>
      ) : (
        <Tabla etiqueta="Paquetes de recarga" acciones columnas={[{ titulo: "Se acredita" }, { titulo: "Con IVA" }]}>
          {paquetes.map((p) => (
            <tr key={p.id} className={FILA}>
              <td className={`${CELDA_NOMBRE} tabular-nums`}>{mxn(p.monto_mxn)}</td>
              <td className="tabular-nums">+ IVA {mxn(p.iva_mxn)} · total {mxn(p.total_mxn)}</td>
              <td className={CELDA_ACCIONES}>
                <BotonTexto variante="primario" onClick={() => recargar(p)} disabled={abriendo != null} data-paquete={p.monto_mxn}
                  Icono={abriendo === p.id ? Loader2 : false} className={abriendo === p.id ? "[&_svg]:animate-spin" : ""}>
                  Recargar {mxn(p.monto_mxn)}
                </BotonTexto>
              </td>
            </tr>
          ))}
        </Tabla>
      )}
      {error ? <p role="alert" className="m-0 mt-2 text-[13px] text-red-700">{error}</p> : null}
    </SeccionFicha>
  );
}

function Consumo({ data }) {
  const total = data.consumo_mes.reduce((s, f) => s + f.mxn, 0);
  return (
    <SeccionFicha id="seccion-consumo" aria-labelledby="titulo-consumo" titulo={<span id="titulo-consumo">Consumo de {nombreMes(data.mes)}</span>}
      subtitulo={data.cobro_activo ? "Lo que se descontó de tu saldo por cada función." : "Lo que habría costado cada función (aún no se descuenta)."}>
      {data.consumo_mes.length === 0 ? <p className="m-0 text-[13px] text-slate-500">Aún no hay consultas este mes.</p> : (
        <Tabla etiqueta="Consumo del mes por función" minimo={420} columnas={[{ titulo: "Función" }, { titulo: "Consultas" }, { titulo: "Monto", clase: "text-right" }]}
          pie={<tr className={`${FILA} font-bold text-slate-900`}><td className={CELDA_NOMBRE}>Total</td><td /><td className="text-right tabular-nums">{mxn(total)}</td></tr>}>
          {data.consumo_mes.map((f) => (
            <tr key={f.funcion} className={FILA}>
              <td className={CELDA_NOMBRE}><span className="block max-w-[220px] truncate" title={f.nombre}>{f.nombre}</span></td>
              <td>{f.usos} {f.usos === 1 ? "consulta" : "consultas"}</td>
              <td className="text-right font-semibold tabular-nums text-slate-900">{mxn(f.mxn)}</td>
            </tr>
          ))}
        </Tabla>
      )}
    </SeccionFicha>
  );
}

function Historial({ idEmpresa, inicial, hayMas: hayMasInicial }) {
  const [extra, setExtra] = useState([]);
  const [hayMas, setHayMas] = useState(hayMasInicial);
  const [cargando, setCargando] = useState(false);
  useEffect(() => { setExtra([]); setHayMas(hayMasInicial); }, [inicial, hayMasInicial]);
  const lista = useMemo(() => [...inicial, ...extra], [inicial, extra]);
  const masAntiguos = async () => {
    setCargando(true);
    try {
      const { data } = await axios.get(`/checador/ia/creditos?empresa=${idEmpresa}&antes=${lista.at(-1).id}`);
      setExtra((x) => [...x, ...data.movimientos]); setHayMas(data.hay_mas);
    } finally { setCargando(false); }
  };
  return (
    <SeccionFicha id="seccion-historial" aria-labelledby="titulo-historial" titulo={<span id="titulo-historial">Movimientos</span>}>
      {lista.length === 0 ? <p className="m-0 text-[13px] text-slate-500">Todavía no hay movimientos. Tu primera recarga aparecerá aquí.</p> : (
        <Tabla etiqueta="Movimientos" data-historial minimo={560} columnas={[{ titulo: "Movimiento" }, { titulo: "Fecha" }, { titulo: "Monto", clase: "text-right" }, { titulo: "Saldo", clase: "text-right" }]}>
          {lista.map((m) => {
            const texto = `${etiquetaTipo(m.tipo)}${m.concepto ? ` · ${m.concepto}` : ""}`;
            return (
              <tr key={m.id} className={FILA}>
                <td className={CELDA_NOMBRE}><span className="block max-w-[280px] truncate" title={texto}>{etiquetaTipo(m.tipo)}{m.concepto ? <span className="font-normal text-slate-500"> · {m.concepto}</span> : null}</span></td>
                <td>{fecha(m.creado_en)}</td>
                <td className={`text-right font-semibold tabular-nums ${m.monto_mxn > 0 ? "text-emerald-700" : "text-slate-900"}`}>{montoMovimiento(m.monto_mxn)}</td>
                <td className="text-right tabular-nums">{mxn(m.saldo_despues)}</td>
              </tr>
            );
          })}
        </Tabla>
      )}
      {hayMas ? (
        <BotonTexto onClick={masAntiguos} disabled={cargando} Icono={cargando ? Loader2 : false} className={`mt-3 ${cargando ? "[&_svg]:animate-spin" : ""}`}>Ver anteriores</BotonTexto>
      ) : null}
    </SeccionFicha>
  );
}

export default function CreditosIA() {
  const empresa = useEmpresaNomina();
  const params = useSearchParams();
  const regreso = useMemo(() => ({ compra: params.get("compra"), folio: Number(params.get("folio")) || null, simulada: params.get("simulada") === "1" }), [params]);
  const [intentos, setIntentos] = useState(0);
  const [nativa, setNativa] = useState(false);
  useEffect(() => { setNativa(isNativeClient()); }, []);
  const llave = empresa.idEmpresa ? `/checador/ia/creditos?empresa=${empresa.idEmpresa}${regreso.folio ? `&folio=${regreso.folio}` : ""}` : null;
  const esperar = (d) => debeEsperarConfirmacion(regreso, d?.compra?.estado) && intentos < 12;
  const { data, error, isLoading } = useSWR(llave, get, {
    shouldRetryOnError: false, revalidateOnFocus: true,
    refreshInterval: (d) => (esperar(d) ? 2500 : 0),
    onSuccess: (d) => { if (esperar(d)) setIntentos((n) => n + 1); },
  });
  const aviso = data ? avisoSaldo(data) : null;
  const mensaje = data ? mensajeRegreso(regreso, data.compra?.estado) : null;
  const codigo = error?.response?.data?.codigo;

  return (
    <div className="w-full space-y-5 p-1 text-[13px] text-slate-700" data-vista="creditos-ia">
      <EncabezadoPagina titulo="Créditos de Adamia AI" subtitulo="Saldo en pesos para usar Adamia AI en tu empresa" acciones={<SelectorEmpresa {...empresa} />} />
      {isLoading || !empresa.idEmpresa ? <p role="status" className="m-0 text-[13px] text-slate-500">Cargando…</p> : null}
      {error ? <Aviso tono="alerta">{codigo === "SIN_MIGRACION" ? "Falta preparar la base de datos de créditos de Adamia AI." : errorDe(error, "No se pudieron cargar tus créditos.")}</Aviso> : null}
      {data && !data.disponible ? <Aviso tono="info">Los créditos de Adamia AI aún no están disponibles en tu cuenta.</Aviso> : null}
      {data?.disponible ? (
        <>
          {mensaje ? <Aviso tono={mensaje.tono}>{mensaje.texto}</Aviso> : null}
          {aviso ? <Aviso tono={aviso.tono}>{aviso.texto}</Aviso> : null}
          <section aria-label="Saldo" className="space-y-2">
            <FranjaDatos datos={[
              { etiqueta: "Saldo disponible", destacado: true, dato: "saldo",
                valor: <span data-saldo className={data.sin_creditos ? "text-red-700" : "text-slate-900"}>{mxn(data.saldo_mxn)} MXN</span> },
              data.ultima_recarga_mxn > 0 ? { etiqueta: "Última recarga", valor: mxn(data.ultima_recarga_mxn), destacado: true } : null,
            ]} />
            <p className="m-0 text-[13px] text-slate-600">{data.cobro_activo ? "Cada consulta a Adamia AI en el panel descuenta su precio." : "Cuando se active el cobro, cada consulta a Adamia AI en el panel descontará su precio de este saldo."} El agente de WhatsApp no usa estos créditos: va en tus paquetes de entrevistas.</p>
          </section>
          <Paquetes paquetes={data.paquetes} idEmpresa={empresa.idEmpresa} nativa={nativa} />
          <div className="grid gap-x-8 gap-y-5 border-t border-slate-100 pt-5 lg:grid-cols-2 [&>section]:border-t-0 [&>section]:pt-0">
            <Consumo data={data} />
            <Historial idEmpresa={empresa.idEmpresa} inicial={data.movimientos} hayMas={data.hay_mas} />
          </div>
        </>
      ) : null}
    </div>
  );
}
