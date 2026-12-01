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
import { AYUDA, CAMPO, ETIQUETA } from "@/components/formulario/estandar";

// grande: con las etiquetas y campos del sistema de diseño (página de Permiso, dentro de data-formulario-grande).
// variante «linea» (28/11/2026, estilo ADAMIA): «Qué pasó», «Motivo» y «Goce del día» como campos EN LÍNEA con su ícono,
// en un renglón en escritorio (como los demás campos de la página). Sin ella, Asistencias y la app del empleado igual.
// variante «estandar» (01/12/2026, estándar de editar; docs/estandar-editar.md, página de Permiso): campos «en línea» de
// 36 px con la etiqueta arriba, en una grilla de 3 columnas (1 en celular): Qué pasó | Motivo | Goce del día (o
// `tercero`).
export default function CamposQuePaso({ tipos, idTipo, onTipo, motivos, par, onPar, rh = true, disabled = false, movil = false, errorMotivo = false, errorTipo = false, conVacaciones = false, grande = false, variante = "campo", tercero = null }) {
  const lista = tiposPermisoCaptura(tipos, { actual: idTipo || null, conVacaciones });
  const tipo = lista.find((t) => String(t.id) === String(idTipo)) ?? null;
  const { r, motivo, goce } = aplicado(par, tipo, motivos);
  const est = variante === "estandar";
  const linea = variante === "linea";
  const enPagina = linea || est;
  grande = grande || linea;
  return (
    <div className={est ? "grid min-w-0 grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-3" : linea ? "grid min-w-0 grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" : "flex flex-col gap-3"} data-que-paso-permiso>
      <QuePasoMotivo etiquetas movil={movil} disabled={disabled} variante={linea ? "linea" : est ? "estandar" : "campo"} tipoOpciones={opcionesTipo(lista, { conAsistencia: false })}
        tipoVacio={idTipo ? null : "Elige qué pasó…"} tipo={String(idTipo ?? "")} onTipo={onTipo}
        motivoVisible={Boolean(tipo) && r.motivoVisible} motivoOpciones={opcionesMotivo(motivos)} motivoVacio="Elige el motivo…"
        motivo={par.motivo} onMotivo={(m) => onPar({ ...par, motivo: m, texto: "", goce: null, horas: null })}
        esOtro={Boolean(motivo?.otro)} texto={par.texto} onTexto={(t) => onPar({ ...par, texto: t })} errorMotivo={errorMotivo && !motivo} grande={grande}
        errorTipo={errorTipo} ids={enPagina ? { tipo: "permiso-que-paso", motivo: "permiso-motivo" } : null} />
      {rh && tipo && goce && r.clase !== "parcial" ? (
        <div className={est ? CAMPO : linea ? "flex min-w-0 flex-col gap-1" : grande ? "flex flex-col gap-2" : "flex flex-col gap-1"} data-goce-permiso>
          <span className={est ? ETIQUETA : grande ? "text-etiqueta font-semibold text-texto-apagado" : "text-[12px] font-medium text-slate-500"}>Goce del día</span>
          <GoceMotivo goce={goce} cambia={r.goceCambia} disabled={disabled} movil={movil} grande={grande && !linea} variante={linea ? "linea" : est ? "estandar" : "campo"} onCambio={(g) => onPar({ ...par, goce: g })}
            className={enPagina ? "w-full" : r.goceCambia ? "w-full sm:w-1/2 sm:pr-1.5" : grande ? "" : "h-9"} />
          <span data-chico={grande || est ? "" : undefined} className={est ? AYUDA : grande ? "text-ayuda text-texto-secundario" : "text-[12px] text-slate-500"}>{r.clase === "ley" ? "Lo fija la ley." : r.goceCambia ? "Viene del motivo; puedes cambiarlo en este caso." : "Lo fija el motivo."}</span>
        </div>
      ) : null}
      {est && tercero ? tercero : null}
      {/* «estandar» (01/12/2026, homologación de formularios): en «Salir en medio turno» y los demás parciales no hay
          desplegable de goce; el tercer lugar del renglón lo ocupa el goce fijo del día como dato, para no dejarlo vacío. */}
      {est && tipo && r.clase === "parcial" ? (
        <div className={CAMPO} data-goce-parcial>
          <span className={ETIQUETA}>Goce del día</span>
          <span className="inline-flex min-h-9 items-center text-[13px] text-slate-900">Día con goce</span>
          <span data-chico className={AYUDA}>Las horas no trabajadas se tratan como diga el motivo{rh ? "" : " (RH lo confirma)"}.</span>
        </div>
      ) : null}
      {!est && tipo && r.clase === "parcial" && motivo ? (
        <p data-chico={grande || est ? "" : undefined} className={cn(est ? AYUDA : grande ? "m-0 text-ayuda text-texto-secundario" : "text-[12px] text-slate-500", linea && "md:col-span-2")}>Día con goce; las horas no trabajadas se tratan como diga el motivo{rh ? "" : " (RH lo confirma)"}.</p>
      ) : null}
    </div>
  );
}
