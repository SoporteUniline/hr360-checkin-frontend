"use client";

// Documentos de una etapa del expediente, por carpeta: documentos propios (con su plazo de guarda y sus acciones) y lo que
// viene de otros módulos de ADAMIA (contratos, recibos, vacaciones, actas…), que se ven aquí sin copiarse. Depurar pide
// confirmar en la página. (01/12/2026) Estándar de fichas: una tabla (TH/FILA/etiqueta) con una línea por documento,
// la columna Carpeta y AccionesFila (Ver, Reemplazar, Archivar/Restaurar y Depurar al final, en rojo). Reemplazar y
// depurar se abren en una fila debajo (Esc cierra). «Subir documento» elige la carpeta y el tipo en la misma página.
import { useState } from "react";
import { Archive, ArchiveRestore, RefreshCw, Upload } from "lucide-react";
import { accionesDocumento, fechaMx, tamano, textoGuarda } from "@/lib/expediente/presentacion.mjs";
import { AccionesFila, BotonTexto } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO as TENUE, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE, VACIO,
} from "@/components/tabla/estandar/estilos";
import FormArchivo from "./FormArchivo";
import { BOTON_PELIGRO, BOTON_SECUNDARIO, CAMPO, CELDA_ABIERTA, ETIQUETA_FORM, Etiqueta, SECUNDARIO } from "./Piezas";

const COLUMNAS = 8;
const VIGENCIA = { VENCIDO: ["Vencido", "rojo"], POR_VENCER: ["Vence pronto", "ambar"] };
const nada = <span className={VACIO}>—</span>;

function estadoDocumento(doc) {
  if (doc.estatus_manual === "ARCHIVADO") return [doc.reemplazado_por_id ? "Versión anterior" : "Archivado", "gris"];
  return VIGENCIA[doc.estatus] ?? ["Vigente", "verde"];
}

