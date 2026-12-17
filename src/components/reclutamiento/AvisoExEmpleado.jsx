"use client";

// OT-001c (D-006): la persona a contratar ya trabajó en la empresa y su ficha está de baja.
// RH elige reactivar su ficha o crear una nueva; nada se une sin su confirmación.
import s from "./reclutamiento.module.css";

const OPCIONES = [
  {
    valor: "reactivar",
    titulo: "Reactivar su ficha",
    texto:
      "Conserva su historial (asistencias, nóminas, documentos). Se actualizan fecha de ingreso, sucursal y puesto; se da de alta en los checadores y vuelve a contar para la facturación.",
  },
  {
    valor: "nuevo",
    titulo: "Crear una ficha nueva",
    texto:
      "Empieza limpia; la ficha anterior se queda de baja con su historial. El correo no puede repetirse en la empresa: usa otro o déjalo vacío.",
  },
];

// «2026-03-15» → «15 mar 2026» sin depender de la zona horaria del navegador.
export function fechaCorta(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  if (!m) return "—";
  const mes = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"][Number(m[2]) - 1];
  return mes ? `${Number(m[3])} ${mes} ${m[1]}` : "—";
}

export default function AvisoExEmpleado({ exEmpleado, valor, onElegir }) {
  const datos = [
    ["Empleado", `#${exEmpleado.id_empleado} · ${exEmpleado.nombre || "Sin nombre"}`],
    ["Último puesto", exEmpleado.puesto || "—"],
    ["Sucursal", exEmpleado.sucursal || "—"],
    ["Baja", fechaCorta(exEmpleado.fecha_baja)],
  ];
  return (
    <section className={s.exAviso} aria-labelledby="ex-empleado-titulo">
      <h3 id="ex-empleado-titulo">Esta persona ya trabajó en la empresa</h3>
      <p>Encontramos su ficha por su correo o teléfono. Elige qué hacer; nada se une sin tu confirmación.</p>
      <dl className={s.exDatos}>
        {datos.map(([etiqueta, dato]) => (
          <div key={etiqueta}>
            <dt>{etiqueta}</dt>
            <dd>{dato}</dd>
          </div>
        ))}
      </dl>
      <div role="radiogroup" aria-label="Qué hacer con su ficha anterior">
        {OPCIONES.map((o) => (
          <label key={o.valor} className={s.exOpcion}>
            <input
              type="radio"
              name="recontratacion"
              value={o.valor}
              checked={valor === o.valor}
              onChange={() => onElegir(o.valor)}
            />
            <span>
              <b>{o.titulo}</b>
              <span>{o.texto}</span>
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}
