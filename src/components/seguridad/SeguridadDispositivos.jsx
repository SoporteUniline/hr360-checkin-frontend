"use client";
// «Seguridad: dispositivos y Face ID» (25/11/2026): las passkeys de la cuenta (renombrar, quitar, activar aquí) y las
// sesiones abiertas (cerrar una o todas). La misma pantalla para RH/dueño (/panel/seguridad, /dashboard/seguridad) y
// para el empleado (/empleado/panel/seguridad). Ver docs/passkeys-sesiones.md.
// (01/12/2026, homologación: docs/homologacion.md) Secciones planas a todo el ancho (SeccionFicha, 13 px) en lugar de
// tarjetas; las passkeys y las sesiones en tablas del estándar con «Renombrar», «Quitar» y «Cerrar sesión» en la columna
// de acciones (AccionesFila); los avisos en AvisoFicha y los botones con texto de 36 px (BotonTexto). Las ventanas de
// confirmación se quedan. Mismas llamadas y la misma lógica (también en /empleado/panel/seguridad).
import { useCallback, useEffect, useState } from "react";
import { useSnackbar } from "notistack";
import { Loader2, LogOut, ShieldCheck } from "lucide-react";
import { AvisoFicha, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { CLASE_CONTROL } from "@/components/formulario";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/context/AuthContext";
import {
  activarPasskey, cerrarSesionPorId, cerrarTodasLasSesiones, listarPasskeys, listarSesiones, quitarPasskey, renombrarPasskey,
} from "@/lib/passkeys/api";
import { fechaCorta, marcarActivada, marcarQuitada, mensajeFalla, nombreMetodo, RUTA_LOGIN_SESION_CERRADA } from "@/lib/passkeys/modelo.mjs";
import usePlataforma, { passkeysBloqueadasEnApp } from "./usePlataforma";
import { IconoMetodo } from "./OfertaPasskey";

// Tabla del estándar: primera columna fija y las acciones a la derecha.
function Tabla({ etiqueta: nombre, columnas, children }) {
  return (
    <div className={TARJETA_TABLA} role="region" aria-label={nombre}>
      <div className={DESPLAZA_TABLA}>
        <table className="w-full min-w-[560px] border-collapse">
          <thead>
            <tr className={FILA_ENCABEZADO}>
              {columnas.map((c, i) => <th key={c} scope="col" className={i === 0 ? TH_NOMBRE : TH}>{c}</th>)}
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}
const NOTA = "m-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] text-slate-700";
const almacenLocal = () => {
  try { return window.localStorage; } catch { return null; }
};

function Confirmar({ abierto, titulo, texto, accion, peligro = true, onConfirmar, onCerrar }) {
  return (
    <AlertDialog open={abierto} onOpenChange={(v) => { if (!v) onCerrar(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{texto}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11">Cancelar</AlertDialogCancel>
          <AlertDialogAction className={`min-h-11 ${peligro ? "bg-red-600 text-white hover:bg-red-700" : ""}`} onClick={onConfirmar}>{accion}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function FilaPasskey({ p, plataforma, onRenombrar, onQuitar }) {
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState(p.nombre);
  const [guardando, setGuardando] = useState(false);
  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    const ok = await onRenombrar(p, nombre);
    setGuardando(false);
    if (ok) setEditando(false);
  };
  return (
    <tr className={FILA} data-passkey={p.id}>
      <td className={CELDA_NOMBRE}>
        {editando ? (
          <form onSubmit={guardar} className="flex items-center gap-2">
            <label className="sr-only" htmlFor={`nombre-passkey-${p.id}`}>Nombre del dispositivo</label>
            <input id={`nombre-passkey-${p.id}`} value={nombre} maxLength={80} autoFocus onChange={(e) => setNombre(e.target.value)}
              className={`${CLASE_CONTROL} w-56 font-normal`} />
            <BotonTexto type="submit" variante="primario" disabled={guardando} Icono={guardando ? Loader2 : false} className={guardando ? "[&_svg]:animate-spin" : ""}>Guardar</BotonTexto>
            <BotonTexto onClick={() => { setNombre(p.nombre); setEditando(false); }}>Cancelar</BotonTexto>
          </form>
        ) : (
          <span className="inline-flex items-center gap-2">
            <IconoMetodo plataforma={plataforma} className="size-4 shrink-0 text-[#2563eb]" />
            <span className="max-w-[260px] truncate" title={p.nombre}>{p.nombre}</span>
          </span>
        )}
      </td>
      <td>{fechaCorta(p.creado_en)}</td>
      <td>{fechaCorta(p.ultimo_uso_en)}</td>
      <td className={CELDA_ACCIONES}>
        <AccionesFila acciones={[
          { accion: "editar", etiqueta: `Renombrar ${p.nombre}`, onClick: () => setEditando(true), disabled: editando },
          { accion: "eliminar", etiqueta: `Quitar ${p.nombre}`, onClick: () => onQuitar(p) },
        ]} />
      </td>
    </tr>
  );
}

export default function SeguridadDispositivos({ encabezado = null }) {
  const { dataUser, logout } = useAuth();
  const { enqueueSnackbar } = useSnackbar();
  const plataforma = usePlataforma();
  const metodo = nombreMetodo(plataforma);
  const [passkeys, setPasskeys] = useState(null);
  const [sesiones, setSesiones] = useState(null);
  const [aviso, setAviso] = useState(null); // passkeys no disponibles o sin identidad
  const [errorCarga, setErrorCarga] = useState(false);
  const [activando, setActivando] = useState(false);
  const [errorActivar, setErrorActivar] = useState(null);
  const [enAppSinPasskeys, setEnAppSinPasskeys] = useState(false);
  useEffect(() => setEnAppSinPasskeys(passkeysBloqueadasEnApp()), []);
  const [confirmar, setConfirmar] = useState(null);

  const cargar = useCallback(async () => {
    setErrorCarga(false);
    const [p, s] = await Promise.allSettled([listarPasskeys(), listarSesiones()]);
    if (p.status === "fulfilled") {
      setPasskeys(p.value.passkeys || []);
      setAviso(p.value.sin_identidad ? "Para administrar Face ID o huella vuelve a iniciar sesión con tu contraseña." : null);
    } else {
      setPasskeys([]);
      const codigo = p.reason?.response?.data?.code;
      if (codigo === "PASSKEYS_NO_DISPONIBLE") setAviso(p.reason.response.data.error);
      else setErrorCarga(true);
    }
    if (s.status === "fulfilled") setSesiones(s.value.sesiones || []);
    else { setSesiones([]); setErrorCarga(true); }
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  // El servidor ya cerró esta sesión: se sale (borra el token y lo guardado del reloj) y se va al login con aviso.
  const salirPorCierre = () => logout(RUTA_LOGIN_SESION_CERRADA);

  const activar = async () => {
    setActivando(true);
    setErrorActivar(null);
    try {
      await activarPasskey();
      marcarActivada(almacenLocal(), dataUser);
      enqueueSnackbar(`Listo: ya puedes entrar con ${metodo} en este dispositivo.`, { variant: "success" });
      await cargar();
    } catch (e) {
      setErrorActivar(mensajeFalla(e, { plataforma, accion: "activar" }));
    } finally {
      setActivando(false);
    }
  };

  const renombrar = async (p, nombre) => {
    try {
      await renombrarPasskey(p.id, nombre);
      await cargar();
      return true;
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.error || "No se pudo cambiar el nombre.", { variant: "error" });
      return false;
    }
  };

  const quitar = async (p) => {
    try {
      const r = await quitarPasskey(p.id);
      if ((passkeys || []).length <= 1) marcarQuitada(almacenLocal(), dataUser);
      if (r.cerro_esta_sesion) return salirPorCierre();
      enqueueSnackbar(`Quitaste «${p.nombre}»${r.sesiones_cerradas ? " y se cerraron sus sesiones" : ""}.`, { variant: "success" });
      await cargar();
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.error || "No se pudo quitar.", { variant: "error" });
    }
  };

  const cerrarUna = async (s) => {
    if (s.actual) return logout();
    try {
      await cerrarSesionPorId(s.id);
      enqueueSnackbar(`Se cerró la sesión en ${s.dispositivo || "ese dispositivo"}.`, { variant: "success" });
      await cargar();
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.error || "No se pudo cerrar la sesión.", { variant: "error" });
    }
  };

  const cerrarTodas = async () => {
    try {
      await cerrarTodasLasSesiones();
      salirPorCierre();
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.error || "No se pudieron cerrar las sesiones.", { variant: "error" });
    }
  };

  return (
    <div className="w-full space-y-5 text-[13px] text-slate-700" data-vista="seguridad-dispositivos">
      {encabezado}
      {errorCarga ? (
        <AvisoFicha accion={{ texto: "Reintentar", onClick: () => cargar() }}>No pudimos consultar toda la información.</AvisoFicha>
      ) : null}

      <SeccionFicha primera id="seccion-passkeys" aria-labelledby="titulo-passkeys" titulo={<span id="titulo-passkeys">Face ID, huella y passkeys</span>}
        subtitulo="Entra sin contraseña desde los dispositivos que actives. Tu cara o tu huella nunca salen de tu teléfono: ADAMIA solo guarda una llave pública."
        acciones={!aviso && !enAppSinPasskeys ? (
          <BotonTexto variante="primario" onClick={activar} disabled={activando} Icono={activando ? Loader2 : false} className={activando ? "[&_svg]:animate-spin" : ""}>
            {activando ? null : <IconoMetodo plataforma={plataforma} className="size-4" />}
            Activar en este dispositivo
          </BotonTexto>
        ) : null}>
        <div className="grid gap-3">
          {enAppSinPasskeys && !aviso ? (
            <p role="status" data-passkeys-app className={NOTA}>
              En la app de ADAMIA llega en la próxima versión. Mientras, actívalo desde el navegador de tu celular o de tu computadora en adamia.com.mx.
            </p>
          ) : null}
          {errorActivar ? <AvisoFicha>{errorActivar}</AvisoFicha> : null}
          {aviso ? <p role="status" className={NOTA}>{aviso}</p> : null}
          {passkeys === null ? (
            <p role="status" className="m-0 text-slate-500">Consultando…</p>
          ) : passkeys.length === 0 ? (
            !aviso ? <p className={NOTA}>Aún no activas {metodo === "passkey" ? "Face ID, huella ni passkeys" : metodo} en ningún dispositivo.</p> : null
          ) : (
            <Tabla etiqueta="Dispositivos con Face ID, huella o passkey" columnas={["Dispositivo", "Agregado", "Último uso"]}>
              {passkeys.map((p) => (
                <FilaPasskey key={p.id} p={p} plataforma={plataforma} onRenombrar={renombrar}
                  onQuitar={(x) => setConfirmar({ tipo: "passkey", x })} />
              ))}
            </Tabla>
          )}
        </div>
      </SeccionFicha>

      <SeccionFicha id="seccion-sesiones" titulo={<span id="titulo-sesiones">Sesiones abiertas</span>}
        subtitulo="Dispositivos donde tu cuenta está abierta. Si no reconoces alguno, ciérralo y cambia tu contraseña."
        acciones={<BotonTexto variante="peligro" Icono={ShieldCheck} onClick={() => setConfirmar({ tipo: "todas" })}>Cerrar sesión en todos mis dispositivos</BotonTexto>}>
        {sesiones === null ? (
          <p role="status" className="m-0 text-slate-500">Consultando…</p>
        ) : sesiones.length === 0 ? (
          <p className={NOTA}>No hay otras sesiones registradas. Las sesiones se registran desde que entras de nuevo.</p>
        ) : (
          <Tabla etiqueta="Sesiones abiertas" columnas={["Dispositivo", "Cómo entró", "Último uso"]}>
            {sesiones.map((s) => (
              <tr key={s.id} className={FILA} data-sesion={s.id}>
                <td className={CELDA_NOMBRE}>
                  <span className="inline-flex items-center gap-2">
                    <span className="max-w-[260px] truncate" title={s.dispositivo || "Dispositivo"}>{s.dispositivo || "Dispositivo"}</span>
                    {s.actual ? <span className={etiqueta("exito")}>Este dispositivo</span> : null}
                  </span>
                </td>
                <td>{s.via === "passkey" ? `Entró con ${metodo === "passkey" ? "passkey" : metodo}` : "Entró con contraseña"}</td>
                <td>{fechaCorta(s.ultimo_uso_en)}</td>
                <td className={CELDA_ACCIONES}>
                  <AccionesFila acciones={[{
                    accion: "cerrar", Icono: LogOut, tono: s.actual ? "azul" : "rojo",
                    etiqueta: s.actual ? "Cerrar sesión" : `Cerrar sesión en ${s.dispositivo || "ese dispositivo"}`,
                    onClick: () => (s.actual ? cerrarUna(s) : setConfirmar({ tipo: "sesion", x: s })),
                  }]} />
                </td>
              </tr>
            ))}
          </Tabla>
        )}
      </SeccionFicha>

      <Confirmar
        abierto={confirmar?.tipo === "passkey"}
        titulo={`¿Quitar «${confirmar?.x?.nombre ?? ""}»?`}
        texto="Ya no podrás entrar con ese dispositivo sin contraseña y se cerrarán las sesiones que se abrieron con él."
        accion="Quitar"
        onCerrar={() => setConfirmar(null)}
        onConfirmar={() => { const x = confirmar.x; setConfirmar(null); void quitar(x); }}
      />
      <Confirmar
        abierto={confirmar?.tipo === "sesion"}
        titulo={`¿Cerrar la sesión en ${confirmar?.x?.dispositivo ?? "ese dispositivo"}?`}
        texto="Ese dispositivo tendrá que volver a entrar."
        accion="Cerrar sesión"
        onCerrar={() => setConfirmar(null)}
        onConfirmar={() => { const x = confirmar.x; setConfirmar(null); void cerrarUna(x); }}
      />
      <Confirmar
        abierto={confirmar?.tipo === "todas"}
        titulo="¿Cerrar sesión en todos tus dispositivos?"
        texto="Se cerrarán todas tus sesiones, incluida esta. Tendrás que volver a entrar en cada dispositivo."
        accion="Cerrar todas"
        onCerrar={() => setConfirmar(null)}
        onConfirmar={() => { setConfirmar(null); void cerrarTodas(); }}
      />
    </div>
  );
}
