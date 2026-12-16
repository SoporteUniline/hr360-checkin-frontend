# Estándar de listas ADAMIA (vista previa, 01/12/2026)

Referencia visual oficial: **Asistencias** (`src/app/panel/registro-asistencia`). No se cambia.
Piezas compartidas: `src/components/tabla/estandar/`.
- `estilos.js`: clases.
- `ResumenFranja.jsx`: indicadores.
- `BarraTabla.jsx`: barra de la tabla con paginación arriba.
- `Segmentado.jsx`: pestañas y formato.

También se reutilizan los componentes de tabla que ya existen:
- `ColumnasSelector`
- `HeaderMultiFilter`
- `ActiveFilterChips`
- `VistasGuardadas`
- `EncabezadoPagina`
- `RangoFechasModal`

## Orden de la página (de arriba a abajo, dentro de `div.space-y-5`)
1. **Encabezado.** Se arma con `EncabezadoPagina` (`@/components/formulario`): título, descripción y acciones a la derecha.
   - Acciones posibles: botón principal o pestañas `Pestanas`.
   - Sin tarjetas alrededor.
2. **Indicadores.** Una sola `ResumenFranja`, horizontal.
   - Muestra una cifra principal y segmentos que filtran al hacer clic.
   - Reemplaza las tarjetas de estadísticas (StatCards / TarjetasFiltro).
3. **Filtros.** Una fila `FILA_FILTROS`, sin tarjeta ni etiquetas encima.
   - Orden: buscador (`BUSCADOR`), periodo o selects (`BOTON_FILTRO` / `SELECT_FILTRO`), `Formato` (Tabla/Calendario) si aplica, «Limpiar» (`BOTON_LIMPIAR`).
   - Después, un separador `flex-1` y `ColumnasSelector`.
4. **Tabla.** Contenedor `TARJETA_TABLA`, con `BarraTabla` arriba y la tabla debajo.
   - `BarraTabla` lleva Exportar a la izquierda; a la derecha, registros por página (10/50/100), extras y «1–10 de N» con páginas.
   - La tabla va en `DESPLAZA_TABLA`, con `FILA_ENCABEZADO`, `TH`, `FILA` y `CELDA_NOMBRE`.
   - La paginación de abajo se quita (ya está arriba).

## Reglas
- **Tipografía** (Plus Jakarta Sans, la del panel):
  - encabezados de tabla: 12.5 px (regla global);
  - datos: 13 px, `text-slate-700`, con `tabular-nums`;
  - nombre: 13 px, seminegrita, `text-slate-800`;
  - etiquetas: 12 px (`etiqueta(tono)`);
  - texto secundario: `text-slate-400`.
  - No se usan `text-cuerpo` (16–17 px), `text-lg` ni negro intenso en todo.
- **Una línea por registro.** Lo que hoy se apila en una celda va en columnas propias o al detalle del registro. Ejemplos: «Ventas · Uniline Centro» se separa en Departamento y Unidad; «al 24/12/2026» va en la columna Fin.
- **Sin tarjeta dentro de tarjeta.**
  - Nada de radios grandes (`rounded-3xl`).
  - Nada de cajas extra alrededor de filtros o encabezados.
- **Acciones por fila.** Cada fila tiene un menú «⋯» con todas las acciones que ya existían. Las acciones rápidas (aprobar o rechazar un pendiente) pueden quedar como botones de 32 px.
- **Nada se pierde:**
  - se conservan todas las funciones: filtros, exportar, acciones, diálogos, navegación al detalle y vista celular;
  - las llamadas a la API, las reglas de negocio y los datos no cambian;
  - en celular (<1024 px) puede quedarse la vista de tarjetas que ya exista.

## Decisiones definitivas 16/12/2026 (mandan sobre lo de arriba; detalle en `docs/sistema-diseno.md` §10)
- **Alta arriba a la derecha del encabezado**, a la altura del título: `EncabezadoPagina alta={<BotonAlta …>}` o, desde una
  vista dentro de un marco con encabezado, `<AltaEncabezado>` (`ProveedorRanuraAlta`). Nunca en `BarraTabla` ni en los filtros.
- **Filtros con caja como Permisos**, con las piezas de `tabla/estandar/Filtros.jsx` (`FilaFiltros`, `Buscador`,
  `FiltroLista`, `FiltroCatalogo`, `FiltroSegmentado`, `BotonLimpiar`, `FinFiltros`). Un indicador («N por revisar») va al
  final de esa fila (`FinFiltros`), sin franja propia.
- **Paginación encima de la tabla** (`BarraTabla`), también en celular sobre las filas apiladas.
- **Celular:** filas apiladas (sin desplazamiento de página), acciones a la vista con texto y lo demás en «⋯»; todo lo
  táctil ≥ 44 px (ya lo dan las piezas).
- **Revisar o aprobar registros:** tabla + detalle con ruta propia; al volver se conserva búsqueda, filtros, página y fila;
  nada se abre solo (patrón `tareas/Revisar.jsx` + `lib/tareas/revisarLista.mjs`).
- **Color por intención** en las acciones de fila: archivar azul, restaurar/reactivar/aprobar verde, eliminar/rechazar rojo
  (catálogo `ACCIONES`).