function Documento({ doc, carpeta, puedeEditar, acciones }) {
  const [abierto, setAbierto] = useState(null); // "reemplazar" | "depurar"
  const [ocupado, setOcupado] = useState(false);
  const botones = accionesDocumento(doc, { puedeEditar });
  const correr = async (fn) => {
    setOcupado(true);
    try { await fn(); setAbierto(null); } finally { setOcupado(false); }
  };
  const [texto, tono] = estadoDocumento(doc);
  const guarda = textoGuarda(doc.guarda);
  const detalle = [doc.categoria_nombre, tamano(doc.archivo_tamano_bytes)].filter(Boolean).join(" · ");
  const lista = [
    botones.includes("ver") ? { accion: "ver", etiqueta: `Ver ${doc.nombre_documento}`, disabled: ocupado, onClick: () => correr(() => acciones.ver(doc)) } : null,
    botones.includes("reemplazar") ? { accion: "reemplazar", Icono: RefreshCw, etiqueta: "Reemplazar", onClick: () => setAbierto(abierto === "reemplazar" ? null : "reemplazar") } : null,
    botones.includes("archivar") ? { accion: "archivar", Icono: Archive, etiqueta: "Archivar", disabled: ocupado, onClick: () => correr(() => acciones.archivar(doc)) } : null,
    botones.includes("restaurar") ? { accion: "restaurar", Icono: ArchiveRestore, etiqueta: "Restaurar", disabled: ocupado, onClick: () => correr(() => acciones.restaurar(doc)) } : null,
    botones.includes("depurar") ? { accion: "eliminar", etiqueta: "Depurar", onClick: () => setAbierto(abierto === "depurar" ? null : "depurar") } : null,
  ].filter(Boolean);
  return (
    <tbody data-documento={doc.id}>
      <tr className={FILA}>
        <td className={`${CELDA_NOMBRE} max-w-[300px] truncate`} title={doc.nombre_documento}>
          {doc.nombre_documento}
          {Number(doc.version) > 1 ? <span className={`ml-2 font-normal ${TENUE}`}>v{doc.version}</span> : null}
        </td>
        <td>{carpeta}</td>
        <td><Etiqueta tono={tono}>{texto}</Etiqueta></td>
        <td>{doc.fecha_emision ? fechaMx(doc.fecha_emision) : <span title="Fecha en que se subió">Subido {fechaMx(doc.created_at)}</span>}</td>
        <td>{doc.fecha_vencimiento ? fechaMx(doc.fecha_vencimiento) : nada}</td>
        <td className="max-w-[300px] truncate" title={guarda || undefined} data-guarda={guarda ? "" : undefined}>{guarda || nada}</td>
        <td className="max-w-[220px] truncate" title={detalle || undefined}>{detalle || nada}</td>
        <td className={CELDA_ACCIONES}><AccionesFila acciones={lista} /></td>
      </tr>
      {abierto === "reemplazar" ? (
        <tr>
          <td colSpan={COLUMNAS} className={CELDA_ABIERTA}>
            <FormArchivo
              titulo={`Reemplazar: ${doc.nombre_documento}`}
              ayuda="La versión anterior se conserva archivada con su archivo; no se borra."
              nombreInicial={doc.nombre_documento}
              sugerirVencimiento={Number(doc.vence) === 1}
              textoGuardar="Guardar versión nueva"
              onCancelar={() => setAbierto(null)}
              onEnviar={async (datos) => { await acciones.reemplazar(doc, datos); setAbierto(null); }}
            />
          </td>
        </tr>
      ) : null}
      {abierto === "depurar" ? (
        <tr>
          <td colSpan={COLUMNAS} className={`${CELDA_ABIERTA} !bg-red-50`}>
            <div role="group" aria-label="Confirmar depuración" className="grid max-w-3xl gap-2 text-red-900" onKeyDown={(e) => { if (e.key === "Escape") setAbierto(null); }}>
              <p className="font-semibold">¿Borrar «{doc.nombre_documento}» de forma definitiva?</p>
              <p>{guarda} El archivo se borra y el movimiento queda en la bitácora. No se puede deshacer.</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={BOTON_PELIGRO} disabled={ocupado} autoFocus onClick={() => correr(() => acciones.depurar(doc))}>Sí, borrar definitivamente</button>
                <button type="button" className={BOTON_SECUNDARIO} disabled={ocupado} onClick={() => setAbierto(null)}>Cancelar</button>
              </div>
            </div>
          </td>
        </tr>
      ) : null}
    </tbody>
  );
}

function Vinculo({ v, carpeta }) {
  const detalle = [v.detalle, v.con_archivo ? "Va en el ZIP" : "Se lista en el índice del ZIP"].filter(Boolean).join(" · ");
  return (
    <tbody data-vinculo={v.tipo}>
      <tr className={FILA}>
        <td className={`${CELDA_NOMBRE} max-w-[300px] truncate`} title={v.titulo}>{v.titulo}</td>
        <td>{carpeta}</td>
        <td><Etiqueta tono="azul">De {v.origen}</Etiqueta></td>
        <td>{v.fecha ? fechaMx(v.fecha) : nada}</td>
        <td>{nada}</td>
        <td className={TENUE}>Se guarda en su módulo</td>
        <td className="max-w-[220px] truncate" title={detalle}>{detalle}</td>
        <td className={CELDA_ACCIONES} />
      </tr>
    </tbody>
  );
}

