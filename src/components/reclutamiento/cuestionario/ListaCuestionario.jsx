"use client";

// Lista del Cuestionario (OT-004 · F2b, mockup aprobado): contadores contra los límites, aviso de preguntas parecidas
// («Juntar en una» / «Dejar separadas»), tabla en escritorio y tarjetas en teléfono, Subir/Bajar, Editar y Agregar.
// No sabe de dónde vienen los datos: onGuardar(lista) recibe la lista completa (cuerpos del PUT) y devuelve un error o "".
// La usan la ficha de la vacante y WhatsApp › Enlaces (CuestionarioVacante, con el servidor) y el asistente de alta (local).
import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA, TH } from "@/components/tabla/estandar/estilos";
import {
  BASE_TEXTO, CANALES, LIMITES, aCuerpo, conteos, errorLimites, mover, preguntaNueva, resumenUso, simbolo, textoTipo,
} from "@/lib/reclutamiento/cuestionario.mjs";
import EditorPregunta from "./EditorPregunta";

const TONO = { azul: "bg-blue-50 text-blue-800 ring-blue-200", verde: "bg-emerald-50 text-emerald-800 ring-emerald-200", morado: "bg-violet-50 text-violet-800 ring-violet-200" };

function Chips({ p }) {
  return (
    <div className="flex flex-wrap gap-1">
      {CANALES.filter((c) => p[c.valor]).map((c) => (
        <span key={c.valor} className={`inline-flex rounded-full px-2 py-0.5 text-[11.5px] font-semibold ring-1 ring-inset ${TONO[c.tono]}`}>{c.texto}</span>
      ))}
    </div>
  );
}

function Uso({ p }) {
  return (
    <div className="grid gap-0.5 text-[12.5px] text-gray-700">
      <span>{resumenUso(p)}</span>
      {p.uso === "criterio" && p.escala ? (
        <span aria-hidden="true" className="text-gray-500">
          {Array.from({ length: p.escala.niveles }, (_, k) => simbolo(p.escala, k + 1, p.escala.niveles)).join(" ")}
        </span>
      ) : null}
    </div>
  );
}

const detalle = (p) => `${textoTipo(p.tipo)} · ${p.obligatoria ? "Obligatoria" : "Opcional"}${p.version ? ` · versión ${p.version}` : ""}`;

