"use client";

// Ficha de un partner (Dashboard › Ventas › Partners). (05/12/2026, estándar de fichas: docs/estandar-fichas.md) Antes era
// un panel al lado de la lista; ahora es su propia página: EncabezadoFicha → FranjaDatos (visitas, prospectos, ganados,
// por pagar) → su link y QR → datos → comisiones («Marcar comisión pagada») → sus prospectos. Mismas llamadas:
// GET /checador/partners/:id, POST …/comisiones/:id/pagar y POST …/:id/enviar-acceso.
import { use, useMemo, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { enqueueSnackbar } from "notistack";
import { Check, Copy, ExternalLink, Pencil, QrCode, Send } from "lucide-react";
import { qrComoDataUrl } from "@/lib/qrImagen.mjs";
import { TIPOS_PARTNER, dinero, iniciales, telefonoLegible, textoPorPagar } from "@/lib/ventas/reglas.mjs";
import { BACKEND, lector, pedir } from "@/lib/ventas/api";
import { AvisoFicha, Campo, Campos, EncabezadoFicha, FranjaDatos, SeccionFicha } from "@/components/ficha/estandar/Ficha";
import { BotonAccion, BotonTexto } from "@/components/tabla/estandar/Acciones";
import { CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE } from "@/components/tabla/estandar/estilos";
import { ENLACE, Etiqueta, EtiquetaEtapa } from "../../prospectos/piezas";

const estadoComision = (c) => (c.estado === "pendiente" ? (c.vencida ? ["aviso", "Por pagar"] : ["info", "Programada"]) : c.estado === "pagada" ? ["exito", "Pagada"] : ["neutro", "Cancelada"]);

export default function FichaPartner({ params }) {
  const { id } = use(params);
  const { data, error, mutate } = useSWR(`/checador/partners/${id}`, lector);
  const [verQr, setVerQr] = useState(false);
  const p = data?.partner;
  const qr = useMemo(() => (p?.link ? qrComoDataUrl(p.link, { celda: 10, margen: 2 }) : null), [p?.link]);
  if (error) return <AvisoFicha tono="error">{error.message}</AvisoFicha>;
  if (!p) return <p className="m-0 py-12 text-center text-[13px] text-slate-500" role="status">Cargando…</p>;

  const copiar = async () => {
    try { await navigator.clipboard.writeText(p.link); enqueueSnackbar("Link copiado.", { variant: "success" }); } catch { enqueueSnackbar(p.link, { variant: "info" }); }
  };
  const pagar = async (c) => {
    try { await pedir(`/checador/partners/comisiones/${c.id}/pagar`, { metodo: "POST" }); enqueueSnackbar("Comisión marcada como pagada.", { variant: "success" }); mutate(); } catch (err) { enqueueSnackbar(err.message, { variant: "error" }); }
  };
  const acceso = async () => {
    try { await pedir(`/checador/partners/${p.id}/enviar-acceso`, { metodo: "POST" }); enqueueSnackbar(`Le mandamos su enlace de acceso a ${p.correo}.`, { variant: "success" }); } catch (err) { enqueueSnackbar(err.message, { variant: "error" }); }
  };
  const pendientes = data.comisiones.filter((c) => c.estado === "pendiente");
  const tipo = TIPOS_PARTNER.find((t) => t.clave === p.tipo)?.nombre;

  return (
    <div data-pagina="ficha-partner" className="space-y-5 text-[13px] text-slate-800">
      <EncabezadoFicha
        volver={{ href: "/dashboard/partners", texto: "Partners" }}
        migas={p.nombre}
        titulo={p.nombre}
        foto={p.foto_url ? `${BACKEND}${p.foto_url}` : null}
        iniciales={iniciales(p.nombre)}
        estado={p.activo ? { tono: "exito", texto: "Activo" } : { tono: "error", texto: "Inactivo" }}
        subtitulo={[p.despacho, tipo, p.ciudad].filter(Boolean).join(" · ") || null}
        acciones={(
          <>
            <BotonTexto variante="secundario" Icono={ExternalLink} href={`/p/${p.slug}`} target="_blank" rel="noopener noreferrer">Ver su página</BotonTexto>
            <BotonTexto variante="primario" Icono={Pencil} href={`/dashboard/partners/${p.id}/editar`}>Editar</BotonTexto>
          </>
        )}
        menu={[
          { accion: "copiar", etiqueta: "Copiar link", Icono: Copy, onClick: copiar },
          p.acceso_panel && p.correo ? { accion: "enviar", etiqueta: "Enviar acceso a su panel", Icono: Send, onClick: acceso } : null,
        ].filter(Boolean)}
      />

      <FranjaDatos datos={[
        { etiqueta: "Visitas", valor: String(p.visitas ?? 0), destacado: true },
        { etiqueta: "Prospectos", valor: String(p.prospectos ?? 0), destacado: true },
        { etiqueta: "Ganados", valor: String(p.ganados ?? 0), destacado: true },
        { etiqueta: "Por pagar", valor: textoPorPagar(p), destacado: true },
        { etiqueta: "Comisión", valor: p.comision_texto },
        { etiqueta: "Acceso a su panel", valor: p.acceso_panel ? "Activo (entra con su correo)" : "Sin acceso" },
      ]} />

      {pendientes.some((c) => c.vencida) ? <AvisoFicha>{`${pendientes.filter((c) => c.vencida).length} comisiones por pagar este mes.`}</AvisoFicha> : null}

      <SeccionFicha titulo="Su link" primera data-seccion="link"
        subtitulo="Su página muestra su foto, despacho, WhatsApp y correo. Quien llena el formulario queda a su nombre por 90 días aunque regrese después.">
        <div className="flex flex-wrap items-center gap-2">
          <code className="rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold text-slate-900 break-all" data-link-partner="">{p.link.replace(/^https?:\/\//, "")}</code>
          <BotonTexto variante="secundario" Icono={Copy} onClick={copiar}>Copiar</BotonTexto>
          <BotonTexto variante="secundario" Icono={QrCode} aria-expanded={verQr} onClick={() => setVerQr((v) => !v)}>QR</BotonTexto>
        </div>
        {verQr && qr ? (
          <div className="mt-3 flex flex-wrap items-end gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`Código QR de ${p.link}`} width={160} height={160} className="rounded-lg border border-slate-200 bg-white" />
            <a href={qr} download={`qr-${p.slug}.gif`} className={ENLACE}>Descargar QR</a>
          </div>
        ) : null}
      </SeccionFicha>

      <SeccionFicha titulo="Datos" hrefEditar={`/dashboard/partners/${p.id}/editar`} data-seccion="datos">
        <Campos>
          <Campo etiqueta="Nombre" valor={p.nombre} />
          <Campo etiqueta="Despacho o negocio" valor={p.despacho} />
          <Campo etiqueta="Tipo" valor={tipo} />
          <Campo etiqueta="WhatsApp" valor={p.whatsapp ? telefonoLegible(p.whatsapp) : null} />
          <Campo etiqueta="Correo" valor={p.correo} />
          <Campo etiqueta="Ciudad" valor={p.ciudad} />
          <Campo etiqueta="Comisión" valor={p.comision_texto} />
          <Campo etiqueta="Acceso a su panel" valor={p.acceso_panel ? "Activo (entra con su correo)" : "Sin acceso"} />
          <Campo etiqueta="Notas internas" valor={p.notas} />
        </Campos>
      </SeccionFicha>

      <SeccionFicha titulo="Comisiones" data-seccion="comisiones"
        subtitulo={pendientes.length ? `${pendientes.length} comisiones pendientes (las de meses futuros se pagan cuando llegue su mes).` : null}>
        <div className={TARJETA_TABLA}>
          {data.comisiones.length ? (
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse" aria-label="Comisiones">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Cliente</th>
                    <th scope="col" className={TH}>Concepto</th>
                    <th scope="col" className={TH}>Mes</th>
                    <th scope="col" className={`${TH} text-right`}>Monto</th>
                    <th scope="col" className={TH}>Estado</th>
                    <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {data.comisiones.map((c) => {
                    const [tono, texto] = estadoComision(c);
                    return (
                      <tr key={c.id} className={FILA} data-comision={c.id}>
                        <td className={`${CELDA_NOMBRE} max-w-[220px] truncate`}>{c.empresa || `Prospecto ${c.prospecto_id}`}</td>
                        <td className="max-w-[280px] truncate">{c.concepto}</td>
                        <td className="tabular-nums">{String(c.periodo).slice(0, 7)}</td>
                        <td className="text-right font-semibold tabular-nums">{c.tipo === "meses_gratis" ? `${c.meses_gratis} ${c.meses_gratis === 1 ? "mes gratis" : "meses gratis"}` : dinero(c.monto)}</td>
                        <td><Etiqueta tono={tono}>{texto}</Etiqueta></td>
                        <td className={CELDA_ACCIONES}>
                          {c.estado === "pendiente" && c.vencida ? <BotonAccion accion="aprobar" etiqueta="Marcar comisión pagada" Icono={Check} tono="verde" onClick={() => pagar(c)} /> : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className={SIN_DATOS}>Sin comisiones todavía: se programan cuando uno de sus prospectos pasa a Ganado.</p>}
        </div>
      </SeccionFicha>

      <SeccionFicha titulo="Sus prospectos" data-seccion="prospectos">
        <div className={TARJETA_TABLA}>
          {data.prospectos.length ? (
            <div className={DESPLAZA_TABLA}>
              <table className="w-full border-collapse">
                <thead>
                  <tr className={FILA_ENCABEZADO}>
                    <th scope="col" className={TH_NOMBRE}>Empresa</th>
                    <th scope="col" className={TH}>Contacto</th>
                    <th scope="col" className={TH}>Etapa</th>
                  </tr>
                </thead>
                <tbody>
                  {data.prospectos.map((x) => (
                    <tr key={x.id} className={FILA}>
                      <td className={`${CELDA_NOMBRE} max-w-[260px] truncate`}><Link href={`/dashboard/prospectos/${x.id}`} className="hover:text-brand hover:underline">{x.empresa || x.nombre}</Link></td>
                      <td className="max-w-[220px] truncate">{x.empresa ? x.nombre : "—"}</td>
                      <td><EtiquetaEtapa etapa={x.etapa} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className={SIN_DATOS}>Aún no le llegan prospectos.</p>}
        </div>
      </SeccionFicha>
    </div>
  );
}
