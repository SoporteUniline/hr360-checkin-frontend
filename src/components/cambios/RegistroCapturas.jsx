"use client";

// (16/12/2026, incidente «ChunkLoadError»: docs/incidentes/INC-descargas-cortadas-app.md) Registro en memoria de lo que
// se escribe en el panel (lib/capturas/registroCapturas.mjs), montado en ClientProviders: POR ENCIMA de cualquier
// pantalla que pueda caerse. Escucha input/change del documento, así cubre todos los formularios sin tocarlos.
//   · Con algo escrito (o con la guardia de «cambios sin guardar» activa) app/panel/error.jsx no recarga sola.
//   · Un guardado confirmado (lib/axios.js → evento «adamia-escritura-ok») lo da por guardado.
//   · Si la pantalla se cayó, al reintentar o regresar a esa ruta se vuelve a poner lo escrito en los campos que sigan
//     vacíos, solo con el mismo usuario y la misma empresa (data-borrador-empresa del contenedor, o la de la sesión), y
//     se avisa «Recuperamos lo que habías escrito…».
// Un contenedor con data-sin-borrador queda fuera (p. ej. datos que no deben quedarse ni en memoria).
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import {
  LIMITES, anotar, cambiarUsuario, claveCampo, marcarGuardado, olvidarRuta, paraRecuperar, puedeRecuperarCampo,
  registroCapturas as reg, seAnota, terminarRescate,
} from "@/lib/capturas/registroCapturas.mjs";

const CAMPOS = "input, textarea, select";
const rutaActual = () => `${window.location.pathname}${window.location.search}`;

function describir(el) {
  const tag = el.tagName?.toLowerCase();
  const etiqueta = el.labels?.[0]?.textContent?.replace(/\s+/g, " ").trim() || "";
  return {
    tag, tipo: el.type, rol: el.getAttribute("role"), autocompletar: el.getAttribute("autocomplete"),
    sinBorrador: Boolean(el.closest("[data-sin-borrador]")), enBuscador: Boolean(el.closest("[role=search],[cmdk-root]")),
    nombre: el.getAttribute("name") || "", id: el.id || "", aria: el.getAttribute("aria-label") || "", etiqueta,
    placeholder: el.getAttribute("placeholder") || "", valorOpcion: el.value,
  };
}

// Claves de los campos con su n.º de repetición entre los iguales de la página (dos «Paso» → 0 y 1), en una pasada.
// hasta: se detiene en ese campo (al escribir solo hace falta la suya). → Map(campo → clave | null)
function clavesDe(todos, hasta = null) {
  const cuenta = new Map();
  const res = new Map();
  for (const el of todos) {
    const d = describir(el);
    const base = claveCampo({ ...d, repeticion: 0 });
    const n = base ? cuenta.get(base) ?? 0 : 0;
    if (base) cuenta.set(base, n + 1);
    res.set(el, base && seAnota(d) ? claveCampo({ ...d, repeticion: n }) : null);
    if (el === hasta) break;
  }
  return res;
}

// El aviso va DENTRO del formulario recuperado, arriba (no flotando: en teléfono taparía «Guardar»).
function lugarDelAviso(campo) {
  const contenedor = campo.closest("form, [role=dialog]") ?? campo.closest("[data-borrador-empresa]") ?? campo.closest("main");
  if (!contenedor) return null;
  const lugar = document.createElement("div");
  lugar.setAttribute("data-lugar-aviso-recuperado", "");
  contenedor.prepend(lugar);
  return lugar;
}

const valorDe = (el) => (el.type === "checkbox" || el.type === "radio" ? el.checked : el.value);
const empresaDe = (el, porDefecto) => el.closest("[data-borrador-empresa]")?.getAttribute("data-borrador-empresa") ?? porDefecto;

function ponerValor(el, valor) {
  if (el.type === "checkbox" || el.type === "radio") {
    if (Boolean(valor) !== el.checked) el.click();
    return;
  }
  const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : el.tagName === "SELECT" ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value").set.call(el, valor);
  el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
}

