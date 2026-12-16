# Sistema de diseño de formularios y botones (28/11/2026)

Mockup aprobado por el dueño «ADAMIA · Formularios y botones» (4 tableros: botones y piezas, formulario grande en
página, ventana chica y formulario en celular a 390 px). Este documento dice **dónde vive cada cosa** y **cómo armar
un formulario nuevo** sin repetir colores ni tamaños.

**Mockup v3 (28/11/2026, aprobado «v3 con Plus Jakarta Sans en todo ADAMIA»).** El dueño se quejó de que los botones
quedaron enormes (48 y 56 px) y de que el formulario era angosto y dejaba vacía la mitad derecha. Cambió:
- la **letra** de todo ADAMIA (panel, app del empleado y página pública): **Plus Jakarta Sans** en lugar de Inter;
- en **escritorio** (≥ 1024 px) botones de **38 px** y campos de **42 px** (en celular siguen grandes: se tocan con el dedo);
- el **contrato** pasó a pantalla a todo el ancho: pasos como **pestañas** arriba, **grilla que se acomoda** (2, 3 o 4
  columnas) y **panel de resumen** a la derecha. Los demás formularios se migran uno por uno cuando el dueño lo pida.

**Contrato en una sola hoja (28/11/2026, pedido del dueño; lo evalúa antes de llevarlo a otras pantallas).** El dueño
pidió el contrato «todo en una sola hoja hacia abajo, sin siguiente, siguiente», con un índice a la izquierda, el resumen a
la derecha, **campos en línea** («no quiero que pongas cuadro envolviendo los valores, solo línea abajo, del tamaño del
texto») y **buscador en todo lo que viene de un catálogo**. Las pestañas de pasos (`PestanasPasos`) quedan para quien las
use; el contrato ya no. Ver la sección 9.

> **Regla de listas (28/11/2026):** una lista de **más de 7 opciones o que viene de un catálogo → con buscador**
> (`ListaConBuscador`); **si es catálogo, con alta en ventana chica** («+ Crear "texto"» abre una `VentanaChica`, respeta
> los permisos y deja elegido lo creado sin perder lo capturado). Las listas cortas y fijas (modalidad, moneda: 7 o
> menos y que no vienen de un catálogo) siguen con `Lista` (nativa).

> Regla de oro: los colores, alturas, letras y radios viven en **un solo lugar** (`src/app/globals.css`). Si el dueño
> pide «botones más grandes» o «otro azul», se cambia ahí y cambia en todo el sistema.

> **Decisiones definitivas del 16/12/2026** (alta arriba a la derecha, filtros con caja, campos en línea, táctil ≥ 44 en
> celular, color por intención, revisar = tabla + detalle con ruta propia, archivar azul): **sección 10**. Mandan sobre lo
> que diga cualquier otra sección o mockup.

## 0. Estilo ADAMIA (28/11/2026, aprobado por el dueño, UNIVERSAL)

El dueño aprobó el **«estilo ADAMIA»**, tomado de la página principal, para **todo el panel** (mockups
`EstiloFormulario`, `EstiloDetalle` y, como referencia de tablas, `EstiloAsistencias`). Vive en las piezas compartidas:
todo lo que usa `EncabezadoPagina`, `PaginaFormulario`, `SeccionFormulario` o `CampoFormulario` (contrato, permiso,
acta, préstamo…) ya lo toma. **Sustituye** lo que más abajo diga «franja gris», «fondo #F9FAFB», «título de 26 px» o
«índice y resumen» (eso queda como historia).

| Pieza | Cómo se ve | Token / utilidad |
|---|---|---|
| Página | Fondo **blanco**, márgenes de 40 px en escritorio | `bg-white` (`PaginaFormulario`) |
| Encabezado | **Sin franja**: «← Volver» azul, h1 en **Outfit** (la de los títulos de la página pública) de **34 px** (28 en celular), 700, -0.02em; descripción en #4b5270 | `font-titulo`, `text-titulo-pagina`, `text-texto-apagado` |
| Sección / tarjeta | Fondo **#F5F6FB** (el `--soft` de la página principal), radio **20**, sin borde; ícono de lucide en un cuadro de 40 px (radio 12, #EAEFFF, ícono #2563eb), título Outfit 20/700 y subtítulo; adentro una **caja blanca de radio 14** con los campos o datos | `bg-suave`, `rounded-tarjeta`, `size-icono-seccion`, `rounded-icono-seccion`, `bg-icono-seccion`, `text-titulo-seccion`, `rounded-seccion` |
| Campo | Variante **«línea»** (solo línea abajo) en toda página: azul al enfocar, **rojo** con error, **ámbar** si hay que revisar; etiqueta 600 en #4b5270 | `variante="linea"` (por omisión dentro de `PaginaFormulario`), `aviso=…`, `border-revisar` |
| Dato destacado | El valor principal de una sección en grande (Outfit 30/34 px); el **dinero en azul** | `text-dato-destacado`, `DatoDestacado tono="dinero"` |
| Etiqueta de estado | Redonda, sin emojis: verde #DCFCE7/#166534, ámbar #FEF3C7/#92400E, rojo #FEE2E2/#991B1B, azul **#EAEFFF**/#1E40AF, gris #F3F4F6/#374151 | `EtiquetaEstado tono=…` |
| Botones | Los de siempre: 38 px en escritorio (48/56 en celular), **radio 10**, un solo azul por pantalla, Cancelar gris con contorno | `button.jsx` (`--adamia-radio-boton`: 10 también en escritorio) |

**Legibilidad, sin bajar las reglas.** El mockup dibuja etiquetas y subtítulos de 14 px; aquí quedan en **15 px** en
escritorio (17 en celular), que es el mínimo de `scripts/lib/reglasDiseno.mjs`: no se debilitó la regla por 1 px.

**Piezas nuevas:**
- `TarjetaAdamia` (`src/components/formulario/TarjetaAdamia.jsx`): el marco común (fondo suave, ícono, título y la
  `CajaBlanca`). La usan `SeccionFormulario` y `SeccionDetalle`, así formulario y detalle se ven iguales.
- `SeccionDetalle`, `ListaDetalle`, `DatoDetalle` y `DatoDestacado` (`src/components/detalle/SeccionDetalle.jsx`) para
  las vistas de detalle en solo lectura.
- `CampoFormulario` acepta `aviso` (mensaje ámbar de «revisar»: **no** impide guardar) y `nota` (texto gris fijo, p. ej.
  «Tomado de su turno «Matutino»»). Clases sueltas: `claseControl(error, extra, variante, aviso)`.

```jsx
<PaginaFormulario data-vista="formulario-x" ancho="completo" encabezado={<EncabezadoPagina completo volver={{ href: "/panel/x", texto: "X" }} titulo="X nueva" descripcion="…" />} barra={…}>
  <SeccionFormulario titulo="Sueldo y pago" descripcion="Lo que usa la nómina." icono={Banknote} columnas="auto" maxColumnas={3}>
    <CampoFormulario id="x-dias" etiqueta="Días de vacaciones" aviso={menosQueLaLey ? "Revisar: la ley pide al menos 12 días." : null}
      ayuda="Por ley le tocan 12 días (año 1 de antigüedad).">{(p) => <input {...p} type="number" />}</CampoFormulario>
  </SeccionFormulario>
</PaginaFormulario>

<SeccionDetalle titulo="Sueldo y pago" subtitulo="Lo que usa la nómina" icono={Banknote} accion={<button …>Cambiar sueldo →</button>}>
  <DatoDestacado etiqueta="Sueldo mensual" valor="$12,000" sufijo="al mes" tono="dinero" pastilla={{ tono: "error", texto: "Menor al mínimo" }} />
  <ListaDetalle columnas={2}><DatoDetalle etiqueta="Pago" valor="Quincenal" /><DatoDetalle etiqueta="Diario" valor="$400.00" /></ListaDetalle>
</SeccionDetalle>
```

