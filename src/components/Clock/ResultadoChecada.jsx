"use client";
// Confirmación grande después de checar (reloj de la empresa y app del empleado en escritorio): «¡Listo, Ana!», qué se
// registró y a qué hora. Dura unos segundos (la barra de abajo se vacía) y el reloj vuelve solo. Solo presentación.
import { AlertTriangle, ArrowLeftRight, Check, CheckCircle2, Clock4, LogIn, LogOut, Utensils, XCircle } from "lucide-react";
import { TONOS_CHIP } from "@/lib/reloj/confirmacion.mjs";

const iniciales = (nombre) => String(nombre || "").trim().split(/\s+/).slice(0, 2).map((p) => p[0] || "").join("").toUpperCase() || "?";

// Tipo del movimiento según el mensaje del servidor (los mismos textos de siempre).
export function tipoMovimiento(texto = "") {
  if (/comer|comida/i.test(texto) && !/ya registraste/i.test(texto)) return "comida";
  // (02/12/2026) «Salida con permiso registrada» («¿A qué sales?»).
  if (/con permiso/i.test(texto)) return "permiso";
  if (/entrada/i.test(texto)) return "entrada";
  if (/salida|turno|cerrad/i.test(texto)) return "salida";
  return "otro";
}

const TONOS = {
  entrada: { Icono: LogIn, hora: "text-emerald-700", insignia: "bg-emerald-500", barra: "bg-emerald-500" },
  salida: { Icono: LogOut, hora: "text-rose-700", insignia: "bg-rose-500", barra: "bg-rose-500" },
  comida: { Icono: Utensils, hora: "text-amber-700", insignia: "bg-amber-500", barra: "bg-amber-500" },
  permiso: { Icono: ArrowLeftRight, hora: "text-violet-700", insignia: "bg-violet-600", barra: "bg-violet-600" },
  otro: { Icono: CheckCircle2, hora: "text-slate-900", insignia: "bg-emerald-500", barra: "bg-brand" },
};

