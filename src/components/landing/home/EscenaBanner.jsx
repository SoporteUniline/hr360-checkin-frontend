// Escena animada sobre la foto de cada diapositiva del carrusel (29/11/2026). Piezas de la app con datos de ejemplo
// que se arman al entrar la diapositiva (CSS en landing-home.css, bloque «Banners animados»). Decorativa: aria-hidden,
// el texto de la diapositiva ya dice lo mismo. Con «reducir movimiento» se ve el estado final.
const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
const Pin = () => (
  <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" /></svg>
);

const MODULOS = ["Asistencia", "Vacaciones", "Nómina", "Contratos", "Reclutador IA", "Clima laboral", "Evaluaciones", "Expediente 360°"];

export default function EscenaBanner({ tipo }) {
  if (tipo === "checada") {
    return (
      <div className="eb eb-checada" aria-hidden="true">
        <span className="eb-onda" /><span className="eb-pin"><Pin /></span>
        <div className="eb-card eb-a">
          <i className="eb-ok"><Check /></i>
          <div><b>Entrada registrada</b><small>Rostro verificado · 08:57</small></div>
        </div>
        <div className="eb-chip eb-b">Dentro de la geocerca · 38 m</div>
      </div>
    );
  }
  if (tipo === "ley") {
    return (
      <div className="eb eb-ley" aria-hidden="true">
        <div className="eb-card eb-a eb-jornada">
          <small>Jornada de hoy · registro digital</small>
          <div className="eb-barra"><i /></div>
          <div className="eb-horas"><span>Entrada 9:00</span><span>Comida</span><span>Salida 18:00</span></div>
        </div>
        <div className="eb-card eb-b eb-multa"><small>Multa por no registrar</small><b>hasta <span className="eb-num">5,000</span> UMA</b></div>
        <div className="eb-chip eb-c eb-verde"><i className="eb-ok"><Check /></i>ADAMIA ya lo registra</div>
      </div>
    );
  }
  if (tipo === "rostro") {
    return (
      <div className="eb eb-rostro" aria-hidden="true">
        <div className="eb-marco"><i /><i /><i /><i /><span className="eb-linea" /></div>
        <span className="eb-cerca" />
        <div className="eb-chip eb-a eb-verde"><i className="eb-ok"><Check /></i>Rostro verificado</div>
        <div className="eb-chip eb-b"><Pin />Dentro de la geocerca · 38 m</div>
      </div>
    );
  }
  if (tipo === "permiso") {
    return (
      <div className="eb eb-permiso" aria-hidden="true">
        <div className="eb-chat">
          <div className="eb-msg eb-a">
            <b>ADAMIA</b> Ana Martínez pide permiso el lun 30 nov.
            <div className="eb-btns"><span className="eb-apr">Aprobar</span><span>Rechazar</span></div>
          </div>
          <div className="eb-msg eb-yo eb-b">Aprobar <em>✓✓</em></div>
        </div>
        <div className="eb-card eb-c eb-saldo"><small>Saldo de Ana</small><b><span className="eb-12">12</span><span className="eb-11">11</span> días</b></div>
      </div>
    );
  }
  if (tipo === "modulos") {
    return (
      <div className="eb eb-modulos" aria-hidden="true">
        {MODULOS.map((m, i) => <span key={m} className="eb-mod" style={{ "--i": i }}>{m}</span>)}
      </div>
    );
  }
  return null;
}
