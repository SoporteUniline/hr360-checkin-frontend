"use client";
// Ajustes → Integraciones: las llaves (prefijo, permisos, estado, último uso) y la bitácora reciente.
// (01/12/2026, homologación: docs/homologacion.md) Antes eran tarjetas apiladas; ahora son tablas del estándar (una línea
// por registro, primera columna fija, desplazamiento lateral dentro de la tabla en el teléfono) con «Revocar» en la
// columna de acciones (AccionesFila). Mismos datos.
import { Ban } from "lucide-react";
import { estadoLlave, fechaCorta, nombrePermiso, prefijoVisible, textoUltimoUso, tonoHttp } from "@/lib/integraciones/integraciones.mjs";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, etiqueta,
} from "@/components/tabla/estandar/estilos";

const TONO = { verde: "exito", ambar: "aviso", gris: "neutro", rojo: "error" };
const Etiqueta = ({ tono, children }) => <span className={etiqueta(TONO[tono] ?? "neutro")}>{children}</span>;
const NOTA = "m-0 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-[13px] text-slate-700";

function Tabla({ etiqueta: nombre, columnas, acciones = false, minimo, children }) {
  return (
    <div className={TARJETA_TABLA}>
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" style={{ minWidth: minimo }} aria-label={nombre}>
          <thead>
            <tr className={FILA_ENCABEZADO}>
              {columnas.map((c, i) => <th key={c} scope="col" className={i === 0 ? TH_NOMBRE : TH}>{c}</th>)}
              {acciones ? <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th> : null}
            </tr>
          </thead>
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}

export function ListaLlaves({ llaves, alRevocar }) {
  if (!llaves.length) {
    return (
      <p className={NOTA}>
        <b>Todavía no hay llaves.</b> Crea una para conectar tu sistema de nómina, ERP o control de acceso.
      </p>
    );
  }
  return (
    <Tabla etiqueta="Llaves de API" acciones minimo={1080} columnas={["Llave", "Estado", "Prefijo", "Permisos", "Último uso", "Creada", "Vence"]}>
      {llaves.map((l) => {
        const estado = estadoLlave(l.estado);
        const permisos = l.permisos.map(nombrePermiso).join(", ");
        return (
          <tr key={l.id} data-llave={l.prefijo} className={FILA}>
            <td className={CELDA_NOMBRE}><span className="block max-w-[220px] truncate" title={l.nombre}>{l.nombre}</span></td>
            <td><Etiqueta tono={estado.tono}>{estado.texto}</Etiqueta></td>
            <td><code className="font-mono text-[13px] text-slate-700">{prefijoVisible(l.prefijo)}</code></td>
            <td><span className="block max-w-[260px] truncate" title={permisos}>{permisos}</span></td>
            <td>{textoUltimoUso(l)}</td>
            <td title={l.creada_por || undefined}>{fechaCorta(l.creada_en)}{l.creada_por ? ` · ${l.creada_por}` : ""}</td>
            <td>{l.revocada_en ? `Revocada: ${fechaCorta(l.revocada_en)}` : l.expira_en ? fechaCorta(l.expira_en) : <span className={SECUNDARIO}>Sin vencimiento</span>}</td>
            <td className={CELDA_ACCIONES}>
              <AccionesFila acciones={[
                l.estado !== "revocada" ? { accion: "revocar", etiqueta: "Revocar", Icono: Ban, tono: "rojo", onClick: () => alRevocar(l) } : null,
              ]} />
            </td>
          </tr>
        );
      })}
    </Tabla>
  );
}

export function Bitacora({ filas, cargando }) {
  if (cargando) return <p role="status" className="m-0 text-[13px] text-slate-500">Cargando bitácora…</p>;
  if (!filas.length) return <p className={NOTA}>Aún no hay peticiones con tus llaves.</p>;
  return (
    <Tabla etiqueta="Uso reciente de la API" minimo={860} columnas={["Método", "Ruta", "Resultado", "Fecha", "Tiempo", "Llave", "IP"]}>
      {filas.map((f) => (
        <tr key={f.id} className={FILA} data-peticion={f.id}>
          <td className={`${CELDA_NOMBRE} font-mono`}>{f.metodo}</td>
          <td><code className="block max-w-[280px] truncate font-mono text-[13px] text-slate-700">{f.ruta.replace(/^\/api\/integracion\/v1/, "")}</code></td>
          <td><Etiqueta tono={tonoHttp(f.estado)}>{f.estado}</Etiqueta></td>
          <td>{fechaCorta(f.creado_en)}</td>
          <td>{f.ms} ms</td>
          <td><span className="block max-w-[220px] truncate" title={f.llave ?? undefined}>{f.llave ?? "—"} ({prefijoVisible(f.prefijo)})</span></td>
          <td>{f.ip || <span className={SECUNDARIO}>—</span>}</td>
        </tr>
      ))}
    </Tabla>
  );
}
