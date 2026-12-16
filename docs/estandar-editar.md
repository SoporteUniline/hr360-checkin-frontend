# Estándar de editar y crear a página completa ADAMIA (01/12/2026)

Misma lógica que la ficha (`docs/estandar-fichas.md`) y las listas (`docs/estandar-listas.md`): letra de 13 px, secciones planas, nada de tarjetas grises.
Piezas: `src/components/formulario` (ya homologadas). Clases y tokens: `src/components/formulario/estandar.js`.
Referencia: el formulario del empleado (`/panel/empleados/nuevo` y `/panel/empleados/[id]/editar`).

## Orden de la página (de arriba a abajo)
1. **`PaginaFormulario`.** Fondo blanco de orilla a orilla, márgenes de 16 px (celular) y 40 px (escritorio).
   - Redefine los tokens del sistema de diseño (`TOKENS_ESTANDAR`). Así lo que todavía usa `text-cuerpo`, `h-campo`, `<Button>` o los campos de shadcn con `data-formulario-grande` queda en 13 px y 36 px sin tocar cada archivo.
   - (01/12/2026, maqueta «versión A» aprobada por el dueño) Campos **en línea** por omisión (`campos="linea"`): sin caja, solo una línea gris abajo. `VentanaChica` también. La caja queda solo para quien la pida (`campos="caja"` o `variante="caja"`). Las piezas compartidas con Asistencias (`QuePasoMotivo`, `SelectConIconos`, `CamposQuePaso`, `CamposPermisoHoras`) tienen `variante="estandar"` para usarse en un formulario en página (Permisos); sin ella, Asistencias se ve igual.
   - La hoja blanca mide lo que su contenido (`.hoja-panel` ya no se estira; debajo se ve el gris del fondo): la barra de guardar queda justo después del último campo y solo se pega abajo si el formulario es más alto que la pantalla.
2. **Encabezado.** `EncabezadoFormulario` (es el `EncabezadoFicha` de la ficha con los márgenes de la página).
   - Al editar: `volver={{ href: "/panel/empleados", texto: "Empleados" }}`, `migas` con el nombre (enlace a su ficha), `titulo="Editar empleado"`, `estado={{ tono, texto }}`, `subtitulo` (puesto · área · número).
   - Al crear: `migas="Nuevo"` y `titulo="Empleado nuevo"`, con una línea de ayuda en `subtitulo`.
   - Acciones a la derecha solo si hacen falta (credencial, ver documento). `EncabezadoPagina completo` sigue funcionando: dentro de la página su título baja a 28/22 px.
3. **Aviso de errores** (solo después de intentar guardar). Recuadro rojo claro (`rounded-xl border-red-200 bg-red-50`, 13 px) con «Faltan o hay que corregir N datos» y un botón por pestaña o sección.
4. **Pestañas** (si el formulario tiene pestañas). Se ven como `PestanasFicha` de la ficha: 14 px, subrayado azul de 2 px, sin íconos, con un círculo rojo con los errores de cada pestaña.
   - Pasos con avance: `PestanasPasos`. Lista de pasos a la izquierda: `PasosGuiados`.
   - Formulario largo en una sola hoja: `IndiceSecciones` a la izquierda y `ResumenFormulario` a la derecha.
5. **Secciones.** `SeccionFormulario` (o `SeccionFicha` del empleado, que usa el mismo marco).
   - Planas: sin fondo gris, sin caja blanca adentro, sin ícono. Entre dos secciones seguidas, una línea fina `border-slate-100`.
   - Título 15 px negrita `text-slate-900`. Descripción 13 px `text-slate-700` (oscura, no gris claro).
   - Grilla: 1 columna en celular; 2–3 en escritorio (`columnas={2}`, `{3}` o `"auto"`, que se acomoda al ancho del contenedor). Un campo largo usa `CAMPO_ANCHO`; un aviso a lo ancho, `RENGLON_COMPLETO`.
   - (01/12/2026, homologación) Máximo 3 columnas. Campos agrupados por significado, pares juntos (inicio | fin, sale | regresa, periodicidad | sueldo) y **sin renglones a medias**: se reordena o el último campo ocupa 2 o 3 columnas. Notas de ayuda y textos largos a lo ancho. En la ficha del empleado, `.employee-fields` dentro de `SeccionFicha` es la misma grilla de 3 (`sm:col-span-2` / `sm:col-span-3`).
6. **Barra de guardar.** `BarraAccionesFormulario`, justo después del último campo (`sticky`). El empleado usa `BarraFijaFicha`: la barra va en su lugar y solo se fija abajo de la ventana cuando el formulario es más alto que la pantalla (la hoja mide lo que su contenido, como los demás).
   - Barra blanca con `border-t`. A la izquierda el aviso en 12.5 px («Tienes cambios sin guardar» en ámbar, «Faltan N datos» en rojo).
   - A la derecha «Cancelar» (secundario) y «Guardar» (primario), con `BotonTexto` de `src/components/tabla/estandar/Acciones.jsx`: 36 px y 13 px.
   - Atrás y Siguiente, si hay pasos, también secundarios.

