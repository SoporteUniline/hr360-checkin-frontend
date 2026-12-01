# Estándar de editar y crear a página completa ADAMIA (01/12/2026)

Misma lógica que la ficha (`docs/estandar-fichas.md`) y las listas (`docs/estandar-listas.md`): letra de 13 px, secciones planas, nada de tarjetas grises.
Piezas: `src/components/formulario` (ya homologadas). Clases y tokens: `src/components/formulario/estandar.js`.
Referencia: el formulario del empleado (`/panel/empleados/nuevo` y `/panel/empleados/[id]/editar`).

## Orden de la página (de arriba a abajo)
1. **`PaginaFormulario`.** Fondo blanco de orilla a orilla, márgenes de 16 px (celular) y 40 px (escritorio).
   - Redefine los tokens del sistema de diseño (`TOKENS_ESTANDAR`). Así lo que todavía usa `text-cuerpo`, `h-campo`, `<Button>` o los campos de shadcn con `data-formulario-grande` queda en 13 px y 36 px sin tocar cada archivo.
   - Campos en **caja** por omisión (`campos="caja"`). La variante «en línea» ya no se usa en formularios.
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
   - Título 15 px negrita `text-slate-900`. Descripción 13 px `text-slate-500`.
   - Grilla: 1 columna en celular; 2–3 en escritorio (`columnas={2}`, `{3}` o `"auto"`, que se acomoda al ancho del contenedor). Un campo largo usa `CAMPO_ANCHO`; un aviso a lo ancho, `RENGLON_COMPLETO`.
6. **Barra de guardar.** `BarraAccionesFormulario`, pegada abajo (`sticky`; el empleado la fija con `BarraFijaFicha`).
   - Barra blanca con `border-t`. A la izquierda el aviso en 12.5 px («Tienes cambios sin guardar» en ámbar, «Faltan N datos» en rojo).
   - A la derecha «Cancelar» (secundario) y «Guardar» (primario), con `BotonTexto` de `src/components/tabla/estandar/Acciones.jsx`: 36 px y 13 px.
   - Atrás y Siguiente, si hay pasos, también secundarios.

## Campos (`CampoFormulario`)
- **Etiqueta** arriba: 13 px `text-slate-500`, con `*` rojo si es obligatoria.
- **Campo**: 36 px (`h-9`), letra de 13 px (16 px en celular, para que iOS no acerque la pantalla), `border-slate-200`, `rounded-xl`, `px-3`, foco con borde y anillo azul (`#2563eb`).
  - Con error: borde rojo. Con aviso («revisar», se puede guardar): borde ámbar.
  - Deshabilitado: fondo `slate-50` y texto `slate-500`.
- **Ayuda y error** debajo: 12.5 px; ayuda `text-slate-500`, error `text-red-600`, aviso `text-amber-700`.
- `textarea`: la misma caja que crece (`CLASE_TEXTO_LARGO`, mínimo 96 px).
- **Listas**: de un catálogo o de más de 7 opciones, `ListaConBuscador` (13 px, renglones de 32 px); cortas y fijas, `Lista` (select nativo).
- **Dato** de solo lectura: etiqueta 13 px `slate-500` y valor 13 px seminegrita `slate-800`, del alto de un campo.
- **Nota**: recuadro de 13 px (gris, ámbar o rojo, como `AvisoFicha`).
- **Etiqueta de estado**: `EtiquetaEstado` es la píldora de 12 px de las tablas (`etiqueta(tono)`).
- Formularios viejos con campos de shadcn (`FormLabel`, `Input`, `SelectTrigger`): van dentro de `PaginaFormulario` (o con `TOKENS_ESTANDAR` y `SHADCN_ESTANDAR` en su contenedor) y toman las mismas medidas.

## Ventana chica (`VentanaChica`)
Para hasta 6 campos de una sola idea. Encabezado blanco con el título en 16 px negrita y la X. Mismos campos. Pie con Cancelar y Guardar de 36 px.

## Reglas
- Sin tarjetas dentro de tarjetas, sin `rounded-3xl`, sin fondos azul-gris (`bg-suave`) ni letra de 16–17 px (`text-cuerpo` fuera de la página, `text-lg`).
- Sin números grandes: los datos calculados (horas por semana, sueldo del contrato) van en 13–15 px seminegrita.
- Las mismas medidas en celular, salvo la letra del campo (16 px) y los renglones de las listas (40 px).

## Nada se pierde
- Se conservan las mismas funciones, validaciones, avisos de cambios sin guardar, saltos a la pestaña con errores, ventanas de alta de catálogo y atajos de teclado.
- Las llamadas a la API, las reglas de negocio y los datos no cambian.
- Las pruebas usan `revisarDiseno(page, movil, donde, raiz, { estandar: true })` (`scripts/lib/reglasDiseno.mjs`). Esa opción revisa 13 px (12 px lo marcado `data-chico`), campos y botones de 36 px, íconos de 32 px y grises no más claros que `slate-500`.
