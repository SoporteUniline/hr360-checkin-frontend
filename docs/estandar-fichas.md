# Estándar de acciones y fichas ADAMIA (aprobado 01/12/2026)

Maqueta aprobada: «Empleados homologado». Referencia de listas: `docs/estandar-listas.md` (Asistencias no se toca).

## Acciones (`src/components/tabla/estandar/Acciones.jsx`)
- Botón de ícono **32×32**, radio 8 px, ícono **16 px** (lucide, trazo 1.9). Nombre en `title` y `aria-label`.
- Color: **azul** (#2563eb) para todo; **rojo** solo eliminar, dar de baja y rechazar; **verde** solo aprobar y reactivar.
- Catálogo `ACCIONES`: ver, editar, descargar, historial, compartir, contrasena, aprobar, rechazar, reactivar, baja, eliminar, mas.
- Filas de tabla: `<AccionesFila acciones={[...]} max={4} />`. Orden fijo, acciones **a la vista** (no escondidas en «⋯» si caben), «Eliminar» siempre al final. Si hay más de 4, el resto va a «⋯».
- Encabezados de página/ficha: `<BotonTexto accion="editar" variante="primario" />` (36 px, 13 px, mismo ícono y color). Las secundarias van a `menu` («⋯»).
- Columna de acciones fija a la derecha (`TH_ACCIONES` / `CELDA_ACCIONES` de `estilos.js`).

## Fichas (`src/components/ficha/estandar/Ficha.jsx`)
Orden: `EncabezadoFicha` → `FranjaDatos` → `AvisoFicha` (si hay pendientes) → `PestanasFicha` (si hay secciones) → `SeccionFicha` + `Campos`/`Campo`.
- **La vista de detalle se abre SIEMPRE EN LÍNEA**, dentro del área de contenido con el **menú lateral visible** (como Permisos/Empleados): la página renderiza el detalle en lugar del listado (p. ej. `if (seleccionado) return <Detalle/>`), con cabecera `EncabezadoPagina`/breadcrumb «← [listado]». **NUNCA** como ventana flotante (`Dialog`/modal) ni como overlay a pantalla completa (`fixed inset-0`) que tape el menú. (Regla reforzada 14/12/2026 por el dueño.)
- **Etiqueta y valor del mismo tamaño: 13 px.** (01/12/2026, aprobado por el dueño: «todo el texto negro») Etiqueta en **negritas** (`font-semibold`) `text-slate-900` (#0f172a), valor `text-slate-900`. Vacío: «Sin capturar» en cursiva slate-500. Subtítulos y descripciones `text-slate-700`.
- Título de sección 15 px negrita con «✎ Editar» junto al título.
- Encabezado: a la vista solo la acción principal (Editar) y la destructiva (Dar de baja/Eliminar); lo demás en «⋯».
- Sin tarjetas dentro de tarjetas, sin paneles laterales; las tablas dentro de la ficha usan las mismas clases que las listas (`TH`, `FILA`, `etiqueta()`) y `AccionesFila`.
- Celular: franja en 2 columnas, pestañas con desplazamiento lateral.
- Nada se pierde: mismas funciones, diálogos, API y reglas de negocio.
