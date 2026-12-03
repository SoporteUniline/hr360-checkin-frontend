"use client";

// /precios (maqueta aprobada «Precios ADAMIA», pantalla 6), con el estilo del inicio (.lh: blanco, azul rey y violeta,
// sin degradados). Calculadora (activos, archivados y módulos con costo que se muestran en la web), banner del cupón de
// la web y tarjetas. «Contratar ahora» lleva a /contratar-plan con el cupón escrito (?cupon=); Contratar no toma los
// números de empleados (se cobra por los que registres), así que no se mandan.
import { useMemo, useState } from "react";
import Link from "next/link";
import "@/components/landing/home/landing-home.css";
import "./precios.css";
import usePreciosPublicos from "@/lib/precios/usePreciosPublicos";
import { calcularMensual, describirCupon, dinero, enlaceContratar, textoCobro } from "@/lib/precios/precios.mjs";

const MAX_ACTIVOS = 500;
const MAX_ARCHIVADOS = 200;

function Contador({ id, etiqueta, valor, max, onCambio }) {
  return (
    <div className="pr-rango">
      <label htmlFor={id} className="pr-rango-t">
        <span>{etiqueta}</span>
        <input type="number" inputMode="numeric" min={0} max={max * 10} value={valor} aria-label={`${etiqueta} (número)`}
          onChange={(e) => onCambio(Math.max(0, Math.min(max * 10, Math.floor(Number(e.target.value) || 0))))} />
      </label>
      <input id={id} type="range" min={0} max={max} value={Math.min(valor, max)} onChange={(e) => onCambio(Number(e.target.value))} />
    </div>
  );
}

export default function PreciosPublicos() {
  const { precios } = usePreciosPublicos();
  const [activos, setActivos] = useState(25);
  const [archivados, setArchivados] = useState(5);
  const [elegidos, setElegidos] = useState([]);

  const incluidos = precios.modulos.filter((m) => m.cobro === "incluido");
  const conCosto = precios.modulos.filter((m) => m.cobro !== "incluido");
  const calculo = useMemo(() => calcularMensual({ activos, archivados, elegidos, precios }), [activos, archivados, elegidos, precios]);
  const desde = conCosto.length ? Math.min(...conCosto.map((m) => m.precio)) : null;
  const cupon = precios.cupon;
  const alternar = (clave) => setElegidos((x) => (x.includes(clave) ? x.filter((c) => c !== clave) : [...x, clave]));

  return (
    <div className="lh pr" data-pagina="precios">
      <section className="pr-hero">
        <div className="wrap">
          <span className="eyebrow">Precios</span>
          <h1>Paga solo por <em>tu gente</em>.</h1>
          <p className="lead">
            Un precio por empleado activo. Los que ya no están cuestan menos y conservas su expediente.
            {conCosto.length ? " Agrega módulos cuando los necesites." : " Todos los módulos incluidos."}
          </p>
          {cupon ? (
            <p className="pr-promo" data-cupon-web={cupon.codigo}>
              Cupón <b>{cupon.codigo}</b> · {describirCupon(cupon, precios.modulos.find((m) => m.clave === cupon.modulo)?.nombre)}
            </p>
          ) : null}
        </div>
      </section>

      <section className="wrap pr-calc" aria-label="Calculadora de precio">
        <div className="pr-panel">
          <Contador id="pr-activos" etiqueta="Empleados activos" valor={activos} max={MAX_ACTIVOS} onCambio={setActivos} />
          <Contador id="pr-archivados" etiqueta="Empleados que ya no trabajan (archivados)" valor={archivados} max={MAX_ARCHIVADOS} onCambio={setArchivados} />
          {incluidos.length ? (
            <>
              <h2 className="pr-sub">Incluido siempre</h2>
              <ul className="pr-mods" data-incluidos>
                {incluidos.map((m) => (
                  <li key={m.clave} className="pr-mod inc"><span aria-hidden="true">✓</span><span><b>{m.nombre}</b><small>{m.descripcion}</small></span></li>
                ))}
              </ul>
            </>
          ) : null}
          {conCosto.length ? (
            <>
              <h2 className="pr-sub">Agrega lo que necesites</h2>
              <ul className="pr-mods" data-con-costo>
                {conCosto.map((m) => (
                  <li key={m.clave}>
                    <label className="pr-mod">
                      <input type="checkbox" checked={elegidos.includes(m.clave)} onChange={() => alternar(m.clave)} data-modulo-web={m.clave} />
                      <span><b>{m.nombre}</b><small>{textoCobro(m.cobro, m.precio)}</small></span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>

        <aside className="pr-res" aria-live="polite">
          <span className="pr-res-t">Tu precio al mes</span>
          <p className="pr-tot" data-total-calculadora={calculo.total}>{dinero(calculo.total)} <small>MXN</small></p>
          {calculo.lineas.filter((l) => l.cantidad > 0).map((l) => (
            <p key={l.clave} className="pr-lin"><span>{l.concepto}{l.cobro === "fijo_mensual" ? "" : ` × ${l.cantidad}`}</span><span>{dinero(l.importe)}</span></p>
          ))}
          <Link className="btn btn-primary pr-cta" href={enlaceContratar(cupon)} data-cta-contratar>Contratar ahora</Link>
          <p className="pr-nota">Más IVA. Sin plazo forzoso.{cupon ? " Con el cupón vigente pagas menos los primeros meses." : ""}</p>
        </aside>
      </section>

      <section className="wrap pr-planes" aria-label="Precios por empleado">
        <article className="pr-plan" data-tarjeta="activo">
          <h3>Empleado activo</h3>
          <p className="pr-pr">{dinero(precios.precio_activo, { decimales: false })} <small>/ mes</small></p>
          <ul><li>Todo lo incluido</li><li>App para la persona</li></ul>
        </article>
        <article className="pr-plan" data-tarjeta="archivado">
          <h3>Empleado archivado</h3>
          <p className="pr-pr">{dinero(precios.precio_archivado, { decimales: false })} <small>/ mes</small></p>
          <ul><li>Expediente e historial guardados</li><li>Lo reactivas cuando regrese</li></ul>
        </article>
        <article className="pr-plan" data-tarjeta="modulos">
          <h3>Módulos</h3>
          {desde != null ? (
            <>
              <p className="pr-pr"><small>desde</small> {dinero(desde, { decimales: false })} <small>{conCosto.find((m) => m.precio === desde)?.cobro === "por_empleado" ? "/ empleado" : "/ mes"}</small></p>
              <ul><li>{conCosto.slice(0, 3).map((m) => m.nombre).join(", ")}{conCosto.length > 3 ? "…" : ""}</li><li>Actívalos o quítalos cuando quieras</li></ul>
            </>
          ) : (
            <>
              <p className="pr-pr">Incluidos</p>
              <ul><li>Nómina, Reclutamiento, Clima y más</li><li>Sin costo extra</li></ul>
            </>
          )}
        </article>
      </section>

      <section className="wrap pr-pie">
        <p>Un empleado archivado es quien está Inactivo o de Baja: guarda su expediente e historial, a menor precio. Precios en MXN, más IVA si aplica. ¿Prefieres una cotización en PDF? <Link href="/cotiza">Cotiza aquí</Link>.</p>
      </section>
    </div>
  );
}
