"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FilePlus2, Search } from "lucide-react";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, FILA_FILTROS,
  SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";
import { PLANTILLAS_ADAMIA } from "@/lib/plantillasAdamia";
import { FORMATOS_RRHH } from "@/lib/documentos/formatosRRHH";

const CATALOGO = [...PLANTILLAS_ADAMIA.map((p) => ({ ...p, grupo: "Información y privacidad", href: "/panel/gestion-documental/plantillas/adamia/lectura-politicas" })), ...FORMATOS_RRHH.map((p) => ({ ...p, href: `/panel/gestion-documental/generar?formato=${p.codigo}` }))];
const GRUPOS = [...new Set(CATALOGO.map((p) => p.grupo))];
const normalizar = (value) => value.toLocaleLowerCase("es-MX").normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export default function CatalogoAdamia({ compact = false, empresa }) {
  const [search, setSearch] = useState("");
  const [grupo, setGrupo] = useState("todos");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const query = normalizar(search.trim());
  const plantillas = CATALOGO.filter((p) => (grupo === "todos" || grupo === p.grupo) && normalizar(`${p.nombre} ${p.descripcion} ${p.grupo}`).includes(query));
  const pagina = Math.min(page, Math.max(1, Math.ceil(plantillas.length / limit)));
  const visibles = plantillas.slice((pagina - 1) * limit, pagina * limit);
  const hrefPlantilla = (p) => `${p.href}${empresa ? `${p.href.includes("?") ? "&" : "?"}empresa=${encodeURIComponent(empresa)}` : ""}`;
  if (compact) return <section aria-label="Plantillas ADAMIA" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50/50 p-5"><div><h2 className="text-sm font-semibold text-slate-900">Plantillas ADAMIA</h2><p className="mt-1 text-xs text-slate-600">21 formatos listos para completar: confidencialidad, equipo, constancias y más.</p></div><Button asChild variant="outline"><Link href="/panel/gestion-documental/plantillas?tab=adamia">Explorar catálogo</Link></Button></section>;
  // Catálogo completo con el estándar de listas ADAMIA (01/12/2026, docs/estandar-listas.md): fila de filtros (buscador,
  // tema), TARJETA_TABLA con BarraTabla arriba (10/50/100, «1–10 de N») y una línea por plantilla con «Usar plantilla».
  // La versión `compact` (la usa Generar documento) no cambia.
  return (
    <section aria-label="Plantillas ADAMIA" className="space-y-5">
      <p className="m-0 max-w-2xl text-[13px] text-slate-500">Formatos base para todas las empresas. Elige uno, completa sus datos y genera el documento para tu colaborador.</p>
      <div className={FILA_FILTROS} data-filtros-catalogo>
        <label className={BUSCADOR}>
          <span className="sr-only">Buscar en el catálogo ADAMIA</span>
          <Search aria-hidden="true" className={BUSCADOR_ICONO} />
          <Input type="search" aria-label="Buscar en el catálogo ADAMIA" placeholder="Buscar plantilla: equipo, confidencialidad, constancia…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className={BUSCADOR_CAMPO} />
        </label>
        <select aria-label="Tema de la plantilla" value={grupo} onChange={(e) => { setGrupo(e.target.value); setPage(1); }} className="h-9 rounded-xl border border-gray-200 bg-white px-3 text-[13px] font-semibold text-gray-700"><option value="todos">Todos los temas</option>{GRUPOS.map((g) => <option key={g}>{g}</option>)}</select>
        <p className="sr-only" role="status">{plantillas.length} de {CATALOGO.length} plantillas</p>
      </div>
      <div className={TARJETA_TABLA} data-tabla-catalogo>
        <BarraTabla page={pagina} limit={limit} total={plantillas.length} onPageChange={setPage} onLimitChange={setLimit} />
        {plantillas.length ? (
          <div className={DESPLAZA_TABLA}>
            <table className="w-full border-collapse">
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th scope="col" className={TH_NOMBRE}>Plantilla</th>
                  <th scope="col" className={TH}>Origen</th>
                  <th scope="col" className={TH}>Tema</th>
                  <th scope="col" className={TH}>Uso principal</th>
                  <th scope="col" className={TH}>Versión</th>
                  <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((p) => (
                  <tr key={p.codigo} className={FILA} data-plantilla-adamia={p.codigo}>
                    <td className={CELDA_NOMBRE}><span className="block max-w-[300px] truncate" title={p.nombre}>{p.nombre}</span></td>
                    <td><span className={etiqueta("info")}>ADAMIA</span></td>
                    <td>{p.grupo}</td>
                    <td><span className="block max-w-[380px] truncate" title={p.descripcion}>{p.descripcion}</span></td>
                    <td className={SECUNDARIO}>v{p.version}</td>
                    <td className={CELDA_ACCIONES}>
                      <AccionesFila acciones={[{ accion: "usar", etiqueta: "Usar plantilla", Icono: FilePlus2, href: hrefPlantilla(p) }]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className={SIN_DATOS}>No hay formatos que coincidan. Prueba otro nombre o tema.</p>}
      </div>
    </section>
  );
}
