# Propuesta ADAMIA (frontend) — 15/12/2026

Opción de **Ventas › Cotizaciones** del Super Admin (`/dashboard/cotizaciones/propuesta`), según las maquetas
«PropuestaAdamia» (pantalla) y «PresentacionAdamia» (11 láminas) aprobadas por el dueño. Backend:
`docs/propuesta-adamia.md` del repositorio del backend (endpoints, validación, historial y correo).

## Qué hace

- Arriba, el selector **«Cotización libre | Propuesta ADAMIA»** (`SelectorTipo.jsx`), también en `/cotizaciones/nueva`.
- **Para quién**: Nombre, Empresa y Correo en un renglón (1 columna en celular). Al escribir el nombre o la empresa
  busca prospectos del CRM (`/checador/correos-reuniones/prospectos`); elegir uno llena los tres y el envío queda en su
  historial («Propuesta enviada»). «No contactar» aparece deshabilitado. Cambiar el correo suelta el prospecto.
- **Sus empleados**: activos (desde 1) y archivados (desde 0) con − / + o escribiendo. Precios de la **lista vigente**
  (`GET /checador/cotizaciones/propuesta/config` → `precios`): nada fijo en el código. Cada módulo con costo es un
  renglón aparte (marcado por omisión, se puede quitar); el cupón de la web se muestra como nota con su total.
  «Sumar IVA 16 %» marcado por omisión: el correo y la presentación dicen «IVA incluido» o «más IVA».
- **Lo que se adjunta**: tres automáticos (cotización PDF, presentación PDF y la misma en .pptx) + hasta 7 documentos.
  Tope de 20 MB en total contando los automáticos.
- **El correo**: asunto (sigue a la empresa hasta que lo edites) y mensaje con `{nombre}`, firmado con tu primer nombre.
  El costo, «Nuestra propuesta de valor», el botón «Quiero empezar con ADAMIA» y la lista de adjuntos los pone el servidor.
- **Así le llega**: el HTML que arma el servidor (`POST /propuesta/vista-previa`), igual que en Correos y reuniones.
- **Barra**: Cancelar, «Ver presentación» (abre el PDF), «Enviarme una prueba» (solo a tu correo, «[PRUEBA]», sin
  guardar ni tocar el CRM) y «Enviar propuesta» (con confirmación). Se manda `total_visto`; si el servidor calcula otro
  total responde 409 y la pantalla recarga la lista de precios.

## En celular (< 768 px) — 15/12/2026, maqueta «PropuestaCelular» aprobada

El escritorio (≥ 768 px) no cambia (comparado pixel a pixel a 1440 contra la versión anterior). Bajo 768 px `page.jsx`
pinta `PropuestaCelular.jsx` (hook `useBajoMd` de `src/hooks/use-mobile.js`, la misma frontera que `md:`):

- «‹ Propuesta ADAMIA» y el conmutador **«Datos | Así le llega»** (`Pestanas` del estándar). «Así le llega» es la misma
  vista previa del servidor, a lo ancho; se pide al abrir esa vista.
- **Datos**, en este orden: Sus empleados (`EmpleadosCelular`: Activos y Archivados con el precio c/u, − / + de 48 px
  y el número grande en medio, que también se escribe; IVA y módulos como casillas de 48 px; el cupón como nota; sin
  desglose: el total va en la barra) → Para quién (Empresa primero, ahí se busca en el CRM; luego Nombre y Correo) →
  El correo (Asunto y Mensaje como renglones; «Editar» despliega el campo ahí mismo y cambia a «Listo») → Lo que se
  adjunta (Cotización · PDF «Ver», Presentación · PDF y PowerPoint «Ver», Otros documentos «Agregar» con
  `Adjuntos renglon`) y la nota «Siempre van…».