// (27/11/2026) Chips que manda el servidor: «A tiempo», «Retardo · 12 min», «Salió antes · 30 min», «Tu salida: 6:00 p.m.»,
// «Regresa a las 2:30 p.m.» (src/lib/reloj/confirmacion.mjs). Sin datos no se dibuja nada.
export function ChipsConfirmacion({ chips, grande = false, className = "" }) {
  if (!chips?.length) return null;
  return (
    <ul data-chips-confirmacion className={`flex flex-wrap justify-center gap-2 ${className}`}>
      {chips.map((c) => (
        <li key={c.clave} data-chip={c.clave}
          className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${grande ? "[@container(min-width:40rem)]:px-5 [@container(min-width:40rem)]:py-2 [@container(min-width:40rem)]:text-lg" : ""} ${TONOS_CHIP[c.tono] ?? TONOS_CHIP.neutro}`}>
          {c.texto}
        </li>
      ))}
    </ul>
  );
}

// Kiosco (maqueta aprobada 26/11/2026): la confirmación ocupa la zona de la cámara: fondo de color suave, la palomita
// grande, qué se registró, «¡Listo, Diego!» y la hora. Los textos crecen con el tamaño de la zona (container queries).
const ZONAS = {
  entrada: { fondo: "bg-emerald-50", circulo: "bg-emerald-600 ring-emerald-200", texto: "text-emerald-700", barra: "bg-emerald-600" },
  salida: { fondo: "bg-rose-50", circulo: "bg-rose-600 ring-rose-200", texto: "text-rose-700", barra: "bg-rose-600" },
  comida: { fondo: "bg-amber-50", circulo: "bg-amber-500 ring-amber-200", texto: "text-amber-700", barra: "bg-amber-500" },
  permiso: { fondo: "bg-violet-50", circulo: "bg-violet-600 ring-violet-200", texto: "text-violet-700", barra: "bg-violet-600" },
  otro: { fondo: "bg-emerald-50", circulo: "bg-emerald-600 ring-emerald-200", texto: "text-emerald-700", barra: "bg-emerald-600" },
  pendiente: { fondo: "bg-blue-50", circulo: "bg-blue-600 ring-blue-200", texto: "text-blue-800", barra: "bg-blue-600" },
  servidor: { fondo: "bg-amber-50", circulo: "bg-amber-500 ring-amber-200", texto: "text-amber-800", barra: "bg-amber-500" },
  fallo: { fondo: "bg-red-50", circulo: "bg-red-600 ring-red-200", texto: "text-red-700", barra: "bg-red-600" },
};

export function ResultadoEnZona({ info, duracion }) {
  const primerNombre = String(info.nombre || "").trim().split(/\s+/)[0];
  if (info.success && !info.pending && info.regresoPermiso) return <RegresoPermisoEnZona info={info} duracion={duracion} primerNombre={primerNombre} />;
  const clave = info.pending ? (info.errorServidor ? "servidor" : "pendiente") : info.success ? tipoMovimiento(info.movimiento) : "fallo";
  const z = ZONAS[clave];
  const Icono = info.pending ? (info.errorServidor ? AlertTriangle : Clock4) : info.success ? Check : XCircle;
  const estado = info.pending ? (info.errorServidor ? "Error del servidor · avisa a RH" : "Pendiente de subir") : info.success ? null : "No se registró · avisa a RH";
  return (
    <div role="status" aria-live="polite" data-resultado-zona className={`absolute inset-0 z-30 flex items-center justify-center overflow-hidden ${z.fondo}`}>
      <div className="animate-bounce-in flex max-w-full flex-col items-center gap-2 px-6 text-center [@container(min-width:40rem)]:gap-3.5">
        <span className={`grid size-24 place-items-center rounded-full text-white ring-[12px] [@container(min-width:40rem)]:size-36 [@container(min-width:40rem)]:ring-[18px] ${z.circulo}`}>
          <Icono className="size-12 [@container(min-width:40rem)]:size-20" strokeWidth={2.6} aria-hidden="true" />
        </span>
        <p className={`mt-3 text-lg font-bold [@container(min-width:40rem)]:mt-4 [@container(min-width:40rem)]:text-xl ${z.texto}`}>{info.movimiento}</p>
        <p className="text-4xl font-extrabold leading-tight tracking-tight text-slate-900 [@container(min-width:40rem)]:text-7xl">
          {estado ? primerNombre || "Checada" : `¡Listo, ${primerNombre || "registrado"}!`}
        </p>
        {info.hora && !estado && <p className={`text-3xl font-extrabold tabular-nums [@container(min-width:40rem)]:text-5xl ${z.texto}`}>{info.hora}</p>}
        {!estado && <ChipsConfirmacion chips={info.chips} grande className="mt-1" />}
        <div className="mt-1 flex flex-wrap justify-center gap-2.5">
          <span className="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-700 [@container(min-width:40rem)]:text-base">{info.nombre}</span>
          {estado && <span className={`rounded-full bg-white px-4 py-2 text-sm font-semibold [@container(min-width:40rem)]:text-base ${z.texto}`}>{estado}</span>}
        </div>
        {info.pending && info.motivo && <p className="text-sm font-medium text-amber-800">{info.motivo}</p>}
      </div>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2">
        <span className={`block h-full origin-left animate-[vaciar_linear_forwards] ${z.barra}`} style={{ animationDuration: `${duracion}ms` }} />
      </span>
    </div>
  );
}

// (02/12/2026, maqueta «¿A qué sales?» · Regresa) Regreso de una salida «con mi permiso»: «Bienvenido de tu permiso»,
// Saliste / Regresaste / Fuera y, si pasó de lo pedido, que lo de más también va a su permiso.
function DatosRegreso({ r, grande = false }) {
  const dato = (etiqueta, valor) => (
    <span className="min-w-0">
      <span className="block text-[13px] text-slate-600">{etiqueta}</span>
      <span className={`block font-bold tabular-nums text-slate-900 ${grande ? "text-xl [@container(min-width:40rem)]:text-2xl" : "text-lg"}`}>{valor}</span>
    </span>
  );
  return (
    <>
      <span className="mt-2 inline-flex flex-wrap justify-center gap-x-6 gap-y-1 rounded-xl bg-white px-5 py-2.5 text-left" data-datos-regreso>
        {dato("Saliste", r.saliste)}{dato("Regresaste", r.regresaste)}{dato("Fuera", r.fuera)}
      </span>
      {r.nota ? <p className={`max-w-xl text-slate-700 ${grande ? "text-base [@container(min-width:40rem)]:text-lg" : "text-sm"}`} data-nota-regreso>{r.nota}</p> : null}
    </>
  );
}

function RegresoPermisoEnZona({ info, duracion, primerNombre }) {
  const z = ZONAS.permiso;
  return (
    <div role="status" aria-live="polite" data-resultado-zona data-regreso-permiso className={`absolute inset-0 z-30 flex items-center justify-center overflow-hidden ${z.fondo}`}>
      <div className="animate-bounce-in flex max-w-full flex-col items-center gap-2 px-6 text-center [@container(min-width:40rem)]:gap-3">
        <span className={`grid size-20 place-items-center rounded-full text-white ring-[10px] [@container(min-width:40rem)]:size-28 [@container(min-width:40rem)]:ring-[14px] ${z.circulo}`}>
          <Check className="size-10 [@container(min-width:40rem)]:size-14" strokeWidth={2.6} aria-hidden="true" />
        </span>
        <p className="mt-3 text-3xl font-bold leading-tight tracking-tight text-slate-900 [@container(min-width:40rem)]:text-5xl">
          Bienvenido de tu permiso, {primerNombre || "registrado"}
        </p>
        <p className="text-base text-slate-700 [@container(min-width:40rem)]:text-lg">
          {info.movimiento}{info.hora ? <> a las <span className={`font-bold tabular-nums ${z.texto}`}>{info.hora}</span></> : null}
        </p>
        <DatosRegreso r={info.regresoPermiso} grande />
      </div>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2">
        <span className={`block h-full origin-left animate-[vaciar_linear_forwards] ${z.barra}`} style={{ animationDuration: `${duracion}ms` }} />
      </span>
    </div>
  );
}

export default function ResultadoChecada({ info, duracion, className = "" }) {
  const primerNombre = String(info.nombre || "").trim().split(/\s+/)[0];
  const estado = info.pending
    ? info.errorServidor ? { texto: "Error del servidor · avisa a RH", clase: "bg-amber-50 text-amber-800", Icono: AlertTriangle } : { texto: "Pendiente de subir", clase: "bg-blue-50 text-blue-800", Icono: Clock4 }
    : info.success ? null : { texto: "No se registró · avisa a RH", clase: "bg-red-50 text-red-700", Icono: XCircle };
  const tono = TONOS[estado ? "otro" : tipoMovimiento(info.movimiento)];
  const foto = info.foto_perfil && !info.foto_perfil.endsWith("/assets/user.png") ? info.foto_perfil : null;
  return (
    <div className={`fixed inset-0 z-100 items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm ${className}`}>
      <div role="status" aria-live="polite" className="animate-bounce-in relative w-full max-w-md overflow-hidden sm:max-w-lg rounded-3xl border border-slate-200 bg-white px-8 pb-9 pt-8 text-center shadow-2xl">
        <div className="relative mx-auto mb-5 size-24">
          {foto
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={foto} alt="" className="size-24 rounded-full object-cover ring-4 ring-slate-50" />
            : <span className="grid size-24 place-items-center rounded-full bg-brand/10 text-3xl font-bold text-brand ring-4 ring-slate-50">{iniciales(info.nombre)}</span>}
          <span className={`absolute -bottom-1 -right-1 grid size-9 place-items-center rounded-full text-white ring-4 ring-white ${estado ? (info.pending ? (info.errorServidor ? "bg-amber-500" : "bg-blue-500") : "bg-red-500") : tono.insignia}`}>
            {estado ? <estado.Icono className="size-5" aria-hidden="true" /> : <tono.Icono className="size-5" aria-hidden="true" />}
          </span>
        </div>
        <p className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {estado ? primerNombre || "Checada" : info.regresoPermiso ? `Bienvenido de tu permiso, ${primerNombre || "registrado"}` : `¡Listo, ${primerNombre || "registrado"}!`}
        </p>
        <p className="mt-2 text-lg font-medium text-slate-700">{info.movimiento}</p>
        {info.hora && !estado && <p className={`mt-3 text-5xl font-bold tabular-nums tracking-tight sm:text-6xl ${tono.hora}`}>{info.hora}</p>}
        {!estado && <ChipsConfirmacion chips={info.chips} className="mt-4" />}
        {!estado && info.regresoPermiso ? <div className="mt-3 flex flex-col items-center gap-2 rounded-2xl bg-violet-50 p-3" data-regreso-permiso><DatosRegreso r={info.regresoPermiso} /></div> : null}
        <p className="mt-3 text-sm text-slate-500">{info.nombre}</p>
        {estado && (
          <p className={`mt-4 inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${estado.clase}`}>
            <estado.Icono className="size-4" aria-hidden="true" />{estado.texto}
          </p>
        )}
        {info.pending && info.motivo && <p className="mt-3 text-sm font-medium text-amber-700">{info.motivo}</p>}
        {info.volviendo && <p className="mt-3 text-sm text-slate-500">Regresando a tu inicio…</p>}
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-slate-100">
          <span className={`block h-full origin-left animate-[vaciar_linear_forwards] ${tono.barra}`} style={{ animationDuration: `${duracion}ms` }} />
        </span>
      </div>
    </div>
  );
}
