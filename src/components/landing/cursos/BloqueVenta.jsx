import Link from "next/link";

// Bloque de venta de los cursos gratis (debajo de cada video y al final). Sin estado: sirve en servidor y en cliente.
export default function BloqueVenta({ venta, grande = false }) {
  return (
    <aside className={`cur-venta${grande ? " cur-venta-grande" : ""}`} aria-label="Conoce ADAMIA">
      <p className="cur-venta-txt">{venta.texto}</p>
      <div className="cur-venta-acc">
        <a className="btn btn-primary" href={venta.demo.href} target="_blank" rel="noopener noreferrer">{venta.demo.texto}</a>
        <Link className="btn btn-line-azul" href={venta.precios.href}>{venta.precios.texto}</Link>
      </div>
    </aside>
  );
}
