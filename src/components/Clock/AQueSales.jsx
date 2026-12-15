"use client";

// «¿A qué sales?» (maqueta aprobada 02/12/2026): solo a quien tiene un permiso «Sale y regresa» aprobado hoy y checa su
// salida a media jornada (lo decide el servidor). Tres opciones: «Salgo con mi permiso» (sugerida), «Voy a comer» y
// «Ya me voy»; si no elige, a los 10 s se guarda como «Salgo con mi permiso». Solo presentación: la lógica está en
// src/lib/reloj/aQueSales.mjs y el registro en RelojChecador (kiosco sobre la cámara; app del empleado en ventana).
import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, DoorOpen, LogOut, Utensils } from "lucide-react";
import { ACCION_PERMISO, SEGUNDOS_A_QUE_SALES, opcionesAQueSales, textoPermiso } from "@/lib/reloj/aQueSales.mjs";

const ICONO = { permiso: ArrowLeftRight, comida: Utensils, fin: LogOut, temporal: DoorOpen };
const TONO_ICONO = {
  permiso: "bg-violet-600 text-white",
  comida: "bg-amber-500 text-white",
  fin: "bg-slate-200 text-slate-700",
  temporal: "bg-slate-200 text-slate-700",
};

const iniciales = (nombre) => String(nombre || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0] || "").join("").toUpperCase() || "?";

// pendiente: { empleado, opciones, permiso }. onElegir(opcion). kiosco: tarjeta más grande sobre la cámara.
export default function AQueSales({ pendiente, onElegir, onCancelar, registrando = false, kiosco = false, minutosComida = null }) {
  const [segundos, setSegundos] = useState(SEGUNDOS_A_QUE_SALES);
  const elegido = useRef(false);
  const alElegir = useRef(onElegir);
  useEffect(() => { alElegir.current = onElegir; }, [onElegir]);
  // Si el registro falló (sigue abierta), se puede volver a elegir.
  useEffect(() => { if (!registrando) elegido.current = false; }, [registrando]);
  const elegir = (opcion) => {
    if (elegido.current) return;
    elegido.current = true;
    alElegir.current(opcion);
  };
  useEffect(() => {
    const hasta = Date.now() + SEGUNDOS_A_QUE_SALES * 1000;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((hasta - Date.now()) / 1000));
      setSegundos(s);
      if (!s) { clearInterval(t); elegir(ACCION_PERMISO); }
    }, 250);
    // Una sola cuenta por pregunta (cada pregunta nueva monta la tarjeta otra vez).
    return () => clearInterval(t);
  }, []);

  const nombre = String(pendiente?.empleado?.nombre ?? "").trim().split(/\s+/)[0];
  const completo = `${pendiente?.empleado?.nombre ?? ""} ${pendiente?.empleado?.apellido_paterno ?? ""}`.trim();
  const foto = pendiente?.empleado?.foto_perfil && !String(pendiente.empleado.foto_perfil).endsWith("/assets/user.png") ? pendiente.empleado.foto_perfil : null;
  const opciones = opcionesAQueSales(pendiente?.opciones, { minutosComida });
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="titulo-a-que-sales" data-a-que-sales
      className={`max-h-full w-full overflow-y-auto rounded-3xl bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200 ${kiosco ? "max-w-[560px] p-6 max-md:p-5" : "max-w-md p-5"}`}>
      <div className="mb-4 flex items-center gap-3.5">
        {foto
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={foto} alt="" className="size-14 shrink-0 rounded-full object-cover" />
          : <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-slate-200 text-lg font-bold text-slate-600">{iniciales(completo)}</span>}
        <div className="min-w-0">
          <h2 id="titulo-a-que-sales" className={`font-bold leading-tight tracking-tight text-slate-900 ${kiosco ? "text-2xl" : "text-xl"}`}>
            {nombre ? `${nombre}, ¿a qué sales?` : "¿A qué sales?"}
          </h2>
          {pendiente?.permiso ? (
            <p className="mt-0.5 text-sm text-slate-600" data-permiso-hoy>Tienes un permiso hoy: {textoPermiso(pendiente.permiso)}</p>
          ) : null}
        </div>
      </div>
      <div className="grid gap-2.5">
        {opciones.map((o) => {
          const Icono = ICONO[o.tono] ?? LogOut;
          return (
            <button key={o.opcion} type="button" onClick={() => elegir(o.opcion)} disabled={registrando} data-opcion={o.opcion}
              className={`flex w-full items-center gap-3.5 rounded-2xl border-2 px-4 py-3.5 text-left transition-colors active:scale-[0.99] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                o.sugerida ? "border-violet-600 bg-violet-50 hover:bg-violet-100" : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"}`}>
              <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-xl ${TONO_ICONO[o.tono]}`}><Icono className="size-6" /></span>
              <span className="min-w-0 flex-1">
                <span className={`block font-bold text-slate-900 ${kiosco ? "text-[17px]" : "text-base"}`}>{o.titulo}</span>
                <span className="block text-[13px] leading-snug text-slate-600">{o.detalle}</span>
              </span>
              {o.sugerida ? <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-violet-700">Sugerido</span> : null}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-center text-[13px] text-slate-600" aria-live="polite" data-cuenta-a-que-sales>
        {registrando ? "Registrando…" : <>Si no eliges en <span className="font-semibold tabular-nums">{segundos} s</span> se guarda como «Salgo con mi permiso».</>}
      </p>
      {onCancelar ? (
        <button type="button" onClick={onCancelar} disabled={registrando}
          className="mx-auto mt-1 flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold text-slate-500 hover:text-slate-800 disabled:opacity-40">
          Cancelar
        </button>
      ) : null}
    </div>
  );
}
