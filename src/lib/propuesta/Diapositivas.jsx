// Las 11 láminas de la «Presentación ADAMIA» (15/12/2026, maqueta «PresentacionAdamia» aprobada por el dueño;
// docs/propuesta-adamia.md). Copia fiel de la maqueta (1280 × 720 px por lámina) con los datos del cliente. No se ve en
// pantalla: se pinta fuera de la vista, el navegador acomoda todo (flex y grid) y src/lib/propuesta/modelo.mjs lee las
// posiciones para armar el PDF (texto vectorial) y el PowerPoint (texto editable). Los colores son los de la maqueta
// (impresos en el PDF; no siguen el tema del panel). data-dispositivo marca las ventanas de navegador y los teléfonos.
/* eslint-disable @next/next/no-img-element -- láminas fuera de pantalla para medir y copiar a PDF/PPTX: hacen falta <img> normales con el tamaño y el recorte (object-fit) reales, no next/image. */
const TINTA = "#0b1033";
const GRIS = "#4b5270";
const AZUL = "#2563eb";
const TITULO = "var(--font-outfit), Outfit, sans-serif";
const IMG = {
  equipo: "/landing/equipo.webp",
  rh: "/landing/rh.webp",
  planta: "/landing/planta.webp",
  uniformes: "/landing/uniformes.webp",
  campo: "/landing/campo.webp",
  supervisor: "/landing/supervisor.webp",
  asistenciasRegistros: "/ayuda/capturas/asistencias/asistencias-registros.webp",
  asistenciasCelular: "/ayuda/capturas/asistencias/asistencias-celular.webp",
  nominaRevisar: "/ayuda/capturas/nomina/nueva-nomina-revisar.webp",
  misRecibos: "/ayuda/capturas/nomina/mis-recibos-celular.webp",
  contratos: "/ayuda/capturas/documentos/contratos.webp",
  permisosCalendario: "/ayuda/capturas/permisos/permisos-calendario.webp",
  candidatos: "/ayuda/capturas/reclutamiento/candidatos.webp",
  inicioCelular: "/ayuda/capturas/mi-espacio/inicio.webp",
  marcaClara: "/correo/adamia-marca-clara.png",
  marcaAzul: "/correo/adamia-marca-azul.png",
};
export const IMAGENES_PRESENTACION = Object.values(IMG);

const CSS = `
.pa-s{width:1280px;height:720px;background:#fff;box-sizing:border-box;position:relative;overflow:hidden;font-family:var(--font-adamia),'Plus Jakarta Sans',system-ui,sans-serif;color:${TINTA}}
.pa-s *{box-sizing:border-box}
.pa-pad{padding:60px 72px}
.pa-foto{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pa-velo{position:absolute;inset:0;background:rgba(9,14,46,.66)}
.pa-cont{position:relative;height:100%;display:flex;flex-direction:column}
.pa-logo{display:flex;align-items:center;gap:10px;font-family:${TITULO};font-weight:700;letter-spacing:.16em;font-size:17px}
.pa-logo img{width:30px;height:30px}
.pa-eti{color:${AZUL};font-weight:700;font-size:14px;letter-spacing:.14em}
.pa-t{font-family:${TITULO};font-weight:700;letter-spacing:-0.02em;margin:0;font-size:46px;line-height:1.08}
.pa-p{font-size:19px;line-height:1.55;color:${GRIS};margin:0}
.pa-n{position:absolute;right:72px;bottom:30px;color:#8a90a8;font-size:13px}
.pa-firma{position:absolute;left:72px;bottom:28px;display:flex;align-items:center;gap:8px;font-family:${TITULO};font-weight:700;letter-spacing:.16em;font-size:12px;color:#8a90a8}
.pa-firma img{width:18px;height:18px}
.pa-nav{border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 24px 60px rgba(11,16,51,.22),0 0 0 1px rgba(11,16,51,.06)}
.pa-nav .pa-barra{height:26px;background:#F1F3F8;display:flex;align-items:center;gap:6px;padding:0 12px}
.pa-nav .pa-barra i{width:9px;height:9px;border-radius:50%;background:#D5D9E6;display:block}
.pa-nav>img{display:block;width:100%}
.pa-tel{border-radius:34px;border:9px solid ${TINTA};overflow:hidden;background:#fff;box-shadow:0 24px 50px rgba(11,16,51,.28)}
.pa-tel img{display:block;width:100%}
.pa-li{display:flex;gap:14px;align-items:flex-start;font-size:19px;line-height:1.45;color:${TINTA}}
.pa-pt{width:10px;height:10px;border-radius:3px;background:${AZUL};margin-top:10px;flex:none}
.pa-chip{white-space:nowrap;align-self:start;display:inline-block;background:#EAEFFF;color:#1E40AF;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:700;letter-spacing:.04em}
.pa-area{font-family:${TITULO};font-size:24px;font-weight:700;margin-top:16px}
.pa-ley{border:1px solid #E3E6EF;border-radius:16px;padding:16px 18px}
.pa-ley b{display:block;font-family:${TITULO};font-size:26px;font-weight:700;color:#1d4ed8}
.pa-precio{border:1px solid #E3E6EF;border-radius:20px;padding:24px}
.pa-cifra{font-family:${TITULO};font-size:54px;font-weight:700;margin-top:2px}
.pa-paso{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);border-radius:18px;padding:24px}
`;

