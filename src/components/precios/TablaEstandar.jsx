// Tabla del estándar ADAMIA (docs/estandar-listas.md) para las pantallas de precios: primera columna fija, 13 px.
import { DESPLAZA_TABLA, FILA_ENCABEZADO, TARJETA_TABLA, TH, TH_NOMBRE } from "@/components/tabla/estandar/estilos";

export default function TablaEstandar({ nombre, columnas, minimo = 640, children, ...resto }) {
  return (
    <div className={TARJETA_TABLA} role="region" aria-label={nombre} {...resto}>
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" style={{ minWidth: minimo }}>
          <thead>
            <tr className={FILA_ENCABEZADO}>
              {columnas.map((c, i) => <th key={c.titulo} scope="col" className={`${i === 0 ? TH_NOMBRE : TH} ${c.clase ?? ""}`}>{c.titulo}</th>)}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}
