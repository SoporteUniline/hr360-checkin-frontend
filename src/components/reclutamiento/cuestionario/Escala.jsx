"use client";

// Escalas configurables del Cuestionario (OT-004 · F2b, D-007): RH elige estilo (números, estrellas, caritas, puntos o
// solo etiquetas), de 2 a 10 niveles y el nombre de cada uno; puede usar una escala guardada de la empresa o guardar la
// suya. EscalaVista dibuja la escala (vista previa hoy; al calificar en la ficha, Subida 2).
import { ESTILOS, LIMITES, cambiarNiveles, simbolo } from "@/lib/reclutamiento/cuestionario.mjs";
import { CLASE_ENTRADA } from "@/components/whatsapp/controles";

export function EscalaVista({ escala, valor = 0, onElegir, etiqueta = "Calificación" }) {
  if (!escala) return null;
  const llenable = ["estrellas", "puntos"].includes(escala.estilo);
  return (
    <div className="grid gap-1">
      <div role="radiogroup" aria-label={etiqueta} className="flex flex-wrap gap-1.5" data-escala={escala.estilo}>
        {Array.from({ length: escala.niveles }, (_, k) => {
          const i = k + 1;
          const elegido = valor === i;
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={elegido}
              aria-label={`${i} · ${escala.etiquetas[k] ?? ""}`}
              title={escala.etiquetas[k]}
              disabled={!onElegir}
              onClick={() => onElegir?.(i)}
              className={`min-h-11 min-w-11 rounded-lg border px-2 text-base md:min-h-9 md:min-w-9 ${
                elegido ? "border-blue-500 bg-blue-50 font-semibold text-blue-800" : "border-gray-300 bg-white text-gray-700"
              } ${llenable && valor && i <= valor ? "text-amber-500" : ""} ${escala.estilo === "etiquetas" ? "text-[13px]" : ""} disabled:cursor-default`}
            >
              {simbolo(escala, i, valor)}
            </button>
          );
        })}
      </div>
      {valor ? <p className="m-0 text-[12.5px] text-gray-600">{escala.etiquetas[valor - 1]}</p> : null}
    </div>
  );
}

// guardar: { activo, nombre } = «Guardar como escala de la empresa» (lo resuelve quien guarda la pregunta).
export function EditorEscala({ escala, onCambiar, guardadas = [], guardar, onGuardar, error }) {
  const elegir = (id) => {
    const g = guardadas.find((x) => String(x.id) === id);
    onCambiar(g ? { estilo: g.estilo, niveles: g.niveles, etiquetas: [...g.etiquetas], id_escala: g.id } : { ...escala, id_escala: null });
  };
  const etiqueta = (i, texto) => onCambiar({ ...escala, id_escala: null, etiquetas: escala.etiquetas.map((t, k) => (k === i ? texto : t)) });
  return (
    <fieldset className="grid gap-3 rounded-xl border border-gray-200 p-3" data-editor-escala="">
      <legend className="px-1 text-sm font-semibold text-gray-800">Cómo se califica</legend>
      {guardadas.length ? (
        <label className="grid gap-1 text-[13px] text-gray-700">
          Usar una escala guardada
          <select className={`${CLASE_ENTRADA} h-11 md:h-9`} value={escala.id_escala ?? ""} onChange={(e) => elegir(e.target.value)}>
            <option value="">Escala propia de esta pregunta</option>
            {guardadas.map((g) => <option key={g.id} value={g.id}>{g.nombre}</option>)}
          </select>
        </label>
      ) : null}
      <div role="radiogroup" aria-label="Estilo de la escala" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {ESTILOS.map((e) => (
          <button
            key={e.valor}
            type="button"
            role="radio"
            aria-checked={escala.estilo === e.valor}
            onClick={() => onCambiar({ ...escala, estilo: e.valor, id_escala: null })}
            className={`grid min-h-11 gap-0.5 rounded-lg border p-2 text-left text-[12.5px] ${
              escala.estilo === e.valor ? "border-blue-500 bg-blue-50 text-blue-900" : "border-gray-300 bg-white text-gray-700"
            }`}
          >
            <b className="font-semibold">{e.texto}</b>
            <span aria-hidden="true" className="truncate">
              {[1, 2, 3].map((i) => simbolo({ ...escala, estilo: e.valor, niveles: 5, etiquetas: ["Bajo", "Medio", "Alto"] }, i, 3)).join(" ")}
            </span>
          </button>
        ))}
      </div>
      <label className="grid max-w-[220px] gap-1 text-[13px] text-gray-700">
        Niveles
        <select className={`${CLASE_ENTRADA} h-11 md:h-9`} value={escala.niveles} onChange={(e) => onCambiar(cambiarNiveles(escala, Number(e.target.value)))}>
          {Array.from({ length: LIMITES.niveles[1] - LIMITES.niveles[0] + 1 }, (_, i) => i + LIMITES.niveles[0]).map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        {escala.etiquetas.map((t, i) => (
          <label key={i} className="flex items-center gap-2">
            <span aria-hidden="true" className="w-8 shrink-0 text-center text-base">{escala.estilo === "etiquetas" ? i + 1 : simbolo(escala, i + 1, i + 1)}</span>
            <input className={`${CLASE_ENTRADA} h-11 md:h-9`} value={t} maxLength={40} aria-label={`Nombre del nivel ${i + 1}`} onChange={(e) => etiqueta(i, e.target.value)} />
          </label>
        ))}
      </div>
      <div className="grid gap-1.5 rounded-lg bg-gray-50 p-2.5">
        <span className="text-[12.5px] text-gray-500">Así se verá al calificar:</span>
        <EscalaVista escala={escala} valor={Math.ceil(escala.niveles * 0.7)} etiqueta="Vista previa de la escala" />
      </div>
      {error ? <p className="m-0 text-[12.5px] font-medium text-red-700">{error}</p> : null}
      {onGuardar ? (
        <div className="grid gap-2">
          <label className="flex min-h-11 items-center gap-2 text-[13px] text-gray-800 md:min-h-8">
            <input type="checkbox" className="size-4" checked={guardar.activo} onChange={(e) => onGuardar({ ...guardar, activo: e.target.checked })} />
            Guardar como escala de la empresa para usarla en otras preguntas
          </label>
          {guardar.activo ? (
            <input className={`${CLASE_ENTRADA} h-11 md:h-9`} value={guardar.nombre} maxLength={80} placeholder="Nombre de la escala (ej. Caritas 3)"
              aria-label="Nombre de la escala" onChange={(e) => onGuardar({ ...guardar, nombre: e.target.value })} />
          ) : null}
        </div>
      ) : null}
    </fieldset>
  );
}
