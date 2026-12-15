// Lista de la Biblioteca documental con el estándar de listas ADAMIA (01/12/2026, docs/estandar-listas.md y
// docs/homologacion.md). Antes: tarjeta con un bloque apilado por documento y un menú «⋮» hecho a mano. Ahora:
// TARJETA_TABLA con `barra` (BarraTabla) arriba y UNA línea por documento: Documento, Descripción, Categoría, Versión,
// Subido por y Archivo. Acciones con AccionesFila (las mismas de antes): Ver (abre el archivo en otra pestaña; sin
// archivo queda deshabilitado), Editar, Nueva versión, Historial de versiones y Eliminar (al final, en rojo).
// La paginación (10/50/100) la hace page.jsx sobre la lista que ya llegó; aquí solo se dibuja lo que llega.
import { FilePlus2, Inbox } from "lucide-react";
import { AccionesFila } from "@/components/tabla/estandar/Acciones";
import {
  CELDA_ACCIONES, CELDA_NOMBRE, DESPLAZA_TABLA, FILA, FILA_ENCABEZADO, SECUNDARIO, SIN_DATOS, TARJETA_TABLA, TH, TH_ACCIONES, TH_NOMBRE,
  VACIO, etiqueta,
} from "@/components/tabla/estandar/estilos";

const Vacio = () => <span className={VACIO}>—</span>;

export default function DocumentsList({
  loading,
  documentos,
  barra = null,
  deletingId,
  getDocumentoUrl,
  openEditDocument,
  openNewVersionModal,
  openVersionsHistoryModal,
  onDeleteClick,
}) {
  let cuerpo;
  if (loading) {
    cuerpo = <p role="status" className={SIN_DATOS}>Cargando…</p>;
  } else if (!documentos.length) {
    cuerpo = (
      <div className={`flex flex-col items-center gap-2 px-6 ${SIN_DATOS}`} data-lista-vacia>
        <span aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-brand"><Inbox className="h-5 w-5" /></span>
        <p className="m-0 text-[13px] text-slate-500">No hay documentos</p>
      </div>
    );
  } else {
    cuerpo = (
      <div className={DESPLAZA_TABLA}>
        <table className="w-full border-collapse" data-tabla-biblioteca>
          <thead>
            <tr className={FILA_ENCABEZADO}>
              <th scope="col" className={TH_NOMBRE}>Documento</th>
              <th scope="col" className={TH}>Descripción</th>
              <th scope="col" className={TH}>Categoría</th>
              <th scope="col" className={TH}>Versión</th>
              <th scope="col" className={TH}>Subido por</th>
              <th scope="col" className={TH}>Archivo</th>
              <th scope="col" className={TH_ACCIONES}><span className="sr-only">Acciones</span></th>
            </tr>
          </thead>
          <tbody>
            {documentos.map((doc) => {
              const documentoUrl = getDocumentoUrl(doc);
              const borrando = deletingId === doc.id_documento_gd;
              const acciones = [
                documentoUrl
                  ? { accion: "ver", href: documentoUrl, target: "_blank", rel: "noopener noreferrer" }
                  : { accion: "ver", etiqueta: "Sin archivo", disabled: true },
                { accion: "editar", onClick: () => openEditDocument(doc) },
                { accion: "nueva-version", etiqueta: "Nueva versión", Icono: FilePlus2, onClick: () => openNewVersionModal(doc) },
                { accion: "historial", etiqueta: "Historial versiones", onClick: () => openVersionsHistoryModal(doc) },
                { accion: "eliminar", etiqueta: borrando ? "Eliminando..." : "Eliminar", disabled: borrando, onClick: () => onDeleteClick(doc) },
              ];
              return (
                <tr key={doc.id_documento_gd} data-documento-gd={doc.id_documento_gd} className={FILA}>
                  <td className={CELDA_NOMBRE}><span className="block max-w-[280px] truncate" title={doc.titulo}>{doc.titulo}</span></td>
                  <td>{doc.descripcion ? <span className="block max-w-[280px] truncate" title={doc.descripcion}>{doc.descripcion}</span> : <Vacio />}</td>
                  <td><span className={etiqueta("info")}>{doc.categoria || doc.nombre_categoria || "Sin categoría"}</span></td>
                  <td>v{doc.version || "1.0"}</td>
                  <td>{doc.subido_por_nombre || doc.nombre_usuario || "Usuario"}</td>
                  <td>{doc.nombre_archivo ? <span className={`block max-w-[220px] truncate ${SECUNDARIO}`} title={doc.nombre_archivo}>{doc.nombre_archivo}</span> : <Vacio />}</td>
                  <td className={CELDA_ACCIONES}><AccionesFila acciones={acciones} max={4} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section aria-label="Documentos" className={TARJETA_TABLA} data-lista-biblioteca>
      {barra}
      {cuerpo}
    </section>
  );
}
