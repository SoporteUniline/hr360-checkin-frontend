"use client";

// Panel del partner (maqueta aprobada «prospectos-partners», pestaña 5; docs/ventas-partners.md).
// Entrada: el partner escribe su correo y le llega un enlace de UN solo uso (vence en 30 min) → /partner?acceso=<token>
// → el backend lo cambia por una sesión de partner (30 días) que se guarda en este navegador. No es una cuenta de
// ADAMIA: esa sesión solo sirve para este panel. Aquí ve sus KPIs (visitas, prospectos, ganados, comisión por cobrar),
// su link y su QR, y sus prospectos con SOLO empresa, fecha, etapa y comisión (nunca teléfonos, correos ni notas).
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { qrComoDataUrl } from "@/lib/qrImagen.mjs";
import { WHATSAPP_VENTAS } from "@/lib/popups/reglas.mjs";
import { RESPONSABLE } from "@/lib/legal/responsable";
import { SESION_PARTNER, TONO_ETAPA_PARTNER, dinero, enlaceAccesoValido, enlaceWhatsapp } from "@/lib/ventas/reglas.mjs";

const BACKEND = process.env.NEXT_PUBLIC_RUTA_BACKEND ?? "";
const TITULOS = "var(--font-outfit), Outfit, var(--font-adamia), system-ui, sans-serif";
const BOTON = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-base font-bold whitespace-nowrap focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#2C56E8]/40 disabled:opacity-60";
const TONO = { exito: "bg-[#DCFCE7] text-[#166534]", aviso: "bg-[#FEF3C7] text-[#92400E]", neutro: "bg-[#F1F5F9] text-[#374151]", info: "bg-[#EAEFFF] text-[#1F44C8]" };

const leer = () => { try { return window.localStorage.getItem(SESION_PARTNER); } catch { return null; } };
const guardar = (t) => { try { if (t) window.localStorage.setItem(SESION_PARTNER, t); else window.localStorage.removeItem(SESION_PARTNER); } catch { /* sin almacenamiento: entra con su enlace cada vez */ } };

function Barra({ onSalir }) {
  return (
    <header className="border-b border-[#E6E8F0] bg-white">
      <div className="mx-auto flex w-full max-w-[1160px] items-center justify-between gap-3 px-4 py-3">
        <Link href="/" aria-label="ADAMIA, inicio" className="inline-flex min-h-12 items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo.png" alt="ADAMIA" width={130} height={50} className="h-[38px] w-auto" />
        </Link>
        {onSalir ? <button type="button" onClick={onSalir} className={`${BOTON} border-2 border-[#C9CDE0] bg-white text-[#0B1033]`}>Salir</button> : null}
      </div>
    </header>
  );
}

function Entrar({ mensaje }) {
  const [correo, setCorreo] = useState("");
  const [estado, setEstado] = useState(mensaje ? { tipo: "error", texto: mensaje } : null);
  const [enviando, setEnviando] = useState(false);
  const pedir = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      const r = await fetch(`${BACKEND}/checador/partners/panel/acceso`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ correo }) });
      const j = await r.json().catch(() => ({}));
      setEstado(r.ok ? { tipo: "ok", texto: j.mensaje } : { tipo: "error", texto: j.error || "No pudimos mandar el enlace. Intenta más tarde." });
    } catch {
      setEstado({ tipo: "error", texto: "No pudimos mandar el enlace. Revisa tu conexión." });
    } finally { setEnviando(false); }
  };
  return (
    <main className="mx-auto grid w-full max-w-[520px] gap-5 px-4 py-12 text-base text-[#0B1033]">
      <h1 className="text-[2rem] font-bold leading-tight" style={{ fontFamily: TITULOS }}>Tu panel de partner</h1>
      <p className="text-[#4B5270]">Escribe el correo con el que te dimos de alta como partner. Te mandamos un enlace para entrar (sirve una vez y vence en 30 minutos).</p>
      <form onSubmit={pedir} className="grid gap-3 rounded-2xl border border-[#E6E8F0] bg-white p-5">
        <label htmlFor="partner-correo" className="font-bold">Correo</label>
        <input id="partner-correo" type="email" required autoComplete="email" value={correo} onChange={(e) => setCorreo(e.target.value)} className="h-12 w-full rounded-xl border border-[#C9CDE0] px-4 text-base outline-none focus-visible:border-[#2C56E8] focus-visible:ring-[3px] focus-visible:ring-[#2C56E8]/30" />
        <button type="submit" className={`${BOTON} bg-[#2C56E8] text-white hover:bg-[#1F44C8]`} disabled={enviando}>{enviando ? "Enviando…" : "Mandarme el enlace"}</button>
        {estado ? <p role={estado.tipo === "error" ? "alert" : "status"} className={estado.tipo === "error" ? "font-bold text-[#B91C1C]" : "font-bold text-[#166534]"}>{estado.texto}</p> : null}
      </form>
      <Ayuda />
    </main>
  );
}