export default function RegistroCapturas() {
  const { dataUser } = useAuth();
  const pathname = usePathname();
  const usuario = dataUser ? `${dataUser.tipo_usuario ?? ""}:${dataUser.id_usuario ?? dataUser.id_empleado ?? ""}` : null;
  const empresaSesion = dataUser?.id_empresa ?? null;
  const datos = useRef({ usuario, empresaSesion });
  datos.current = { usuario, empresaSesion };
  const [recuperado, setRecuperado] = useState(null); // { n, lugar } | null
  const avisoActual = useRef(null);
  const mostrarAviso = useCallback((v) => { avisoActual.current = v; setRecuperado(v); }, []);
  const cerrarAviso = useCallback(() => { avisoActual.current?.lugar?.remove(); mostrarAviso(null); }, [mostrarAviso]);

  // Listo desde el render (no desde el efecto): si la primera pantalla se cae al cargar, app/panel/error.jsx corre sus
  // efectos ANTES que los de este componente (va después de la página en el árbol) y debe saber que no hay nada escrito.
  if (typeof window !== "undefined") reg.listo = true;
  useEffect(() => () => { reg.listo = false; }, []);
  useEffect(() => { if (usuario) cambiarUsuario(reg, usuario); }, [usuario]);

  // Lo que se escribe.
  useEffect(() => {
    const alEscribir = (e) => {
      const el = e.target;
      if (!(el instanceof Element) || !el.matches(CAMPOS)) return;
      if (el.type === "radio" && !el.checked) return;
      const clave = clavesDe(document.querySelectorAll(CAMPOS), el).get(el);
      if (!clave) return;
      anotar(reg, { usuario: datos.current.usuario, ruta: rutaActual(), empresa: empresaDe(el, datos.current.empresaSesion), clave, valor: valorDe(el) });
    };
    const alGuardar = () => marcarGuardado(reg, rutaActual());
    const alCambiarGuardia = (e) => { if (e.detail?.hay) reg.guardiaConCambios = true; };
    document.addEventListener("input", alEscribir, true);
    document.addEventListener("change", alEscribir, true);
    window.addEventListener("adamia-escritura-ok", alGuardar);
    window.addEventListener("adamia-cambios-pendientes", alCambiarGuardia);
    if (window.__adamiaCambiosPendientes) reg.guardiaConCambios = true;
    return () => {
      document.removeEventListener("input", alEscribir, true);
      document.removeEventListener("change", alEscribir, true);
      window.removeEventListener("adamia-escritura-ok", alGuardar);
      window.removeEventListener("adamia-cambios-pendientes", alCambiarGuardia);
    };
  }, []);

  // Recuperar lo rescatado de una caída en esta ruta: se pone cuando aparezcan sus campos (hasta 2 min). Lo dispara el
  // cambio de ruta (regresar) y el evento «adamia-recuperar-capturas» (app/panel/error.jsx al pulsar «Reintentar»).
  const recuperacion = useRef(null);
  const iniciarRecuperacion = useCallback(() => {
    recuperacion.current?.();
    const pendientes = new Map(paraRecuperar(reg, { usuario: datos.current.usuario, ruta: rutaActual() }).map((p) => [p.clave, p]));
    if (!pendientes.size) return;
    let observador = null;
    let limite = null;
    let puestos = 0;
    let primero = null;
    const terminar = () => {
      observador?.disconnect();
      clearTimeout(limite);
      if (!pendientes.size) terminarRescate(reg);
      recuperacion.current = null;
    };
    const intentar = () => {
      // Lo que se pone dispara input/change: vuelve a anotarse como «sin guardar», que lo es.
      for (const [el, clave] of clavesDe(document.querySelectorAll(CAMPOS))) {
        const p = clave && pendientes.get(clave);
        if (!p) continue;
        pendientes.delete(clave);
        if (!puedeRecuperarCampo({ empresaGuardada: p.empresa, empresaAhora: empresaDe(el, datos.current.empresaSesion), valorAhora: el.value, tipo: el.type })) continue;
        ponerValor(el, p.valor);
        puestos += 1;
        primero ??= el;
      }
      if (puestos) mostrarAviso({ n: puestos, lugar: avisoActual.current?.lugar ?? lugarDelAviso(primero) });
      if (!pendientes.size) terminar();
    };
    recuperacion.current = terminar;
    intentar();
    if (!pendientes.size) return;
    observador = new MutationObserver(intentar);
    observador.observe(document.body, { childList: true, subtree: true });
    limite = setTimeout(() => { pendientes.clear(); terminar(); }, 2 * 60 * 1000);
  }, [mostrarAviso]);

  useEffect(() => {
    window.addEventListener("adamia-recuperar-capturas", iniciarRecuperacion);
    return () => { window.removeEventListener("adamia-recuperar-capturas", iniciarRecuperacion); recuperacion.current?.(); };
  }, [iniciarRecuperacion]);

  // Cambio de ruta: lo de la ruta que se dejó se olvida (si no hubo un error de carga en la espera) y se intenta recuperar.
  useEffect(() => {
    const ruta = rutaActual();
    const anterior = reg.rutaActual;
    reg.rutaAnterior = anterior ?? null;
    reg.rutaActual = ruta;
    const olvido = anterior && anterior !== ruta ? setTimeout(() => olvidarRuta(reg, anterior), LIMITES.esperaOlvidoMs) : null;
    if (anterior && anterior !== ruta) cerrarAviso();
    iniciarRecuperacion();
    return () => clearTimeout(olvido);
  }, [pathname, iniciarRecuperacion, cerrarAviso]);

  if (!recuperado) return null;
  const { lugar } = recuperado;
  const aviso = (
    <div role="status" data-borrador-recuperado
      className={`${lugar ? "mb-4" : "fixed inset-x-4 top-4 z-[60] mx-auto max-w-xl shadow-lg"} flex flex-wrap items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-[15px] text-slate-800`}>
      <p className="min-w-0 flex-1">Recuperamos lo que habías escrito antes del error. Revísalo antes de guardar.</p>
      <button type="button" className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 font-semibold" onClick={cerrarAviso}>Entendido</button>
    </div>
  );
  return lugar && lugar.isConnected ? createPortal(aviso, lugar) : lugar ? null : aviso;
}
