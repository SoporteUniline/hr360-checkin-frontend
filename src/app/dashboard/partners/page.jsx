"use client";

// Dashboard › Ventas › Partners (solo administradores de ADAMIA). Maqueta aprobada «prospectos-partners» (05/12/2026),
// docs/ventas-partners.md. Contadores, consultores y clientes que recomiendan ADAMIA: cada uno tiene su página
// /p/<slug> con su foto y datos, su link y QR, su comisión (porcentaje mensual × N meses, pago único o meses gratis) y
// su panel (/partner, entra con un enlace a su correo). Aquí: alta y edición, estadísticas, comisiones y «Marcar pagada».
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import useSWR, { mutate as refrescar } from "swr";
import { enqueueSnackbar } from "notistack";
import { qrComoDataUrl } from "@/lib/qrImagen.mjs";
import { NOMBRE_ETAPA, TIPOS_PARTNER, dinero, erroresPartner, iniciales, slugDe, telefonoLegible, textoComision } from "@/lib/ventas/reglas.mjs";
import { BACKEND, lector, pedir } from "@/lib/ventas/api";
import { AREA, CAMPO, Campo, Etiqueta, SECUNDARIO, TARJETA, VIOLETA } from "../prospectos/piezas";

const NUEVO = { nombre: "", despacho: "", tipo: "contador", whatsapp: "", correo: "", ciudad: "", slug: "", comision_tipo: "porcentaje", comision_porcentaje: "15", comision_meses: "6", comision_monto: "", acceso_panel: true, activo: true, notas: "" };
const aFormulario = (p) => ({
  nombre: p.nombre ?? "", despacho: p.despacho ?? "", tipo: p.tipo ?? "contador", whatsapp: p.whatsapp ?? "", correo: p.correo ?? "", ciudad: p.ciudad ?? "", slug: p.slug ?? "",
  comision_tipo: p.comision_tipo ?? "porcentaje", comision_porcentaje: p.comision_porcentaje ?? "", comision_meses: p.comision_meses ?? "", comision_monto: p.comision_monto ?? "",
  acceso_panel: Boolean(p.acceso_panel), activo: Boolean(p.activo), notas: p.notas ?? "",
});
const textoPorPagar = (p) => (p.comision_tipo === "meses_gratis" ? `${p.meses_gratis_por_dar} ${p.meses_gratis_por_dar === 1 ? "mes" : "meses"}` : dinero(p.por_pagar));

function Avatar({ p, grande = false }) {
  const tam = grande ? "size-16 text-[1.25rem]" : "size-12";
  return p.foto_url
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={`${BACKEND}${p.foto_url}`} alt="" className={`${tam} shrink-0 rounded-full object-cover`} />
    : <span aria-hidden="true" className={`${tam} grid shrink-0 place-items-center rounded-full bg-[#5A3CF4] font-bold text-white`}>{iniciales(p.nombre)}</span>;
}

