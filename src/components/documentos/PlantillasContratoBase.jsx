"use client";

// Plantillas base de contrato de ADAMIA (27/11/2026): una por tipo (indeterminado, determinado, por obra, periodo de
// prueba, capacitación inicial) con cláusulas estándar de la LFT. «Base sugerida, revísala con tu abogado». La empresa
// la copia a sus plantillas (categoría Contrato) y la edita; los contratos ya firmados conservan su texto.
import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useSnackbar } from "notistack";
import { Copy, Loader2 } from "lucide-react";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { contratosApi } from "@/lib/contratosApi";
import { TIPOS } from "@/lib/contratos/detalleContrato.mjs";
import { resaltarVariables } from "@/lib/contratos/htmlContrato.mjs";

export default function PlantillasContratoBase({ empresa }) {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const { data, error, isLoading } = useSWR("contratos-plantillas-base", () => contratosApi.plantillasBase(), { revalidateOnFocus: false });
  const [abierta, setAbierta] = useState(null);
  const [copiando, setCopiando] = useState(null);

  const copiar = async (clave) => {
    setCopiando(clave);
    try {
      const r = await contratosApi.copiarPlantillaBase(clave, Number(empresa));
      enqueueSnackbar("Plantilla copiada a tu empresa. Revísala y ajústala.", { variant: "success" });
      router.push(`/panel/gestion-documental/plantillas/editor?id=${r.id_plantilla}`);
    } catch (e) {
      enqueueSnackbar(e?.response?.data?.error || "No se pudo copiar la plantilla.", { variant: "error" });
      setCopiando(null);
    }
  };

  // Estándar de listas ADAMIA (01/12/2026, docs/estandar-listas.md): antes una tarjeta por base (16–20 px); ahora título
  // de sección de 15 px y una tabla estándar, UNA línea por base, con «Ver texto» (abre el texto en el renglón de abajo) y
  // «Copiar y editar» (AccionesFila). Mismas llamadas: plantillasBase() y copiarPlantillaBase().
  if (isLoading) return <p role="status" className="flex items-center gap-2 text-[13px] text-slate-500"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Cargando plantillas base…</p>;
  if (error) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">No se pudieron cargar las plantillas base de contrato.</p>;
  const bases = data?.bases ?? [];
  return (
    <section aria-labelledby="h-bases" className="space-y-3" data-plantillas-contrato>
      <div>
        <h2 id="h-bases" className="m-0 text-[15px] font-bold text-slate-900">Plantillas base de contrato</h2>
        <p className="m-0 mt-1 max-w-3xl text-[13px] text-slate-500">
          Una por tipo de contrato, con cláusulas estándar de la Ley Federal del Trabajo. Son una base sugerida: revísala con tu abogado, cópiala y ajústala a tu empresa. Los contratos ya firmados nunca cambian.
        </p>
      </div>
      <div className={TARJETA_TABLA}>
        <div className={DESPLAZA_TABLA}>
          <table className="w-full border-collapse">
            <thead>
              <tr className={FILA_ENCABEZADO}>
                <th scope="col" className={TH_NOMBRE}>Plantilla</th>
                <th scope="col" className={TH}>Tipo de contrato</th>
                <th scope="col" className={TH}>Descripción</th>
                <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody>
              {bases.map((b) => {
                const abiertaEsta = abierta === b.clave;
                return (
                  <Fragment key={b.clave}>
                    <tr className={FILA} data-base={b.clave}>
                      <td className={CELDA_NOMBRE}>{b.nombre}</td>
                      <td><span className={etiqueta("info")}>{TIPOS[b.tipo_contrato] ?? b.tipo_contrato}</span></td>
                      <td><span className="block max-w-[460px] truncate" title={b.descripcion}>{b.descripcion}</span></td>
                      <td className={CELDA_ACCIONES}>
                        <AccionesFila acciones={[
                          { accion: "ver", etiqueta: abiertaEsta ? "Ocultar texto" : "Ver texto", onClick: () => setAbierta(abiertaEsta ? null : b.clave), "aria-expanded": abiertaEsta },
                          {
                            accion: "editar", etiqueta: "Copiar y editar", Icono: copiando === b.clave ? Loader2 : Copy,
                            className: copiando === b.clave ? "[&_svg]:animate-spin" : "",
                            onClick: () => copiar(b.clave), disabled: !empresa || Boolean(copiando), "data-accion": "copiar-base",
                          },
                        ]} />
                      </td>
                    </tr>
                    {abiertaEsta ? (
                      <tr className="border-b border-gray-100">
                        <td colSpan={4} className="px-3 py-3">
                          <div className="max-h-[420px] overflow-y-auto overflow-x-hidden break-words rounded-xl border border-gray-200 p-4 text-[13px] leading-relaxed [&_table]:w-full [&_table]:table-fixed"
                            style={{ fontFamily: "Georgia, 'Times New Roman', serif" }} dangerouslySetInnerHTML={{ __html: resaltarVariables(b.contenido_html) }} />
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
