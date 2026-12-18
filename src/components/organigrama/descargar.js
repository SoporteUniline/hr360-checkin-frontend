// Organigrama (OT-005 · R1): descargar en PNG o PDF lo que se ve (a tamaño real, sin el zoom de la pantalla).
// Las librerías se cargan solo al descargar. Una foto que no se puede leer (sin permiso CORS) sale en blanco.
const TRANSPARENTE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

async function imagen(nodo) {
  const { toPng } = await import("html-to-image");
  return toPng(nodo, {
    pixelRatio: 2, backgroundColor: "#ffffff", cacheBust: true, imagePlaceholder: TRANSPARENTE,
    width: nodo.scrollWidth, height: nodo.scrollHeight, style: { zoom: "1" },
  });
}

const guardar = (url, nombre) => {
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
};

export async function descargarOrganigrama(nodo, formato, nombre = "organigrama") {
  const png = await imagen(nodo);
  if (formato === "png") return guardar(png, `${nombre}.png`);
  const { jsPDF } = await import("jspdf");
  const ancho = nodo.scrollWidth;
  const alto = nodo.scrollHeight;
  const pdf = new jsPDF({ orientation: ancho >= alto ? "landscape" : "portrait", unit: "pt", format: "letter" });
  const pagina = { w: pdf.internal.pageSize.getWidth() - 48, h: pdf.internal.pageSize.getHeight() - 48 };
  const escala = Math.min(pagina.w / ancho, pagina.h / alto);
  pdf.addImage(png, "PNG", 24 + (pagina.w - ancho * escala) / 2, 24, ancho * escala, alto * escala);
  pdf.save(`${nombre}.pdf`);
}