function Nav({ src, estilo }) {
  return (
    <div className="pa-nav" data-dispositivo="nav" style={{ position: "absolute", ...estilo }}>
      <div className="pa-barra"><i /><i /><i /></div>
      <img src={src} alt="" />
    </div>
  );
}
function Tel({ src, estilo }) {
  return <div className="pa-tel" data-dispositivo="tel" style={{ position: "absolute", ...estilo }}><img src={src} alt="" /></div>;
}
const Firma = () => <div className="pa-firma"><img src={IMG.marcaAzul} alt="" />ADAMIA</div>;
const Num = ({ n }) => <div className="pa-n">{n}</div>;
const Punto = ({ children, estilo }) => <div className="pa-li" style={estilo}><span className="pa-pt" /><span>{children}</span></div>;

/**
 * d = datosPresentacion() de src/lib/propuesta/calculo.mjs: { empresaMayus, activos, archivados, precioActivo,
 * precioArchivado, total, iva, conModulos, vendedor, correo, fecha }.
 */
export default function Diapositivas({ d }) {
  return (
    <div data-presentacion style={{ display: "flex", flexDirection: "column", gap: 40, width: 1280 }}>
      <style>{CSS}</style>

      {/* 1 PORTADA */}
      <section className="pa-s" data-lamina="1">
        <img className="pa-foto" src={IMG.equipo} alt="" />
        <div className="pa-velo" />
        <div className="pa-cont pa-pad" style={{ color: "#fff" }}>
          <div className="pa-logo"><img src={IMG.marcaClara} alt="" />ADAMIA</div>
          <div style={{ marginTop: "auto" }}>
            <div style={{ fontWeight: 700, fontSize: 15, letterSpacing: ".14em", opacity: 0.85 }}>{`PRESENTACIÓN PARA ${d.empresaMayus}`}</div>
            <h1 className="pa-t" style={{ fontSize: 74, marginTop: 16 }}>Recursos Humanos<br />sin complicaciones</h1>
            <p style={{ fontSize: 22, lineHeight: 1.5, margin: "20px 0 0", opacity: 0.92, maxWidth: 760 }}>Asistencias, nómina, expediente y todo lo de tu gente en un solo lugar, con las reglas de México ya incluidas.</p>
          </div>
          <div style={{ marginTop: 44, display: "flex", justifyContent: "space-between", opacity: 0.8, fontSize: 15 }}><span>adamia.com.mx</span><span>{d.fecha}</span></div>
        </div>
      </section>

      {/* 2 LO QUE RESUELVE */}
      <section className="pa-s" data-lamina="2" style={{ display: "grid", gridTemplateColumns: "500px 1fr" }}>
        <div style={{ position: "relative" }}><img className="pa-foto" src={IMG.rh} alt="" /></div>
        <div className="pa-pad" style={{ paddingLeft: 60, display: "flex", flexDirection: "column" }}>
          <div className="pa-eti">LO QUE RESUELVE</div>
          <h2 className="pa-t" style={{ marginTop: 14, fontSize: 42 }}>Menos captura, menos errores, cero pendientes con la ley</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 22, marginTop: 36 }}>
            <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: 16 }}><span className="pa-chip" style={{ background: "#FDECEC", color: "#9F1D1D", justifySelf: "start" }}>HOY</span><span className="pa-p">Listas en Excel, checadas que no cuadran, nómina a mano y documentos en carpetas.</span></div>
            <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: 16 }}><span className="pa-chip" style={{ justifySelf: "start" }}>CON ADAMIA</span><span className="pa-p">La asistencia llega sola, la nómina se calcula con lo que pasó y cada expediente está completo.</span></div>
            <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: 16 }}><span className="pa-chip" style={{ background: "#E7F6EC", color: "#166534", justifySelf: "start" }}>RESULTADO</span><span className="pa-p">RH dedica su tiempo a la gente, no a capturar, y todo queda listo para una revisión.</span></div>
          </div>
        </div>
        <Num n={2} />
      </section>

      {/* 3 CUATRO ÁREAS */}
      <section className="pa-s pa-pad" data-lamina="3">
        <div className="pa-eti">TODO EN UN SOLO LUGAR</div>
        <h2 className="pa-t" style={{ marginTop: 14 }}>Cuatro áreas, una sola app</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 20, marginTop: 38 }}>
          {[
            [IMG.planta, "Asistencias", "Reloj checador, app y reporte de horas."],
            [IMG.rh, "Nómina", "Con lo que pasó en el periodo y timbrada."],
            [IMG.uniformes, "Expediente", "Documentos, contratos y firmas."],
            [IMG.equipo, "Tu gente", "Permisos, reclutamiento, clima y desempeño."],
          ].map(([src, t, p]) => (
            <div key={t}>
              <div style={{ height: 220, borderRadius: 16, overflow: "hidden" }}><img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} /></div>
              <div className="pa-area">{t}</div>
              <div className="pa-p" style={{ fontSize: 16, marginTop: 4 }}>{p}</div>
            </div>
          ))}
        </div>
        <Firma /><Num n={3} />
      </section>

      {/* 4 ASISTENCIAS */}
      <section className="pa-s" data-lamina="4" style={{ background: "#F5F7FC" }}>
        <div className="pa-pad" style={{ width: 470, position: "relative", zIndex: 1 }}>
          <div className="pa-eti">ASISTENCIAS</div>
          <h2 className="pa-t" style={{ marginTop: 14, fontSize: 40 }}>Sabes quién llegó, a qué hora y cuánto trabajó</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 30 }}>
            <Punto>Reloj ZKTeco o Hikvision, o checada con foto y ubicación.</Punto>
            <Punto>Retardos, comida y horas extra calculados al día.</Punto>
            <Punto>Correcciones con motivo y bitácora.</Punto>
          </div>
        </div>
        <Nav src={IMG.asistenciasRegistros} estilo={{ left: 520, top: 70, width: 820 }} />
        <Tel src={IMG.asistenciasCelular} estilo={{ left: 440, top: 330, width: 190 }} />
        <Firma /><Num n={4} />
      </section>

      {/* 5 NÓMINA */}
      <section className="pa-s" data-lamina="5">
        <Nav src={IMG.nominaRevisar} estilo={{ left: -60, top: 80, width: 780 }} />
        <Tel src={IMG.misRecibos} estilo={{ left: 560, top: 300, width: 190 }} />
        <div className="pa-pad" style={{ position: "absolute", right: 0, top: 0, width: 500 }}>
          <div className="pa-eti">NÓMINA Y TIMBRADO</div>
          <h2 className="pa-t" style={{ marginTop: 14, fontSize: 40 }}>La nómina sale de lo que realmente pasó</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 30 }}>
            <Punto>Toma asistencias, permisos y horas extra sin volver a capturar.</Punto>
            <Punto>Préstamos y ajustes se descuentan solos.</Punto>
            <Punto>Recibos timbrados ante el SAT, también en masa.</Punto>
            <Punto>Cada empleado ve su recibo en el celular.</Punto>
          </div>
        </div>
        <Num n={5} />
      </section>

      {/* 6 EXPEDIENTE */}
      <section className="pa-s" data-lamina="6" style={{ background: "#F5F7FC" }}>
        <div className="pa-pad" style={{ width: 470 }}>
          <div className="pa-eti">EXPEDIENTE, CONTRATOS Y PERMISOS</div>
          <h2 className="pa-t" style={{ marginTop: 14, fontSize: 40 }}>Cada expediente completo y al día</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 30 }}>
            <Punto>Documentos vigentes, con aviso de lo que falta.</Punto>
            <Punto>Contratos con tus plantillas; el empleado firma en su celular.</Punto>
            <Punto>Permisos y vacaciones con su saldo, en calendario.</Punto>
          </div>
        </div>
        <Nav src={IMG.contratos} estilo={{ left: 500, top: 60, width: 700 }} />
        <Nav src={IMG.permisosCalendario} estilo={{ left: 620, top: 340, width: 640 }} />
        <Firma /><Num n={6} />
      </section>

      {/* 7 TU GENTE */}
      <section className="pa-s" data-lamina="7">
        <Nav src={IMG.candidatos} estilo={{ left: -60, top: 90, width: 760 }} />
        <div className="pa-pad" style={{ position: "absolute", right: 0, top: 0, width: 520 }}>
          <div className="pa-eti">TU GENTE</div>
          <h2 className="pa-t" style={{ marginTop: 14, fontSize: 40 }}>Atraer, cuidar y hacer crecer a tu equipo</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 30 }}>
            {[
              ["Reclutamiento", "Vacantes y candidatos, también por WhatsApp."],
              ["Clima laboral y NOM-035", "Encuestas y el informe que pide la norma."],
              ["Desempeño y objetivos", "Evaluaciones, objetivos por área y tareas."],
              ["Comunicados e inducción", "Avisos por área y bienvenida a los nuevos."],
            ].map(([t, p]) => (
              <div key={t}><div style={{ fontSize: 19, fontWeight: 700 }}>{t}</div><div className="pa-p" style={{ fontSize: 16 }}>{p}</div></div>
            ))}
          </div>
        </div>
        <Firma /><Num n={7} />
      </section>

      {/* 8 APP DEL EMPLEADO */}
      <section className="pa-s" data-lamina="8" style={{ display: "grid", gridTemplateColumns: "560px 1fr" }}>
        <div style={{ position: "relative" }}><img className="pa-foto" src={IMG.planta} alt="" style={{ objectPosition: "30% center" }} /></div>
        <div style={{ position: "relative", background: "#F5F7FC" }}>
          <div className="pa-pad" style={{ paddingLeft: 56 }}>
            <div className="pa-eti">APP DEL EMPLEADO</div>
            <h2 className="pa-t" style={{ marginTop: 14, fontSize: 38 }}>Tus empleados resuelven solos desde su teléfono</h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px 20px", marginTop: 22 }}>
              {["Checa su entrada", "Ve sus recibos", "Pide permisos", "Firma documentos"].map((t) => <Punto key={t} estilo={{ fontSize: 17 }}>{t}</Punto>)}
            </div>
          </div>
          <Tel src={IMG.inicioCelular} estilo={{ left: 90, top: 360, width: 200 }} />
          <Tel src={IMG.misRecibos} estilo={{ left: 330, top: 390, width: 200 }} />
        </div>
        <Num n={8} />
      </section>

      {/* 9 HECHO PARA MÉXICO */}
      <section className="pa-s" data-lamina="9" style={{ display: "grid", gridTemplateColumns: "1fr 470px" }}>
        <div className="pa-pad">
          <div className="pa-eti">HECHO PARA MÉXICO</div>
          <h2 className="pa-t" style={{ marginTop: 14 }}>Las reglas de la ley ya vienen incluidas</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 14, marginTop: 34 }}>
            {[
              ["LFT", "Jornada, descansos y horas extra"],
              ["IMSS", "Datos y cálculos de cada empleado"],
              ["SAT", "Recibos de nómina timbrados"],
              ["NOM-035", "Riesgo psicosocial y clima"],
            ].map(([t, p]) => <div key={t} className="pa-ley"><b>{t}</b><div className="pa-p" style={{ fontSize: 15 }}>{p}</div></div>)}
            <div className="pa-ley" style={{ gridColumn: "span 2" }}><b>Reforma 2027</b><div className="pa-p" style={{ fontSize: 15 }}>Registro de jornada como lo pide la ley</div></div>
          </div>
        </div>
        <div style={{ position: "relative" }}><img className="pa-foto" src={IMG.campo} alt="" /></div>
        <Firma />
      </section>

      {/* 10 INVERSIÓN */}
      <section className="pa-s pa-pad" data-lamina="10">
        <div className="pa-eti">{`INVERSIÓN PARA ${d.empresaMayus}`}</div>
        <h2 className="pa-t" style={{ marginTop: 14 }}>{d.conModulos ? "Pagas por tus empleados y los módulos que uses" : "Pagas solo por tus empleados"}</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.15fr", gap: 20, marginTop: 36 }}>
          <div className="pa-precio"><div style={{ color: GRIS, fontWeight: 600, fontSize: 17 }}>Empleado activo</div><div className="pa-cifra">{d.precioActivo}</div><div style={{ color: GRIS, fontSize: 15 }}>{`al mes · ${d.activos} ${d.activos === 1 ? "activo" : "activos"}`}</div></div>
          <div className="pa-precio"><div style={{ color: GRIS, fontWeight: 600, fontSize: 17 }}>Empleado archivado</div><div className="pa-cifra">{d.precioArchivado}</div><div style={{ color: GRIS, fontSize: 15 }}>{`al mes · ${d.archivados} ${d.archivados === 1 ? "archivado" : "archivados"}`}</div></div>
          <div style={{ background: "#1d4ed8", color: "#fff", borderRadius: 20, padding: 24 }}><div style={{ fontWeight: 600, fontSize: 17, opacity: 0.9 }}>Tu total al mes</div><div className="pa-cifra">{d.total}</div><div style={{ fontSize: 15, opacity: 0.9 }}>{`${d.iva}${d.conModulos ? " · con módulos" : ""} · detalle en la cotización`}</div></div>
        </div>
        <div style={{ marginTop: 26, display: "grid", gridTemplateColumns: "150px 1fr", borderRadius: 18, overflow: "hidden", background: "#F0F5FF" }}>
          <img src={IMG.supervisor} alt="" style={{ width: 150, height: 150, objectFit: "cover", objectPosition: "center 25%", display: "block" }} />
          <div style={{ padding: "22px 26px", borderLeft: `6px solid ${AZUL}` }}>
            <div style={{ fontFamily: TITULO, fontSize: 23, fontWeight: 700, color: "#1E40AF" }}>Nuestra propuesta de valor</div>
            <div style={{ fontSize: 20, lineHeight: 1.5, marginTop: 6 }}>Si necesitas algún <b>reporte a la medida</b> o <b>vistas básicas</b> para tu operación, te las hacemos <b>sin costo</b>.</div>
          </div>
        </div>
        <Firma /><Num n={10} />
      </section>

      {/* 11 CIERRE */}
      <section className="pa-s" data-lamina="11">
        <img className="pa-foto" src={IMG.uniformes} alt="" />
        <div className="pa-velo" />
        <div className="pa-cont pa-pad" style={{ color: "#fff" }}>
          <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: ".14em", opacity: 0.85 }}>SIGUIENTES PASOS</div>
          <h2 className="pa-t" style={{ marginTop: 14, fontSize: 50 }}>Así empiezas</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 20, marginTop: 40 }}>
            {[
              ["1", "Contrata en línea", "Con los empleados que tienes hoy."],
              ["2", "Sube tu Excel", "Con la plantilla que te damos."],
              ["3", "Conecta tu reloj", "O usa la app desde ese día."],
            ].map(([n, t, p]) => (
              <div key={n} className="pa-paso">
                <div style={{ fontFamily: TITULO, fontSize: 36, fontWeight: 700 }}>{n}</div>
                <div style={{ fontSize: 22, fontWeight: 700, marginTop: 6 }}>{t}</div>
                <div style={{ fontSize: 16, opacity: 0.9, marginTop: 4 }}>{p}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <div style={{ fontFamily: TITULO, fontSize: 28, fontWeight: 700 }}>¿Lo platicamos?</div>
              <div style={{ fontSize: 18, opacity: 0.9, marginTop: 4 }}>{`${d.vendedor} · ${d.correo} · adamia.com.mx`}</div>
            </div>
            <div className="pa-logo"><img src={IMG.marcaClara} alt="" />ADAMIA</div>
          </div>
        </div>
      </section>
    </div>
  );
}