function Ayuda() {
  return (
    <p className="text-[#4B5270]">
      ¿Necesitas ayuda? <a className="font-bold text-[#2C56E8] underline underline-offset-2" href={enlaceWhatsapp(WHATSAPP_VENTAS, "Hola ADAMIA, soy partner y necesito ayuda con mi panel.")} target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a> o a{" "}
      <a className="font-bold text-[#2C56E8] underline underline-offset-2" href={`mailto:${RESPONSABLE.correoPrivacidad}`}>{RESPONSABLE.correoPrivacidad}</a>.
    </p>
  );
}

function Panel({ datos, onSalir }) {
  const [copiado, setCopiado] = useState(false);
  const qr = useMemo(() => qrComoDataUrl(datos.partner.link, { celda: 12, margen: 2 }), [datos.partner.link]);
  const k = datos.kpis;
  const copiar = async () => { try { await navigator.clipboard.writeText(datos.partner.link); setCopiado(true); window.setTimeout(() => setCopiado(false), 2500); } catch { /* el link está a la vista */ } };
  const saludo = datos.partner.nombre.replace(/^(c\.?\s?p\.?|lic\.?|ing\.?|dr\.?|dra\.?)\s+/i, "").split(/\s+/)[0];
  return (
    <>
      <Barra onSalir={onSalir} />
      <main data-pagina="panel-partner" className="mx-auto grid w-full max-w-[1160px] gap-6 px-4 py-8 text-base text-[#0B1033]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid gap-1">
            <h1 className="text-[2rem] font-bold leading-tight" style={{ fontFamily: TITULOS }}>{`Hola, ${saludo}`}</h1>
            <p className="text-[#4B5270]">{`Tu panel de partner ADAMIA · tu comisión: ${datos.partner.comision}`}</p>
          </div>
          <div className="grid gap-2 rounded-xl bg-[#F3F1FF] p-3">
            <code className="font-bold text-[#5A3CF4] break-all">{datos.partner.link.replace(/^https?:\/\//, "")}</code>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={copiar} className={`${BOTON} border-2 border-[#C9CDE0] bg-white text-[#0B1033]`}>{copiado ? "¡Copiado!" : "Copiar"}</button>
              <a href={qr} download={`qr-${datos.partner.slug}.gif`} className={`${BOTON} border-2 border-[#C9CDE0] bg-white text-[#0B1033]`}>Descargar QR</a>
            </div>
          </div>
        </div>
        <section aria-label="Resumen" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[["Visitas a tu página", k.visitas], ["Tus prospectos", k.prospectos], ["Clientes ganados", k.ganados], ["Comisión por cobrar", k.meses_gratis && !k.por_cobrar ? `${k.meses_gratis} ${k.meses_gratis === 1 ? "mes" : "meses"} gratis` : dinero(k.por_cobrar)]].map(([t, v]) => (
            <div key={t} className="grid gap-1 rounded-2xl border border-[#E6E8F0] bg-white p-4">
              <span className="text-[#4B5270]">{t}</span>
              <b className="text-[1.6rem] leading-tight">{v}</b>
            </div>
          ))}
        </section>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
          <section aria-label="Tus prospectos" className="grid content-start gap-3">
            {datos.prospectos.length ? (
              <>
                <div className="hidden overflow-x-auto rounded-2xl border border-[#E6E8F0] bg-white md:block">
                  <table className="w-full text-left text-base">
                    <thead className="bg-[#F5F7FB] text-[#374151]"><tr>{["Empresa", "Desde", "Etapa", "Tu comisión"].map((t) => <th key={t} className={`px-4 py-3 font-bold ${t === "Tu comisión" ? "text-right" : ""}`} style={{ fontSize: 16 }}>{t}</th>)}</tr></thead>
                    <tbody>
                      {datos.prospectos.map((p, i) => (
                        <tr key={`${p.empresa}-${i}`} className="border-t border-[#E6E8F0]">
                          <td className="px-4 py-3 font-bold break-words">{p.empresa}</td>
                          <td className="px-4 py-3 whitespace-nowrap">{p.desde.split("-").reverse().join("/")}</td>
                          <td className="px-4 py-3"><span data-chico className={`inline-flex rounded-full px-3 py-1 text-[15px] font-bold ${TONO[TONO_ETAPA_PARTNER[p.etapa_clave] ?? "info"]}`}>{p.etapa}</span></td>
                          <td className="px-4 py-3 text-right">{p.comision ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <ul className="grid gap-3 md:hidden" aria-label="Prospectos">
                  {datos.prospectos.map((p, i) => (
                    <li key={`${p.empresa}-${i}`} className="grid gap-1 rounded-2xl border border-[#E6E8F0] bg-white p-4 text-[17px]">
                      <div className="flex items-start justify-between gap-2"><b className="break-words">{p.empresa}</b><span data-chico className={`inline-flex shrink-0 rounded-full px-3 py-1 text-[15px] font-bold ${TONO[TONO_ETAPA_PARTNER[p.etapa_clave] ?? "info"]}`}>{p.etapa}</span></div>
                      <span className="text-[#4B5270]">{`Desde ${p.desde.split("-").reverse().join("/")}`}</span>
                      <span>{p.comision ? `Tu comisión: ${p.comision}` : "Aún sin comisión"}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#C9CDE0] bg-white p-8 text-center">
                <p className="font-bold">Aún no llegan prospectos con tu link.</p>
                <p className="text-[#4B5270]">Compártelo con tus clientes o imprime tu QR.</p>
              </div>
            )}
            <p className="text-[#4B5270]">Solo ves el nombre de la empresa, la etapa y tu comisión: por privacidad no mostramos los teléfonos ni las notas.</p>
            <Ayuda />
          </section>
          <aside aria-label="Tu QR" className="grid content-start justify-items-center gap-2 rounded-2xl border border-[#E6E8F0] bg-white p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`Código QR de tu página ${datos.partner.link}`} width={220} height={220} />
            <p className="text-center text-[#4B5270]">Imprímelo en tu despacho o compártelo por WhatsApp.</p>
          </aside>
        </div>
      </main>
    </>
  );
}

function PanelPartner() {
  const q = useSearchParams();
  const [estado, setEstado] = useState({ fase: "cargando" });
  const cargar = useCallback(async (token) => {
    try {
      const r = await fetch(`${BACKEND}/checador/partners/panel`, { headers: { authorization: `Bearer ${token}` } });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) { guardar(null); setEstado({ fase: "entrar", mensaje: j.error }); return; }
      if (!r.ok) throw new Error(j.error || "No pudimos cargar tu panel.");
      setEstado({ fase: "panel", datos: j });
    } catch (e) {
      setEstado({ fase: "entrar", mensaje: e.message });
    }
  }, []);
  useEffect(() => {
    const acceso = q.get("acceso");
    (async () => {
      if (enlaceAccesoValido(acceso)) {
        // Se quita el enlace de la barra de direcciones (sirve una vez; que no quede en el historial).
        window.history.replaceState(null, "", "/partner");
        try {
          const r = await fetch(`${BACKEND}/checador/partners/panel/entrar`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token: acceso }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok || !j.token) { setEstado({ fase: "entrar", mensaje: j.error || "El enlace ya se usó o venció. Pide uno nuevo." }); return; }
          guardar(j.token);
          await cargar(j.token);
        } catch { setEstado({ fase: "entrar", mensaje: "No pudimos abrir tu panel. Revisa tu conexión." }); }
        return;
      }
      const t = leer();
      if (t) await cargar(t); else setEstado({ fase: "entrar" });
    })();
  }, [q, cargar]);
  const salir = () => { guardar(null); setEstado({ fase: "entrar" }); };
  if (estado.fase === "cargando") return <><Barra /><p role="status" className="p-8 text-center text-base text-[#4B5270]">Abriendo tu panel…</p></>;
  if (estado.fase === "panel") return <Panel datos={estado.datos} onSalir={salir} />;
  return <><Barra /><Entrar mensaje={estado.mensaje} /></>;
}

export default function Pagina() {
  return <Suspense fallback={null}><PanelPartner /></Suspense>;
}
