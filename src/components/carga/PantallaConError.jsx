"use client";

// (16/12/2026, incidente «ChunkLoadError» en Checklists: docs/incidentes/INC-descargas-cortadas-app.md) Lo que se ve
// cuando una pantalla del panel, de Mi espacio o del Super Admin se cae (lo usan app/panel/error.jsx,
// app/empleado/error.jsx y app/dashboard/error.jsx). Antes recargaba sola ante un ChunkLoadError (ventana de 30 s) y
// eso borraba lo capturado.
//   · Fallo al descargar código (versión nueva publicada con la página abierta, o un archivo que llegó cortado; antes
//     de llegar aquí cada archivo ya se reintentó 3 veces, components/carga/AvisoCargaFallida):
//       - con algo escrito sin guardar, o si no se sabe → NO se recarga: «Hay una versión nueva de ADAMIA o no se pudo
//         cargar una parte. Lo que capturaste sigue aquí.» con «Reintentar» y «Actualizar» (recarga; con cambios
//         pregunta antes).
//         «Reintentar»: si la persona venía de otra pantalla donde escribió (falló la navegación), la regresa ahí y se
//         recupera lo escrito (React guarda el fallo del archivo de la pantalla nueva: esa solo abre al actualizar, y
//         se puede actualizar ya guardado). Si el fallo es en la misma pantalla, la vuelve a montar (reset) y recupera.
//       - solo si se SABE que no hay cambios, se recarga una vez, con candado de 30 s contra ciclos (sessionStorage
//         guarda solo la hora; nada de datos). Sin cambios, «Reintentar» también recarga.
//   · Sin internet → aviso de conexión; «Reintentar» no navega ni recarga (sin red la página quedaría en blanco).
//   · Otro error → «No se pudo abrir este módulo» con el detalle para soporte.
// Lo escrito vive en memoria (lib/capturas/registroCapturas.mjs, components/cambios/RegistroCapturas.jsx).
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clasificarErrorCarga, diagnosticarCarga, esErrorDeCarga, registrarCarga, rutaLimpia, TIPOS_CARGA, VERSION_APP } from "@/lib/cargaSegura.mjs";
import { decidirRecarga, estadoCambios, registroCapturas as reg, rescatar } from "@/lib/capturas/registroCapturas.mjs";

const CLAVE = "adamia-recarga-version";
const BOTON = "min-h-11 rounded-lg px-4 font-semibold";
const PRINCIPAL = `${BOTON} bg-blue-700 text-white`;
const SECUNDARIO = `${BOTON} border border-slate-300 bg-white text-slate-800`;
const enLinea = () => navigator.onLine !== false && window.__adamiaOffline !== true;
const rutaDeAhora = () => `${window.location.pathname}${window.location.search}`;
const leerCandado = () => { try { return Number(sessionStorage.getItem(CLAVE)) || 0; } catch { return 0; } };
const ponerCandado = () => { try { sessionStorage.setItem(CLAVE, String(Date.now())); } catch { /* sin almacenamiento: basta el de memoria */ } window.__adamiaRecargaVersion = Date.now(); };
// Reintentos en esta ruta (sobrevive a que la pantalla de error se vuelva a montar al fallar otra vez).
const reintentos = { ruta: null, n: 0 };

