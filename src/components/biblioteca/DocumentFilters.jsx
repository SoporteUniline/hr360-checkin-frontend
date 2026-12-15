// Filtros de la Biblioteca documental con el estándar de listas ADAMIA (01/12/2026, docs/estandar-listas.md): una sola fila
// sin tarjeta ni etiquetas encima — buscador (título, descripción o archivo), Categorías y Tipo de archivo (los mismos
// Combobox múltiples de antes) y «Limpiar». El número de resultados lo da la BarraTabla («1–10 de N»); aquí queda para el
// lector de pantalla.
import { RotateCcw, Search } from "lucide-react";
import { Combobox } from "@/components/Combobox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  BOTON_LIMPIAR, BUSCADOR, BUSCADOR_CAMPO, BUSCADOR_ICONO, FILA_FILTROS,
} from "@/components/tabla/estandar/estilos";

// Combobox con la forma de SELECT_FILTRO (36 px, 13 px, redondeado).
const CONTROL = "h-9 w-[210px] rounded-xl border-gray-200 text-[13px] font-semibold text-gray-700";

export default function DocumentFilters({
  filters,
  setFilters,
  categorias,
  totalDocumentos,
  limpiarFiltros,
}) {
  const hayFiltros = Boolean(filters.search || filters.categorias.length || filters.tipos_archivo.length);
  return (
    <div role="search" aria-label="Filtros de documentos" className={FILA_FILTROS} data-filtros-biblioteca>
      <label className={BUSCADOR}>
        <span className="sr-only">Buscar por título, descripción o archivo</span>
        <Search aria-hidden="true" className={BUSCADOR_ICONO} />
        <Input
          type="search"
          name="search"
          value={filters.search}
          onChange={(e) =>
            setFilters((prev) => ({
              ...prev,
              search: e.target.value,
            }))
          }
          className={BUSCADOR_CAMPO}
          placeholder="Título, descripción o archivo"
        />
      </label>

      <div aria-label="Categorías" role="group">
        <Combobox
          multiple
          className={CONTROL}
          options={categorias.map((cat) => ({
            label: cat.nombre,
            value: String(cat.id_categoria),
          }))}
          value={filters.categorias}
          onChange={(value) =>
            setFilters((prev) => ({
              ...prev,
              categorias: value,
            }))
          }
          placeholder="Categorías"
        />
      </div>

      <div aria-label="Tipo de archivo" role="group">
        <Combobox
          multiple
          className={CONTROL}
          options={[
            { label: "PDF", value: "pdf" },
            { label: "Word", value: "word" },
            { label: "Excel", value: "excel" },
            { label: "Imagen", value: "image" },
          ]}
          value={filters.tipos_archivo}
          onChange={(value) =>
            setFilters((prev) => ({
              ...prev,
              tipos_archivo: value,
            }))
          }
          placeholder="Tipo de archivo"
        />
      </div>

      <Button variant="ghost" type="button" onClick={limpiarFiltros} disabled={!hayFiltros} data-accion="limpiar" className={BOTON_LIMPIAR}>
        <RotateCcw className="mr-1.5 h-4 w-4" aria-hidden="true" /> Limpiar
      </Button>
      <p className="sr-only" role="status">{totalDocumentos} resultado(s)</p>
    </div>
  );
}