**Permisos en estilo ADAMIA (28/11/2026, «hazme Permisos con ese estilo»; primera LISTA migrada, mockup
`EstiloAsistencias`).** Todo `src/app/panel/permisos/**`:
- **Lista** (`page.jsx` + `PermisosTable.jsx`): título Outfit sin caja con su descripción; a la derecha Exportar y
  «+ Nuevo permiso» (la única azul). `TarjetasFiltro` (`src/components/lista/`): tarjetas #F5F6FB con punto de color y el
  número en Outfit que **filtran** (Todos, Pendientes, Aprobados, Rechazados; la activa con borde azul de 2 px, `aria-pressed`).
  **Una sola barra de filtros** de 40 px (48 en celular): buscador (persona, área, unidad o empresa; `data-compacto`
  porque es filtro, no campo de formulario), rango de fechas, «Tipo o motivo» (`ListaConBuscador`) y Limpiar; a la derecha
  `SelectorSuave` (Tabla · Calendario, `role="tab"`). Tabla con `data-tabla-adamia` (encabezado #F5F6FB, títulos de 15 px
  en 600: regla en `globals.css` que le gana a la de 12.5 px de todas las tablas), empleado con área y unidad chiquitas,
  tipo como texto con ícono (`IconoTipo`), fechas en una columna, estado con `EtiquetaEstado`, ✓ y ✕ solo en pendientes y
  «⋯» (Ver, Editar, Eliminar). El renglón abre el detalle. En celular, una tarjeta por permiso. Paginación con
  `TablePagination tamano="adamia"` (15/17 px y botones del sistema).
- **Formulario** (`formulario/FormularioPermiso.jsx`): como el contrato (`ancho="completo"`, barra `enRenglon`,
  «Guardar y ver permiso» → detalle). **Una sola persona** con `ListaConBuscador` (`?empleado=` la deja puesta). Secciones
  Persona → Razón del permiso → Cuándo → Observaciones. «Qué pasó», «Motivo», «Goce del día» y los campos por horas usan
  la **variante `linea`** de `SelectConIconos` / `QuePasoMotivo` / `CamposQuePaso` / `CamposPermisoHoras` (Asistencias, el
  reloj y la app del empleado no la usan y se ven igual). Dato destacado en «Cuándo»: días hábiles (`permisosDias.js`) o
  las horas. Errores en rojo por campo, revisados en vivo después del primer intento, y foco con `prepararFocoCampo`.
- **Detalle** (`[id]/DetallePermiso.jsx`, nuevo; antes la ventana del ojo): como el del contrato, con Aprobar (azul) y
  Rechazar si está pendiente, Editar y «Más» (Descargar PDF, Imprimir, Eliminar). El PDF salió a `pdfPermiso.js`.
- Reglas puras: `src/lib/permisos/detallePermiso.mjs` (prueba `scripts/test-permisos-lista.mjs`); en navegador
  `scripts/verify-permisos.mjs` (1920, 1366 y 390).

**Empleados en estilo ADAMIA (29/11/2026, mismo molde que Contratos y Permisos; el dueño pidió que el formulario SIGA
EN PESTAÑAS).** Alta, edición y detalle (la lista no se rediseñó, solo a dónde llevan sus acciones):
- **Rutas**: `/panel/empleados/nuevo?empresa=&pestana=`, `/panel/empleados/[id]/editar?pestana=` y el detalle
  `/panel/empleados/[id]`. En la lista, «Nuevo empleado» va al alta, el renglón al detalle y el lápiz a editar;
  `/panel/empleados?id=` (búsqueda global, «Ver ficha» de otras pantallas) redirige al detalle (`&modo=editar`, a editar).
  La ficha flotante desde otras pantallas (`components/empleado/FichaEmpleado.jsx`) sigue igual en ventana, con las
  mismas pestañas y campos nuevos.
- **Formulario** (`FormularioEmpleado.jsx` con `pagina`): `PaginaFormulario ancho="completo"`, encabezado sin franja,
  pestañas ADAMIA (`formulario/PestanasFicha.jsx`: Personal · Trabajo · Checador y acceso · Pago · Documentos), cada
  bloque en `formulario/SeccionFicha.jsx` (el marco de `TarjetaAdamia`), barra `enRenglon` con Cancelar y **«Guardar y ver
  empleado»** que lleva al detalle. Reglas de las pestañas: un solo react-hook-form; cada pestaña se monta la primera vez
  que se abre y se queda montada (oculta), así no se pierde lo capturado; al guardar con errores, círculo rojo con
  cuántos en cada pestaña, aviso arriba con un botón por pestaña, salto a la **primera** pestaña con error y foco con
  `prepararFocoCampo` (INC-012). Reglas puras: `src/lib/empleado/pestanasFicha.mjs` (`scripts/test-pestanas-ficha.mjs`).
- **Barra siempre a la vista** (`formulario/BarraFijaFicha.jsx`): el `<main>` del panel lleva `overflow-hidden` y por eso la
  barra `sticky` de los formularios en página NO se pega (en el contrato hay que bajar hasta el final). Aquí se fija a la
  ventana con el ancho de la página (ResizeObserver). No se tocó el `<main>` para no cambiar todas las pantallas.
- **Campos de shadcn en línea**: la ficha sigue usando `Input`, `Select` y `Textarea` de `components/ui` (con su lógica de
  siempre). Dentro de `<VarianteControl.Provider value="linea">` (`src/components/ui/variante-control.js`) llevan
  `data-variante="linea"` y `globals.css` los dibuja como `CampoFormulario variante="linea"` (línea gris abajo, azul al
  enfocar, roja con error; 40/48 px). Fuera del proveedor no cambian.
- **Catálogos** (`formulario/CampoLista.jsx` + `catalogosEmpleado.js`): unidad de negocio, puesto, departamento y estado
  civil con `ListaConBuscador` y «+ Crear» en `VentanaAltaCatalogoEmpleado` (si la persona puede editar ese catálogo); la
  ventana va FUERA del `<form>` de la ficha (si no, su «enviar» guardaría la ficha). Empresa, los tres responsables, el
  turno y el banco (8 opciones) también con buscador. Se guarda lo mismo de antes (el nombre; los ids como número).
- **Lo que se manda no cambió**: `scripts/verify-empleado-adamia.mjs` compara el POST y el PUT multipart contra
  `scripts/fixtures/empleado-payload-antes.json`, capturado con la ficha anterior y las mismas capturas.
- **Detalle** (`[id]/DetalleEmpleado.jsx`): foto, nombre, estado, «Puesto · Área · No. · desde…»; Credencial, Cambiar
  contraseña y Editar (azul); banda «Esta persona necesita atención» solo con lo que se calcula con datos que ya llegan
  (faltan RFC/CURP/NSS, sin rostro si checa con cara, contrato por vencer ≤ 30 días o vencido, sin contrato vigente;
  `src/lib/empleado/detalleEmpleado.mjs`, `scripts/test-detalle-empleado.mjs`), cuatro `SeccionDetalle` (Datos personales ·
  Puesto y organización · Jornada · Nómina y pago) y pestañas: Contactos de emergencia, Checador y rostro (consentimiento,
  firma y PIN —RH nunca ve el PIN—, probar rostro, registrarlo desde el celular), Bonos y descuentos, Documentos y Campos
  adicionales. El rostro con la cámara de la computadora se registra en Editar › Checador y acceso.

**Reporte de horas en estilo ADAMIA (29/11/2026, mockup «ReporteHoras» aprobado por el dueño).** Todo
`src/app/panel/reporte-horas/**` (la página pasó de 1823 líneas a piezas):
- **Encabezado**: «Reporte de horas trabajadas» y debajo el rango y el alcance en texto («Del 18 al 24 de enero de 2027 ·
  2 personas · Todas las unidades», `textoAlcance`) con «Actualizando…» discreto mientras llega; a la derecha **Excel** y
  **PDF para firmar** con contorno (siempre visibles, deshabilitados sin datos).
- **Filtros** (`FiltrosReporte.jsx`) en un renglón con **línea abajo** (`EstiloCampos variante="linea"`): Unidad y Puesto
  con `ListaConBuscador`, Periodo de pago con `Lista`, Personas (la ventana de selección múltiple de siempre,
  `SelectorPersonas.jsx`) y Fechas (`RangoFechasModal`). **Sin «Generar reporte»**: `useReporteHoras.js` pide de nuevo
  `/horas-ley` 300 ms después del último cambio (una sola petición), cancela la anterior y descarta una respuesta vieja
  (número de secuencia). Al entrar, «Este mes». En celular, una columna.
- **Seis tarjetas** #F5F6FB (`TarjetasTotales.jsx`): trabajadas («de X programadas»), extra al doble, al triple (rojo si
  hay), por autorizar (ámbar, «Ir a autorizar →» a Asistencias › Registros con el periodo y `aviso=horas-extra`), comida de
  más (`resumen.comida.minutos_excedidos`) y personas con alertas «N de M» («Ver solo ellas →» activa el filtro rápido).