## Campos (`CampoFormulario`)
- **Etiqueta** arriba: 13 px en **negritas** (`font-semibold`) `text-slate-900` (#0f172a), con `*` rojo si es obligatoria. (01/12/2026, aprobado por el dueño: en fichas y formularios todo el texto negro; las listas no cambian.)
- **Campo** «en línea» (`CLASE_CONTROL_LINEA`): 36 px, valor `text-slate-900`, letra de 13 px (16 px en celular, para que iOS no acerque la pantalla), sin caja: `border-0`, solo `border-bottom` de 1 px `#cbd5e1` (slate-300), fondo transparente, radio 0, 2 px de relleno a los lados. Al enfocar, línea azul de 2 px (`#2563eb`).
  - Con error: línea roja de 2 px (`#dc2626`) y el mensaje rojo de 12.5 px debajo. Con aviso («revisar», se puede guardar): línea ámbar.
  - Deshabilitado: línea punteada y texto `slate-500`.
  - Los datos de solo lectura (Empresa, Goce del día, Días que cubre) van como texto en su celda de la grilla, sin caja.
- **Ayuda y error** debajo: 12.5 px; ayuda `text-slate-700`, error `text-red-600`, aviso `text-amber-700`.
- `textarea`: también solo línea abajo; unos 3 renglones (`CLASE_TEXTO_LARGO`, mínimo 76 px) y crece.
- **Listas**: de un catálogo o de más de 7 opciones, `ListaConBuscador` (13 px, renglones de 32 px); cortas y fijas, `Lista` (select nativo).
- **Dato** de solo lectura: etiqueta 13 px en negritas `slate-900` y valor 13 px `slate-900`, del alto de un campo.
- **Nota**: recuadro de 13 px (gris, ámbar o rojo, como `AvisoFicha`).
- **Etiqueta de estado**: `EtiquetaEstado` es la píldora de 12 px de las tablas (`etiqueta(tono)`).
- Formularios viejos con campos de shadcn (`FormLabel`, `Input`, `SelectTrigger`): van dentro de `PaginaFormulario` (o con `TOKENS_ESTANDAR` y `SHADCN_ESTANDAR` en su contenedor) y toman las mismas medidas.

## Ventana chica (`VentanaChica`)
Para hasta 6 campos de una sola idea. Encabezado blanco con el título en 17 px negrita y la X. Mismos campos. Pie con Cancelar y Guardar de 36 px.

## Ventanas flotantes (Dialog, AlertDialog, Sheet) — (01/12/2026, parte 4, maqueta aprobada por el dueño)
Una sola regla para todas, desde las piezas base (`src/components/ui/dialog.jsx`, `alert-dialog.jsx`, `sheet.jsx`,
`ventana-estilo.js`) y `src/app/globals.css` («Ventanas flotantes»); no se toca la lógica de cada ventana.
- Velo slate-900 al 40 %. Ventana blanca, esquinas de 16 px, sombra suave. Tamaños: chica 420 px (confirmar, `AlertDialog`), normal 520 px (por omisión), grande 720 px (`sm:max-w-[720px]` en detalles); panel lateral 440 px. Quien pasa su ancho (tablas anchas) lo conserva. En celular: todo el ancho menos 16 px por lado y los botones del pie apilados.
- Encabezado: título 17 px negrita, descripción 13 px slate-500, ✕ de 32 px arriba a la derecha y línea fina `#eef1f5` debajo.
- Cuerpo: 20 px de relleno; campos «versión A» (etiqueta negra en negritas arriba, campo en línea) para los campos de shadcn (`Input`, `Textarea`, `SelectTrigger`), `CampoFormulario` y las etiquetas sueltas arriba de un campo; botones de 36 px (`TOKENS_ESTANDAR`). El cuerpo se desplaza; encabezado y pie se quedan.
- Pie: franja gris (`--fondo-panel`) con línea arriba, botones a la derecha, Cancelar a la izquierda de la acción.
- Confirmación: ícono y botón rojos solo si borra o da de baja (lo pone la base si el `AlertDialogAction` es rojo); si no, azul.
- `data-ventana` dice cómo se dibujó: `estandar` (usa el relleno de la base: franjas completas), `propia` (arma su relleno: solo velo, esquinas, sombra, ✕, letra y campos; las franjas de color de antes pasan a encabezado blanco), `clasica` (Asistencias y la bandeja de WhatsApp: sin cambios) y `menu` (paneles de navegación).
- Accesibilidad: sin `DialogDescription` la base pasa `aria-describedby={undefined}` (sin aviso de Radix); con ella, Radix la liga como siempre.

## Reglas
- Sin tarjetas dentro de tarjetas, sin `rounded-3xl`, sin fondos azul-gris (`bg-suave`) ni letra de 16–17 px (`text-cuerpo` fuera de la página, `text-lg`).
- Sin números grandes: los datos calculados (horas por semana, sueldo del contrato) van en 13–15 px seminegrita.
- Las mismas medidas en celular, salvo la letra del campo (16 px) y los renglones de las listas (40 px).

## Nada se pierde
- Se conservan las mismas funciones, validaciones, avisos de cambios sin guardar, saltos a la pestaña con errores, ventanas de alta de catálogo y atajos de teclado.
- Las llamadas a la API, las reglas de negocio y los datos no cambian.
- Las pruebas usan `revisarDiseno(page, movil, donde, raiz, { estandar: true })` (`scripts/lib/reglasDiseno.mjs`). Esa opción revisa 13 px (12 px lo marcado `data-chico`), campos y botones de 36 px, íconos de 32 px y grises no más claros que `slate-500`.

## Decisiones definitivas 16/12/2026 (detalle en `docs/sistema-diseno.md` §10)
- **Campos solo con línea inferior** (como Nuevo empleado): `claseControl(error, extra, "linea")` con
  `data-variante="linea"`; textos largos con `CLASE_TEXTO_LARGO_LINEA`. También en las ventanas chicas (p. ej. «Nuevo
  proyecto»).
- Botones de la ventana con `BotonTexto` (36 px; 44 en celular): Cancelar secundario y la acción principal azul.
- Aprobar/reactivar/restaurar en verde y eliminar/rechazar en rojo, siempre con el componente oficial.
