"use client";

// Dashboard › Ventas › Partners (solo administradores de ADAMIA). Maqueta aprobada «prospectos-partners» (05/12/2026),
// docs/ventas-partners.md. Contadores, consultores y clientes que recomiendan ADAMIA: cada uno tiene su página
// /p/<slug> con su foto y datos, su link y QR, su comisión (porcentaje mensual × N meses, pago único o meses gratis) y
// su panel (/partner, entra con un enlace a su correo).
// (05/12/2026, estándar del panel: docs/estandar-listas.md) La lista va a todo lo ancho (EncabezadoPagina →
// ResumenFranja → filtros → TARJETA_TABLA con BarraTabla); el detalle es su ficha (/dashboard/partners/<id>) y el alta y la
// edición, páginas de formulario (/nuevo, /<id>/editar). Los enlaces de antes (?partner=<id>) llevan a la ficha.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { Contact, Copy, ExternalLink, Plus, RotateCcw, Search } from "lucide-react";
import { TIPOS_PARTNER, dinero, textoComision, textoPorPagar } from "@/lib/ventas/reglas.mjs";
import { lector } from "@/lib/ventas/api";
import EncabezadoPagina from "@/components/formulario/EncabezadoPagina";
import { AvisoFicha } from "@/components/ficha/estandar/Ficha";
import ResumenFranja from "@/components/tabla/estandar/ResumenFranja";
import BarraTabla from "@/components/tabla/estandar/BarraTabla";
import { BotonTexto, MenuAcciones } from "@/components/tabla/estandar/Acciones";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA_CLIC, FILA_ENCABEZADO, FILA_FILTROS, SIN_DATOS,
  TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
} from "@/components/tabla/estandar/estilos";
import { Input } from "@/components/ui/input";
import { Etiqueta, SELECT_NATIVO } from "../prospectos/piezas";

const COLOR_TIPO = { contador: "var(--adamia-blue)", consultor: "var(--adamia-purple)", cliente: "var(--adamia-paso-listo)" };
const nombreTipo = (t) => TIPOS_PARTNER.find((x) => x.clave === t)?.nombre ?? "—";
const Vacio = () => <span className={VACIO}>—</span>;