- **Resumen por persona** (`TablaResumen.jsx`): recuadro con borde y radio 20, buscador con línea, chips Todas · Con
  alertas · Por autorizar, tabla de 15 px (`data-chico`: medida aprobada en el mockup) con números a la derecha y
  `tabular-nums`, TOTAL de lo que se ve. **Diferencia = trabajadas − programadas** (ámbar si es positiva). En celular
  (< 1024 px), una tarjeta por persona.
- **Día por día** (`HojaDiaPorDia.jsx`) dentro del renglón (acordeón, una abierta): Día, Entrada, Salida, Horas, Comida
  (horario y chip ámbar «+10 min»; el texto completo en el `title`), Estado (chip; motivo y nota debajo), Extra / ley y el
  subtotal de cada semana con su texto de siempre. «PDF de su hoja para firmar» = la exportación de siempre con esa sola
  persona. **Las firmas ya solo están en el PDF**. El aviso de días medidos con el horario actual sigue en ámbar en la
  hoja (y uno general arriba de la tabla).
- **Corregir un día desde la hoja (30/11/2026, pedido del dueño).** Cada renglón de día se toca completo (mano y fondo
  el gris estándar de las filas al pasar) y el día es un botón azul con lápiz, «Corregir Lun 18 ene de <persona>» para teclado y lector. Abre
  **la misma ventana del reloj del día** de Asistencias, el Monitor y Nómina (`EditarDiaAsistencia` → `RelojDiaDialog`,
  sin copiarla); en celular, a pantalla completa. Al guardar se cierra y `recargar()` de `useReporteHoras.js` pide
  `/horas-ley` de inmediato (una sola petición, mismos filtros) sin borrar lo que se ve: la hoja sigue abierta y la
  posición se conserva; tarjetas, resumen y TOTAL se actualizan. Quién puede corregir y el candado de **nómina
  autorizada** los decide el servidor igual que en Asistencias (`permitirEdicion` + `bloqueoNomina`): la ventana muestra
  su mensaje y el reporte no se recarga. Día sin asistencia: la ventana lo dice («no checó y no se le capturó nada»).
  Lógica en `src/lib/reporte-horas/corregirDia.mjs`.
- La banda morada de la LFT es un `<details>` gris «Cómo se calculan…» cerrado (`ResumenLey.jsx`, que además exporta `Chip`).
- **Excel y PDF sin cambios**: `exportarExcel.js` y `exportarPdf.js` son el código anterior movido tal cual;
  `scripts/verify-reporte-horas.mjs` compara el Excel byte a byte y el texto del PDF (todas y una persona) contra
  `scripts/fixtures/reporte-horas-*-antes.*`, capturados con la pantalla anterior. Reglas puras en
  `src/lib/reporte-horas/reporte.mjs` (`scripts/test-reporte-horas.mjs`).

Lo que sigue igual: `VentanaChica` (franja gris y campos de caja) y las demás listas (tablas). Las
tarjetas viejas de detalle (`TarjetaDetalle`: préstamo, nómina, bonos, revisar sueldos) siguen como estaban; se migran a
`SeccionDetalle` cuando el dueño lo pida.

## 1. Tokens: dónde viven

`src/app/globals.css` tiene tres partes:

| Parte | Qué hay | Ejemplo |
|---|---|---|
| `:root` | El **valor** de cada token, con prefijo `--adamia-`. Primero van los de celular. | `--adamia-alto-campo: 56px;` |
| `@media (min-width: 1024px) { :root { … } }` | Los valores de **escritorio** (lg) que cambian. | `--adamia-alto-campo: 42px;` |
| `@theme inline` | Convierte cada token en **utilidades de Tailwind 4** con nombre propio. | `--spacing-campo` → `h-campo` |

### Colores

| Token (`:root`) | Valor | Utilidad | Para qué |
|---|---|---|---|
| `--adamia-blue` | `#2563eb` | `bg-brand`, `text-brand` | Azul ADAMIA: botón principal, enlaces, foco |
| `--adamia-blue-hover` | `#1d4ed8` | `bg-brand-hover` | Azul al pasar el mouse |
| `--adamia-navy` | `#080d36` | `text-navy` | Títulos (h1, h2) |
| `--adamia-franja` | `#f3f4f6` | `bg-franja` | Franja de la ventana chica (desde el 28/11/2026 ya no en encabezados ni secciones) |
| `--adamia-bg-light` | `#f9fafb` | `bg-fondo-pagina` | Fondo gris claro (la página ya es blanca: estilo ADAMIA) |
| `--adamia-suave` | `#f5f6fb` | `bg-suave` | Sección o tarjeta (estilo ADAMIA) |
| `--adamia-icono-seccion` | `#eaefff` | `bg-icono-seccion` | Cuadro del ícono de una sección |
| `--adamia-texto-apagado` | `#4b5270` | `text-texto-apagado` | Etiquetas, subtítulos y descripción del encabezado |
| `--adamia-revisar` | `#d97706` | `border-revisar` | Línea ámbar de un campo que hay que revisar |
| `--adamia-borde` | `#e5e7eb` | `border-borde` | Bordes de tarjetas |
| `--adamia-borde-campo` | `#d1d5db` | `border-borde-campo` | Borde de campos y botones con contorno |
| `--adamia-texto` | `#111827` | `text-texto` | Texto normal |
| `--adamia-text-primary` | `#1f2937` | `text-texto-boton` | Texto de botones con contorno |
| `--adamia-text-secondary` | `#4b5563` | `text-texto-secundario` | Texto secundario (nunca más claro) |
| `--adamia-texto-deshabilitado` | `#6b7280` | `text-texto-deshabilitado` | Botón deshabilitado y *placeholder* |
| `--adamia-seleccion` / `-texto` | `#eff6ff` / `#1d4ed8` | `bg-seleccion`, `text-seleccion-texto` | Paso o elemento elegido |
| `--adamia-peligro` | `#dc2626` | `bg-peligro`, `border-peligro` | Botón rojo y borde de campo con error |
| `--adamia-peligro-texto` | `#b91c1c` | `text-peligro-texto` | Texto de error, «Dar de baja» |
| `--adamia-peligro-borde` | `#fca5a5` | `border-peligro-borde` | Contorno de peligro |
| `--adamia-paso-listo` | `#16a34a` | `bg-paso-listo` | Círculo ✓ del paso listo |

