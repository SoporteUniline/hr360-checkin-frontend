# Homologación total ADAMIA (instrucciones para cada módulo)

Aprobado por el dueño (01/12/2026). Referencias ya en producción, que NO se tocan:
- Lista: `src/app/panel/registro-asistencia` (Asistencias, intocable), `permisos`, `empleados`, `contratos`, `vacaciones`, `expediente`.
- Detalle: `empleados/[id]`, `permisos/[id]`, `contratos/[id]`, `expediente/[id]`.
- Guías: `docs/estandar-listas.md`, `docs/estandar-fichas.md`, `docs/estandar-editar.md`.
- Piezas: `src/components/tabla/estandar/*` (estilos.js, ResumenFranja, BarraTabla, Segmentado, Acciones.jsx) y `src/components/ficha/estandar/Ficha.jsx`.

## Reglas para todas las pantallas
- **Listas:** `EncabezadoPagina` → `ResumenFranja` (si hoy hay tarjetas de números) → una fila de filtros sin tarjeta → `TARJETA_TABLA` con `BarraTabla` arriba (Exportar a la izquierda; 10/50/100 y «1–10 de N» a la derecha). Usa `TH`, `FILA`, `CELDA_NOMBRE` y `etiqueta()`. Una línea por registro. `AccionesFila` en la columna fija a la derecha (`TH_ACCIONES`, `CELDA_ACCIONES`). Se quita la paginación de abajo (`TablePagination`).
- **Detalle (una página de un registro):** `EncabezadoFicha` → `FranjaDatos` → `AvisoFicha` → `PestanasFicha` → `SeccionFicha` + `Campos`/`Campo`.
- **Editar o crear a página completa y configuración:** guía `docs/estandar-editar.md`, piezas de `@/components/formulario` (ya homologadas).
- **Páginas de revisión o configuración con tarjetas apiladas** (como Revisar sueldos o la Configuración de Nómina):
  - ocupan todo el ancho, con secciones planas (`SeccionFicha` o `SeccionFormulario`) y texto a 13 px;
  - lo que hoy son tarjetas repetidas con datos pasa a una tabla estándar con `AccionesFila`;
  - los avisos van en `AvisoFicha`;
  - nada de tarjetas dentro de tarjetas, `rounded-3xl`, fondos azul-gris de panel ni letra de 16–17 px (`text-cuerpo`, `text-lg`).
- **Tamaños:** encabezado de tabla 12.5 px (regla global); datos, etiquetas y valores 13 px; título de sección 15 px negrita; botones de ícono 32 px; botones con texto 36 px y 13 px; campos de 36 px.
- **Ventanas flotantes** (Dialog, AlertDialog, Sheet): (01/12/2026, parte 4) ya homologadas desde las piezas base; ver «Ventanas flotantes» en `docs/estandar-editar.md`. No se les cambia la lógica ni se rehace cada una.
- **Tableros** (gráficas y KPI): `EncabezadoPagina` + `ResumenFranja` o una fila compacta de cifras (sin StatCards grandes); las gráficas se quedan, en secciones planas.

## Lo que NUNCA se hace
- No cambiar llamadas a la API, datos, reglas de negocio ni permisos. No borrar funciones, acciones, diálogos, filtros ni exportaciones.
- No tocar Asistencias (`src/app/panel/registro-asistencia`) ni las piezas compartidas de `tabla/estandar`, `ficha/estandar` y `formulario`; si te falta algo de ellas, anótalo en tu reporte.
- **Si hay duda (lógica rara, componente que no entiendes, riesgo de romper algo), NO inventes: deja esa pantalla o esa parte como está y anótala en tu reporte como «saltada: motivo».**
- No hacer commit, push, `next build` ni `next dev`; varios agentes trabajan en paralelo en el mismo árbol de archivos.
- Edita solo los archivos de tu módulo. Si un componente lo comparten varios módulos, edítalo solo si está en tu lista; si no, anótalo.

## Al terminar
Corre `npx eslint <tus archivos>` sin errores y reporta:
- archivos cambiados;
- qué pasó a dónde, para que no se pierda nada;
- pantallas saltadas y por qué;
- pruebas `scripts/verify-*.mjs` de tu módulo que habría que actualizar. Actualízalas tú si son de tu módulo; no las corras.
