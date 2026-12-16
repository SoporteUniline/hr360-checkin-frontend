# Inventario de homologación visual (16/12/2026)

Estado de cada vista frente a las **Decisiones definitivas del 16/12/2026** (`docs/sistema-diseno.md` §10). Lo que no
está en esta tabla sigue como en `docs/homologacion.md` (homologación del 01/12/2026) y se migra cuando el dueño lo pida.

Estados: **corregida — pendiente de aprobación del dueño en DEV** · **pendiente** (por migrar) · **aprobada · en producción**.

**Avance por vistas:** 7 de 267 rutas del inventario del dueño (`ADAMIA_Inventario.xlsx`, hoja Rutas, 15/12/2026) ≈ 3 %.

## Vistas nuevas que nacen homologadas

| Vista | Ruta | Archivos | Estado | Notas |
|---|---|---|---|---|
| Cupones de la empresa (pestaña) | `/dashboard/empresas` › ficha › Cupones | `src/components/precios/CuponesEmpresa.jsx`, `src/lib/precios/cupones.mjs` | **corregida — pendiente de aprobación del dueño en DEV** | Proyecto 2 (17/12/2026), según los mockups aprobados: `SeccionFicha`, `FranjaDatos` (vigencia que baja de línea en celular: opción `ajustar`), `TablaEstandar`, `AvisoFicha`, ventana chica de excepción; 1440 y 390 en `scripts/verify-cupones-empresa.mjs`. Es una pestaña, no una ruta: no cambia el conteo de rutas. Preexistente fuera de alcance: en 390 «Ver facturas» del encabezado de la ficha se sale de la tarjeta. |

## Piloto (Tareas y Checklists) — aprobado por el dueño y publicado el 16/12/2026

| Vista | Ruta | Archivos | Estado | Qué cambió |
|---|---|---|---|---|
| Proyectos | `/panel/tareas/proyectos` | `src/components/tareas/Proyectos.jsx` | **aprobada · en producción** | «Nuevo proyecto» arriba a la derecha (en celular «Nuevo»); fila de filtros con caja: Activos/Archivados + buscador (proyecto o responsable); paginación encima; tabla que cabe a 1440 («Para qué es» recortado, equipo con borde blanco, avance «x de y · z %»); Archivar azul, Restaurar verde; archivados con la misma tabla de 13 px; ventana «Nuevo/Editar proyecto» con campos en línea; celular en filas apiladas con Ver/Editar a la vista y Archivar en «⋯». |
| Checklists | `/panel/checklists` | `src/components/tareas/Checklists.jsx` | **aprobada · en producción** | «Nuevo checklist» en el encabezado; filtros con caja (buscador + sucursal) y «N checklists por revisar» al final de la fila (sin franja propia); `BarraTabla` 10/50/100 con páginas; columnas: frecuencia abreviada, «A quién le toca» sin «Puesto:», tipos con «+N», «Enviados hoy»; encabezado de acciones solo para lectores; aviso de guardado con `AvisoFicha` de éxito; en el editor «Archivar» azul. |
| Revisar | `/panel/checklists/revisar` | `src/components/tareas/Revisar.jsx`, `src/lib/tareas/revisarLista.mjs` | **aprobada · en producción** | De «lista + panel que abría el primero solo» a **tabla** (Persona, Checklist, Sucursal, Enviado, Puntualidad, Nota, «Revisar»); nada se abre solo; filtros con caja (persona, checklist, sucursal, periodo 7/30/90 días, puntualidad); estado en la dirección; al volver del detalle conserva búsqueda, filtros, página y la fila (marcada, a la vista y con el foco); error con «Reintentar»; celular en filas apiladas. |
| Detalle de revisión | `/panel/checklists/revisar/<id>` | `src/components/tareas/DetalleRevision.jsx`, `src/app/panel/checklists/revisar/[id]/page.jsx` | **aprobada · en producción** | Página propia: «← Revisar checklists / Persona», nombre y «Por revisar», Regresar para corregir + **Aprobar con X % en verde** (componente oficial); franja de datos; Respuestas en tabla con «Corregir» por fila (en celular, filas apiladas); Evidencias; Nota y comentario (campo en línea, se guarda mientras se escribe); «Reintentar» si no carga. Misma lógica y misma llamada de antes. |
| Cumplimiento | `/panel/checklists/cumplimiento` | `src/components/tareas/Cumplimiento.jsx` | **aprobada · en producción** | Franja «N de M ganan el bono del periodo» con segmentos que filtran; periodo, checklist, sucursal y «Bono desde» en una fila con caja + «N por revisar» al final; explicación en una línea; «Exportar a Excel» → «Exportar personas» (mismo archivo y columnas) y «Exportar preguntas» en la segunda tabla. |
| Tareas (tablero) | `/panel/tareas` | `src/components/tareas/Tablero.jsx`, `DialogTarea.jsx` | **aprobada · en producción** | «Nueva tarea» en el encabezado; filtros con caja (buscar, proyecto, persona, Vencidas, Limpiar); número de columna en 700/13 px; tarjetas con letra de 12–13 px (**escala pendiente de confirmar por el dueño**); «Mi equipo hoy» como sección plana con aviso estándar; «Aprobar y terminar» (ventana de la tarea) en verde con el componente oficial; en celular las columnas apiladas ya no reservan 420 px vacíos (mínimo 120 px bajo md, 420 px desde md). |
| Celular (Proyectos y Revisar a 390) | — | las mismas | **aprobada · en producción** | Filas apiladas, alta junto al título, cada filtro en su renglón, sin desplazamiento de página, todo lo táctil ≥ 44 px (comprobado también en Checklists, Detalle, Cumplimiento y Tareas). |