function Formulario({ inicial, id, alGuardar, alCancelar }) {
  const [f, setF] = useState(inicial);
  const [foto, setFoto] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const set = (k) => (e) => { const v = e.target.type === "checkbox" ? e.target.checked : e.target.value; setF((x) => ({ ...x, [k]: v })); setErrores((x) => ({ ...x, [k]: undefined })); };
  const guardar = async (e) => {
    e.preventDefault();
    const errs = erroresPartner(f);
    setErrores(errs);
    if (Object.keys(errs).length) { document.getElementById(`partner-${Object.keys(errs)[0]}`)?.focus(); return; }
    setGuardando(true);
    try {
      const fd = new FormData();
      for (const [k, v] of Object.entries(f)) {
        if (k === "slug" && !v && !id) continue;
        fd.append(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v ?? ""));
      }
      if (foto) fd.append("foto", foto);
      const r = await pedir(id ? `/checador/partners/${id}` : "/checador/partners", { metodo: id ? "PUT" : "POST", formulario: fd });
      enqueueSnackbar(id ? "Partner guardado." : "Partner creado. Ya tiene su link.", { variant: "success" });
      alGuardar(r.partner);
    } catch (err) {
      if (err.datos?.campo) setErrores({ [err.datos.campo]: err.message });
      else enqueueSnackbar(err.message, { variant: "error" });
    } finally { setGuardando(false); }
  };
  const campo = (k, etiqueta, props = {}) => (
    <Campo etiqueta={etiqueta} id={`partner-${k}`} error={errores[k]}>
      <input id={`partner-${k}`} className={CAMPO} value={f[k]} onChange={set(k)} aria-invalid={errores[k] ? true : undefined} {...props} />
    </Campo>
  );
  return (
    <form onSubmit={guardar} noValidate className={`${TARJETA} grid content-start gap-4 p-5`} aria-label={id ? "Editar partner" : "Nuevo partner"}>
      <h2 className="text-[1.25rem] font-bold">{id ? "Editar partner" : "Nuevo partner"}</h2>
      {campo("nombre", "Nombre *", { maxLength: 150, placeholder: "C.P. Laura Méndez" })}
      {campo("despacho", "Despacho o negocio", { maxLength: 150 })}
      <Campo etiqueta="Tipo" id="partner-tipo">
        <select id="partner-tipo" className={CAMPO} value={f.tipo} onChange={set("tipo")}>{TIPOS_PARTNER.map((t) => <option key={t.clave} value={t.clave}>{t.nombre}</option>)}</select>
      </Campo>
      <Campo etiqueta="Foto (JPG, PNG o WebP, máx. 3 MB)" id="partner-foto">
        <input id="partner-foto" type="file" accept="image/jpeg,image/png,image/webp" className="min-h-12 text-base" onChange={(e) => setFoto(e.target.files?.[0] ?? null)} />
      </Campo>
      {campo("whatsapp", "WhatsApp", { inputMode: "tel", placeholder: "33 4444 5566" })}
      {campo("correo", "Correo (con él entra a su panel)", { type: "email" })}
      {campo("ciudad", "Ciudad", { maxLength: 120 })}
      {campo("slug", "Link", { maxLength: 80, placeholder: slugDe(f.nombre) || "laura-mendez", ayuda: undefined })}
      <p className="-mt-2 text-[#4B5563] break-all">{`adamia.com.mx/p/${f.slug || slugDe(f.nombre) || "…"}`}</p>
      <Campo etiqueta="Comisión" id="partner-comision_tipo">
        <select id="partner-comision_tipo" className={CAMPO} value={f.comision_tipo} onChange={set("comision_tipo")}>
          <option value="porcentaje">Porcentaje mensual por N meses</option>
          <option value="pago_unico">Pago único por cliente</option>
          <option value="meses_gratis">Meses gratis (cliente que recomienda)</option>
        </select>
      </Campo>
      {f.comision_tipo === "porcentaje" ? (
        <div className="grid grid-cols-2 gap-3">
          {campo("comision_porcentaje", "Porcentaje", { inputMode: "decimal" })}
          {campo("comision_meses", "Meses", { inputMode: "numeric" })}
        </div>
      ) : f.comision_tipo === "pago_unico" ? campo("comision_monto", "Monto (MXN)", { inputMode: "decimal" }) : campo("comision_meses", "Meses gratis por cliente", { inputMode: "numeric" })}
      <Campo etiqueta="Acceso a su panel" id="partner-acceso">
        <select id="partner-acceso" className={CAMPO} value={f.acceso_panel ? "1" : "0"} onChange={(e) => setF((x) => ({ ...x, acceso_panel: e.target.value === "1" }))}>
          <option value="1">Activo (entra con su correo)</option>
          <option value="0">Sin acceso</option>
        </select>
      </Campo>
      {id ? (
        <label htmlFor="partner-activo" className="flex cursor-pointer items-start gap-3">
          <input id="partner-activo" type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#2C56E8]" checked={f.activo} onChange={set("activo")} />
          <span>Activo (si lo desactivas, su página deja de existir y no se le atribuye nada nuevo)</span>
        </label>
      ) : null}
      <Campo etiqueta="Notas internas" id="partner-notas"><textarea id="partner-notas" className={AREA} value={f.notas} onChange={set("notas")} maxLength={1000} /></Campo>
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" className={SECUNDARIO} onClick={alCancelar}>Cancelar</button>
        <button type="submit" className={VIOLETA} disabled={guardando}>{guardando ? "Guardando…" : "Guardar partner"}</button>
      </div>
    </form>
  );
}

