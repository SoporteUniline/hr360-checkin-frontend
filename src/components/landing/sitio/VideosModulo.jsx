import VideoModulo from "./VideoModulo";
import { videoDe } from "@/lib/sitio/videosModulos";

// «Míralo en acción»: el módulo en la computadora y en el celular (videos de 15 s con pantallas reales y datos de
// ejemplo). La descripción para lectores de pantalla va en el párrafo sr-only.
export default function VideosModulo({ m }) {
  const esc = videoDe(m, "escritorio");
  const mov = videoDe(m, "movil");
  return (
    <section className="vm" aria-labelledby="vm-titulo">
      <div className="wrap">
        <div className="vm-encabezado">
          <span className="eyebrow">Míralo en acción · 15 segundos</span>
          <h2 id="vm-titulo">Así se ve <span className="aurora">en tu computadora y en tu celular.</span></h2>
        </div>
        <p className="sr-only">{m.alt}</p>
        <div className="vm-grid">
          <figure className="vm-esc haz">
            <VideoModulo src={`${esc}.mp4`} poster={`${esc}.webp`} ancho={1280} alto={720} etiqueta={`${m.nombre} en la computadora`} />
          </figure>
          <figure className="vm-mov haz">
            <VideoModulo src={`${mov}.mp4`} poster={`${mov}.webp`} ancho={540} alto={960} etiqueta={`${m.nombre} en el celular`} />
          </figure>
        </div>
        <p className="vm-nota">Datos de ejemplo. Así se ven las pantallas de ADAMIA.</p>
      </div>
    </section>
  );
}