- **Barra fija abajo** (respeta la zona segura): «Total al mes · IVA incluido / más IVA» y el total en grande (o lo que
  falta / lo que se está preparando), «⋯» y «Enviar propuesta». «⋯» abre una hoja (`Sheet` `menu`, se cierra al tocar
  afuera) con Ver presentación (PDF), Descargar PowerPoint (el mismo .pptx que se adjunta), Enviarme una prueba,
  Cambiar a cotización libre y Cancelar.
- Las acciones son las mismas funciones de `page.jsx` (`verDocumento`, `descargarPptx`, `enviar`). Si falta algo al
  enviar, vuelve a «Datos», despliega Asunto/Mensaje si son ellos y enfoca el primero de arriba abajo.
- Letra de 13 px o más (15–16 lo principal), toques de 44 px o más, sin desborde a 390 ni a 360.

## Cómo se generan la presentación y el .pptx (en el navegador)

1. `Diapositivas.jsx` pinta las 11 láminas (copia de la maqueta, 1280 × 720 px) fuera de la vista.
2. `modelo.mjs` mide el DOM: cajas, sombras, imágenes con su recorte y cada renglón de texto (línea base por métrica).
3. `pdf.mjs` → jsPDF 960 × 540 pt, texto vectorial con Outfit y Plus Jakarta Sans incrustadas (`public/fonts/*.ttf`).
4. `pptx.mjs` → pptxgenjs (16:9), cuadros de **texto editable**, formas y fotos recortadas.
5. `generar.jsx` lo junta; jsPDF y pptxgenjs se cargan con import dinámico (no pesan en la pantalla). Los tres
   archivos se reusan mientras no cambie nada de lo que muestran.

`next.config.mjs` cambia en el navegador `node:fs` / `node:https` de pptxgenjs por un módulo vacío (solo corren en Node).

## Limitaciones conocidas

- El .pptx no incrusta las fuentes: si la computadora no tiene Outfit / Plus Jakarta Sans, PowerPoint usa otra y algún
  título largo o texto con espaciado puede verse más ancho (comprobado con LibreOffice sin esas fuentes).
- En el .pptx, donde un teléfono se encima a una ventana de navegador, la esquina redondeada del teléfono puede mostrar
  un pico del fondo (las imágenes compuestas llevan el color de fondo de la lámina).

## Piezas

| Pieza | Archivo |
|---|---|
| Página | `src/app/panel/cotizaciones/propuesta/page.jsx` (+ `src/app/dashboard/cotizaciones/propuesta/page.jsx`) |
| Celular | `propuesta/PropuestaCelular.jsx`, `EmpleadosCelular` de `propuesta/Empleados.jsx`, `ParaQuien celular` |
| Para quién / Sus empleados | `propuesta/ParaQuien.jsx`, `propuesta/Empleados.jsx` |
| Selector | `src/app/panel/cotizaciones/SelectorTipo.jsx` |
| Cálculo, textos y cuerpos | `src/lib/propuesta/calculo.mjs` (espejo del backend) |
| Presentación | `src/lib/propuesta/{Diapositivas.jsx,modelo.mjs,pdf.mjs,pptx.mjs,imagenes.mjs,generar.jsx}` |
| Reusadas | `dashboard/correos-reuniones/{VistaPrevia,Adjuntos}.jsx` (con `ruta`, `vacio`, `id`, `tope`), `lib/cotizaciones/pdf.mjs` |

## Pruebas

- `scripts/test-propuesta-adamia.mjs` (línea de unidad de CI): cálculo, textos, cuerpos, PDF (960×540, fuentes) y PPTX.
- `scripts/verify-propuesta-adamia.mjs` (paso «Propuesta ADAMIA (Playwright)» de CI), backend simulado a 1440, 390 y
  360: en celular, conmutador, − / + que cambian el total de la barra fija (visible sin scroll y sin tapar lo último),
  la hoja «⋯» con sus 5 opciones (PDF, .pptx de 11 láminas, prueba con los mismos datos que la vista previa, cotización
  libre), envío con confirmación, letra ≥ 13 px, toques ≥ 44 px y sin desborde.
