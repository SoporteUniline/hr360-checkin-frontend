"use client";
// Sistema › Seguridad y autenticador (/dashboard/seguridad), SOLO para el Super Admin (14/01/2027, maqueta «Super Admin
// ordenado», pestaña 3): estado del autenticador, códigos de respaldo que quedan, «Generar códigos nuevos» y «Cambiar de
// celular» (los dos piden el código actual; cambiar de celular pide después el del celular nuevo). No hay «desactivar»:
// para el Super Admin es obligatorio. /panel/seguridad (RH, dueño y usuarios con acceso) no lo muestra.
import { useCallback, useEffect, useState } from "react";
import { useSnackbar } from "notistack";
import { Download, KeyRound, Loader2, Smartphone } from "lucide-react";
import { AvisoFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";
import { etiqueta } from "@/components/tabla/estandar/estilos";
import { qrComoDataUrl } from "@/lib/qrImagen.mjs";
import {
  confirmarCambioCelular, descargarTexto, estadoAutenticador, iniciarCambioCelular, regenerarCodigos,
} from "@/lib/autenticador/api";
import { fechaCorta, leerFalla, nombreArchivoCodigos, textoCodigos } from "@/lib/autenticador/modelo.mjs";
import CodigoSeisDigitos from "./CodigoSeisDigitos";

const NOTA = "m-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] text-slate-700";

// Pide un código de 6 dígitos y llama a `alEnviar(codigo)`; muestra los intentos que quedan o el bloqueo.
function PedirCodigo({ id, texto, boton, alEnviar, alCancelar }) {
  const [codigo, setCodigo] = useState("");
  const [falla, setFalla] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (valor = codigo) => {
    if (enviando || valor.length < 6) return;
    setEnviando(true);
    setFalla(null);
    try {
      await alEnviar(valor);
    } catch (e) {
      setFalla(leerFalla(e));
      setCodigo("");
    }
    setEnviando(false);
  };
  return (
    <form onSubmit={(e) => { e.preventDefault(); void enviar(); }} className="grid max-w-md gap-3" data-pedir-codigo={id}>
      <label htmlFor={id} className="text-[13px] font-semibold text-slate-900">{texto}</label>
      <div className="justify-self-start">
        <CodigoSeisDigitos id={id} valor={codigo} onCambio={(v) => { setFalla(null); setCodigo(v); }} error={!!falla} deshabilitado={enviando || falla?.tipo === "bloqueado"} etiqueta={texto} />
      </div>
      {falla ? <AvisoFicha tono={falla.tipo === "bloqueado" ? "error" : "aviso"}>{falla.texto}</AvisoFicha> : null}
      <div className="flex flex-wrap gap-2">
        <BotonTexto type="submit" variante="primario" disabled={enviando || codigo.length < 6 || falla?.tipo === "bloqueado"}
          Icono={enviando ? Loader2 : false} className={enviando ? "[&_svg]:animate-spin" : ""}>{boton}</BotonTexto>
        <BotonTexto onClick={alCancelar}>Cancelar</BotonTexto>
      </div>
    </form>
  );
}

function CodigosNuevos({ codigos, cuenta, alTerminar }) {
  return (
    <div className="grid max-w-md gap-3" data-codigos-nuevos="">
      <p className="m-0 text-[13px] font-semibold text-slate-900">Tus códigos de respaldo nuevos (los anteriores ya no sirven):</p>
      <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 font-mono text-[13px] font-semibold text-slate-900" aria-label="Códigos de respaldo">
        {codigos.map((c) => <li key={c} className="rounded-lg bg-slate-100 px-2 py-1.5 text-center">{c}</li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
        <BotonTexto variante="primario" Icono={Download} onClick={() => descargarTexto(nombreArchivoCodigos(), textoCodigos(codigos, { cuenta }))}>Descargar .txt</BotonTexto>
        <BotonTexto onClick={alTerminar}>Listo, ya los guardé</BotonTexto>
      </div>
    </div>
  );
}

export default function SeccionAutenticador({ cuenta = "" }) {
  const { enqueueSnackbar } = useSnackbar();
  const [estado, setEstado] = useState(null);
  const [errorCarga, setErrorCarga] = useState(false);
  // null | "regenerar" | { codigos } | "cambiar" | { cambio, otpauth, clave, imagen }
  const [accion, setAccion] = useState(null);

  const cargar = useCallback(async () => {
    setErrorCarga(false);
    try {
      setEstado(await estadoAutenticador());
    } catch {
      setErrorCarga(true);
    }
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  const cerrar = () => { setAccion(null); void cargar(); };

  let cuerpo;
  if (errorCarga) {
    cuerpo = <AvisoFicha accion={{ texto: "Reintentar", onClick: () => cargar() }}>No pudimos consultar tu autenticador.</AvisoFicha>;
  } else if (!estado) {
    cuerpo = <p role="status" className="m-0 text-slate-500">Consultando…</p>;
  } else if (!estado.disponible) {
    cuerpo = <p className={NOTA} data-autenticador-no-disponible="">El autenticador se activa en cuanto se actualice la base de datos del servidor. Mientras, entras solo con tu contraseña o Face ID.</p>;
  } else if (accion === "regenerar") {
    cuerpo = (
      <PedirCodigo id="codigo-regenerar" texto="Escribe el código actual de tu app" boton="Generar códigos nuevos" alCancelar={() => setAccion(null)}
        alEnviar={async (codigo) => { const d = await regenerarCodigos(codigo); setAccion({ codigos: d.codigos_respaldo }); }} />
    );
  } else if (accion?.codigos) {
    cuerpo = <CodigosNuevos codigos={accion.codigos} cuenta={cuenta} alTerminar={cerrar} />;
  } else if (accion === "cambiar") {
    cuerpo = (
      <PedirCodigo id="codigo-cambiar" texto="Primero, el código actual (del celular de siempre)" boton="Continuar" alCancelar={() => setAccion(null)}
        alEnviar={async (codigo) => { const d = await iniciarCambioCelular(codigo); setAccion({ ...d, imagen: qrComoDataUrl(d.otpauth, { celda: 4, margen: 2 }) }); }} />
    );
  } else if (accion?.cambio) {
    cuerpo = (
      <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)]" data-cambio-celular="">
        <div className="grid justify-items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- QR generado en el navegador (data URL) */}
          <img src={accion.imagen} alt="Código QR para tu celular nuevo" width={164} height={164} className="size-[164px] rounded-xl border border-slate-200 bg-white p-1 [image-rendering:pixelated]" />
          <code className="rounded-lg bg-slate-100 px-2 py-1 text-[12px] font-semibold tracking-wider text-slate-900 [overflow-wrap:anywhere]" data-chico="">{accion.clave}</code>
        </div>
        <PedirCodigo id="codigo-celular-nuevo" texto="Escanéalo con tu celular nuevo y escribe el código que muestra" boton="Cambiar de celular" alCancelar={() => setAccion(null)}
          alEnviar={async (codigo) => { await confirmarCambioCelular(accion.cambio, codigo); enqueueSnackbar("Listo: desde ahora usa el código de tu celular nuevo.", { variant: "success" }); cerrar(); }} />
      </div>
    );
  } else {
    cuerpo = (
      <div className="grid gap-3">
        <p className="m-0 flex flex-wrap items-center gap-2 text-[13px] text-slate-900" data-estado-autenticador={estado.activo ? "activo" : "inactivo"}>
          {estado.activo
            ? <><span className={etiqueta("exito")}>Activo</span>{estado.activado_en ? <span>desde el {fechaCorta(estado.activado_en)}</span> : null}</>
            : <><span className={etiqueta("aviso")}>Sin activar</span><span>Se activa la próxima vez que entres.</span></>}
        </p>
        {estado.bloqueado ? <AvisoFicha tono="error">Bloqueado por intentos fallidos. Vuelve a intentarlo en {Math.max(1, Math.ceil(estado.segundos_bloqueo / 60))} minutos.</AvisoFicha> : null}
        {estado.activo ? (
          <ul className="m-0 grid gap-1 pl-5 text-[13px] text-slate-700">
            <li data-codigos-restantes={estado.codigos_restantes}>Quedan {estado.codigos_restantes} {estado.codigos_restantes === 1 ? "código" : "códigos"} de respaldo</li>
            <li>Generar códigos nuevos pide el código actual</li>
            <li>Cambiar de celular pide el código actual y luego el del celular nuevo</li>
          </ul>
        ) : null}
        {estado.activo && estado.codigos_restantes <= 2 ? <AvisoFicha>Te quedan pocos códigos de respaldo: genera unos nuevos.</AvisoFicha> : null}
        <p className={NOTA}>No hay botón para desactivarlo: para el Super Admin es obligatorio. Si pierdes el celular y los códigos, se reinicia desde la base de datos.</p>
      </div>
    );
  }

  const enReposo = estado?.disponible && estado.activo && !accion && !errorCarga;
  return (
    <SeccionFicha primera className="border-b border-slate-100 pb-5" id="seccion-autenticador" data-seccion-autenticador="" titulo={<span id="titulo-autenticador">Autenticador (verificación en dos pasos)</span>}
      subtitulo="Cada vez que entras: tu contraseña (o Face ID) y luego el código de 6 dígitos de tu app. Sin el código no se abre la sesión."
      acciones={enReposo ? (
        <>
          <BotonTexto Icono={KeyRound} onClick={() => setAccion("regenerar")} disabled={estado.bloqueado}>Generar códigos nuevos</BotonTexto>
          <BotonTexto Icono={Smartphone} onClick={() => setAccion("cambiar")} disabled={estado.bloqueado}>Cambiar de celular</BotonTexto>
        </>
      ) : null}>
      {cuerpo}
    </SeccionFicha>
  );
}
