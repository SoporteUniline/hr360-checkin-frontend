"use client";
// Asistente «Agregar reloj» (01/12/2026): la empresa conecta sola su reloj físico, paso a paso y con prueba al final.
//   1. Marca        ZKTeco o Hikvision, con una pista para reconocerlo.
//   2. Datos        número de serie (dónde verlo) y nombre; al continuar se registra el reloj en ADAMIA.
//   3. Configurar   los valores EXACTOS para escribir en el reloj, cada uno con «Copiar». Hikvision: genera usuario y
//                   contraseña (se ven una vez). ZKTeco: el puerto ADMS no está documentado en el repositorio, así que se
//                   pide a soporte (no se inventa).
//   4. Personas     el número de usuario del reloj = «Código de empleado» de ADAMIA (y qué manda ADAMIA solo).
//                   (02/12/2026) ZKTeco: «Enviar empleados al reloj» (POST /checador/empleados/sincronizar-empresa/:id,
//                   con confirmación) y enlace al detalle › Personas para ver su estado. Hikvision: no hay forma de
//                   mandarle personas con la conexión actual (HTTP Listening), así que solo se explica.
//   5. Probar       «Haz una checada»: revisa cada 5 s (hasta 3 min) si cambió el último evento del reloj desde que se
//                   abrió el paso; avisa si llegó (y si se registró) o muestra las causas comunes. Se puede saltar.
// Página completa del estándar de editar (PaginaFormulario + PasosGuiados + BarraAccionesFormulario). La usan la empresa
// (/panel/integraciones/relojes/nuevo) y el Admin de ADAMIA (/dashboard/checadores/nuevo). Con `claveReloj` abre un reloj
// ya registrado directo en «Configurar el reloj» (acción «Configurar y probar» de la lista).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSnackbar } from "notistack";
import { CheckCircle2, KeyRound, Loader2, RefreshCw, Send } from "lucide-react";
import axios from "@/lib/axios";
import {
  BarraAccionesFormulario, CampoFormulario, Dato, EncabezadoFormulario, ListaConBuscador, Lista, Nota, PaginaFormulario, PasosGuiados, SeccionFormulario,
} from "@/components/formulario";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import { cn } from "@/lib/utils";
import {
  CAUSAS_SIN_CHECADA, MARCAS, MENU_CONFIGURAR, PASOS, PERSONAS, PRUEBA, destinoServidor, errorNombre, errorSerie, horaDe, huboChecadaNueva,
  normalizarSerie, resultadoUltimo, valoresConfiguracion,
} from "@/lib/relojes/relojes.mjs";
import { cargarRelojes } from "./useRelojes";
import { ValoresReloj, useEnviarEmpleados } from "./Piezas";
import { HoraEnPrueba } from "./HoraReloj";

const errorDe = (e, porDefecto) => e?.response?.data?.error || porDefecto;
const ORDEN = PASOS.map((p) => p.clave);
const minSeg = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

