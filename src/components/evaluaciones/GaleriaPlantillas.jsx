"use client";
// Galería «Plantillas profesionales» de Evaluación de desempeño (15/12/2026, mockup aprobado EvaluacionPlantillas y
// EvaluacionVistaPrevia). Sustituye a la tabla «Plantillas base listas para usar». Mismo estilo que la galería de
// Encuestas de clima (TarjetaPlantilla): un catálogo para elegir se ve en tarjetas; los registros de la empresa, en tabla.
// Todo sale del servidor (GET /template-library). «Usar esta plantilla» (→ campaña nueva) y «Duplicar y editar» (→ editor) crean la copia de la
// empresa (POST /template-library/:key/copy) y abren el editor: la base nunca cambia.
// Los data-ev-* marcan lo que revisa scripts/verify-evaluaciones-plantillas.mjs.
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useEvaluations, useEvaluationQuery } from "./EvaluationContext";
import { Button, QueryState } from "./ui";
import {
  TIPO_RESPUESTA,
  chipsQuienEvalua,
  colorTipo,
  metaTarjeta,
  ordenGaleria,
  resumenCategoria,
} from "@/lib/evaluaciones/plantillas.mjs";

const CHIP = "rounded-md bg-slate-100 px-2 py-0.5 text-[13px] font-semibold text-slate-700";
// Dos botones por tarjeta: mitad y mitad si caben con su texto completo; si no (celular, tableta o tarjeta angosta), uno
// debajo del otro a todo el ancho. En celular (Button sm) miden 44 px.
const BOTONES = "mt-auto flex flex-wrap gap-2 pt-4 [&>button]:min-w-fit [&>button]:flex-1 [&>button]:px-3";

function Chips({ evaluadores }) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0" aria-label="Quién evalúa">
      {chipsQuienEvalua(evaluadores).map((t) => (
        <li key={t} className={CHIP}>
          {t}
        </li>
      ))}
    </ul>
  );
}

function Etiqueta({ p }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-[12px] font-bold uppercase tracking-wide ${colorTipo(p.type)}`}>
      {p.typeLabel}
    </span>
  );
}

function TarjetaPlantilla({ p, ocupado, alVer, alUsar }) {
  const destacada = !!p.featured;
  return (
    <article
      data-ev-plantilla-base={p.key}
      data-tarjeta-catalogo
      aria-labelledby={`ev-base-${p.key}`}
      className={`flex min-w-0 flex-col rounded-2xl border bg-white p-4 sm:p-5 ${destacada ? "border-blue-300" : "border-slate-200"}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Etiqueta p={p} />
        {destacada ? <span className="text-[13px] font-semibold text-[#1d4ed8]">{p.featured}</span> : null}
      </div>
      <h3 id={`ev-base-${p.key}`} className="mt-2.5 font-titulo text-[17px] font-bold leading-snug text-slate-900">
        {p.name}
      </h3>
      <p className="mt-1 text-[14px] leading-relaxed text-slate-600">{p.description}</p>
      <div className="mt-3">
        <Chips evaluadores={p.evaluators} />
      </div>
      <p className="mt-2.5 text-[13px] text-slate-500" data-ev-meta>
        {metaTarjeta(p)}
      </p>
      <div className={BOTONES}>
        <Button variant="outline" size="sm" onClick={() => alVer(p.key)} aria-label={`Vista previa de ${p.name}`}>
          Vista previa
        </Button>
        <Button
          variant={destacada ? "default" : "outline"}
          size="sm"
          disabled={ocupado}
          onClick={() => alUsar(p.key)}
          aria-label={`Usar esta plantilla: ${p.name}`}
        >
          Usar esta plantilla
        </Button>
      </div>
    </article>
  );
}

