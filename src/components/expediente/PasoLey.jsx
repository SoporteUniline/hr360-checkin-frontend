"use client";

// Un renglón de la lista de ley: estado (hecho / falta / no aplica…), fuente, de dónde sale y, para RH, subir el documento
// o marcar el paso a mano (solo Ingreso y Salida) con quién y cuándo. Todo en la página, sin ventanas.
// (01/12/2026) Estándar de fichas: es un <tbody> de la tabla de pasos (renglón de 13 px con AccionesFila y, debajo, la
// fila que se abre para subir o para escribir por qué «no aplica»; Esc la cierra).
import { useState } from "react";
import { Ban, CircleCheck, Undo2, Upload } from "lucide-react";
import { etiquetaEstado, origenItem, puedeMarcar, puedeSubir } from "@/lib/expediente/presentacion.mjs";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import { CELDA_ACCIONES, CELDA_NOMBRE, FILA, SECUNDARIO as TENUE, VACIO } from "@/components/tabla/estandar/estilos";
import FormArchivo from "./FormArchivo";
import { BOTON, BOTON_SECUNDARIO, CAMPO, CELDA_ABIERTA, ETIQUETA_FORM, Etiqueta } from "./Piezas";

export const COLUMNAS_PASOS = 5;

export default function PasoLey({ item, puedeEditar, onSubir, onMarcar }) {
  const [abierto, setAbierto] = useState(null); // "subir" | "no_aplica"
  const [nota, setNota] = useState("");
  const [guardando, setGuardando] = useState(false);
  const { texto, tono } = etiquetaEstado(item);
  const origen = origenItem(item);
  const marcar = async (estado, motivo = null) => {
    setGuardando(true);
    try {
      await onMarcar(item, estado, motivo);
      setAbierto(null);
      setNota("");
    } finally {
      setGuardando(false);
    }
  };
  const pendiente = item.estado === "falta" || item.estado === "vencido";
  const marcable = puedeMarcar(item, puedeEditar);
  const acciones = puedeEditar ? [
    puedeSubir(item, puedeEditar) ? { accion: "subir", Icono: Upload, etiqueta: item.estado === "cumplido" || item.estado === "por_vencer" ? "Subir otro" : "Subir documento", onClick: () => setAbierto(abierto === "subir" ? null : "subir") } : null,
    marcable && pendiente ? { accion: "marcar", Icono: CircleCheck, etiqueta: "Marcar como hecho", disabled: guardando, onClick: () => marcar("hecho") } : null,
    marcable && item.estado !== "no_aplica" && item.origen !== "documento" && item.origen !== "vinculado"
      ? { accion: "no_aplica", Icono: Ban, etiqueta: "No aplica", disabled: guardando, onClick: () => setAbierto(abierto === "no_aplica" ? null : "no_aplica") } : null,
    marcable && item.marca ? { accion: "quitar", Icono: Undo2, etiqueta: "Quitar marca", disabled: guardando, onClick: () => marcar("falta") } : null,
  ].filter(Boolean) : [];

  return (
    <tbody data-paso={item.clave} data-estado={item.estado}>
      <tr className={FILA}>
        <td className={`${CELDA_NOMBRE} max-w-[320px] truncate`} title={item.nombre}>
          {item.nombre}
          {item.nivel === "recomendado" ? <span className={`font-normal ${TENUE}`}> · Recomendado</span> : null}
        </td>
        <td><Etiqueta tono={tono}>{texto}</Etiqueta></td>
        <td className="max-w-[240px] truncate" title={item.fuente || undefined}>{item.fuente || <span className={VACIO}>—</span>}</td>
        <td className="max-w-[340px] truncate" title={origen || undefined}>{origen || <span className={VACIO}>—</span>}</td>
        <td className={CELDA_ACCIONES}>{acciones.length ? <AccionesFila acciones={acciones} /> : null}</td>
      </tr>
      {abierto === "subir" ? (
        <tr>
          <td colSpan={COLUMNAS_PASOS} className={CELDA_ABIERTA}>
            <FormArchivo
              titulo={`Subir: ${item.nombre}`}
              ayuda="Queda en su carpeta y cuenta en la lista de ley. La categoría se elige sola."
              nombreInicial={item.nombre}
              sugerirVencimiento={item.sugerir_vencimiento}
              onCancelar={() => setAbierto(null)}
              onEnviar={async (datos) => { await onSubir(item, datos); setAbierto(null); }}
            />
          </td>
        </tr>
      ) : null}
      {abierto === "no_aplica" ? (
        <tr>
          <td colSpan={COLUMNAS_PASOS} className={CELDA_ABIERTA}>
            <form className="grid max-w-xl gap-2" onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); if (nota.trim()) marcar("no_aplica", nota.trim()); }}
              onKeyDown={(e) => { if (e.key === "Escape") setAbierto(null); }}>
              <label htmlFor={`no-aplica-${item.clave}`} className={ETIQUETA_FORM}>¿Por qué no aplica?</label>
              <input id={`no-aplica-${item.clave}`} className={CAMPO} value={nota} maxLength={300} autoFocus onChange={(e) => setNota(e.target.value)} placeholder="Por ejemplo: trabaja por honorarios" />
              <div className="flex flex-wrap gap-2">
                <button type="submit" className={BOTON} disabled={guardando || !nota.trim()}>Guardar «no aplica»</button>
                <button type="button" className={BOTON_SECUNDARIO} onClick={() => setAbierto(null)}>Cancelar</button>
              </div>
            </form>
          </td>
        </tr>
      ) : null}
    </tbody>
  );
}