Prueba: `scripts/verify-piloto-homologacion.mjs` (1440 y 390, backend simulado; en CI). Lógica pura:
`node --test scripts/test-revisar-lista.mjs`.

**Cómo se verificó en producción (16/12/2026):**

| Comprobación | Resultado | Qué demuestra |
|---|---|---|
| Producción = DEV probado | `main` f9d47abb (PR #474) tiene el mismo árbol que `dev` (b1f59cc2) | Se publicó exactamente lo aprobado, sin otros módulos |
| Despliegue | run 49885205893: Validate, Build, Deploy y Health Check en verde | La versión está activa y responde |
| Integridad | `verificar-estaticos.mjs`: todos los JS y CSS de esta compilación llegaron completos desde adamia.com.mx; versión marcada `.verificada` | No hay archivos cortados (INC-013) |
| Rutas | `/panel/tareas`, `/panel/tareas/proyectos`, `/panel/checklists`, `/panel/checklists/revisar`, `/panel/checklists/revisar/<id>`, `/panel/checklists/cumplimiento` responden 307 → `/login?next=…` | Existen y piden sesión; **no prueba el contenido** |
| Funcionamiento | `verify-piloto-homologacion` 12/12 (1440 y 390) sobre una compilación local del commit f9d47abb | Comportamiento correcto con backend simulado |
| Con sesión y datos reales | **No comprobado por el agente** (no tiene usuario de producción) | Lo comprueba el dueño (lista en `docs/plan-maestro.md`) |

Pendiente del piloto: confirmar la escala de letra de las tarjetas del tablero de Tareas (12–13 px).

## Piezas compartidas que ya cumplen las reglas (las heredan todos los módulos)

| Pieza | Cambio 16/12/2026 |
|---|---|
| `formulario/EncabezadoPagina.jsx` + `formulario/RanuraAlta.jsx` | prop `alta` y ranura `AltaEncabezado` (alta arriba a la derecha, a la altura del título). Sin `alta` se ve como antes. |
| `tabla/estandar/Acciones.jsx` | `BotonAlta`; acciones `archivar` (azul), `restaurar` (verde), `crear` (azul); variantes `azul`, `exito`, `peligroRelleno`; ícono y texto de 44 px en celular; `data-tono`. |
| `tabla/estandar/Filtros.jsx` (nueva) + `estilos.js` | piezas de la fila de filtros con caja (44 px en celular, cada filtro a lo ancho). |
| `tabla/estandar/BarraTabla.jsx` | 44 px en celular; números de página solo en escritorio; flechas a la derecha si no caben. |
| `tabla/estandar/ResumenFranja.jsx` | leyenda de 44 px en celular; la barra de colores es atajo de ratón (fuera del orden de tabulación). |
| `ficha/estandar/Ficha.jsx` | «⋯» de 44 px en celular; `AvisoFicha tono="exito"`. |

## Pendiente (fuera del piloto; el candado ya impide que crezca)

| Qué | Dónde | Regla |
|---|---|---|
| Aprobar/autorizar en azul o sin `variante="exito"` | `permisos/[id]/DetallePermiso.jsx`, `nomina/DetallePrestamo.jsx`, `comunicados/Seguimiento.jsx`, `panel/nomina/[id]/page.jsx`, `induccion/DetalleIngreso.jsx`, `activos/Receipt.jsx`, `evaluaciones/ResultViews.jsx` | 7 (`intencion-color`, 7 casos) |
| Botones propios verdes/rojos | 21 archivos (lista en `scripts/candado-diseno.excepciones.json`) | 7 (`boton-color-propio`, 27 casos) |
| Buscadores o selects de filtro propios | 22 archivos | 3 (`filtro-propio`, 22 casos) |
| Revisar = tabla + detalle con ruta propia | otras bandejas de aprobación (p. ej. Comunicados › por aprobar, Préstamos) | 1 (por revisar una por una) |