function Marca({ marca, elegida, alElegir }) {
  const m = MARCAS[marca];
  const activa = elegida === marca;
  return (
    <label data-marca={marca} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3", activa ? "border-[#2563eb] bg-seleccion" : "border-slate-200 hover:bg-slate-50")}>
      <input type="radio" name="reloj-marca" value={marca} checked={activa} onChange={() => alElegir(marca)} className="mt-0.5 size-4 accent-[#2563eb]" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[13px] font-semibold text-slate-900">{m.nombre}</span>
        <span className="text-[13px] text-slate-700">{m.pista}</span>
      </span>
    </label>
  );
}

/** Paso 5: espera una checada nueva del reloj. */
function Prueba({ reloj, alResultado }) {
  const [estado, setEstado] = useState("preparando"); // preparando | esperando | llego | sin_respuesta | error
  const [actual, setActual] = useState(null);
  const [restante, setRestante] = useState(PRUEBA.maximoMs);
  const [intento, setIntento] = useState(0);
  const foto = useRef(null);

  const buscar = useCallback(async () => {
    const lista = await cargarRelojes(reloj.idEmpresa);
    return lista.find((r) => r.clave === reloj.clave) ?? null;
  }, [reloj.idEmpresa, reloj.clave]);

  useEffect(() => {
    let vivo = true;
    let reloj5 = null;
    let cuenta = null;
    const inicio = Date.now();
    setEstado("preparando");
    (async () => {
      try {
        foto.current = await buscar();
      } catch {
        if (vivo) setEstado("error");
        return;
      }
      if (!vivo) return;
      setEstado("esperando");
      cuenta = setInterval(() => setRestante(PRUEBA.maximoMs - (Date.now() - inicio)), 1000);
      reloj5 = setInterval(async () => {
        if (Date.now() - inicio >= PRUEBA.maximoMs) {
          clearInterval(reloj5); clearInterval(cuenta);
          if (vivo) setEstado("sin_respuesta");
          return;
        }
        try {
          const ahora = await buscar();
          if (vivo && huboChecadaNueva(foto.current, ahora)) {
            clearInterval(reloj5); clearInterval(cuenta);
            setActual(ahora);
            setEstado("llego");
            alResultado?.(ahora);
          }
        } catch { /* se vuelve a intentar en 5 s */ }
      }, PRUEBA.cadaMs);
    })();
    return () => { vivo = false; clearInterval(reloj5); clearInterval(cuenta); };
  }, [buscar, intento, alResultado]);

  const r = actual ? resultadoUltimo(actual) : null;
  return (
    <div className="flex flex-col gap-4" data-prueba={estado}>
      <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-[13px] text-slate-900">
        <li>Ve al reloj y haz una checada con una persona que ya esté dada de alta en él.</li>
        <li>Quédate en esta pantalla: revisamos cada 5 segundos si llegó (hasta 3 minutos).</li>
      </ol>

      {estado === "preparando" ? <p role="status" className="m-0 flex items-center gap-2 text-[13px] text-slate-700"><Loader2 className="size-4 animate-spin" /> Preparando la prueba…</p> : null}
      {estado === "error" ? <AvisoFicha tono="error" accion={{ texto: "Volver a intentar", onClick: () => setIntento((n) => n + 1) }}>No pudimos consultar el reloj en ADAMIA.</AvisoFicha> : null}
      {estado === "esperando" ? (
        <p role="status" className="m-0 flex items-center gap-2 text-[13px] text-slate-900" data-esperando>
          <Loader2 className="size-4 animate-spin text-[#2563eb]" aria-hidden="true" />
          Esperando la checada… <span className="text-slate-500">({minSeg(restante)} restantes)</span>
        </p>
      ) : null}
      {estado === "llego" ? (
        <div role="status" className="flex flex-col gap-2" data-llego>
          <p className="m-0 flex items-center gap-2 text-[15px] font-bold text-green-700">
            <CheckCircle2 className="size-5" aria-hidden="true" /> Llegó la checada de las {horaDe(actual.ultimo_evento) ?? "—"}
          </p>
          {r.tono === "exito" ? <p className="m-0 text-[13px] text-slate-700">¡Listo! El reloj está conectado y la checada ya se registró en Asistencias.</p> : null}
          {reloj.marca === "zkteco" ? <HoraEnPrueba id={actual.id ?? reloj.id} /> : null}
          {r.tono === "info" ? <p className="m-0 text-[13px] text-slate-700">El reloj está conectado. ADAMIA la está procesando; en unos minutos se ve en Entradas y salidas.</p> : null}
          {["error", "aviso", "neutro"].includes(r.tono) ? (
            <AvisoFicha tono={r.tono === "error" ? "error" : "aviso"}>
              El reloj está conectado, pero la checada no se registró: <b>{r.texto}</b>.{r.ayuda ? ` ${r.ayuda}` : ""}
            </AvisoFicha>
          ) : null}
        </div>
      ) : null}
      {estado === "sin_respuesta" ? (
        <div className="flex flex-col gap-3" data-sin-respuesta>
          <AvisoFicha>No llegó ninguna checada en 3 minutos. Revisa esto y vuelve a intentar:</AvisoFicha>
          <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-[13px] text-slate-900" data-causas>
            {CAUSAS_SIN_CHECADA[reloj.marca].map((c) => <li key={c}>{c}</li>)}
          </ul>
          <div><BotonTexto Icono={RefreshCw} onClick={() => { setRestante(PRUEBA.maximoMs); setIntento((n) => n + 1); }}>Volver a intentar</BotonTexto></div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Props:
 *   empresas        [{ id, nombre }] que puede usar quien entra (la empresa: las de su sesión; el Admin: todas).
 *   empresaInicial  id elegido al llegar (?empresa=).
 *   claveReloj      «zkteco-5» / «hikvision-3»: abre ese reloj ya registrado en «Configurar el reloj».
 *   volver          { href, texto } de la lista.
 *   hrefEmpleados   enlace a Empleados (paso 4); null para no mostrarlo.
 *   hrefDetalle     (reloj) => URL del detalle del reloj en «Personas» (paso 4, tras enviar empleados); null sin enlace.
 */
export default function AsistenteReloj({ empresas = [], empresaInicial = null, claveReloj = null, volver, hrefEmpleados = "/panel/empleados", hrefDetalle = null }) {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const [paso, setPaso] = useState("marca");
  const [visitados, setVisitados] = useState([]);
  const [marca, setMarca] = useState(null);
  const [idEmpresa, setIdEmpresa] = useState(empresaInicial ? Number(empresaInicial) : null);
  const [serie, setSerie] = useState("");
  const [nombre, setNombre] = useState("");
  const [intentoDatos, setIntentoDatos] = useState(false);
  const [errorServidor, setErrorServidor] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [reloj, setReloj] = useState(null); // ya registrado: { clave, marca, id, serie, nombre, idEmpresa }
  const [credenciales, setCredenciales] = useState(null);
  const [generando, setGenerando] = useState(false);
  const [cargandoExistente, setCargandoExistente] = useState(Boolean(claveReloj));
  const [probado, setProbado] = useState(false);
  const alLlegar = useCallback(() => setProbado(true), []);
  const destino = useMemo(() => destinoServidor(process.env.NEXT_PUBLIC_RUTA_BACKEND), []);
  const envio = useEnviarEmpleados();

  // Sin empresa elegida (o una que no es de la lista): la primera.
  useEffect(() => {
    if (!empresas.length) return;
    if (!idEmpresa || !empresas.some((e) => e.id === idEmpresa)) setIdEmpresa(empresas[0].id);
  }, [empresas, idEmpresa]);

  // «Configurar y probar» de la lista: carga el reloj y salta a configurar.
  useEffect(() => {
    if (!claveReloj || !empresaInicial) { setCargandoExistente(false); return; }
    let vivo = true;
    cargarRelojes(empresaInicial).then((lista) => {
      if (!vivo) return;
      const r = lista.find((x) => x.clave === claveReloj);
      if (r) {
        setReloj(r); setMarca(r.marca); setSerie(r.serie); setNombre(r.nombre ?? ""); setIdEmpresa(r.idEmpresa);
        setVisitados(["marca", "datos"]); setPaso("configurar");
      }
    }).catch(() => {}).finally(() => { if (vivo) setCargandoExistente(false); });
    return () => { vivo = false; };
  }, [claveReloj, empresaInicial]);

  const ir = (clave) => {
    if (clave === "probar") setProbado(false);
    setVisitados((v) => [...new Set([...v, paso])]);
    setPaso(clave);
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  };
  const indice = ORDEN.indexOf(paso);
  const siguiente = () => ir(ORDEN[indice + 1]);
  const anterior = indice > 0 ? () => ir(ORDEN[indice - 1]) : null;
  const salir = () => router.push(volver.href);
  const nombreEmpresa = empresas.find((e) => e.id === idEmpresa)?.nombre ?? "";

  const errores = {
    serie: errorSerie(serie),
    nombre: errorNombre(nombre),
    empresa: idEmpresa ? null : "Elige la empresa.",
  };

  const registrar = async () => {
    setIntentoDatos(true);
    setErrorServidor(null);
    if (errores.serie || errores.nombre || errores.empresa) return;
    setGuardando(true);
    const s = normalizarSerie(serie);
    const n = nombre.trim() || null;
    try {
      const cuerpo = marca === "zkteco" ? { sn: s, id_empresa: idEmpresa, nombre: n } : { device_serial: s, id_empresa: idEmpresa, nombre: n };
      const { data } = await axios.post(MARCAS[marca].api, cuerpo);
      setReloj({ clave: `${marca}-${data.id}`, marca, id: data.id, serie: s, nombre: n, idEmpresa });
      enqueueSnackbar(`Reloj ${MARCAS[marca].nombre} registrado en ${nombreEmpresa || "tu empresa"}.`, { variant: "success" });
      siguiente();
    } catch (e) {
      setErrorServidor(e?.response?.status === 409
        ? "Ese número de serie ya está registrado en ADAMIA. Si es tuyo y no lo ves en tu lista, avísale a soporte."
        : errorDe(e, "No se pudo registrar el reloj. Intenta de nuevo."));
    } finally {
      setGuardando(false);
    }
  };

  const generarCredenciales = async () => {
    setGenerando(true);
    try {
      const { data } = await axios.post(`${MARCAS.hikvision.api}/${reloj.id}/credenciales`, {});
      setCredenciales(data.credentials);
    } catch (e) {
      enqueueSnackbar(errorDe(e, "No se pudieron generar las credenciales."), { variant: "error" });
    } finally {
      setGenerando(false);
    }
  };

  const terminar = () => {
    enqueueSnackbar(`«${reloj?.nombre || reloj?.serie}» quedó listo.`, { variant: "success" });
    salir();
  };

  const registrado = Boolean(reloj);
  const titulo = registrado && claveReloj ? `Configurar «${reloj.nombre || reloj.serie}»` : "Agregar reloj checador";

  let contenido = null;
  let barra = null;
  if (cargandoExistente) {
    contenido = <p role="status" className="m-0 text-[13px] text-slate-700">Cargando el reloj…</p>;
  } else if (paso === "marca") {
    contenido = (
      <SeccionFormulario titulo="¿De qué marca es tu reloj?" descripcion="ADAMIA recibe las checadas de relojes ZKTeco (por ADMS) y Hikvision (por HTTP Listening) conectados a internet." columnas={1}>
        {registrado ? <Dato etiqueta="Marca">{MARCAS[marca].nombre}</Dato> : (
          <div role="radiogroup" aria-label="Marca del reloj" className="flex flex-col gap-2">
            <Marca marca="zkteco" elegida={marca} alElegir={setMarca} />
            <Marca marca="hikvision" elegida={marca} alElegir={setMarca} />
          </div>
        )}
        <Nota>¿Otra marca? Por ahora ADAMIA solo recibe ZKTeco y Hikvision. También puedes usar el reloj de ADAMIA en una tableta.</Nota>
      </SeccionFormulario>
    );
    barra = <BarraAccionesFormulario cancelar={{ onClick: salir }} principal={{ texto: "Continuar", flecha: true, onClick: siguiente, deshabilitado: !marca, clave: "continuar" }} />;
  } else if (paso === "datos") {
    const ver = (campo) => (intentoDatos ? errores[campo] : null);
    contenido = (
      <SeccionFormulario titulo="Número de serie y nombre" descripcion={MARCAS[marca].dondeSerie} columnas="auto" maxColumnas={2}>
        {empresas.length > 1 ? (
          registrado ? <Dato etiqueta="Empresa">{nombreEmpresa}</Dato> : (
            <CampoFormulario id="reloj-empresa" etiqueta="Empresa" obligatorio error={ver("empresa")} className="col-span-full">
              {(p) => (empresas.length > 7
                ? <ListaConBuscador {...p} opciones={empresas.map((e) => ({ value: String(e.id), label: e.nombre }))} valor={idEmpresa ? String(idEmpresa) : ""} onCambio={(v) => setIdEmpresa(Number(v) || null)} vacio="Elige la empresa" buscar="Buscar empresa…" />
                : <Lista {...p} opciones={empresas.map((e) => ({ value: String(e.id), label: e.nombre }))} valor={idEmpresa ? String(idEmpresa) : ""} onCambio={(v) => setIdEmpresa(Number(v) || null)} />)}
            </CampoFormulario>
          )
        ) : null}
        {registrado ? (
          <>
            <Dato etiqueta="Número de serie"><span className="font-mono">{reloj.serie}</span></Dato>
            <Dato etiqueta="Nombre">{reloj.nombre || "Sin nombre"}</Dato>
          </>
        ) : (
          <>
            <CampoFormulario id="reloj-serie" etiqueta="Número de serie" obligatorio error={ver("serie")} ayuda="Tal como aparece en el reloj; da igual mayúsculas o minúsculas.">
              {(p) => <input {...p} value={serie} onChange={(e) => setSerie(e.target.value)} autoComplete="off" spellCheck={false} className={cn(p.className, "font-mono")} autoFocus />}
            </CampoFormulario>
            <CampoFormulario id="reloj-nombre" etiqueta="Nombre" error={ver("nombre")} ayuda="Para reconocerlo, por ejemplo «Entrada principal».">
              {(p) => <input {...p} value={nombre} maxLength={80} onChange={(e) => setNombre(e.target.value)} placeholder="Entrada principal" />}
            </CampoFormulario>
          </>
        )}
        {errorServidor ? <div className="col-span-full"><AvisoFicha tono="error">{errorServidor}</AvisoFicha></div> : null}
        {registrado && !claveReloj ? <div className="col-span-full"><Nota>El reloj ya quedó registrado. Para cambiar el nombre usa «Editar nombre» en la lista.</Nota></div> : null}
      </SeccionFormulario>
    );
    barra = <BarraAccionesFormulario cancelar={{ onClick: salir }} atras={anterior ? { onClick: anterior } : null}
      principal={registrado ? { texto: "Continuar", flecha: true, onClick: siguiente, clave: "continuar" } : { texto: "Registrar reloj", flecha: true, onClick: registrar, cargando: guardando, clave: "registrar" }} />;
  } else if (paso === "configurar") {
    const esHik = marca === "hikvision";
    contenido = (
      <>
        <SeccionFormulario titulo={`Configura tu reloj ${MARCAS[marca].nombre}`} descripcion="Los nombres del menú pueden cambiar un poco según el modelo y la versión del reloj." columnas={1}>
          <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-[13px] text-slate-900" data-menu>
            {MENU_CONFIGURAR[marca].map((t) => <li key={t}>{t}</li>)}
          </ol>
        </SeccionFormulario>
        <SeccionFormulario titulo="Valores para escribir en el reloj" descripcion="Cópialos tal cual, sin espacios." columnas={1}>
          {esHik ? (
            <div className="flex flex-col gap-3">
              {credenciales ? <AvisoFicha>Guarda la contraseña ahora: ADAMIA no la vuelve a mostrar. Si la pierdes, genera unas nuevas.</AvisoFicha> : (
                <div className="flex flex-wrap items-center gap-3" data-sin-credenciales>
                  <BotonTexto variante="primario" Icono={generando ? Loader2 : KeyRound} onClick={generarCredenciales} disabled={generando} className={generando ? "[&_svg]:animate-spin" : ""}>Generar usuario y contraseña</BotonTexto>
                  <span className="text-[13px] text-slate-700">El reloj los usa para entrar a ADAMIA.{claveReloj ? " Si ya los escribiste antes, no hace falta generar otros." : ""}</span>
                </div>
              )}
              <ValoresReloj valores={valoresConfiguracion("hikvision", destino, credenciales)} faltante="Genera el usuario y la contraseña" data-valores="hikvision" />
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <ValoresReloj valores={valoresConfiguracion("zkteco", destino)} data-valores="zkteco" />
              <Nota>El número de serie que registraste ({reloj?.serie}) es el que identifica a tu reloj: ADAMIA solo acepta checadas de relojes registrados y activos.</Nota>
            </div>
          )}
        </SeccionFormulario>
      </>
    );
    barra = <BarraAccionesFormulario cancelar={{ texto: "Salir", onClick: salir }} atras={anterior ? { onClick: anterior } : null}
      principal={{ texto: "Continuar", flecha: true, onClick: siguiente, clave: "continuar" }}
      aviso={esHik && !credenciales && !claveReloj ? "Genera el usuario y la contraseña antes de continuar." : null} />;
  } else if (paso === "personas") {
    contenido = (
      <SeccionFormulario titulo="Da de alta a las personas en el reloj" columnas={1}>
        <Nota>{PERSONAS.comun}</Nota>
        <p className="m-0 text-[13px] text-slate-900" data-personas={marca}>{PERSONAS[marca]}</p>
        <p className="m-0 text-[13px] text-slate-900">Revisa también en la ficha de cada persona (Checador y acceso) que <b>Asistencia Automática</b> esté apagada: con ella encendida ADAMIA no toma sus checadas del reloj.</p>
        {marca === "zkteco" && reloj ? (
          <div className="flex flex-col gap-2" data-enviar-empleados>
            <div><BotonTexto variante="primario" Icono={envio.enviando ? Loader2 : Send} disabled={envio.enviando} className={envio.enviando ? "[&_svg]:animate-spin" : ""}
              onClick={() => envio.pedir(reloj.idEmpresa)}>Enviar empleados al reloj</BotonTexto></div>
            <p className="m-0 text-[13px] text-slate-700">Manda a tus relojes ZKTeco activos a las personas que ya tienes en ADAMIA (con código y sin Asistencia Automática). El rostro o la huella se registran después en el reloj.</p>
            {envio.resultado ? (
              <p role="status" className="m-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] text-slate-900" data-resultado-envio>
                {envio.resultado.texto} El reloj las toma en 1 a 2 minutos.
                {hrefDetalle ? <> <a href={hrefDetalle(reloj)} target="_blank" rel="noreferrer" className="font-semibold text-[#2563eb] hover:underline" data-ver-personas>Ver su estado en «Personas»</a></> : null}
              </p>
            ) : null}
          </div>
        ) : null}
        {hrefEmpleados ? <div><BotonTexto href={hrefEmpleados} target="_blank" Icono={false}>Abrir Empleados</BotonTexto></div> : null}
        {envio.ventana}
      </SeccionFormulario>
    );
    barra = <BarraAccionesFormulario cancelar={{ texto: "Salir", onClick: salir }} atras={{ onClick: anterior }} principal={{ texto: "Continuar", flecha: true, onClick: siguiente, clave: "continuar" }} />;
  } else if (paso === "probar") {
    contenido = (
      <SeccionFormulario titulo="Prueba con una checada" descripcion={`${MARCAS[marca].nombre} · ${reloj?.serie ?? ""}${reloj?.nombre ? ` · ${reloj.nombre}` : ""}`} columnas={1}>
        {reloj ? <Prueba reloj={reloj} alResultado={alLlegar} /> : null}
      </SeccionFormulario>
    );
    // Sin checada todavía se puede terminar igual («Saltar la prueba»); cuando llega, «Terminar».
    barra = <BarraAccionesFormulario atras={{ onClick: anterior }}
      principal={probado ? { texto: "Terminar", onClick: terminar, clave: "terminar" } : { texto: "Saltar la prueba", onClick: terminar, clave: "saltar" }} />;
  }

  // Antes de registrar el reloj no se puede saltar a configurar ni a probar.
  const alElegir = (clave) => {
    if (ORDEN.indexOf(clave) >= 2 && !registrado) return;
    if (clave === "datos" && !marca) return;
    ir(clave);
  };

  return (
    <PaginaFormulario data-vista="asistente-reloj" data-paso-asistente={paso}
      encabezado={<EncabezadoFormulario volver={volver} migas={claveReloj ? "Configurar" : "Nuevo"} titulo={titulo}
        subtitulo={nombreEmpresa ? `${nombreEmpresa} · te guiamos paso a paso y al final lo pruebas con una checada.` : "Te guiamos paso a paso y al final lo pruebas con una checada."}
        estado={registrado ? { tono: "exito", texto: "Registrado" } : null} />}
      barra={barra}>
      <PasosGuiados pasos={PASOS} actual={paso} visitados={visitados} alElegir={alElegir}>
        {contenido}
      </PasosGuiados>
    </PaginaFormulario>
  );
}
