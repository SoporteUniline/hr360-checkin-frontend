"use client";

// WhatsApp propio por empresa (OT-006, decisión del dueño 21/12/2026): el asistente de contratación ya no usa el número
// de ADAMIA. La empresa toca «Conectar mi WhatsApp», entra con Facebook en Hades, elige su número y regresa aquí
// (?conectar=1&conexion_id=…), donde el API confirma con Hades que la conexión es suya. También se desconecta desde aquí.
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { enqueueSnackbar } from "notistack";
import { AlertTriangle, MessageCircle, PhoneOff, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatearTelefono } from "@/lib/whatsapp/telefono.mjs";
import { mensajeErrorApi } from "@/lib/whatsapp/reglas.mjs";
import { leerRegreso, sinRegreso, textoConexion } from "@/lib/whatsapp/conexion.mjs";
import { confirmarConexion, desconectarWhatsapp, pedirEnlaceConexion } from "./api";

const TONO = {
  verde: "bg-emerald-50 text-emerald-700",
  ambar: "bg-amber-50 text-amber-800",
  rojo: "bg-red-50 text-red-700",
  gris: "bg-gray-100 text-gray-600",
};

// Botón que pide el enlace a ADAMIA y abre Hades en la misma pestaña (Hades regresa aquí al terminar).
function BotonConectar({ idEmpresa, texto }) {
  const [abriendo, setAbriendo] = useState(false);
  const [error, setError] = useState("");
  const conectar = async () => {
    setAbriendo(true);
    setError("");
    try {
      const r = await pedirEnlaceConexion(idEmpresa);
      window.location.assign(r.url);
    } catch (e) {
      setError(mensajeErrorApi(e, "No se pudo abrir el enlace para conectar WhatsApp. Intenta de nuevo."));
      setAbriendo(false);
    }
  };
  return (
    <div className="grid justify-items-center gap-2">
      <Button type="button" onClick={conectar} loading={abriendo} data-conectar-wa="" className="h-11 rounded-full px-5 text-sm font-semibold">
        <Smartphone className="size-4" aria-hidden="true" /> {texto}
      </Button>
      {error ? <p role="alert" className="max-w-sm text-[13px] font-medium text-red-700">{error}</p> : null}
    </div>
  );
}

// Panel de la bandeja cuando el WhatsApp de la empresa no está activo.
export function PanelConectar({ conexion, idEmpresa, extra }) {
  const t = textoConexion(conexion);
  const Icono = t.tono === "rojo" || t.tono === "ambar" ? AlertTriangle : MessageCircle;
  return (
    <div className="grid max-w-md justify-items-center" data-estado-conexion={conexion?.estado ?? "sin_conectar"}>
      <span className={`grid size-14 place-items-center rounded-2xl ${TONO[t.tono] ?? TONO.verde}`}><Icono className="size-7" aria-hidden="true" /></span>
      <h2 className="mt-4 text-lg font-bold text-gray-900">{t.titulo}</h2>
      {t.texto ? <p className="mt-1 text-sm text-gray-600">{t.texto}</p> : null}
      {t.puedeConectar && idEmpresa ? <div className="mt-4"><BotonConectar idEmpresa={idEmpresa} texto={t.boton} /></div> : null}
      {extra}
    </div>
  );
}

// Al volver de Hades: confirma UNA vez, limpia la URL y avisa. onListo recarga el estado de la bandeja.
export function useRegresoConexion({ onListo }) {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const hecho = useRef(false);
  const [confirmando, setConfirmando] = useState(false);
  useEffect(() => {
    const regreso = leerRegreso(params);
    if (!regreso || hecho.current) return;
    hecho.current = true;
    const empresa = Number(params.get("empresa")) || null;
    const limpiar = () => router.replace(sinRegreso(pathname, params), { scroll: false });
    if (!regreso.conexionId || !empresa) {
      enqueueSnackbar("No se completó la conexión de WhatsApp. Vuelve a intentarlo.", { variant: "warning" });
      limpiar();
      return;
    }
    setConfirmando(true);
    confirmarConexion(empresa, regreso.conexionId)
      .then((r) => enqueueSnackbar(r?.numero ? `WhatsApp conectado: ${formatearTelefono(r.numero)}.` : "WhatsApp conectado.", { variant: "success" }))
      .catch((e) => enqueueSnackbar(mensajeErrorApi(e, "No se pudo confirmar la conexión de WhatsApp. Intenta de nuevo."), { variant: "error" }))
      .finally(() => {
        setConfirmando(false);
        limpiar();
        onListo?.(empresa);
      });
  }, [params, pathname, router, onListo]);
  return confirmando;
}

// «Número»: muestra el número conectado y permite desconectarlo (con confirmación).
export function BotonNumero({ numero, idEmpresa, onCambio }) {
  const [abierto, setAbierto] = useState(false);
  const [paso, setPaso] = useState("ver");
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState("");
  const cerrar = () => { if (!trabajando) { setAbierto(false); setPaso("ver"); setError(""); } };
  const desconectar = async () => {
    setTrabajando(true);
    setError("");
    try {
      await desconectarWhatsapp(idEmpresa);
      enqueueSnackbar("WhatsApp desconectado. El asistente dejó de contestar.", { variant: "success" });
      setAbierto(false);
      setPaso("ver");
      await onCambio?.();
    } catch (e) {
      setError(mensajeErrorApi(e, "No se pudo desconectar. Tu WhatsApp sigue conectado; intenta de nuevo."));
    } finally {
      setTrabajando(false);
    }
  };
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="inline-flex min-h-11 items-center font-semibold text-[#008069] underline underline-offset-2 lg:min-h-0" data-boton-numero="">
        Número
      </button>
      <Dialog open={abierto} onOpenChange={(v) => (v ? setAbierto(true) : cerrar())}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{paso === "confirmar" ? "¿Desconectar tu WhatsApp?" : "WhatsApp de tu empresa"}</DialogTitle>
            <DialogDescription>
              {paso === "confirmar"
                ? "El asistente dejará de contestar y no podrás escribir a tus candidatos desde ADAMIA hasta que lo vuelvas a conectar. Tus chats se conservan."
                : "Tus candidatos escriben a este número y el asistente contesta en nombre de tu empresa."}
            </DialogDescription>
          </DialogHeader>
          {paso === "ver" ? <p className="text-lg font-semibold tabular-nums text-gray-900">{numero ? formatearTelefono(numero) : "—"}</p> : null}
          {error ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
          <DialogFooter>
            {paso === "ver" ? (
              <>
                <Button type="button" variant="outline" onClick={() => setPaso("confirmar")} className="h-11 md:h-9"><PhoneOff className="size-4" aria-hidden="true" /> Desconectar</Button>
                <Button type="button" onClick={cerrar} className="h-11 md:h-9">Listo</Button>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={() => setPaso("ver")} disabled={trabajando} className="h-11 md:h-9">Cancelar</Button>
                <Button type="button" variant="destructive" onClick={desconectar} loading={trabajando} className="h-11 md:h-9">Sí, desconectar</Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