// Subir un documento a una carpeta de la etapa: primero qué documento es (agrupado por carpeta) y luego el archivo.
function SubirACarpeta({ carpetas, clavesPorCarpeta, acciones, onCerrar }) {
  const [clave, setClave] = useState("");
  const [paso, setPaso] = useState("elegir");
  const opciones = carpetas.map((c) => ({ carpeta: c, claves: clavesPorCarpeta[c.clave] ?? [] })).filter((o) => o.claves.length);
  const elegida = opciones.flatMap((o) => o.claves.map((k) => ({ ...k, carpeta: o.carpeta }))).find((k) => k.clave === clave);
  if (paso === "archivo" && elegida) {
    return (
      <FormArchivo
        titulo={`Subir a «${elegida.carpeta.nombre}»: ${elegida.nombre}`}
        nombreInicial={elegida.nombre}
        onCancelar={onCerrar}
        onEnviar={async (datos) => { await acciones.subir(elegida.clave, datos); onCerrar(); }}
      />
    );
  }
  return (
    <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (clave) setPaso("archivo"); }} onKeyDown={(e) => { if (e.key === "Escape") onCerrar(); }}>
      <div className="grid min-w-0 flex-1 gap-1 sm:max-w-md">
        <label htmlFor="subir-documento-etapa" className={ETIQUETA_FORM}>¿Qué documento es?</label>
        <select id="subir-documento-etapa" className={CAMPO} value={clave} autoFocus onChange={(e) => setClave(e.target.value)}>
          <option value="">Elige el documento…</option>
          {opciones.map((o) => (
            <optgroup key={o.carpeta.clave} label={o.carpeta.nombre}>
              {o.claves.map((k) => <option key={k.clave} value={k.clave}>{k.nombre}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <button type="submit" className={BOTON_SECUNDARIO} disabled={!clave}>Continuar</button>
      <button type="button" className={BOTON_SECUNDARIO} onClick={onCerrar}>Cancelar</button>
    </form>
  );
}

export default function DocumentosEtapa({ carpetas = [], puedeEditar, clavesPorCarpeta = {}, acciones }) {
  const [subiendo, setSubiendo] = useState(false);
  const puedeSubir = puedeEditar && carpetas.some((c) => (clavesPorCarpeta[c.clave] ?? []).length);
  const vacias = carpetas.filter((c) => (c.documentos?.length ?? 0) + (c.vinculos?.length ?? 0) === 0);
  const hay = vacias.length < carpetas.length;
  return (
    <div className="space-y-3">
      {puedeSubir ? (
        subiendo
          ? <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"><SubirACarpeta carpetas={carpetas} clavesPorCarpeta={clavesPorCarpeta} acciones={acciones} onCerrar={() => setSubiendo(false)} /></div>
          : <BotonTexto Icono={Upload} etiqueta="Subir documento a una carpeta" onClick={() => setSubiendo(true)} />
      ) : null}
      {hay ? (
        <div className={TARJETA_TABLA}>
          <div className={DESPLAZA_TABLA}>
            <table className="w-full border-collapse" data-documentos>
              <thead>
                <tr className={FILA_ENCABEZADO}>
                  <th className={TH_NOMBRE}>Documento</th>
                  <th className={TH}>Carpeta</th>
                  <th className={TH}>Estado</th>
                  <th className={TH}>Fecha</th>
                  <th className={TH}>Vigencia</th>
                  <th className={TH}>Plazo de guarda</th>
                  <th className={TH}>Detalle</th>
                  <th className={TH_ACCIONES}>Acciones</th>
                </tr>
              </thead>
              {carpetas.flatMap((c) => [
                ...(c.documentos ?? []).map((d) => <Documento key={`d-${d.id}`} doc={d} carpeta={c.nombre} puedeEditar={puedeEditar} acciones={acciones} />),
                ...(c.vinculos ?? []).map((v) => <Vinculo key={`v-${v.tipo}-${v.id}`} v={v} carpeta={c.nombre} />),
              ])}
            </table>
          </div>
        </div>
      ) : <p className={`text-[13px] ${SECUNDARIO}`}>Sin documentos todavía.</p>}
      {hay && vacias.length ? <p className={`text-[13px] ${SECUNDARIO}`} data-carpetas-vacias>Carpetas sin documentos: {vacias.map((c) => c.nombre).join(", ")}.</p> : null}
    </div>
  );
}
