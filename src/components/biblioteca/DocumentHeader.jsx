// Encabezado de la Biblioteca documental con el estándar de listas ADAMIA (01/12/2026, docs/estandar-listas.md):
// EncabezadoPagina con título, descripción y las acciones de siempre (Nueva categoría y Subir documento) a la derecha.
import { Settings2, Upload } from "lucide-react";
import { EncabezadoPagina } from "@/components/formulario";
import { BotonTexto } from "@/components/tabla/estandar/Acciones";

export default function DocumentHeader({ onOpenCategory, onOpenUpload }) {
  return (
    <EncabezadoPagina
      titulo="Gestión Documental"
      descripcion="Biblioteca interna de documentos"
      acciones={(
        <>
          <BotonTexto accion="categoria" Icono={Settings2} onClick={onOpenCategory} data-accion="nueva-categoria">Nueva categoría</BotonTexto>
          <BotonTexto accion="subir" Icono={Upload} variante="primario" onClick={onOpenUpload} data-accion="subir-documento">Subir documento</BotonTexto>
        </>
      )}
    />
  );
}
