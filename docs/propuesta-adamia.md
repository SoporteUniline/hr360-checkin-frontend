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
| Para quién / Sus empleados | `propuesta/ParaQuien.jsx`, `propuesta/Empleados.jsx` |
| Selector | `src/app/panel/cotizaciones/SelectorTipo.jsx` |
| Cálculo, textos y cuerpos | `src/lib/propuesta/calculo.mjs` (espejo del backend) |
| Presentación | `src/lib/propuesta/{Diapositivas.jsx,modelo.mjs,pdf.mjs,pptx.mjs,imagenes.mjs,generar.jsx}` |
| Reusadas | `dashboard/correos-reuniones/{VistaPrevia,Adjuntos}.jsx` (con `ruta`, `vacio`, `id`, `tope`), `lib/cotizaciones/pdf.mjs` |

## Pruebas

- `scripts/test-propuesta-adamia.mjs` (línea de unidad de CI): cálculo, textos, cuerpos, PDF (960×540, fuentes) y PPTX.
- `scripts/verify-propuesta-adamia.mjs` (paso «Propuesta ADAMIA (Playwright)» de CI), backend simulado a 1440 y 390.
