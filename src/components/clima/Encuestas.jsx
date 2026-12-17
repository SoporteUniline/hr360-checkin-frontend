"use client";

// Encuestas y plantillas: crear con Adamia AI, las 5 plantillas profesionales (se copian a la empresa), empezar en
// blanco, tus plantillas y el seguimiento de cada encuesta (participación, recordar, cerrar).
import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import axios from "@/lib/axios";
import { fechaCorta } from "@/lib/clima/modelo.mjs";
import { BotonPanel as Boton, Cargando, ChipEstado, ChipIA, Tarjeta, errorDe, get, ruta } from "./ui";
import { CrearConIa } from "./IaEncuesta";
import { Lock, Users } from "lucide-react";
import { AccionesFila, BotonAlta } from "@/components/tabla/estandar/Acciones";
import { AltaEncabezado } from "@/components/formulario/RanuraAlta";
import { CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TH, TH_ACCIONES, TH_NOMBRE } from "@/components/tabla/estandar/estilos";

// Homologación 01/12/2026: «Tus plantillas» y «Tus encuestas» (antes renglones con botones) son tablas estándar con
// AccionesFila; la participación de una encuesta se abre en un renglón debajo. Las plantillas profesionales siguen en
// tarjetas (es un catálogo para elegir, no registros).
const CAJA_TABLA = `${DESPLAZA_TABLA} rounded-xl border border-slate-200`;

const COLOR_CATEGORIA = {
  Obligatoria: "bg-red-100 text-red-800",
  Clima: "bg-blue-100 text-blue-800",
  Retención: "bg-emerald-100 text-emerald-800",
  Liderazgo: "bg-amber-100 text-amber-900",
  Pulso: "bg-violet-100 text-violet-800",
  "Ciclo de vida": "bg-teal-100 text-teal-800",
};

function TarjetaPlantilla({ t, guias, alUsar, ocupado }) {
  const nom = t.tipo === "nom035";
  const guia = guias.includes("III") ? "Guía III (más de 50)" : guias.includes("II") ? "Guía II (16 a 50)" : "solo Guía I (hasta 15)";
  return (
    <article className={`flex min-w-0 flex-col rounded-2xl border bg-white p-4 ${nom ? "border-red-200" : "border-slate-200"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[12px] font-bold uppercase tracking-wide ${COLOR_CATEGORIA[t.categoria]}`}>
          {t.categoria}
        </span>
        {nom ? <span className="text-[12px] font-semibold text-red-700">Recomendada para ti</span> : null}
      </div>
      <h3 className="mt-2 text-[15px] font-bold text-slate-900">{t.nombre}</h3>
      <p className="mt-1 flex-1 text-[13px] text-slate-600">
        {nom ? (
          <>
            Cuestionario oficial de la STPS. Para tu empresa: <strong>{guia}</strong>. Incluye la Guía I de acontecimientos traumáticos.
          </>
        ) : (
          t.descripcion
        )}
      </p>
      <p className="mt-2 text-[12px] text-slate-500">
        {nom
          ? "Resultados con semáforo oficial"
          : `${t.preguntas} preguntas · ${t.minutos} min${t.abiertas ? ` · ${t.abiertas} abiertas` : ""}${
              t.recurrencia === "mensual" ? " · automática cada mes" : ""
            }`}
      </p>
      <Boton variante={nom ? "primario" : "secundario"} className="mt-3 w-full" disabled={ocupado} onClick={() => alUsar(t)}>
        {nom ? "Aplicar NOM-035" : "Usar plantilla"}
      </Boton>
    </article>
  );
}