export default function PantallaConError({ error, reset, zona = "panel" }) {
  const router = useRouter();
  const [fase, setFase] = useState("aviso"); // aviso | recargando
  const [offline, setOffline] = useState(false);
  const [cambios, setCambios] = useState("desconocido");
  const [tipo, setTipo] = useState(null);
  const [confirmar, setConfirmar] = useState(false);
  const [rutaConDatos, setRutaConDatos] = useState(null);
  const esCarga = esErrorDeCarga(error);

  useEffect(() => {
    const sinRed = !enLinea();
    setOffline(sinRed);
    if (error) console.error(`Error en ${zona}:`, error?.name, error?.message);
    if (!esCarga) { setCambios(estadoCambios(reg)); return undefined; }
    const ruta = rutaDeAhora();
    rescatar(reg, { rutaActual: ruta, rutaAnterior: reg.rutaActual ?? null });
    const hay = estadoCambios(reg);
    setCambios(hay);
    setRutaConDatos(reg.rescate?.ruta ?? null);
    const decision = decidirRecarga({ esCarga, enLinea: !sinRed, cambios: hay, ultimaRecarga: Math.max(leerCandado(), window.__adamiaRecargaVersion || 0) });
    const tipoRapido = clasificarErrorCarga(error, { enLinea: !sinRed });
    if (decision.recargar) {
      ponerCandado();
      registrarCarga({ tipo: tipoRapido, resultado: "recarga_automatica" });
      setFase("recargando");
      window.location.reload();
      return undefined;
    }
    setTipo(tipoRapido);
    let vigente = true;
    diagnosticarCarga(error, { enLinea: !sinRed }).then((t) => {
      if (!vigente) return;
      setTipo(t);
      registrarCarga({ tipo: t, resultado: `sin_recarga_${decision.motivo}`, intentos: (reintentos.ruta === ruta ? reintentos.n : 0) + 1 });
    });
    return () => { vigente = false; };
  }, [error, esCarga, zona]);

  // Volvió el internet: se muestra lo que corresponde con red.
  useEffect(() => {
    const alCambiar = () => setOffline(!enLinea());
    window.addEventListener("online", alCambiar);
    window.addEventListener("offline", alCambiar);
    return () => { window.removeEventListener("online", alCambiar); window.removeEventListener("offline", alCambiar); };
  }, []);

  const recargar = (resultado) => {
    registrarCarga({ tipo: tipo ?? TIPOS_CARGA.OTRO, resultado });
    ponerCandado();
    setFase("recargando");
    window.location.reload();
  };
  // Nunca reenvía nada: solo vuelve a pintar o a descargar.
  const reintentar = () => {
    const ruta = rutaDeAhora();
    reintentos.n = reintentos.ruta === ruta ? reintentos.n + 1 : 1;
    reintentos.ruta = ruta;
    if (!enLinea()) { setOffline(true); return; }
    if (cambios === "no") { recargar("reintentar_recarga_sin_cambios"); return; }
    if (rutaConDatos && rutaConDatos !== ruta) {
      registrarCarga({ tipo: tipo ?? TIPOS_CARGA.CORTADO, resultado: "reintentar_volver_a_lo_capturado" });
      if (reg.rutaAnterior === rutaConDatos) router.back();
      else router.push(rutaConDatos);
      return;
    }
    registrarCarga({ tipo: tipo ?? TIPOS_CARGA.CORTADO, resultado: "reintentar_en_la_pantalla" });
    reset();
    setTimeout(() => window.dispatchEvent(new Event("adamia-recuperar-capturas")), 0);
  };
  const actualizar = () => {
    if (cambios !== "no" && !confirmar) { setConfirmar(true); return; }
    recargar("actualizar_por_la_persona");
  };

  if (fase === "recargando") {
    return <section role="status" className="mx-auto max-w-xl rounded-xl border border-blue-200 bg-blue-50 p-6 text-slate-800">
      <h1 className="text-xl font-semibold">Hay una versión nueva de ADAMIA</h1>
      <p className="mt-3">Cargándola…</p>
    </section>;
  }

  const confirmacion = confirmar ? (
    <div role="alertdialog" aria-labelledby="actualizar-titulo" className="mt-4 rounded-lg border border-amber-300 bg-white p-4">
      <p id="actualizar-titulo" className="font-semibold">Si actualizas, se perderá lo que no hayas guardado.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={SECUNDARIO} onClick={() => setConfirmar(false)}>Cancelar</button>
        <button type="button" className={`${BOTON} border border-red-300 bg-white text-red-700`} onClick={actualizar}>Actualizar de todos modos</button>
      </div>
    </div>
  ) : null;

  if (esCarga) {
    const ruta = typeof window !== "undefined" ? rutaDeAhora() : "";
    const vuelve = rutaConDatos && rutaConDatos !== ruta;
    const pista = offline
      ? "No hay conexión a internet. Cuando vuelva, pulsa «Reintentar»."
      : vuelve
        ? "«Reintentar» te regresa a la pantalla donde escribías para revisarlo y guardarlo; después pulsa «Actualizar» para abrir esta."
        : tipo === TIPOS_CARGA.VERSION
          ? "Guarda lo que estés capturando y después pulsa «Actualizar» para usar la versión nueva."
          : "Pulsa «Reintentar» para volver a cargarla.";
    return <section role="alert" data-error-carga={tipo ?? "carga"} data-sin-red={offline ? "" : undefined} className="mx-auto max-w-xl rounded-xl border border-amber-200 bg-amber-50 p-6 text-slate-800">
      <h1 className="text-xl font-semibold">Hay una versión nueva de ADAMIA o no se pudo cargar una parte.</h1>
      <p className="mt-3">{cambios === "no" ? "" : "Lo que capturaste sigue aquí. "}{pista}</p>
      {reintentos.n > 0 && reintentos.ruta === ruta && !vuelve && !offline ? <p className="mt-2 text-[15px]">Aún no se pudo cargar. Si ya guardaste, pulsa «Actualizar».</p> : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={PRINCIPAL} onClick={reintentar}>Reintentar</button>
        {!offline ? <button type="button" className={SECUNDARIO} onClick={actualizar}>Actualizar</button> : null}
      </div>
      {confirmacion}
      <Detalle error={error} tipo={tipo} />
    </section>;
  }

  return <section role="alert" className="mx-auto max-w-xl rounded-xl border border-amber-200 bg-amber-50 p-6 text-slate-800">
    <h1 className="text-xl font-semibold">{offline ? "No se pudo abrir esta pantalla sin conexión" : "No se pudo abrir este módulo"}</h1>
    <p className="mt-3">{offline ? "Comprueba tu conexión a internet y vuelve a intentarlo." : "Intenta abrir el módulo de nuevo."}</p>
    <div className="mt-4 flex flex-wrap gap-2">
      <button type="button" className={PRINCIPAL} onClick={() => reset()}>Volver a intentar</button>
      {!offline ? <button type="button" className={SECUNDARIO} onClick={actualizar}>Recargar la página</button> : null}
    </div>
    {confirmacion}
    {!offline ? <Detalle error={error} tipo={null} /> : null}
  </section>;
}

// Para soporte: tipo, ruta sin datos y versión; nada de tokens, nombres ni respuestas.
function Detalle({ error, tipo }) {
  const detalle = [error?.name, tipo ? null : error?.message].filter(Boolean).join(": ");
  const ruta = typeof window !== "undefined" ? rutaLimpia(window.location.pathname) : "";
  return <details className="mt-4 text-xs text-slate-600">
    <summary className="cursor-pointer">Detalle para soporte</summary>
    <p className="mt-2 break-words font-mono">
      {[tipo ? `tipo: ${tipo}` : detalle, `ruta: ${ruta}`, `versión: ${VERSION_APP || "desconocida"}`, error?.digest ? `ref. ${error.digest}` : null].filter(Boolean).join(" · ")}
    </p>
  </details>;
}
