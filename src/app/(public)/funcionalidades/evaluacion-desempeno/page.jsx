import PaginaDetalle from "@/components/landing/sitio/PaginaDetalle";
import { detalleDe, metadataDe, moduloVideo, OTRAS_VIDEO } from "@/lib/sitio/videosModulos";

// Página de módulo con video (29/11/2026). Contenido en src/lib/sitio/videosModulos.js.
const m = moduloVideo("evaluacion-desempeno");
export const metadata = metadataDe(m);

export default function Pagina() {
  return <PaginaDetalle d={detalleDe(m)} video={m} otras={OTRAS_VIDEO} />;
}
