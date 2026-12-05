"use client";

// (05/12/2026) Asistente «Nueva nómina» (maqueta aprobada «Nómina en 3 pasos»). Pasos arriba (clic para ir), el contenido
// del paso y, en el paso 2, «Así se pagaría hoy» a la derecha (abajo en celular). El estado vive en la URL
// (lib/nomina/asistente.mjs) y esa misma URL es el `volver` de los enlaces que salen a otras pantallas.
// Backend: GET /checador/nomina/periodos/previa y /pendientes (solo lectura) y POST /checador/nomina/periodos (crear).
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import axios from "@/lib/axios";
import { EncabezadoPagina } from "@/components/formulario";
import { SelectorEmpresa, useEmpresaNomina } from "@/components/nomina/comun";
import { PASOS, errorFechas, leerEstado, textoPendientes, textoPeriodo, urlAsistente } from "@/lib/nomina/asistente.mjs";
import PasoFechas from "./PasoFechas";
import PasoRevisar from "./PasoRevisar";
import PasoGenerar from "./PasoGenerar";
import DialogoRevisarSueldos from "./DialogoRevisarSueldos";

const get = (url) => axios.get(url).then((r) => r.data);
const hoy = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());

// «Dejar así» (falta confirmada, retardo que se queda…) no se guarda en el servidor: es una marca de quien revisa, en la
// sesión de este navegador y por periodo, para que recargar o volver de Asistencias no la pierda.
function useMarcas(clave) {
  const [marcas, setMarcas] = useState({});
  useEffect(() => {
    try { setMarcas(JSON.parse(sessionStorage.getItem(clave) ?? "{}") ?? {}); } catch { setMarcas({}); }
  }, [clave]);
  const marcar = useCallback((k, texto) => {
    setMarcas((m) => {
      const n = { ...m };
      if (texto) n[k] = texto; else delete n[k];
      try { sessionStorage.setItem(clave, JSON.stringify(n)); } catch { /* sin almacenamiento */ }
      return n;
    });
  }, [clave]);
  return [marcas, marcar];
}

export default function AsistenteNomina() {
  const params = useSearchParams();
  const router = useRouter();
  const estado = useMemo(() => leerEstado(params, hoy()), [params]);
  const empresa = useEmpresaNomina(estado.empresa ?? null);
  const idEmpresa = empresa.idEmpresa;
  const actual = urlAsistente({ ...estado, empresa: idEmpresa ?? estado.empresa ?? null });
  const ir = (cambios, { reemplazar = false } = {}) => {
    const u = urlAsistente({ ...estado, empresa: idEmpresa ?? null, ...cambios });
    if (reemplazar) router.replace(u, { scroll: false });
    else router.push(u);
  };
  const errFechas = errorFechas(estado);
  const consulta = !errFechas && idEmpresa
    ? new URLSearchParams({ empresa: String(idEmpresa), periodicidad: estado.periodicidad, desde: estado.desde, hasta: estado.hasta }).toString() : null;
  const previa = useSWR(consulta ? `/checador/nomina/periodos/previa?${consulta}` : null, get, { keepPreviousData: true, revalidateOnFocus: false });
  const pendientes = useSWR(consulta && estado.paso >= 2 ? `/checador/nomina/periodos/pendientes?${consulta}` : null, get, { keepPreviousData: true });
  const [marcas, marcar] = useMarcas(`adamia:nomina-nueva:${idEmpresa}:${estado.periodicidad}:${estado.desde}:${estado.hasta}`);
  // Lo resuelto aquí con un clic (para mostrarlo como hecho, con «Deshacer» si se puede). Se reinicia al cambiar fechas.
  const [hechos, setHechos] = useState({});
  useEffect(() => { setHechos({}); }, [consulta]);
  const [revisarSueldos, setRevisarSueldos] = useState(false);

  const lista = pendientes.data?.pendientes ?? [];
  const sinResolver = lista.filter((p) => !marcas[p.clave] && !hechos[p.clave]);
  const sueldos = previa.data?.sueldos_por_revisar ?? [];
  const pasoListo = (n) => n === 1 || !errFechas;
  const subtitulo = {
    1: textoPeriodo(estado),
    2: pendientes.data ? textoPendientes(sinResolver.length) : "Solo lo pendiente del periodo",
    3: "Calcula y crea el borrador",
  };

  return (
    <div className="space-y-5" data-estilo="adamia" data-asistente-nomina data-paso={estado.paso}>
      <EncabezadoPagina
        volver={{ href: "/panel/nomina/nominas", texto: "Nóminas" }}
        titulo="Nueva nómina"
        descripcion="En tres pasos: eliges las fechas, revisas solo lo pendiente de la asistencia y generas el borrador."
        acciones={<SelectorEmpresa {...empresa} setIdEmpresa={(id) => { empresa.setIdEmpresa(id); router.replace(urlAsistente({ ...estado, empresa: id }), { scroll: false }); }} />}
      />

      <nav aria-label="Pasos de la nueva nómina">
        <ol className="m-0 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-3">
          {PASOS.map(({ n, titulo }) => {
            const es = estado.paso === n;
            const hecho = n < estado.paso;
            return (
              <li key={n}>
                <button type="button" onClick={() => ir({ paso: n })} disabled={!pasoListo(n)} aria-current={es ? "step" : undefined} data-ir-paso={n}
                  className={`w-full rounded-2xl border px-3.5 py-3 text-left transition-colors disabled:opacity-50 ${es ? "border-[#2563eb] bg-blue-50/70" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                  <span className="flex items-center gap-2 text-[14px] font-semibold text-slate-900">
                    <span className={`inline-grid size-6 place-items-center rounded-full text-[12px] font-bold ${es ? "bg-[#2563eb] text-white" : hecho ? "bg-green-600 text-white" : "bg-slate-100 text-slate-700"}`}>{n}</span>
                    {titulo}
                  </span>
                  <span className="mt-0.5 block text-[12.5px] text-slate-600" data-subtitulo-paso={n}>{subtitulo[n]}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {estado.paso === 1 ? (
        <PasoFechas estado={estado} hoy={hoy()} error={errFechas} previa={previa} volver={actual}
          alCambiar={(c) => ir(c, { reemplazar: true })} alContinuar={() => ir({ paso: 2 })} alRevisarSueldos={() => setRevisarSueldos(true)} />
      ) : estado.paso === 2 ? (
        <PasoRevisar estado={estado} idEmpresa={idEmpresa} volver={actual} pendientes={pendientes} marcas={marcas} marcar={marcar}
          hechos={hechos} setHechos={setHechos} sinResolver={sinResolver} alContinuar={() => ir({ paso: 3 })} />
      ) : (
        <PasoGenerar estado={estado} idEmpresa={idEmpresa} previa={previa} sinResolver={sinResolver.length} sueldos={sueldos}
          alVolver={() => ir({ paso: 2 })} alRevisarSueldos={() => setRevisarSueldos(true)} />
      )}

      {revisarSueldos ? (
        <DialogoRevisarSueldos idEmpresa={idEmpresa} volver={actual} alCerrar={() => setRevisarSueldos(false)} alResolver={() => previa.mutate()} />
      ) : null}
    </div>
  );
}