function VistaPrevia({ p, ocupado, alCerrar, alUsar, alDuplicar }) {
  return (
    <Dialog open={!!p} onOpenChange={(abierta) => !abierta && alCerrar()}>
      <DialogContent className="sm:max-w-[720px]" data-ev-vista-previa={p?.key}>
        {p ? (
          <>
            <DialogHeader>
              <p className="m-0 text-[12px] font-bold uppercase tracking-wide text-[#1d4ed8]">Vista previa · {p.typeLabel}</p>
              <DialogTitle className="font-titulo">{p.name}</DialogTitle>
              <DialogDescription className="text-[14px] text-slate-600">
                Así lo verá quien conteste. Al usarla se crea una copia de tu empresa que puedes editar.
              </DialogDescription>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="text-[14px] font-semibold text-slate-800">Quién evalúa</span>
                <Chips evaluadores={p.evaluators} />
              </div>
            </DialogHeader>
            <div className="flex min-w-0 flex-col">
              {p.categories.map((c, i) => (
                <section key={c.key} className="border-t border-slate-100 py-4 first:border-t-0 first:pt-0" data-ev-categoria>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <h3 className="m-0 text-[15px] font-bold text-slate-900">{c.name}</h3>
                    <span className="text-[13px] font-semibold text-slate-500">{resumenCategoria(c)}</span>
                  </div>
                  <ol className="m-0 mt-2 flex list-decimal flex-col gap-1 pl-5 text-[14px] leading-relaxed text-slate-700">
                    {c.questions.map((q) => (
                      <li key={q.text}>
                        {q.text}
                        {q.type !== "scale" && TIPO_RESPUESTA[q.type] ? (
                          <span className="ml-1.5 text-[13px] text-slate-500">({TIPO_RESPUESTA[q.type]})</span>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                  {i === 0 && p.scale?.length ? (
                    <ol className="m-0 mt-3 grid list-none grid-cols-1 gap-1.5 p-0 min-[480px]:grid-cols-5" aria-label="Escala de respuesta" data-ev-escala>
                      {p.scale.map((n) => (
                        <li
                          key={n.value}
                          title={n.description}
                          className="rounded-lg border border-slate-200 px-2 py-1.5 text-center text-[13px] text-slate-600"
                        >
                          {n.value} · {n.label}
                        </li>
                      ))}
                    </ol>
                  ) : null}
                </section>
              ))}
            </div>
            {/* En celular los botones de la ventana miden 44 px (la ventana estándar los deja en 36). */}
            <DialogFooter className="max-sm:[&>button]:h-[44px]">
              <Button variant="outline" onClick={alCerrar}>
                Cerrar
              </Button>
              <Button variant="outline" disabled={ocupado} onClick={() => alDuplicar(p.key)}>
                Duplicar y editar
              </Button>
              <Button disabled={ocupado} onClick={() => alUsar(p.key)}>
                Usar esta plantilla
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function GaleriaPlantillas() {
  const { api, perform, busy, navigate, capabilities } = useEvaluations();
  const puede = !!capabilities.flags?.canManageTemplates;
  const query = useEvaluationQuery("/template-library", {}, { enabled: puede });
  const [abierta, setAbierta] = useState(null);
  if (!puede) return null;
  const plantillas = ordenGaleria(query.data || []);
  const vista = plantillas.find((p) => p.key === abierta) || null;
  // Una plantilla de ADAMIA no entra directo a una campaña (la campaña exige una versión de la empresa): ambas acciones
  // la copian primero. (18/12/2026) «Usar esta plantilla» abre la campaña nueva con la copia elegida; «Duplicar y
  // editar» abre el editor de la copia.
  async function copiar(key, aviso) {
    const r = await perform(() => api.mutate("POST", `/template-library/${key}/copy`, {}), aviso);
    if (r?.id) setAbierta(null);
    return r?.id;
  }
  async function usar(key) {
    const id = await copiar(key, "Plantilla lista: arma tu campaña");
    if (id) navigate(`campanas/nueva?plantilla=${encodeURIComponent(id)}`);
  }
  async function duplicar(key) {
    const id = await copiar(key, "Plantilla copiada: ya puedes editarla");
    if (id) navigate(`plantillas/${id}`);
  }
  return (
    <section aria-labelledby="ev-profesionales" className="flex min-w-0 flex-col gap-3" data-ev-galeria>
      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <h2 id="ev-profesionales" className="m-0 font-titulo text-[19px] font-bold text-slate-900">
          Plantillas profesionales
        </h2>
        <span className="text-[13px] text-slate-500">Sin costo · con conductas observables, escala de 5 niveles y pesos</span>
      </div>
      <QueryState query={query}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plantillas.map((p) => (
            <TarjetaPlantilla key={p.key} p={p} ocupado={busy} alVer={setAbierta} alUsar={usar} />
          ))}
          <article
            data-ev-crear-mia
            data-tarjeta-catalogo
            aria-labelledby="ev-crear-mia"
            className="flex min-w-0 flex-col justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-4 sm:p-5"
          >
            <h3 id="ev-crear-mia" className="m-0 font-titulo text-[17px] font-bold text-slate-900">
              Crear la mía
            </h3>
            <p className="mt-1 text-[14px] leading-relaxed text-slate-600">
              Desde cero, con tus categorías y preguntas. O abre cualquier plantilla de arriba y usa «Duplicar y editar»
              para partir de ella.
            </p>
            <Button variant="outline" size="sm" className="mt-4 w-full" onClick={() => navigate("plantillas/nueva")}>
              Empezar en blanco
            </Button>
          </article>
        </div>
      </QueryState>
      <VistaPrevia p={vista} ocupado={busy} alCerrar={() => setAbierta(null)} alUsar={usar} alDuplicar={duplicar} />
    </section>
  );
}