export default function ListaCuestionario({
  preguntas, sugerencias = [], onGuardar, onJuntar, onCopiar, onCrearEscala, escalas = [], extra = null, cargando = false,
}) {
  const [editando, setEditando] = useState(null); // { indice, pregunta } (indice -1 = nueva)
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const c = conteos(preguntas);

  const guardarLista = async (lista) => {
    const limite = errorLimites(lista);
    if (limite) return limite;
    return (await onGuardar(lista.map(aCuerpo))) || "";
  };
  const moverA = async (i, delta) => {
    setOcupado(true);
    setError(await guardarLista(mover(preguntas, i, delta)));
    setOcupado(false);
  };
  const guardarPregunta = async (p, escalaNueva) => {
    let final = p;
    if (escalaNueva && onCrearEscala) {
      const r = await onCrearEscala({ nombre: escalaNueva.nombre, ...p.escala });
      if (r.error) return r.error;
      final = { ...p, escala: { ...p.escala, id_escala: r.escala.id } };
    }
    const lista = editando.indice < 0 ? [...preguntas, final] : preguntas.map((x, i) => (i === editando.indice ? final : x));
    const r = await guardarLista(lista);
    if (!r) setEditando(null);
    return r;
  };
  const quitar = async () => {
    const r = await guardarLista(preguntas.filter((_, i) => i !== editando.indice));
    if (!r) setEditando(null);
    return r;
  };
  const juntar = async (ids, separar) => {
    setOcupado(true);
    setError((await onJuntar(ids, separar)) || "");
    setOcupado(false);
  };
  const mueve = (i) => (
    <span className="inline-flex">
      <button type="button" aria-label={`Subir la pregunta ${i + 1}`} disabled={ocupado || i === 0} onClick={() => moverA(i, -1)}
        className="grid size-11 place-items-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 md:size-8"><ArrowUp className="size-4" aria-hidden="true" /></button>
      <button type="button" aria-label={`Bajar la pregunta ${i + 1}`} disabled={ocupado || i === preguntas.length - 1} onClick={() => moverA(i, 1)}
        className="grid size-11 place-items-center rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 md:size-8"><ArrowDown className="size-4" aria-hidden="true" /></button>
    </span>
  );

  return (
    <div className="grid gap-3" data-cuestionario="">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 min-w-0 flex-1 basis-72 text-[13px] text-gray-600">
          Una sola lista para la página de empleo, la bolsa, el asistente de WhatsApp y la entrevista.
        </p>
        <div className="flex flex-wrap gap-2">
          {onCopiar ? (
            <Button type="button" variant="outline" className="h-11 rounded-xl text-[13px] md:h-9" onClick={onCopiar}>
              <Copy className="size-4" aria-hidden="true" /> Copiar de otra vacante
            </Button>
          ) : null}
          <Button type="button" className="h-11 rounded-xl text-[13px] md:h-9" disabled={cargando} onClick={() => setEditando({ indice: -1, pregunta: preguntaNueva() })} data-agregar-pregunta="">
            <Plus className="size-4" aria-hidden="true" /> Agregar pregunta
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-gray-600" data-conteos="">
        <span>Preguntas: <b>{c.total}</b></span>
        <span>En la página: <b>{c.pagina} de {LIMITES.pagina}</b></span>
        <span>En WhatsApp: <b>{c.whatsapp} de {LIMITES.whatsapp}</b></span>
        <span>Filtros: <b>{c.filtros} de {LIMITES.filtros}</b></span>
      </div>
      {extra}
      {sugerencias.map((s) => (
        <div key={s.ids.join("-")} role="status" className="grid gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-950" data-sugerencia-juntar="">
          <p className="m-0">
            <b>Estas dos se parecen y no las juntamos solas:</b> «{s.textos[0]}» (página) y «{s.textos[1]}» (WhatsApp).
            Si las juntas, el candidato la contesta una sola vez.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="h-11 rounded-lg bg-white md:h-9" disabled={ocupado} onClick={() => juntar(s.ids, false)}>Juntar en una</Button>
            <Button type="button" variant="ghost" className="h-11 rounded-lg md:h-9" disabled={ocupado} onClick={() => juntar(s.ids, true)}>Dejar separadas</Button>
          </div>
        </div>
      ))}
      {error ? <p role="alert" className="m-0 rounded-lg bg-red-50 p-2.5 text-[13px] font-medium text-red-700">{error}</p> : null}

      <div className={`${TARJETA_TABLA} max-md:hidden`}>
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse">
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th scope="col" className={`${TH} w-12`}>#</th>
                <th scope="col" className={TH}>Pregunta</th>
                <th scope="col" className={TH}>Se pregunta en</th>
                <th scope="col" className={TH}>Uso</th>
                <th scope="col" className={`${TH} w-40`}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              <tr className={FILA}>
                <td className="text-gray-400">—</td>
                <td colSpan={4} className="!whitespace-normal text-[12.5px] text-gray-500">{BASE_TEXTO}</td>
              </tr>
              {preguntas.map((p, i) => (
                <tr key={p.id ?? `n${i}`} className={FILA} data-pregunta={p.id ?? ""}>
                  <td className="text-gray-400">{i + 1}</td>
                  <td className="!whitespace-normal">
                    <b className="block font-semibold text-gray-900">{p.texto}</b>
                    <span className="text-[12px] text-gray-500">{detalle(p)}</span>
                  </td>
                  <td><Chips p={p} /></td>
                  <td className="!whitespace-normal"><Uso p={p} /></td>
                  <td className="text-right">
                    {mueve(i)}
                    <Button type="button" variant="ghost" className="h-11 rounded-lg text-[13px] text-blue-700 md:h-8" onClick={() => setEditando({ indice: i, pregunta: p })}>
                      Editar
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-2 md:hidden" data-cuestionario-movil="">
        <p className="m-0 rounded-xl border border-gray-200 bg-white p-3 text-[12.5px] text-gray-500">{BASE_TEXTO}</p>
        {preguntas.map((p, i) => (
          <div key={p.id ?? `n${i}`} className="grid gap-2 rounded-xl border border-gray-200 bg-white p-3">
            <b className="text-[14px] font-semibold text-gray-900">{i + 1}. {p.texto}</b>
            <span className="text-[12px] text-gray-500">{detalle(p)}</span>
            <Chips p={p} />
            <Uso p={p} />
            <div className="flex items-center justify-between">
              {mueve(i)}
              <Button type="button" variant="outline" className="h-11 rounded-lg text-[13px]" onClick={() => setEditando({ indice: i, pregunta: p })}>Editar pregunta</Button>
            </div>
          </div>
        ))}
      </div>
      {!preguntas.length && !cargando ? (
        <p className="m-0 text-[13px] text-gray-500">Aún no hay preguntas propias. Agrega la primera o copia las de otra vacante.</p>
      ) : null}

      <EditorPregunta
        abierto={Boolean(editando)}
        pregunta={editando?.pregunta}
        onCerrar={() => setEditando(null)}
        onGuardar={guardarPregunta}
        onQuitar={editando && editando.indice >= 0 ? quitar : null}
        escalas={escalas}
        puedeGuardarEscala={Boolean(onCrearEscala)}
      />
    </div>
  );
}