function Seguimiento({ c, idEmpresa, alCambiar }) {
  const { enqueueSnackbar } = useSnackbar();
  const [ver, setVer] = useState(false);
  const part = useSWR(ver ? ruta(`/campanias/${c.id}/participacion`, idEmpresa) : null, get);
  const accion = async (fn, exito) => {
    try {
      const r = await fn();
      enqueueSnackbar(exito(r?.data), { variant: "success" });
      alCambiar();
    } catch (e) {
      enqueueSnackbar(errorDe(e), { variant: "error" });
    }
  };
  const pct = c.invitados ? Math.round((c.contestadas / c.invitados) * 100) : 0;
  const abierta = ["activa", "programada"].includes(c.estado);
  return (
    <Fragment>
      <tr className={FILA} data-campania={c.id}>
        <td className={`${CELDA_NOMBRE} max-w-[320px] truncate`}>{c.nombre}</td>
        <td>
          {c.tipo === "nom035"
            ? `NOM-035 · Guías ${(c.guias ?? []).join(" y ") || "por definir"}`
            : c.recurrencia === "mensual"
            ? "Pulso mensual"
            : "Clima"}
        </td>
        <td>{c.abre_el ? `${fechaCorta(c.abre_el)} al ${fechaCorta(c.cierra_el)}` : <span className="text-slate-500">—</span>}</td>
        <td>{c.estado !== "borrador" ? `${c.contestadas} de ${c.invitados} (${pct} %)` : <span className="text-slate-500">—</span>}</td>
        <td>
          <ChipEstado estado={c.estado} />
        </td>
        <td className={CELDA_ACCIONES}>
          <AccionesFila
            acciones={[
              { accion: "editar", etiqueta: "Continuar", href: `/panel/clima/encuestas/lanzar/${c.id}`, oculto: c.estado !== "borrador" },
              { accion: "ver", etiqueta: "Participación", Icono: Users, onClick: () => setVer((v) => !v), "aria-expanded": ver, oculto: !abierta },
              {
                accion: "enviar",
                etiqueta: "Recordar",
                oculto: c.estado !== "activa",
                onClick: () =>
                  accion(
                    () => axios.post(ruta(`/campanias/${c.id}/recordar`, idEmpresa)),
                    (d) => `Recordatorio encolado para ${d.encolados} persona(s).`
                  ),
              },
              {
                accion: "cerrar",
                etiqueta: "Cerrar",
                Icono: Lock,
                tono: "rojo",
                oculto: !abierta,
                onClick: () =>
                  accion(
                    () => axios.post(ruta(`/campanias/${c.id}/cerrar`, idEmpresa)),
                    () => "Encuesta cerrada. Ya puedes ver los resultados."
                  ),
              },
              {
                accion: "ver",
                etiqueta: "Ver resultados",
                href: c.tipo === "nom035" ? "/panel/clima/nom035" : "/panel/clima",
                oculto: c.estado !== "cerrada",
              },
            ]}
          />
        </td>
      </tr>
      {ver ? (
        <tr className="border-b border-gray-100">
          <td colSpan={6} className="bg-slate-50 px-3 py-3">
            {!part.data ? (
              <Cargando />
            ) : (
              <>
                <p className="text-[13px] text-slate-600">Quién ya contestó (nunca qué contestó). Los pendientes reciben el recordatorio.</p>
                <ul className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                  {part.data.personas.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-2 py-1 text-[13px]">
                      <span className="min-w-0 truncate">{p.nombre}</span>
                      <span className={p.estado === "contestada" ? "font-semibold text-green-700" : "text-slate-500"}>
                        {p.estado === "contestada" ? "Contestó" : "Pendiente"}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </td>
        </tr>
      ) : null}
    </Fragment>
  );
}

export default function Encuestas({ idEmpresa, inicio }) {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const campanias = useSWR(ruta("/campanias", idEmpresa), get);
  const plantillas = useSWR(ruta("/plantillas", idEmpresa), get);
  const [ocupado, setOcupado] = useState(false);

  const usar = async (t) => {
    setOcupado(true);
    try {
      if (t.tipo === "nom035") {
        const r = await axios.post(ruta("/campanias", idEmpresa), { tipo: "nom035" });
        router.push(`/panel/clima/encuestas/lanzar/${r.data.campania.id}`);
      } else {
        const r = await axios.post(ruta("/plantillas", idEmpresa), { clave_origen: t.clave });
        router.push(`/panel/clima/encuestas/editor/${r.data.plantilla.id}`);
      }
    } catch (e) {
      enqueueSnackbar(errorDe(e), { variant: "error" });
      setOcupado(false);
    }
  };
  const enBlanco = async () => {
    setOcupado(true);
    try {
      const r = await axios.post(ruta("/plantillas", idEmpresa), { nombre: "Encuesta nueva" });
      router.push(`/panel/clima/encuestas/editor/${r.data.plantilla.id}`);
    } catch (e) {
      enqueueSnackbar(errorDe(e), { variant: "error" });
      setOcupado(false);
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-[13px] text-slate-600">
        Empieza con una plantilla profesional (se puede editar todo) o pídele a Adamia AI que la arme contigo.
      </p>
      {/* (17/12/2026, homologación) El alta del encabezado: una encuesta en blanco (lo mismo que la tarjeta «Empezar en blanco»). */}
      <AltaEncabezado>
        <BotonAlta corto="Nueva" disabled={ocupado} onClick={enBlanco}>Nueva encuesta</BotonAlta>
      </AltaEncabezado>
      <CrearConIa idEmpresa={idEmpresa} />

      <section aria-label="Plantillas profesionales">
        <div className="mb-2 flex flex-wrap items-baseline gap-2">
          <h2 className="text-[15px] font-bold text-slate-900">Plantillas profesionales</h2>
          <span className="text-[12.5px] text-slate-500">Sin costo · diseñadas por especialistas en RH</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {inicio.catalogo.map((t) => (
            <TarjetaPlantilla key={t.clave} t={t} guias={inicio.empresa.guias} alUsar={usar} ocupado={ocupado} />
          ))}
          <article className="flex min-w-0 flex-col items-start justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-4">
            <h3 className="text-[15px] font-bold text-slate-900">Empezar en blanco</h3>
            <p className="mt-1 text-[13px] text-slate-600">Arma tus propias secciones y preguntas.</p>
            <Boton className="mt-3" disabled={ocupado} onClick={enBlanco}>
              Encuesta en blanco
            </Boton>
          </article>
        </div>
      </section>

      {plantillas.data?.plantillas?.length ? (
        <Tarjeta titulo="Tus plantillas">
          <div className={CAJA_TABLA}>
            <table className="w-full min-w-[520px]">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>Plantilla</th>
                  <th scope="col" className={TH}>Origen</th>
                  <th scope="col" className={TH_ACCIONES}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {plantillas.data.plantillas.map((t) => (
                  <tr key={t.id} className={FILA}>
                    <td className={`${CELDA_NOMBRE} max-w-[360px] truncate`}>{t.nombre}</td>
                    <td>
                      {t.claveOrigen ? (
                        <span className="text-slate-600">de «{inicio.catalogo.find((c) => c.clave === t.claveOrigen)?.nombre ?? t.claveOrigen}»</span>
                      ) : (
                        <ChipIA>propia</ChipIA>
                      )}
                    </td>
                    <td className={CELDA_ACCIONES}>
                      <AccionesFila acciones={[{ accion: "editar", etiqueta: "Editar y lanzar", href: `/panel/clima/encuestas/editor/${t.id}` }]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Tarjeta>
      ) : null}

      <Tarjeta titulo="Tus encuestas">
        {!campanias.data ? (
          <Cargando />
        ) : !campanias.data.campanias.length ? (
          <p className="text-[13px] text-slate-500">Todavía no lanzas encuestas.</p>
        ) : (
          <div className={CAJA_TABLA}>
            <table className="w-full min-w-[820px]">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>Encuesta</th>
                  <th scope="col" className={TH}>Tipo</th>
                  <th scope="col" className={TH}>Periodo</th>
                  <th scope="col" className={TH}>Contestaron</th>
                  <th scope="col" className={TH}>Estado</th>
                  <th scope="col" className={TH_ACCIONES}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {campanias.data.campanias.map((c) => (
                  <Seguimiento key={c.id} c={c} idEmpresa={idEmpresa} alCambiar={() => campanias.mutate()} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>
    </div>
  );
}