**Estados** (fondo / texto): `exito` `#DCFCE7/#166534`, `aviso` `#FEF3C7/#92400E`, `error` `#FEE2E2/#991B1B`,
`info` `#EAEFFF/#1E40AF` (antes #DBEAFE), `neutro` `#F3F4F6/#374151` → `bg-estado-exito text-estado-exito-texto`, etc.
**El color solo dice estado**; nunca se usa para decorar secciones (nada de fondos rosas, verdes o morados).
**Sin degradados, nunca.**

### Letra: Plus Jakarta Sans

La letra oficial es **Plus Jakarta Sans** (pesos 400, 500, 600 y 700; desde el 28/11/2026, antes Inter). Se guarda en el
proyecto (`src/fonts/plus-jakarta-sans-latin-var.woff2`, licencia SIL OFL) y se carga con `next/font/local` en
`src/fonts/index.js`, no con `next/font/google`: el 21/11/2026 dos despliegues fallaron porque Google Fonts no respondió.
- En CSS usa la variable neutra **`var(--font-adamia)`** (antes `--font-inter`, ya no existe). Si mañana cambia la letra,
  solo se cambia `src/fonts/index.js`.
- `src/app/layout.jsx` la pone en el `<body>`, así aplica en el panel, la app del empleado y la página pública. La página
  pública conserva **Outfit** en sus títulos (estilo propio aprobado).
- No escribas `font-family` sueltos con otro nombre; los PDF siguen con Poppins (`/fonts/Poppins-*.ttf`).
- `scripts/verify-letra.mjs` revisa en el navegador (1920, 1366 y 390) que la letra cargue y que no corte textos ni
  desborde en Permisos, Empleados, Contratos, Nómina y la app del empleado (Inicio y Reloj).

### Tamaños, letra y radios

En **escritorio** se usa el mouse: botones y campos compactos. En **celular** se usa el dedo: grandes. No los mezcles a
mano; las utilidades ya cambian solas en 1024 px.

| Token | Celular | Escritorio | Utilidad |
|---|---|---|---|
| `--adamia-alto-boton` | 48 | **38** | `h-boton` |
| `--adamia-alto-boton-principal` | 56 | **38** | `h-boton-principal` |
| `--adamia-alto-icono` | 44 | **36** | `size-icono` (solo ícono: renglones de tabla y la X de las ventanas) |
| `--adamia-alto-campo` | 56 | **42** | `h-campo` |
| `--adamia-alto-campo-linea` | 48 | **40** | `h-campo-linea` (campo «en línea», 28/11/2026) |
| `--adamia-relleno-campo` | 16 | **12** | `px-relleno-campo` (relleno a los lados del campo de caja) |
| `--adamia-letra-cuerpo` | 17 | 16 | `text-cuerpo` |
| `--adamia-letra-boton` / `-principal` | 17 / 18 | **15 / 15** | `text-boton`, `text-boton-principal` (peso 600) |
| `--adamia-letra-campo` | 18 | **16** | `text-campo` |
| `--adamia-letra-etiqueta` | 17 | **15** | `text-etiqueta` (en peso 600) |
| `--adamia-letra-ayuda` | 16 | 15 | `text-ayuda` (ayuda y error debajo del campo) |
| `--adamia-letra-titulo-seccion` | 20 | **20** | `text-titulo-seccion` (h2 en Outfit, peso 700; 18 → 20 el 28/11/2026) |
| `--adamia-letra-titulo-pagina` | 28 | **34** | `text-titulo-pagina` (h1 en Outfit, peso 700, `-0.02em`; 26 → 34 el 28/11/2026) |
| `--adamia-radio-tarjeta` / `-icono-seccion` | 20 / 12 | 20 / 12 | `rounded-tarjeta`, `rounded-icono-seccion` |
| `--adamia-alto-icono-seccion` | 40 | 40 | `size-icono-seccion` |
| `--adamia-letra-dato-destacado` | 30 | **34** | `text-dato-destacado` (Outfit, 700) |
| (letra de títulos) | Outfit | Outfit | `font-titulo` (en `@theme`: `--font-outfit` lo pone next/font en el `<body>`) |
| `--adamia-radio-boton` | 10 | **10** | `rounded-boton` (botones y campos; 8 → 10 el 28/11/2026) |
| `--adamia-radio-seccion` | 14 | 14 | `rounded-seccion` (tarjetas) |
| `--adamia-ancho-resumen` | — | 300 | `w-resumen` (panel de resumen, desde 1200 px; 320 → 300 el 28/11/2026, con el índice a la izquierda) |

Los botones llevan **16 px de relleno** a los lados en escritorio. El espaciado del título (`-0.02em`) viene con
`text-titulo-pagina` (`--adamia-espaciado-titulo-pagina`). Títulos siempre en **700**, nunca 800 (`font-bold`, no
`font-extrabold`).

### Si agregas un token

1. Valor en `:root` (y en el `@media` si cambia en escritorio).
2. Utilidad en `@theme inline` (`--color-…`, `--spacing-…`, `--text-…` o `--radius-…`).
3. Si es de tamaño, letra o radio, agrégalo a la lista que le toca en `src/lib/unirClases.mjs`. Así `cn()` sabe que
   `h-boton` le gana a `h-9` y que `text-boton` es letra y no color (si no, borraría `text-white`). La prueba
   `scripts/test-pasos-guiados.mjs` revisa que las dos listas coincidan.

## 2. Botones: uno por intención

`src/components/ui/button.jsx`. Elige por **lo que hace**, no por gusto.

| Intención | Código | Se ve (escritorio / celular) |
|---|---|---|
| Acción principal (Guardar, Continuar, Enviar). **Una por pantalla.** | `<Button size="lg">Guardar</Button>` | Azul `#2563eb`, 38 / 56 px |
| Acción normal azul (en una barra de lista) | `<Button>+ Nuevo</Button>` | Azul, 38 / 48 px |
| Secundario: Cancelar, Salir, Atrás, Exportar | `<Button variant="outline">Cancelar</Button>` | Blanco, borde `#D1D5DB`, texto `#1F2937`, 38 / 48 px |
| Consulta junto al título, como «Vista previa» (si hace falta) | `<Button variant="outline-brand">Vista previa</Button>` | Blanco con contorno y texto azul |
| Borrar o cancelar algo que no se deshace (siempre con confirmación) | `<Button variant="destructive">Eliminar</Button>` | Rojo |
| Abrir la confirmación de una baja | `<Button variant="destructive-outline">Dar de baja</Button>` | Contorno rojo |
| Apoyo poco importante | `variant="secondary"` / `"ghost"` / `"link"` | Gris / sin caja |
| Barras con muchos botones | `size="sm"` | 38 / 44 px |
| Solo ícono en un renglón de tabla | `<Button variant="outline" size="icon" aria-label="Editar"><Pencil /></Button>` | 36 / 44 px |

En escritorio todos miden 38 px, letra de 15 px en peso 600, radio de 8 px y 16 px de relleno: la principal se distingue
por el **color**, no por el tamaño. El azul relleno es el único llamativo de la pantalla.

- Deshabilitado: gris sólido (`#E5E7EB` con texto `#6B7280`); di cerca **por qué** no se puede.
- **No** le pongas `bg-…` de otro color en `className` (el candado lo rechaza). Si falta una intención, se agrega como
  variante en `button.jsx`.
- La variante verde `reactivate` se quitó (no tenía usos). ~~«Reactivar» es una acción principal: azul.~~ **(16/12/2026, regla 7 de la sección 10) Aprobar, reactivar y restaurar son VERDES** con el componente oficial (`BotonTexto variante="exito"`), nunca con un `bg-green` propio.
- Los botones de las vistas de detalle (`BotonAccion` en `src/components/detalle`) usan las mismas variantes.

## 3. Piezas compartidas (`src/components/formulario`)

Se importan juntas: `import { EncabezadoPagina, SeccionFormulario, CampoFormulario } from "@/components/formulario";`
Cada archivo tiene arriba un comentario con sus props y un ejemplo.

### EncabezadoPagina
Franja gris con la ruta o «← Volver», el título (h1 azul marino de 26 px, 700, `-0.02em`), una descripción y las acciones
a la derecha. **Delgado (mockup v3):** `completo className="lg:px-8 lg:py-4"`, sin descripción, y a la derecha el aviso
(«Tienes cambios sin guardar») y, **solo si existe**, un botón secundario de vista previa del documento.
Las ~48 listas que lo importaban desde `components/tabla/EncabezadoPagina` siguen funcionando (ese archivo lo reexporta).
```jsx
<EncabezadoPagina completo volver={{ href: "/panel/contratos", texto: "Contratos" }}
  titulo="Contrato nuevo" descripcion="Llena cada paso." />
<EncabezadoPagina titulo="Puestos" subtitulo="Catálogo de puestos" acciones={<Button>+ Nuevo puesto</Button>} />
```
`completo` = de orilla a orilla (dentro de `PaginaFormulario`); sin él es una tarjeta con esquinas (listas).

### PaginaFormulario
El marco de un formulario grande: fondo `#F9FAFB`, encabezado arriba, contenido y la barra pegada abajo.
```jsx
<PaginaFormulario data-vista="formulario-vacante" encabezado={<EncabezadoPagina completo … />} barra={<BarraAccionesFormulario … />}>
  <SeccionFormulario titulo="Datos de la vacante">…</SeccionFormulario>
</PaginaFormulario>
```
- `ancho="completo"` (mockup v3): márgenes de 32 px en lugar de 48 y el contenido usa todo el ancho.
- `resumen={<ResumenFormulario … />}`: lo acomoda a la derecha desde 1200 px y abajo (plegable) con menos.
- `indice={<IndiceSecciones … />}` (28/11/2026): lo acomoda a la izquierda desde 1200 px y arriba (pastillas) con menos.

### SeccionFormulario
Tarjeta blanca con franja gris y título h2 (18 px en escritorio, 700). `columnas` = 1, 2 (por defecto), 3 o **"auto"**.
```jsx
<SeccionFormulario titulo="Sueldo" descripcion="Lo que gana y cada cuándo se le paga." columnas={2}>…</SeccionFormulario>
```

**Grilla que se acomoda (`columnas="auto"`).** Para formularios a todo el ancho. Desde el 28/11/2026 se acomoda al **ancho
de la tarjeta** (container queries `@container` / `@[26rem]:`), no al de la pantalla: con el índice y el resumen a los
lados, a 1366 px el formulario mide ~460 px y las columnas por ancho de pantalla quedaban de 140 px. **1 columna hasta
416 px, 2 hasta 672, 3 hasta 960 y 4 desde ahí**, con la tarjeta más compacta (franja de 12 px, título y descripción en un
renglón, cuerpo de 20 px). `maxColumnas={3}` para una sección de 3 o 6 datos, así no queda un hueco a la derecha. Úsala
con `PaginaFormulario ancho="completo"`. Un campo largo (CLABE, dirección) ocupa 2 columnas con `CAMPO_ANCHO`; una nota,
un aviso o un texto largo (observaciones) va a lo ancho con `RENGLON_COMPLETO`:
```jsx
<SeccionFormulario titulo="Forma de pago" descripcion="A dónde se le deposita." columnas="auto">
  <CampoFormulario id="banco" etiqueta="Banco">{(p) => <Lista {...p} … />}</CampoFormulario>
  <CampoFormulario id="clabe" etiqueta="CLABE" obligatorio className={CAMPO_ANCHO}>{(p) => <input {...p} />}</CampoFormulario>
  <CampoFormulario id="notas" etiqueta="Observaciones" className={RENGLON_COMPLETO}>{(p) => <textarea {...p} />}</CampoFormulario>
</SeccionFormulario>
```
Con 1, 2 o 3 la grilla es fija (los formularios angostos de siempre: permiso, acta).

### CampoFormulario
Etiqueta arriba (ligada con `htmlFor`/`id`), el control, y abajo la ayuda o el error (con `aria-describedby` y
`aria-invalid`). `children` es una **función** que recibe las props del control ya con las clases del sistema:
```jsx
<CampoFormulario id="ct-puesto" etiqueta="Puesto" obligatorio ayuda="Así aparece en el contrato." error={errorDe("puesto")}>
  {(p) => <input {...p} value={puesto} onChange={(e) => setPuesto(e.target.value)} />}
</CampoFormulario>
```
Para un `<textarea>`: `className={cn(p.className, CLASE_TEXTO_LARGO)}`. Si armas el control tú: `claseControl(error)`.
Un campo que ocupa todo el renglón: `className="md:col-span-2"`.

**Campo con ícono a la izquierda (lupa).** Pon `pl-12` (o `pl-10`) en el control y el ícono `absolute left-4`. El relleno
de los lados del campo es el token `px-relleno-campo` (16 / 12 px), **sin** `lg:px-*`: antes `CLASE_CONTROL` traía
`lg:px-3`, que en escritorio le ganaba al `pl-12` y la lupa quedaba encima del texto («B🔍scar por nombre…», 28/11/2026;
se veía en «Nuevo permiso» y en el buscador de empleado del acta). Lo mismo con los campos de shadcn dentro de
`data-formulario-grande`: el relleno izquierdo de `globals.css` no se aplica si el campo trae su `pl-*`. Lo revisa
`verify-permiso-acta-pagina` (el texto empieza después de la lupa) y `test-pasos-guiados` (la clase no trae `lg:px-*`).

**Campos «en línea» (`variante="linea"`, 28/11/2026, pedido del dueño en el contrato).** Sin caja: solo una **línea de
1 px gris (#D1D5DB) abajo**, fondo transparente, sin radio y **sin relleno a los lados** (el valor queda alineado con la
etiqueta). **40 px** de alto en escritorio (48 en celular), letra de 16 / 18 px. Al enfocar, la línea pasa a **azul de 2 px**;
con error, a **rojo de 2 px** (el segundo píxel es una sombra interior, así el campo no brinca). La lista nativa dibuja su
flecha a la derecha (`select[data-variante="linea"]` en `globals.css`) y `ListaConBuscador` su chevrón. Se pone para todo
un formulario con `<EstiloCampos variante="linea">` (o campo por campo con `variante="linea"`); `Dato` toma la misma
altura. Clases sueltas: `claseControl(error, extra, "linea")`, `CLASE_CONTROL_LINEA`, `CLASE_TEXTO_LARGO_LINEA` (el
`<textarea>` empieza de un renglón y crece con el texto). **Hoy solo el contrato** los usa: el dueño quiere evaluarlos ahí
antes de llevarlos a las demás pantallas; cuando lo apruebe, este será el estilo de los campos de formulario.

### ListaConBuscador (28/11/2026)
Lista desplegable **con buscador** para todo lo que viene de un catálogo o tiene más de 7 opciones (persona, jefe,
puesto, departamento, lugar de trabajo). Escribes y filtra **sin importar acentos ni mayúsculas** (y por palabras en
cualquier orden: «ana ruiz» encuentra «Ana Torres Ruiz»); ↓ ↑ Enter Esc; escribir sobre el botón abre ya buscando. Cada
opción puede llevar un `detalle` gris (el puesto de la persona, también se busca ahí). En celular la lista mide lo que el
campo (mínimo 280 px) y los renglones son de 48 px.
- `alCrear(texto)`: si viene, cuando lo escrito no existe aparece **«+ Crear «texto»»**; quien la usa abre una
  `VentanaChica` para el alta y, al guardar, lo deja elegido. Sin permiso, no se pasa y no se ofrece.
- Un valor guardado que **ya no está en el catálogo** (un contrato viejo) se ve como «Vendedorx (no está en el
  catálogo)» y **se conserva**: no se borra solo.
- `opcionVacia="Sin jefe directo"` agrega la opción para dejarlo vacío.
- Las reglas (filtrar, «Crear», fuera de catálogo, flechas) son puras: `src/lib/formulario/listaConBuscador.mjs`, con
  pruebas en `scripts/test-lista-buscador.mjs`. Deja `data-lista-buscador` y `data-valor` en el botón para las pruebas.
```jsx
<CampoFormulario id="ct-puesto" etiqueta="Puesto">
  {(p) => <ListaConBuscador {...p} opciones={[{ value: "Cajera", label: "Cajera" }]} valor={puesto} onCambio={setPuesto}
    vacio="Elige el puesto" buscar="Buscar puesto…" alCrear={puedeCrear ? (texto) => abrirAlta(texto) : null} />}
</CampoFormulario>
```
Antes de esto había `Combobox`, `CreatableCombobox`, `ComboboxDepartamento` y `ComboboxSucursal` (shadcn, sin los tokens
ni la búsqueda sin acentos); siguen en sus pantallas y se cambian a `ListaConBuscador` cuando se migre cada una.

### IndiceSecciones (28/11/2026)
Índice de un formulario largo **en una sola hoja**. Cada sección con ✓ (completa) o la pastilla roja **«Falta N»**; con
clic la pantalla baja suave a la sección (sin animación si la persona pidió menos movimiento) y la que se está viendo
queda resaltada. **Desde 1200 px**: columna fija de 232 px a la izquierda; **con menos**: fila compacta de pastillas
arriba, pegada al bajar. Va en el prop `indice` de `PaginaFormulario`; cada sección lleva `id={anclaSeccion(clave)}` y
`irASeccion(clave)` lleva a ella (lo usan los enlaces del aviso de errores).

### BarraAccionesFormulario
Pegada abajo. Escritorio: Cancelar a la izquierda y solo; a la derecha el aviso, «← Atrás», Siguiente y la principal
(azul, la única llamativa; con `flecha: true` dice «Continuar →»). Celular: la principal a todo lo ancho y los demás
debajo. Cada acción es `{ texto, onClick, cargando, deshabilitado }` o `null`. En el mockup v3 el aviso («Tienes cambios
sin guardar», «Borrador guardado…») va en el encabezado, a la derecha, y la barra lleva `className="lg:px-8 lg:py-3"`.
```jsx
<BarraAccionesFormulario cancelar={{ onClick: salir }} atras={paso > 1 ? { onClick: anterior } : null}
  principal={{ texto: "Continuar", onClick: continuar }} aviso="Borrador guardado hace 1 min" />
```
Con un `<form id="x">`: `principal={{ texto: "Guardar", type: "submit", form: "x" }}`.
`enRenglon` (28/11/2026, el contrato): solo Cancelar a la izquierda y, a la derecha, el estado («Faltan 3 datos para
guardar», «Tienes cambios sin guardar») y la principal; en celular, Cancelar y la principal en un renglón y el estado
arriba en una línea (la barra fija ocupa menos pantalla).

### PestanasPasos (mockup v3)
Los pasos como **pestañas horizontales** debajo del encabezado gris, de orilla a orilla (el contenido usa todo el ancho).
Cada pestaña: ✓ verde si está lista, el número azul subrayado si es el actual, gris si falta llegar, y la pastilla roja
**«Falta N»** si a ese paso le faltan datos. Con clic (o ← → del teclado) se va a cualquier paso. En celular no hay
pestañas: queda la barra «Paso N de M · …» con el porcentaje (`AvancePasosMovil`, la misma de PasosGuiados). Va dentro
del `encabezado` de la página, después del `EncabezadoPagina`:
```jsx
<PaginaFormulario ancho="completo" encabezado={<>
    <EncabezadoPagina completo className="lg:px-8 lg:py-4" volver={{ href: "/panel/contratos", texto: "Contratos" }} titulo="Contrato nuevo" />
    <PestanasPasos pasos={PESTANAS} actual={paso} visitados={visitados} errores={{ sueldo: 1 }} alElegir={irAPaso} idPanel="contrato-paso" />
  </>}>
  <div id="contrato-paso" role="tabpanel">{contenido[paso]}</div>
</PaginaFormulario>
```
**¿Pestañas o PasosGuiados?** Pestañas cuando el formulario debe usar todo el ancho y cada paso tiene varios campos
(contrato). PasosGuiados (lista a la izquierda) en los que todavía no se migran a v3 (acta).

### ResumenFormulario (mockup v3)
Panel de **resumen** de 320 px a la derecha, visible **desde 1200 px** (pegado arriba al bajar); con menos se vuelve un
bloque **plegable** «Resumen · Falta N datos» debajo del formulario. Muestra lo más importante de lo capturado (para no
regresar a otro paso a revisarlo) y una fila **«Falta»** con una pastilla roja por dato que falta (o «Nada» en verde).
Solo **muestra**: los números salen de las reglas del módulo, nunca se calculan en la pieza.
```jsx
<ResumenFormulario
  filas={[{ etiqueta: "Persona", valor: "Persona Uno Demo" }, { etiqueta: "Por quincena", valor: "$6,000.00", destacado: true }]}
  faltan={["CLABE"]} nota="El sueldo al mes y el diario los calcula la nómina al guardar." />
```
Úsalo en formularios largos por pasos, donde lo capturado en un paso se deja de ver en el siguiente. No hace falta en
una página de una sola sección ni en una ventana chica.

### PasosGuiados
Para formularios largos por pasos (versión con la lista a la izquierda). Escritorio: lista a la izquierda (✓ Listo verde, «Estás aquí» azul, Pendiente gris,
«Falta corregir (n)» rojo). Celular: «Paso 2 de 5 · Sueldo y pago» con el porcentaje y una barra.
Las reglas (estado de cada paso, porcentaje, anterior/siguiente) están en `src/lib/formulario/pasosGuiados.mjs` y se
prueban en `scripts/test-pasos-guiados.mjs`.
```jsx
<PasosGuiados pasos={PASOS} actual={paso} visitados={visitados} errores={{ sueldo: 2 }} alElegir={irAPaso}>
  {contenido[paso]}
</PasosGuiados>
```
Ejemplo: `src/app/panel/actas-administrativas/formulario/FormularioActa.jsx`. El contrato ya usa PestanasPasos.

**Dos reglas de los formularios por pasos (INC-012, `docs/incidentes/INC-012-acta-pierde-datos.md`):**
- Cada paso se monta como árbol nuevo: PasosGuiados ya pone `key={actual}` al contenido. Si armas tus propios pasos con
  campos sin control (`register` de react-hook-form), pon tú la llave; si no, React reusa los `<input>` de otro paso y
  al regresar se ve el dato de otro campo.
- Para llevar el foco al campo con error usa `prepararFocoCampo()` (`src/lib/formulario/focoCampo.mjs`) AL INICIO de
  la acción, nunca `setTimeout(() => el.focus(), 60)`: el foco a ciegas brincaba a otro campo mientras la persona
  escribía y lo tecleado se perdía.

### Lista, Dato y Nota (`PiezasFormulario.jsx`)
Lista desplegable nativa (en el celular abre la del teléfono, grande), un dato de solo lectura y una nota (explicación
gris, aviso ámbar o error rojo). Nacieron en el contrato y las usan el permiso y el acta.
```jsx
<CampoFormulario id="permiso-empresa" etiqueta="Empresa" obligatorio>
  {(p) => <Lista {...p} opciones={[{ value: "7", label: "Comercializadora" }]} valor={v} onCambio={setV} vacio="Selecciona empresa…" />}
</CampoFormulario>
```

### Desplegables con iconos dentro de una página
`SelectConIconos` (y `QuePasoMotivo`, `CamposQuePaso`, `CamposPermisoHoras` que lo usan) aceptan `grande`: dentro de un
contenedor `data-formulario-grande` toman el alto y la letra de los campos (42/56 px, 16/18 px), las etiquetas de 15/17
en 600 y la ayuda en #4B5563. Sin `grande` se ven como siempre (filas de Asistencias, reloj del día, app del empleado).

### EtiquetaEstado
```jsx
<EtiquetaEstado tono="aviso">Por vencer</EtiquetaEstado>   // exito · aviso · error · info · neutro
```
`Pastilla` (vistas de detalle) es la misma pieza.

### VentanaChica
Para hasta 6 campos y una sola idea. Franja gris, X de 36 px (44 en celular), Cancelar y Guardar (38 px; 56 en celular). Es un `<form>`: Enter guarda.
**No se cierra al hacer clic afuera** (lo hace `src/components/ui/dialog.jsx` para todas las ventanas).
```jsx
<VentanaChica abierta={abierta} alCambiar={setAbierta} titulo="Crear puesto" alGuardar={guardar} guardando={guardando}>
  <CampoFormulario id="puesto-nombre" etiqueta="Nombre del puesto" obligatorio error={error}>
    {(p) => <input {...p} value={nombre} onChange={(e) => setNombre(e.target.value)} autoFocus />}
  </CampoFormulario>
</VentanaChica>
```
Ejemplo: `src/app/panel/catalogos/puestos/PositionFormDialog.jsx`.

### Formularios viejos con campos de shadcn
Si un formulario usa `Input`, `Select`, `Textarea` y `FormLabel` de `components/ui` (como la ficha del empleado), pon
`data-formulario-grande` en su contenedor: `globals.css` les da los tamaños del sistema sin tocar su lógica. Esos
campos se reconocen por `data-control="campo"`. Un campo que deba quedarse chico lleva `data-compacto`.

## 4. ¿Página o ventana?

| Va en **página** (`PaginaFormulario`) | Va en **ventana chica** (`VentanaChica`) |
|---|---|
| Más de 6 campos, varias secciones, documentos o firmas: contrato, empleado, nómina, vacante, acta, préstamo | Hasta 6 campos y una sola idea: crear puesto, departamento, categoría o motivo; confirmar un borrado |

La ventana se cierra solo con Esc, Cancelar, Guardar o la X; lo escrito no se pierde.

## 5. Cómo agregar un formulario nuevo, paso a paso

1. Decide **página o ventana** con la tabla de arriba.
2. Pon las **reglas puras** (validar, armar lo que se manda) en `src/lib/<modulo>/*.mjs` con su prueba en
   `scripts/test-<modulo>.mjs` (ejemplo: `src/lib/contratos/formularioContrato.mjs`).
3. El **estado y las llamadas** en un hook `use<Algo>` (ejemplo: `useFormularioContrato.js`): carga con SWR, guarda
   con `axios` de `@/lib/axios`, avisa con `enqueueSnackbar`.
4. La **pantalla**: `PaginaFormulario` + `EncabezadoPagina completo` + una `SeccionFormulario` por tema +
   `CampoFormulario` por dato + `BarraAccionesFormulario`. Si es largo, envuelve las secciones en `PasosGuiados`.
5. Un solo botón principal (`size="lg"`, azul). Cancelar con `variant="outline"`.
6. Si sales con cambios sin guardar, usa `useGuardiaSalida` (`src/components/cambios/CambiosPendientes.jsx`).
7. Agrega el archivo a `MIGRADOS` en `scripts/candado-diseno.mjs` y corre `node scripts/candado-diseno.mjs`.
8. Revisa en el navegador a 1920, 1366 y 390 (puedes copiar `scripts/verify-diseno.mjs`).
9. ¿Es largo y debe aprovechar el ancho? Sigue el contrato (una sola hoja, 28/11/2026): `ancho="completo"`,
   `IndiceSecciones`, `columnas="auto"`, `ResumenFormulario` y la barra `enRenglon`. Las listas de un catálogo, con
   `ListaConBuscador`.

## 6. El candado

`node scripts/candado-diseno.mjs` (corre en CI, `.github/workflows/ci-dev.yml`) falla si en `src/` (sin la página
pública: `components/landing`, `app/home`, `app/(public)`, `app/(landing)`) aparece algo **nuevo** de esto:

| Regla | Qué busca |
|---|---|
| `degradado` | `bg-gradient-*`, `linear-gradient(`, `radial-gradient(` |
| `peso-800` | `font-extrabold`, `font-black`, `font-weight: 800/900` |
| `boton-no-azul` | `<Button>` con `bg-<otro color>` en `className` (también el azul escrito a mano) o `variant="reactivate"` |
| `primario-propio` | `--primary:` dentro de un `.module.css` |
| `fondo-decorativo` | `bg-<color>-50/100/200` en los archivos de `MIGRADOS` y en `src/components/formulario` |
| `boton-color-propio`, `intencion-color`, `alta-fuera-encabezado`, `filtro-propio` | (16/12/2026) ver la sección 10 |

Lo que ya existía está en `scripts/candado-diseno.excepciones.json` (por regla y archivo). Es un **trinquete**: un
archivo no puede tener más casos que los anotados; cuando migres uno, corre `node scripts/candado-diseno.mjs
--actualizar` para bajar el número (nunca lo sube). Pruebas de las reglas: `node --test scripts/test-candado-diseno.mjs`.

## 7. Pruebas del sistema de diseño

- `node --test scripts/test-pasos-guiados.mjs` — pasos guiados, `cn()` con los tokens y que la clase de campo no traiga
  `lg:px-*` (lupa encimada).
- `node --test scripts/test-lista-buscador.mjs` — buscador sin acentos, «+ Crear», valor fuera de catálogo y flechas.
- `node --test scripts/test-foco-campo.mjs` — `prepararFocoCampo` (INC-012), también con `desplazar`.
- `node --test scripts/test-candado-diseno.mjs` — reglas del candado.
- `scripts/verify-diseno.mjs` (Playwright, 1440 y 390, backend simulado; `ANCHOS=1920,1366,390` para otros): contrato
  nuevo y editar en una sola hoja (índice, campos en línea de 40/48 px, columnas según el ancho de la tarjeta, resumen a la
  derecha o plegable, línea roja con error), alta de empleado (4
  pestañas, ahora en su página) y la ventana «Crear puesto». `ETAPA=antes` solo toma capturas para comparar antes y después.
- `scripts/lib/reglasDiseno.mjs` tiene las medidas mínimas (`MINIMOS`): en escritorio botón ≥ 38 (ícono ≥ 36), campo ≥ 42,
  letra ≥ 16 (etiquetas, botones, pestañas y lo `data-chico`, ≥ 15); en celular botón ≥ 48, campo ≥ 48, letra ≥ 17. Los campos en línea (`data-variante="linea"`): ≥ 40 en
  escritorio y ≥ 48 en celular. La
  usan `verify-diseno`, `verify-contratos`, `verify-permiso-acta-pagina` y `verify-prestamos`.
- `scripts/verify-letra.mjs` (1920, 1366 y 390): la letra cargada es Plus Jakarta Sans, sin desborde ni textos recortados
  nuevos en las pantallas principales.
- `scripts/verify-permiso-acta-pagina.mjs` (Playwright, 1440 y 390): permiso nuevo y editar, acta nueva por pasos y
  editar, regreso al origen (`?volver=`), aviso de cambios sin guardar y las mismas reglas de diseño (están en
  `scripts/lib/reglasDiseno.mjs`, compartidas con `verify-diseno`). Reglas puras: `node --test scripts/test-permiso-acta-pagina.mjs`.

## 8. Formularios ya en página y qué falta migrar

**Permiso** y **acta administrativa** pasaron a página propia (28/11/2026):

| Página | Desde dónde se llega | Archivos |
|---|---|---|
| `/panel/permisos/nuevo?empresa=&volver=` | «Nuevo permiso» de la lista de Permisos | `app/panel/permisos/formulario/` (`FormularioPermiso`, `usePermisoFormulario`, `PaginaPermiso`) |
| `/panel/permisos/[id]/editar?empresa=&volver=` | lápiz «Editar» de la lista | lo mismo + `usePermisoAEditar` |
| `/panel/actas-administrativas/nueva?volver=` | «Nueva acta» de la lista de actas | `app/panel/actas-administrativas/formulario/` (`FormularioActa`, `useFormularioActa`, `PaginaActa`) |
| `/panel/actas-administrativas/[id]/editar?volver=` | lápiz «Editar» de la lista | lo mismo |

- El permiso va en una sola página (es una idea: quién, qué pasó, cuándo); el acta va en 5 pasos (persona y tipo · qué
  pasó · sanción y quién la elabora · declaraciones · revisar y guardar). La firma del acta sigue en su detalle.
- `?volver=` regresa a donde estaba la persona al guardar o cancelar; solo acepta rutas `/panel/…`
  (`lib/formulario/rutaRegreso.mjs`). Sin él, regresa a la lista del módulo.
- La lógica de negocio no cambió: los hooks son copia fiel de las ventanas. `PermisoDialog.jsx` y `NewActaModal.jsx`
  quedaron **sin uso** y se borran cuando el dueño lo confirme.

**Empleado** (29/11/2026, estilo ADAMIA, por pestañas): `/panel/empleados/nuevo` y `/panel/empleados/[id]/editar`
(`FormularioEmpleado` con `pagina`), detalle `/panel/empleados/[id]`. Ver §0. `NuevoEmpleado.jsx` (Dialog) y el viejo
`DetalleEmpleado.jsx` de la carpeta `empleados/` ya no se usan; se borran cuando el dueño lo confirme.

Lo demás: ver la lista por módulo en `scripts/candado-diseno.excepciones.json`.

## 9. El contrato en una sola hoja (28/11/2026)

> **Estilo ADAMIA (28/11/2026, lo vigente):** el contrato ya **no lleva índice ni resumen**: solo el formulario a todo lo
> ancho (secciones con ícono, grilla de 4, 3, 2 o 1 columnas). La barra: Cancelar a la izquierda; a la derecha «Falta N
> datos para guardar» y **«Guardar y ver contrato»**, que lleva al **detalle** del contrato creado o editado. Se llena
> solo (`src/lib/contratos/condicionesContrato.mjs`): la **jornada** de la ficha («Tomado de su turno «X»»; ámbar
> «Diferente al turno asignado (09:00–18:00…)» si RH la cambia; nunca pisa lo escrito a mano), las **vacaciones de
> ley** con la antigüedad real («Por ley le tocan N días (año X de antigüedad)»; menos = «Revisar» ámbar, se puede
> guardar) y el aviso **rojo** si el sueldo es menor al **salario mínimo** (tabla del servidor). El detalle
> (`/panel/contratos/[id]`) va con `SeccionDetalle`: estado calculado (Vigente, Por vencer ≤ 30 días, Vencido,
> Terminado), franja «Este contrato necesita atención», cuatro tarjetas y pestañas Historial · Firmas · Convenios de
> sueldo · Documento. Lo de abajo es la versión anterior, como referencia.


`src/app/panel/contratos/formulario/FormularioContrato.jsx` (nuevo, duplicar, desde la ficha y editar). Antes iba por
pestañas de pasos (mockup v3); el dueño pidió «todo en una sola hoja hacia abajo, sin siguiente, siguiente»:
- **Encabezado delgado**: «← Contratos» (o «← Contrato CT-…») y el título; al editar, la línea con folio, tipo, vigencia y
  firma, el estado y «Ver documento» (abre en otra pestaña `/panel/contratos/[id]#documento`). Al crear no hay vista previa.
- **Las cinco secciones una debajo de otra**, cada una con su franja gris: Persona y puesto · Sueldo y pago · Jornada y
  horario · Prestaciones · Documento. Grilla `columnas="auto"` por ancho de tarjeta: Persona y puesto y Jornada hasta 4
  columnas (8 y 4 datos, sin huecos), las demás hasta 3. El horario y la comida van en un renglón cada uno («08:00 a
  16:00»). Campos **en línea** (`EstiloCampos variante="linea"`).
- **Índice** a la izquierda (`IndiceSecciones`): ✓ o «Falta N» con la misma revisión que «Guardar» (`validarFormulario`).
- **Resumen** a la derecha (`src/lib/contratos/resumenContrato.mjs`): persona, puesto y área, sueldo, jornada, inicio y lo
  que falta. Al editar, el sueldo al mes, por periodo y diario son los del servidor; al crear, solo lo escrito.
- **Barra fija abajo**: Cancelar (gris) a la izquierda; a la derecha el estado y **Guardar contrato** / **Guardar cambios**
  (azul). Ya no hay «Atrás» ni «Continuar».
- **Guardar con faltantes**: se marcan en rojo **todos** los campos con error, arriba aparece el aviso con un enlace por
  sección (pegado arriba en escritorio), la pantalla baja a la **primera sección con errores en el orden de la hoja**
  (`primerError`) y el foco va a su campo con `prepararFocoCampo(…)(id, { desplazar })`: si la persona ya está en otro
  campo, ni se le mueve la pantalla ni el foco (INC-012).
- **Catálogos**: persona, jefe, puesto, departamento o área y lugar de trabajo son `ListaConBuscador`. Puesto, departamento
  y lugar salen de los catálogos de la empresa (`/checador/puestos`, `/checador/departamentos`, `/checador/sucursales` con
  `?id_empresa=`, los de las pantallas Catálogos) y tienen «+ Crear» en ventana chica (`VentanaAltaCatalogo.jsx`, POST
  `{ nombre, id_empresa }`; un 409 elige el que ya existía). «+ Crear» se ofrece solo si la persona puede editar la pantalla
  de ese catálogo (`nivelEnRuta`); el servidor decide al final. **El contrato sigue guardando el nombre (texto)** de
  puesto, departamento y lugar: no cambió lo que espera el servidor. Un valor viejo que no está en el catálogo se ve
  «(no está en el catálogo)» y se conserva (al editar no se manda si no se toca).
- La lógica no cambió: mismas validaciones, cálculos, llamadas, aviso de salida y parámetros (`?duplicar`, `?empleado`,
  `?empresa`, `?sueldo`, `?periodicidad`); al editar solo se manda lo que cambió (INC-CONTRATO-EDITAR-001).

## 10. Decisiones definitivas 16/12/2026 (aprobadas por el dueño; mandan sobre lo anterior)

El dueño aprobó el piloto de homologación (Tareas y Checklists: Proyectos, Checklists, Revisar, Detalle de revisión,
Cumplimiento, Tareas y celular) y fijó **siete reglas permanentes** para todo el panel. Si un mockup dice otra cosa,
manda esta lista. Viven en las piezas compartidas (abajo) para que cada módulo las herede al usarlas.

| # | Regla | Pieza que la cumple |
|---|---|---|
| 1 | **Revisar / aprobar registros = tabla + página de detalle con ruta propia.** Al regresar se conservan filtros, búsqueda, página y posición (la fila abierta queda marcada, a la vista y con el foco). **Nada se abre solo**: el usuario elige. | Patrón de `src/components/tareas/Revisar.jsx` + `DetalleRevision.jsx` (estado en la dirección con `router.replace`, fila y regreso en `sessionStorage`; lógica pura en `src/lib/tareas/revisarLista.mjs`). |
| 2 | **Archivar es azul** (es reversible). | `ACCIONES.archivar` (tono azul) en `tabla/estandar/Acciones.jsx`; con texto, `<BotonTexto accion="archivar" variante="azul">`. |
| 3 | **Filtros y buscadores CON CAJA, exactamente como Permisos** (no en línea), en una fila `role="search"` debajo del encabezado. | `src/components/tabla/estandar/Filtros.jsx`: `FilaFiltros`, `Buscador`, `FiltroLista` (nativa, ≤ 7 opciones), `FiltroCatalogo` (`ListaConBuscador` con `CONTROL_FILTRO`), `FiltroSegmentado`, `BotonLimpiar`, `FinFiltros`. Estilos en `estilos.js` (`BUSCADOR_CAMPO`, `SELECT_FILTRO_NATIVO`, `CONTROL_FILTRO`). En celular cada filtro ocupa su renglón. |
| 4 | **Campos de formulario solo con línea inferior**, como Nuevo empleado. | `claseControl(error, extra, "linea")` + `data-variante="linea"`; texto largo con `CLASE_TEXTO_LARGO_LINEA`. |
| 5 | **El botón de alta va arriba a la derecha del encabezado** (a la altura del título), nunca en la barra de la tabla ni en los filtros. | `EncabezadoPagina` prop `alta`; desde una vista hija, `<AltaEncabezado>` dentro de `<ProveedorRanuraAlta>` (`formulario/RanuraAlta.jsx`). Botón: `<BotonAlta corto="Nuevo">Nuevo proyecto</BotonAlta>` (azul con «+»; en celular el texto corto). |
| 6 | **Táctil ≥ 44 px en celular** (bajo `md`). | En las piezas: `BOTON_ICONO` y `BOTON_TEXTO` (`h-11` → `md:h-8` / `md:h-9`), `BarraTabla` (tamaños y flechas; los números de página se ocultan en celular), filtros (`h-11 md:h-9`), «⋯» de `EncabezadoFicha`, leyenda de `ResumenFranja` (la barra de colores es atajo de ratón y en celular no se toca). |
| 7 | **Color por intención:** aprobar, reactivar y restaurar **VERDE**; eliminar y rechazar **ROJO**; generales y creación **AZUL**. Siempre con el componente oficial, nunca con un verde/rojo propio. | En la fila: catálogo `ACCIONES` (tono). En el encabezado: `<BotonTexto accion="aprobar" variante="exito">` (verde relleno), `variante="peligroRelleno"` (rojo relleno) o `"peligro"` (contorno rojo), `"primario"` / `<BotonAlta>` (azul). `AvisoFicha tono="exito"` para lo que salió bien. |

**Esto reemplaza** la nota de la sección 2 «“Reactivar” es una acción principal: azul»: desde hoy reactivar es **verde**
con `BotonTexto variante="exito"` (la variante `reactivate` de `<Button>` sigue quitada y el candado la sigue rechazando).

### Candado: reglas nuevas (16/12/2026)
`scripts/candado-diseno.mjs` suma cuatro reglas (pruebas en `scripts/test-candado-diseno.mjs`). Lo que ya existía ese día
quedó anotado en `scripts/candado-diseno.excepciones.json` (trinquete: solo baja; nota `_nota_16_12_2026`):

| Regla | Qué busca | Casos viejos anotados |
|---|---|---|
| `boton-color-propio` | `<button>` propio con `bg-green/emerald/red/rose-500…700` (fuera de `tabla/estandar` y `ui`) | 27 en 21 archivos (incluye el selector Sí/No de «respuesta correcta» del editor de checklists: es una selección, no una acción) |
| `intencion-color` | `<BotonTexto accion="aprobar|reactivar|restaurar">` sin `variante="exito"`, o `accion="eliminar|rechazar"` en azul/verde | 7 (Permisos detalle, Préstamos, Comunicados › Seguimiento, Nómina › autorizar, Inducción, Activos › Recibo, Evaluaciones): **por migrar** |
| `alta-fuera-encabezado` | «Nuevo…», `BotonAlta` o `accion="crear"` dentro de `<BarraTabla …>` o de `<FilaFiltros>` | 0 |
| `filtro-propio` | `type="search"` sin `BUSCADOR_CAMPO`, o `<select>`/`<input>` propio dentro de `<FilaFiltros>` | 22 en 22 archivos |

### Pruebas
- `node --test scripts/test-revisar-lista.mjs` — estado de la lista de Revisar (dirección ↔ filtros, periodo, paginar,
  regreso seguro solo a `/panel/checklists/revisar`, fecha de envío en la zona de la empresa).
- `scripts/verify-piloto-homologacion.mjs` (Playwright, 1440 y 390, backend simulado; en CI): alta en el encabezado,
  filtros con caja, paginación encima, sin desborde, táctil ≥ 44, colores por intención, Revisar → detalle → volver (con
  «←» y con Atrás) conserva búsqueda/filtros/página/fila, nada se abre solo, Reintentar, comentario conservado y el mismo
  `POST /checador/tareas/envios/<id>/revisar` de siempre.

Estado de cada vista: `docs/homologacion-inventario.md`.