function Detalle({ id, alEditar, alCambiar }) {
  const { data, error, mutate } = useSWR(`/checador/partners/${id}`, lector);
  const [verQr, setVerQr] = useState(false);
  const p = data?.partner;
  const qr = useMemo(() => (p?.link ? qrComoDataUrl(p.link, { celda: 10, margen: 2 }) : null), [p?.link]);
  if (error) return <p role="alert" className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 font-bold text-[#991B1B]">{error.message}</p>;
  if (!p) return <p className={`${TARJETA} p-5 text-[#4B5563]`} role="status">Cargando…</p>;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(p.link); enqueueSnackbar("Link copiado.", { variant: "success" }); } catch { enqueueSnackbar(p.link, { variant: "info" }); }
  };
  const pagar = async (c) => {
    try { await pedir(`/checador/partners/comisiones/${c.id}/pagar`, { metodo: "POST" }); enqueueSnackbar("Comisión marcada como pagada.", { variant: "success" }); mutate(); alCambiar(); } catch (err) { enqueueSnackbar(err.message, { variant: "error" }); }
  };
  const acceso = async () => {
    try { await pedir(`/checador/partners/${p.id}/enviar-acceso`, { metodo: "POST" }); enqueueSnackbar(`Le mandamos su enlace de acceso a ${p.correo}.`, { variant: "success" }); } catch (err) { enqueueSnackbar(err.message, { variant: "error" }); }
  };
  const pendientes = data.comisiones.filter((c) => c.estado === "pendiente");
  return (
    <section className={`${TARJETA} grid content-start gap-4 p-5`} aria-label={`Partner ${p.nombre}`}>
      <div className="flex items-center gap-3">
        <Avatar p={p} grande />
        <div className="min-w-0">
          <h2 className="text-[1.25rem] font-bold break-words">{p.nombre}</h2>
          <p className="text-[#4B5563] break-all">{[p.correo, telefonoLegible(p.whatsapp)].filter(Boolean).join(" · ") || "Sin contacto"}</p>
          {!p.activo ? <Etiqueta tono="error">Inactivo</Etiqueta> : null}
        </div>
      </div>
      <div className="grid gap-2 rounded-xl bg-[#F3F1FF] p-3">
        <code className="font-bold text-[#4A2FD8] break-all" data-link-partner="">{p.link.replace(/^https?:\/\//, "")}</code>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={SECUNDARIO} onClick={copiar}>Copiar</button>
          <button type="button" className={SECUNDARIO} aria-expanded={verQr} onClick={() => setVerQr((v) => !v)}>QR</button>
        </div>
        {verQr && qr ? (
          <div className="grid justify-items-start gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`Código QR de ${p.link}`} width={200} height={200} className="rounded-lg bg-white" />
            <a href={qr} download={`qr-${p.slug}.gif`} className={SECUNDARIO}>Descargar QR</a>
          </div>
        ) : null}
      </div>
      <p className="text-[#4B5563]">Su página muestra su foto, despacho, WhatsApp y correo. Quien llena el formulario queda a su nombre por 90 días aunque regrese después.</p>
      <dl className="grid grid-cols-2 gap-3">
        {[["Visitas", p.visitas], ["Prospectos", p.prospectos], ["Ganados", p.ganados], ["Por pagar", textoPorPagar(p)]].map(([t, v]) => (
          <div key={t} className="rounded-xl border border-[#E5E9F2] p-3"><dt className="text-[#4B5563]">{t}</dt><dd className="text-[1.35rem] font-bold">{v}</dd></div>
        ))}
      </dl>
      <p><b>Comisión:</b> {p.comision_texto}</p>
      <p><b>Acceso a su panel:</b> {p.acceso_panel ? "Activo (entra con su correo)" : "Sin acceso"}</p>
      <div className="flex flex-wrap gap-2">
        <a href={`/p/${p.slug}`} target="_blank" rel="noopener noreferrer" className={SECUNDARIO}>Ver su página</a>
        <button type="button" className={SECUNDARIO} onClick={alEditar}>Editar</button>
        {p.acceso_panel && p.correo ? <button type="button" className={SECUNDARIO} onClick={acceso}>Enviar acceso a su panel</button> : null}
      </div>

      <h3 className="text-[1.1rem] font-bold">Comisiones</h3>
      {data.comisiones.length ? (
        <ul className="grid gap-2" aria-label="Comisiones">
          {data.comisiones.map((c) => (
            <li key={c.id} className="grid gap-2 rounded-xl border border-[#E5E9F2] p-3">
              <div className="flex flex-wrap justify-between gap-2">
                <span className="font-bold break-words">{c.empresa || `Prospecto ${c.prospecto_id}`}</span>
                <span className="font-bold">{c.tipo === "meses_gratis" ? `${c.meses_gratis} ${c.meses_gratis === 1 ? "mes gratis" : "meses gratis"}` : dinero(c.monto)}</span>
              </div>
              <p className="text-[#374151]">{`${c.concepto} · ${String(c.periodo).slice(0, 7)}`}</p>
              <div className="flex flex-wrap items-center gap-2">
                <Etiqueta tono={c.estado === "pagada" ? "exito" : c.estado === "cancelada" ? "neutro" : c.vencida ? "aviso" : "info"}>{c.estado === "pendiente" ? (c.vencida ? "Por pagar" : "Programada") : c.estado === "pagada" ? "Pagada" : "Cancelada"}</Etiqueta>
                {c.estado === "pendiente" && c.vencida ? <button type="button" className={VIOLETA} onClick={() => pagar(c)}>Marcar comisión pagada</button> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="text-[#4B5563]">Sin comisiones todavía: se programan cuando uno de sus prospectos pasa a Ganado.</p>}
      {pendientes.length ? <p className="text-[#4B5563]">{`${pendientes.length} comisiones pendientes (las de meses futuros se pagan cuando llegue su mes).`}</p> : null}

      <h3 className="text-[1.1rem] font-bold">Sus prospectos</h3>
      {data.prospectos.length ? (
        <ul className="grid gap-1">
          {data.prospectos.map((x) => (
            <li key={x.id}><Link href={`/dashboard/prospectos/${x.id}`} className="inline-flex min-h-12 items-center gap-2 font-bold text-[#1F44C8] underline underline-offset-4">{`${x.empresa || x.nombre} · ${NOMBRE_ETAPA[x.etapa] ?? "Nuevo"}`}</Link></li>
          ))}
        </ul>
      ) : <p className="text-[#4B5563]">Aún no le llegan prospectos.</p>}
    </section>
  );
}

export default function PartnersPage() {
  const [inactivos, setInactivos] = useState(false);
  const { data, error, mutate } = useSWR(`/checador/partners${inactivos ? "?inactivos=1" : ""}`, lector);
  const [elegido, setElegido] = useState(null);
  const [modo, setModo] = useState("ver"); // ver | nuevo | editar
  useEffect(() => {
    const q = Number(new URLSearchParams(window.location.search).get("partner"));
    if (q > 0) setElegido(q);
  }, []);
  const partners = useMemo(() => data?.partners ?? [], [data]);
  useEffect(() => { if (!elegido && partners.length) setElegido(partners[0].id); }, [elegido, partners]);
  const actual = partners.find((p) => p.id === elegido);
  const { data: detalle } = useSWR(modo === "editar" && elegido ? `/checador/partners/${elegido}` : null, lector);

  return (
    <div data-pagina="partners" className="grid min-w-0 gap-6 text-base text-[#0B1033]">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-[1.75rem] font-bold leading-tight">Partners</h1>
          <p className="text-[#4B5563]">Contadores, consultores y clientes que recomiendan ADAMIA. Cada uno tiene su link.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard/prospectos" className={SECUNDARIO}>Prospectos</Link>
          <button type="button" className={VIOLETA} onClick={() => setModo("nuevo")}>+ Nuevo partner</button>
        </div>
      </header>
      {error ? <p role="alert" className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 font-bold text-[#92400E]">{error.message}</p> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid content-start gap-3">
          <label htmlFor="ver-inactivos" className="flex cursor-pointer items-center gap-3 text-[#374151]">
            <input id="ver-inactivos" type="checkbox" className="size-5 accent-[#2C56E8]" checked={inactivos} onChange={(e) => setInactivos(e.target.checked)} />
            <span>Mostrar inactivos</span>
          </label>
          {!data && !error ? <p className={`${TARJETA} p-6 text-[#4B5563]`} role="status">Cargando partners…</p> : null}
          {data && !partners.length ? (
            <div className={`${TARJETA} border-dashed p-10 text-center`}>
              <p className="font-bold">Aún no hay partners.</p>
              <p className="text-[#4B5563]">Da de alta a un contador o consultor y compártele su link.</p>
            </div>
          ) : null}
          {partners.length ? (
            <>
              <div className={`${TARJETA} hidden overflow-x-auto md:block`}>
                <table className="w-full text-left text-base">
                  <thead className="bg-[#F5F7FB] text-[#374151]">
                    <tr>{["Partner", "Visitas", "Prospectos", "Ganados", "Comisión", "Por pagar"].map((t) => <th key={t} className={`px-4 py-3 font-bold ${["Partner", "Comisión"].includes(t) ? "" : "text-right"}`} style={{ fontSize: 16 }}>{t}</th>)}</tr>
                  </thead>
                  <tbody>
                    {partners.map((p) => (
                      <tr key={p.id} className={`border-t border-[#E5E9F2] ${p.id === elegido ? "bg-[#F3F1FF]" : ""}`}>
                        <td className="px-4 py-3">
                          <button type="button" onClick={() => { setElegido(p.id); setModo("ver"); }} aria-current={p.id === elegido ? "true" : undefined} className="grid min-h-12 text-left">
                            <span className="font-bold text-[#0B1033] underline-offset-4 hover:underline">{p.nombre}</span>
                            <span className="text-[#4B5563]">{[p.despacho, TIPOS_PARTNER.find((t) => t.clave === p.tipo)?.nombre.toLowerCase()].filter(Boolean).join(" · ")}</span>
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{p.visitas}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{p.prospectos}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{p.ganados}</td>
                        <td className="px-4 py-3">{textoComision(p)}</td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums">{textoPorPagar(p)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="grid gap-3 md:hidden" aria-label="Partners">
                {partners.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => { setElegido(p.id); setModo("ver"); }} className={`${TARJETA} grid w-full gap-1 p-4 text-left ${p.id === elegido ? "border-[#5A3CF4]" : ""}`}>
                      <span className="font-bold">{p.nombre}</span>
                      <span className="text-[#4B5563]">{`${p.visitas} visitas · ${p.prospectos} prospectos · ${p.ganados} ganados`}</span>
                      <span>{`${textoComision(p)} · por pagar ${textoPorPagar(p)}`}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
        <div className="grid content-start gap-4">
          {modo === "nuevo" ? (
            <Formulario inicial={NUEVO} alCancelar={() => setModo("ver")} alGuardar={(p) => { mutate(); setElegido(p.id); setModo("ver"); }} />
          ) : modo === "editar" && detalle?.partner ? (
            <Formulario key={elegido} id={elegido} inicial={aFormulario(detalle.partner)} alCancelar={() => setModo("ver")} alGuardar={() => { mutate(); refrescar(`/checador/partners/${elegido}`); setModo("ver"); }} />
          ) : actual || elegido ? (
            <Detalle key={elegido} id={elegido} alEditar={() => setModo("editar")} alCambiar={() => mutate()} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