export default function PartnersPage() {
  const router = useRouter();
  const [inactivos, setInactivos] = useState(false);
  const [texto, setTexto] = useState("");
  const [tipo, setTipo] = useState("");
  const [pagina, setPagina] = useState(1);
  const [limite, setLimite] = useState(50);
  const { data, error } = useSWR(`/checador/partners${inactivos ? "?inactivos=1" : ""}`, lector);
  // Enlaces de antes (/dashboard/partners?partner=3, p. ej. desde la ficha del prospecto): a la ficha del partner.
  useEffect(() => {
    const q = Number(new URLSearchParams(window.location.search).get("partner"));
    if (q > 0) router.replace(`/dashboard/partners/${q}`);
  }, [router]);
  const partners = useMemo(() => data?.partners ?? [], [data]);
  const filtrados = useMemo(() => {
    const t = texto.trim().toLowerCase();
    return partners.filter((p) => (!tipo || p.tipo === tipo)
      && (!t || [p.nombre, p.despacho, p.ciudad, p.correo, p.slug].some((x) => String(x ?? "").toLowerCase().includes(t))));
  }, [partners, texto, tipo]);
  const filas = filtrados.slice((pagina - 1) * limite, pagina * limite);
  const porPagar = partners.reduce((s, p) => s + (p.comision_tipo === "meses_gratis" ? 0 : Number(p.por_pagar || 0)), 0);
  const hayFiltros = Boolean(texto || tipo || inactivos);
  const limpiar = () => { setTexto(""); setTipo(""); setInactivos(false); setPagina(1); };
  const copiar = async (p) => {
    try { await navigator.clipboard.writeText(p.link); enqueueSnackbar("Link copiado.", { variant: "success" }); } catch { enqueueSnackbar(p.link, { variant: "info" }); }
  };
  const menuFila = (p) => (
    <MenuAcciones etiqueta={`Acciones de ${p.nombre}`} acciones={[
      { accion: "ver", etiqueta: "Abrir", href: `/dashboard/partners/${p.id}` },
      { accion: "editar", etiqueta: "Editar", href: `/dashboard/partners/${p.id}/editar` },
      p.link ? { accion: "copiar", etiqueta: "Copiar link", Icono: Copy, onClick: () => copiar(p) } : null,
      p.slug ? { accion: "pagina", etiqueta: "Ver su página", Icono: ExternalLink, onClick: () => window.open(`/p/${p.slug}`, "_blank", "noopener,noreferrer") } : null,
    ].filter(Boolean)} />
  );

  return (
    <div data-pagina="partners" className="space-y-5 text-[13px] text-slate-700">
      <EncabezadoPagina
        ruta={[{ texto: "Dashboard", href: "/dashboard" }, { texto: "Ventas" }, { texto: "Partners" }]}
        titulo="Partners"
        descripcion={<span className="text-[13px] text-slate-700">Contadores, consultores y clientes que recomiendan ADAMIA. Cada uno tiene su link.</span>}
        acciones={(
          <>
            <BotonTexto variante="secundario" Icono={Contact} href="/dashboard/prospectos">Prospectos</BotonTexto>
            <BotonTexto variante="primario" Icono={Plus} href="/dashboard/partners/nuevo">Nuevo partner</BotonTexto>
          </>
        )}
      />
      {error ? <AvisoFicha>{error.message}</AvisoFicha> : null}

      <ResumenFranja cifra={partners.length} etiqueta={<>partners<br />{inactivos ? "en total" : "activos"}</>} cargando={!data && !error}
        segmentos={[
          ...TIPOS_PARTNER.map((t) => ({
            id: t.clave, dato: t.clave, label: t.nombre, n: partners.filter((p) => p.tipo === t.clave).length, color: COLOR_TIPO[t.clave], activo: tipo === t.clave,
            onClick: () => { setTipo((x) => (x === t.clave ? "" : t.clave)); setPagina(1); },
          })),
          { id: "por-pagar", dato: "por-pagar", label: "Por pagar", n: dinero(porPagar), color: "var(--adamia-revisar)", enBarra: false },
        ]} />

      <div className={FILA_FILTROS} role="search" aria-label="Buscar y filtrar partners">
        <div className={`${BUSCADOR} max-sm:min-w-full`}>
          <Search className={BUSCADOR_ICONO} aria-hidden="true" />
          <Input type="search" aria-label="Buscar partner" className={`${BUSCADOR_CAMPO} h-9 lg:text-[13px]`} placeholder="Buscar nombre, despacho o ciudad…" value={texto} onChange={(e) => { setTexto(e.target.value); setPagina(1); }} />
        </div>
        <select aria-label="Tipo" className={`${SELECT_NATIVO} sm:w-[190px]`} value={tipo} onChange={(e) => { setTipo(e.target.value); setPagina(1); }}>
          <option value="">Tipo: todos</option>
          {TIPOS_PARTNER.map((t) => <option key={t.clave} value={t.clave}>{t.nombre}</option>)}
        </select>
        <label htmlFor="ver-inactivos" className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-700">
          <input id="ver-inactivos" type="checkbox" className="h-4 w-4 accent-brand" checked={inactivos} onChange={(e) => { setInactivos(e.target.checked); setPagina(1); }} />
          Mostrar inactivos
        </label>
        {hayFiltros ? (
          <button type="button" onClick={limpiar} className={`${BOTON_LIMPIAR} inline-flex h-9 items-center gap-1.5 px-3 text-[13px] hover:bg-slate-50`}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />Limpiar
          </button>
        ) : null}
      </div>

      <div className={TARJETA_TABLA} role="region" aria-label="Lista de partners">
        <BarraTabla page={pagina} limit={limite} total={filtrados.length} onPageChange={setPagina} onLimitChange={setLimite} />
        {!data && !error ? <p className={SIN_DATOS} role="status">Cargando partners…</p> : !filas.length ? (
          <div className={SIN_DATOS}>
            <p className="m-0 font-semibold text-slate-700">{partners.length ? "Ningún partner coincide." : "Aún no hay partners."}</p>
            <p className="m-0">Da de alta a un contador o consultor y compártele su link.</p>
          </div>
        ) : (
          <>
            <div className={`${DESPLAZA_TABLA} hidden lg:block`}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Partner</th>
                    <th scope="col" className={TH}>Despacho</th>
                    <th scope="col" className={TH}>Tipo</th>
                    <th scope="col" className={TH}>Ciudad</th>
                    <th scope="col" className={`${TH} text-right`}>Visitas</th>
                    <th scope="col" className={`${TH} text-right`}>Prospectos</th>
                    <th scope="col" className={`${TH} text-right`}>Ganados</th>
                    <th scope="col" className={TH}>Comisión</th>
                    <th scope="col" className={`${TH} text-right`}>Por pagar</th>
                    <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {filas.map((p) => (
                    <tr key={p.id} data-partner={p.id} className={FILA_CLIC} onClick={() => router.push(`/dashboard/partners/${p.id}`)}>
                      <td className={`${CELDA_NOMBRE} max-w-[240px] truncate`}>
                        <Link href={`/dashboard/partners/${p.id}`} className="hover:text-brand hover:underline" onClick={(e) => e.stopPropagation()}>{p.nombre}</Link>
                        {!p.activo ? <Etiqueta tono="error" className="ml-1.5">Inactivo</Etiqueta> : null}
                      </td>
                      <td className="max-w-[200px] truncate">{p.despacho || <Vacio />}</td>
                      <td>{nombreTipo(p.tipo)}</td>
                      <td className="max-w-[160px] truncate">{p.ciudad || <Vacio />}</td>
                      <td className="text-right">{p.visitas}</td>
                      <td className="text-right">{p.prospectos}</td>
                      <td className="text-right">{p.ganados}</td>
                      <td className="max-w-[220px] truncate">{textoComision(p)}</td>
                      <td className="text-right font-semibold text-slate-800">{textoPorPagar(p)}</td>
                      <td className={CELDA_ACCIONES} onClick={(e) => e.stopPropagation()}>{menuFila(p)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="m-0 list-none divide-y divide-slate-100 p-0 lg:hidden" aria-label="Partners">
              {filas.map((p) => (
                <li key={p.id} className="flex items-start gap-2 px-4 py-3 text-[13px]">
                  <div className="grid min-w-0 flex-1 gap-0.5">
                    <Link href={`/dashboard/partners/${p.id}`} className="truncate font-semibold text-slate-800">{p.nombre}</Link>
                    <p className="m-0 truncate text-slate-500">{[p.despacho, nombreTipo(p.tipo), p.ciudad].filter(Boolean).join(" · ")}</p>
                    <p className="m-0 truncate tabular-nums">{`${p.visitas} visitas · ${p.prospectos} prospectos · ${p.ganados} ganados`}</p>
                    <p className="m-0 truncate">{`${textoComision(p)} · por pagar `}<b className="font-semibold text-slate-800">{textoPorPagar(p)}</b></p>
                  </div>
                  <div className="shrink-0">{menuFila(p)}</div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
