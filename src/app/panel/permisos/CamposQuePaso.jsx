"use client";

// Permisos (RH y empleado): el mismo par «Qué pasó» + «Motivo» que Asistencias (components/asistencia/QuePasoMotivo).
// Qué pasó: Inasistencia, Entrada tarde, Salida temprano, Salir en medio turno (y los que el catálogo marque como permiso).
// El motivo es obligatorio (sin motivo no hay permiso) salvo en los días de ley. El goce viene del motivo: RH lo cambia
// solo si el motivo «se cambia al aplicar» (si no, 🔒); el empleado no elige goce (rh = false). En los parciales el día
// es con goce y las horas se tratan como diga el motivo (se eligen en «Horas no trabajadas» de CamposPermisoHoras).
// Reglas en lib/asistencia/quePasoMotivo.mjs.
import QuePasoMotivo, { GoceMotivo } from "@/components/asistencia/QuePasoMotivo";
import { aplicado, opcionesMotivo, opcionesTipo, tiposPermisoCaptura } from "@/lib/asistencia/quePasoMotivo.mjs";
import { cn } from "@/lib/utils";

// grande: con las etiquetas y campos del sistema de diseño (página de Permiso, dentro de data-formulario-grande).
// variante «linea» (28/11/2026, estilo ADAMIA): «Qué pasó», «Motivo» y «Goce del día» como campos EN LÍNEA con su ícono,
// en un renglón en escritorio (como los demás campos de la página). Sin ella, Asistencias y la app del empleado igual.
export default function CamposQuePaso({ tipos, idTipo, onTipo, motivos, par, onPar, rh = true, disabled = false, movil = false, errorMotivo = false, errorTipo = false, conVacaciones = false, grande = false, variante = "campo" }) {
  const lista = tiposPermisoCaptura(tipos, { actual: idTipo || null, conVacaciones });
  const tipo = lista.find((t) => String(t.id) === String(idTipo)) ?? null;
  const { r, motivo, goce } = aplicado(par, tipo, motivos);
  const linea = variante === "linea";
  grande = grande || linea;
  return (
    <div className={linea ? "grid min-w-0 grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : "flex flex-col gap-3"} data-que-paso-permiso>
      <QuePasoMotivo etiquetas movil={movil} disabled={disabled} variante={linea ? "linea" : "campo"} tipoOpciones={opcionesTipo(lista, { conAsistencia: false })}
        tipoVacio={idTipo ? null : "Elige qué pasó…"} tipo={String(idTipo ?? "")} onTipo={onTipo}
        motivoVisible={Boolean(tipo) && r.motivoVisible} motivoOpciones={opcionesMotivo(motivos)} motivoVacio="Elige el motivo…"
        motivo={par.motivo} onMotivo={(m) => onPar({ ...par, motivo: m, texto: "", goce: null, horas: null })}
        esOtro={Boolean(motivo?.otro)} texto={par.texto} onTexto={(t) => onPar({ ...par, texto: t })} errorMotivo={errorMotivo && !motivo} grande={grande}
        errorTipo={errorTipo} ids={linea ? { tipo: "permiso-que-paso", motivo: "permiso-motivo" } : null} />
      {rh && tipo && goce && r.clase !== "parcial" ? (
        <div className={linea ? "flex min-w-0 flex-col gap-1" : grande ? "flex flex-col gap-2" : "flex flex-col gap-1"} data-goce-permiso>
          <span className={grande ? "text-etiqueta font-semibold text-texto-apagado" : "text-[12px] font-medium text-slate-500"}>Goce del día</span>
          <GoceMotivo goce={goce} cambia={r.goceCambia} disabled={disabled} movil={movil} grande={grande && !linea} variante={linea ? "linea" : "campo"} onCambio={(g) => onPar({ ...par, goce: g })}
            className={linea ? "w-full" : r.goceCambia ? "w-full sm:w-1/2 sm:pr-1.5" : grande ? "" : "h-9"} />
          <span data-chico={grande ? "" : undefined} className={grande ? "text-ayuda text-texto-secundario" : "text-[12px] text-slate-500"}>{r.clase === "ley" ? "Lo fija la ley." : r.goceCambia ? "Viene del motivo; puedes cambiarlo en este caso." : "Lo fija el motivo."}</span>
        </div>
      ) : null}
      {tipo && r.clase === "parcial" && motivo ? (
        <p data-chico={grande ? "" : undefined} className={cn(grande ? "m-0 text-ayuda text-texto-secundario" : "text-[12px] text-slate-500", linea && "md:col-span-2")}>Día con goce; las horas no trabajadas se tratan como diga el motivo{rh ? "" : " (RH lo confirma)"}.</p>
      ) : null}
    </div>
  );
}
