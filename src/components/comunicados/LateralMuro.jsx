"use client";
// Columna lateral del muro del panel (02/12/2026, maqueta «Muro» aprobada): a la derecha del muro en escritorio (320 px,
// se queda a la vista al bajar) y debajo del muro en teléfono. Cuatro tarjetas, cada una SOLO si hay datos (no se
// inventa nada): todo sale de las publicaciones que el muro ya cargó (GET /muro, useFeedMuro), sin pedir nada más.
//   · Te falta confirmar: las que piden confirmación y le faltan a quien mira (requiere_confirmar). En el panel el servidor
//     no pide confirmar (va en el aviso emergente), así que normalmente no sale.
//   · Próximos eventos: fecha del evento de hoy en adelante, con «30 de 42 confirmaron» si quien mira ve el seguimiento.
//   · Fijadas: las fijadas arriba del muro.
//   · Esta semana: publicaciones de lunes a hoy y el % que las leyó (o confirmó) según el seguimiento; solo si lo cargado
//     alcanza para contar la semana completa.
// Cada renglón lleva a su publicación en el muro (#publicacion-<id>, Publicacion.jsx).
import { AlertCircle, CalendarDays, Pin } from "lucide-react";
import { avanceSeguimiento, faltaConfirmar, fechaEvento, fechaRelativa, proximosEventos, resumenSemana } from "@/lib/comunicados/comunicados.mjs";

// rounded-[14px] (no rounded-2xl): la hoja del panel aplana las cajas rounded-2xl; la maqueta deja cada tarjeta en su caja.
const CAJA = "grid gap-1 rounded-[14px] border p-4";
const TITULO = "m-0 mb-1 flex items-center gap-2 text-[15px] font-bold text-slate-900";
const RENGLON = "-mx-2 flex min-h-11 items-start gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand";
const ir = (id) => `#publicacion-${encodeURIComponent(id)}`;
const tituloDe = (it) => it.titulo || String(it.cuerpo ?? "").slice(0, 80) || "Publicación";

function Renglon({ it, children, nota }) {
  return (
    <li>
      <a href={ir(it.id)} className={RENGLON} data-ir-post={it.id}>
        {children}
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-[13px] font-semibold leading-snug text-slate-900">{tituloDe(it)}</span>
          {nota ? <span className="block text-[13px] text-slate-600">{nota}</span> : null}
        </span>
      </a>
    </li>
  );
}

export default function LateralMuro({ feed, tz }) {
  const items = feed.todos;
  if (!feed.data) return null;
  const pendientes = faltaConfirmar(items);
  const eventos = proximosEventos(items, { tz });
  const semana = resumenSemana(items, { tz, hayMas: feed.hayMas });
  const fijadas = feed.fijados;
  if (!pendientes.length && !eventos.length && !fijadas.length && !semana?.publicaciones) return null;
  return (
    <aside aria-label="Resumen del muro" className="grid content-start gap-3.5" data-columna-lateral>
      {pendientes.length ? (
        <section aria-labelledby="lado-confirmar" className={`${CAJA} border-amber-200 bg-amber-50`} data-lado="confirmar">
          <h2 id="lado-confirmar" className={`${TITULO} text-amber-900`}><AlertCircle className="size-4 text-amber-700" aria-hidden="true" />Te falta confirmar</h2>
          <ul className="grid">
            {pendientes.map((it) => <Renglon key={it.id} it={it} nota={`Publicado: ${fechaRelativa(it.publicado_en, { tz })}`} />)}
          </ul>
        </section>
      ) : null}
      {eventos.length ? (
        <section aria-labelledby="lado-eventos" className={`${CAJA} border-slate-200 bg-white`} data-lado="eventos">
          <h2 id="lado-eventos" className={TITULO}><CalendarDays className="size-4 text-[#2563EB]" aria-hidden="true" />Próximos eventos</h2>
          <ul className="grid">
            {eventos.map(({ it, dia, mes, cuando }) => {
              const a = it.nivel === "confirmacion" ? avanceSeguimiento(it) : null;
              return (
                <Renglon key={it.id} it={it} nota={[cuando, a?.texto].filter(Boolean).join(" · ")}>
                  <span aria-hidden="true" className="grid w-11 shrink-0 place-items-center rounded-[10px] bg-blue-50 py-1 leading-tight text-[#2563EB]">
                    <span className="text-[15px] font-bold">{dia}</span><span className="text-[13px] font-semibold">{mes}</span>
                  </span>
                  <span className="sr-only">{fechaEvento(it.fecha_evento, { tz })}: </span>
                </Renglon>
              );
            })}
          </ul>
        </section>
      ) : null}
      {fijadas.length ? (
        <section aria-labelledby="lado-fijadas" className={`${CAJA} border-slate-200 bg-white`} data-lado="fijadas">
          <h2 id="lado-fijadas" className={TITULO}><Pin className="size-4 text-[#2563EB]" aria-hidden="true" />Fijadas</h2>
          <ul className="grid">
            {fijadas.map((it) => <Renglon key={it.id} it={it} nota={it.fecha_evento ? `Evento: ${fechaEvento(it.fecha_evento, { tz })}` : `Publicada: ${fechaRelativa(it.publicado_en, { tz })}`} />)}
          </ul>
        </section>
      ) : null}
      {semana?.publicaciones ? (
        <section aria-labelledby="lado-semana" className={`${CAJA} border-slate-200 bg-white`} data-lado="semana">
          <h2 id="lado-semana" className={TITULO}>Esta semana</h2>
          <dl className={`m-0 grid gap-2 ${semana.lectura != null ? "grid-cols-2" : "grid-cols-1"}`}>
            <div className="flex flex-col-reverse rounded-[10px] bg-slate-50 px-3 py-2">
              <dt className="text-[13px] text-slate-600">{semana.publicaciones === 1 ? "publicación" : "publicaciones"}</dt>
              <dd className="m-0 font-titulo text-[22px] font-bold leading-tight text-slate-900" data-semana-publicaciones>{semana.publicaciones}</dd>
            </div>
            {semana.lectura != null ? (
              <div className="flex flex-col-reverse rounded-[10px] bg-slate-50 px-3 py-2">
                <dt className="text-[13px] text-slate-600">leyeron los avisos</dt>
                <dd className="m-0 font-titulo text-[22px] font-bold leading-tight text-slate-900" data-semana-lectura>{semana.lectura} %</dd>
              </div>
            ) : null}
          </dl>
        </section>
      ) : null}
    </aside>
  );
}
