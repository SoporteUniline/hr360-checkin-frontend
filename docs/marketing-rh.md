# Marketing de RH: Recursos RH en el blog y «Gente que Suma» (05/12/2026)

Aprobado por el dueño con la maqueta «Newsletter y recursos RH». Los Recursos viven DENTRO del blog (`/blog/recursos`)
por SEO. Reglas del backend, API, migración y variables: `docs/marketing-rh.md` del backend.

## Dónde
| Pieza | Archivo |
|---|---|
| Catálogo (guías, plantillas Word/Excel, Hazlo con IA), filtros, buscador y lista de exclusión de Excel | `src/lib/recursos/catalogo.mjs` (debe coincidir con `modules/recursos/catalogo.js` del backend) |
| Contenido de las 4 plantillas de Word | `src/lib/recursos/plantillas.mjs` |
| Las 7 plantillas de Excel (exceljs) | `src/lib/recursos/excel.mjs` |
| .docx sin dependencias nuevas (OOXML + jszip), también en el navegador | `src/lib/recursos/docx.mjs` |
| Reglas del formulario de descarga, del generador y de confirmar/encuesta | `src/lib/recursos/reglas.mjs` |
| 4 guías (artículos fijos del blog, categoría «Recursos RH», HowTo) | `src/lib/blog/guiasRecursos.js` (se suman a `ARTICULOS`) |
| `/blog/recursos` (lista + generador de políticas) y `/blog/recursos/[slug]` (plantilla o generador) | `src/app/(landing)/blog/recursos/` |
| Componentes y estilos | `src/components/landing/recursos/` |
| Banda «Recursos RH» en `/blog` (las guías no van en la lista cronológica) | `src/app/(landing)/blog/page.jsx` |
| Confirmar suscripción · Pregunta rápida | `src/app/(public)/gente-que-suma/confirmar` · `/encuesta` |
| Panel: pestañas «Boletín semanal», «Gente que Suma (mensual)» e «Importar contactos» (`?vista=`) | `src/app/dashboard/newsletter/page.jsx`, `GenteQueSuma.jsx`, `Contactos.jsx`, `src/lib/newsletter/marketing.mjs` |
| Archivos descargables y vistas previas | `public/descargas/recursos/*.docx|xlsx`, `public/recursos/vistas/*.png` |

## Recursos RH
- **Guías** (en `/blog/<slug>`): política de empresa, perfil vs. descripción de puesto, ISO 9001 explicado sencillo y
  reglamento interior de trabajo (arts. 422 a 425 LFT). Solo citas de la LFT de la lista revisada (la prueba lo exige) y
  fuentes de Diputados e ISO. Migas Inicio › Blog › Recursos RH, BlogPosting, HowTo (pasos), FAQ, RSS y sitemap.
- **Plantillas de Word:** perfil de puesto, descripción de puesto, política de empresa y estructura del reglamento interior.
- **Plantillas de Excel** (marca ADAMIA, hoja «Instrucciones», amarillo = captura, gris = fórmula, filas EJEMPLO, listas
  desplegables, formato condicional, listas para imprimir, Excel recalcula al abrir): organigrama y plantilla de personal,
  matriz de competencias, DNC y plan anual de capacitación (con los datos de la DC-3, art. 153-V LFT), scorecard de
  entrevista, presupuesto anual de RH, encuesta y análisis de salida, indicadores de RH (con «ADAMIA los calcula solo con
  tu asistencia»). **No** se hacen plantillas de lo que ADAMIA ya hace (asistencia, nómina, vacaciones, aguinaldo,
  finiquito, permisos, clima/NOM-035, inducción): la prueba revisa nombres, palabras clave y hojas.
- Regenerar: `node scripts/generar-recursos.mjs` (archivos) · `--revisar` (recalcula con LibreOffice y falla si una
  fórmula da error) · `--vistas` (además las PNG con Playwright; `PLAYWRIGHT_MODULE_PATH`).
- **Descarga con formulario:** nombre, correo, Aviso de privacidad (obligatorio) y la casilla de noticias APARTE,
  desmarcada y con el mismo texto `NOTICIAS` de prospectos. Manda `POST /checador/prospectos/publico` con
  `origen: { tipo: "recurso", slug }`, deja la constancia del aviso, empieza la descarga y el backend manda el enlace por
  correo. Si el backend falla, la descarga sigue. Nombre y correo se recuerdan en el navegador (localStorage).
- **Hazlo con IA:** política (asistencia, vacaciones, celular, home office, vestimenta) o descripción de puesto; mismo
  formulario + trampa invisible; vista previa de la estructura mientras se llena; el borrador se ve en pantalla, se
  descarga en Word (armado en el navegador) y llega por correo. 503 (sin llave) → «Descargar la plantilla en Word»;
  429 límite; 422 tema ajeno.
- **SEO:** metadatos, canonical, Open Graph (las de Excel con su vista previa), JSON-LD (CollectionPage + ItemList en la
  lista; DigitalDocument o WebApplication + BreadcrumbList en cada recurso) y sitemap. El menú «Blog» no cambia.

## Ebooks para anuncios (`/recursos/<slug>`)
- 11 ebooks (archivos en `public/descargas/ebooks/<slug>/`, de la rama `claude/ebooks-recursos`): ley-2027,
  vacaciones-dignas, aguinaldo-ptu, nom-035, horas-extra-2027, calendario-2027, ley-silla, contratar-sin-errores,
  despidos-y-bajas, expediente-laboral, primer-ano-en-rh. URL para anuncios: `https://adamia.com.mx/recursos/<slug>`
  (con `?utm_source=…&utm_medium=…&utm_campaign=…&utm_content=…`). `/recursos` redirige a `/blog/recursos?tipo=ebook`;
  `/blog/recursos` es el centro y trae el filtro «Ebooks».
- Página (`src/app/(public)/recursos/[slug]`, estática, encabezado y pie del sitio): portada, título, 3 a 5 viñetas,
  páginas y peso REALES (se leen del PDF al compilar: `src/lib/ebooks/pdf.mjs`), y el formulario.
- Formulario (`src/components/landing/recursos/FormularioEbook.jsx`): nombre, correo, WhatsApp y empleados (opcionales),
  `AceptoLegal` + `registrarAceptacion`, y la casilla de noticias aparte y desmarcada (`NOTICIAS`; la descarga no
  depende de ella). Manda `origen: { tipo: "ebook", slug, utm_* }`; las UTM se leen de la URL y se guardan en
  `sessionStorage` (`adamia-utm`). Al enviar aparece «Descargar el ebook (PDF)» (y el Excel si lo trae) aunque el backend
  falle; el backend manda el enlace por correo. Con cookies de publicidad aceptadas y el Pixel cargado:
  `fbq("trackCustom", "descarga_ebook", { slug })`. El sitio no tiene Google Analytics.
- SEO: título y descripción por ebook, canonical, Open Graph (`og:type=book`) y Twitter con `og-1200x630.png`, JSON-LD
  Book (páginas, gratis) + BreadcrumbList, sitemap.
- **Agregar un ebook:** 1) carpeta `public/descargas/ebooks/<slug>/` con `adamia-<slug>.pdf`, `portada.webp`,
  `og-1200x630.png`, `social-1080x1350.png` (y el `.xlsx` si trae); 2) un objeto en `DATOS` de
  `src/lib/ebooks/catalogo.mjs` (slug, título, descripción, 3 a 5 viñetas, páginas, peso_bytes, `excel` opcional; la
  prueba dice los valores reales si no coinciden); 3) el slug y título en `modules/recursos/ebooks.js` del backend.
  Página, tarjeta, sitemap y validación salen solos. `scripts/test-ebooks.mjs` falla si hay una carpeta sin entrada.

## Gente que Suma (panel)
- Pestaña «Gente que Suma»: avisos de configuración, edición del mes con estado («Espera tu aprobación» — nunca sale
  sola), tendencia con su fuente (el dato no se edita, solo se quita), «Lo que viene en la ley» (quitar puntos), recurso
  del mes, «Nuevo en ADAMIA» (de la lista o a mano, ruta interna), pregunta rápida (2 a 4 opciones) y sus respuestas,
  «Aprobar y enviar» y «Cancelar» con confirmación en línea, descartadas y vista previa en `iframe sandbox=""`.
- Pestaña «Importar contactos»: archivo CSV/XLSX + origen → «Revisar archivo» (qué pasará con cada fila) → «Importar y
  dejar N por confirmar» → «Enviar N confirmaciones (lotes de 100)», conteos y auditoría de importaciones.
- Públicas: `/gente-que-suma/confirmar?token=` (confirma con un botón, no al abrir) y `/gente-que-suma/encuesta?t=&o=`
  (guarda la respuesta al abrir y muestra los resultados). No se indexan.

## Pruebas
- `scripts/test-recursos.mjs`, `scripts/test-ebooks.mjs` y `scripts/test-gente-que-suma.mjs` (línea de pruebas unitarias de `ci-dev.yml`).
- `scripts/verify-recursos.mjs` (Playwright, 1440 y 390; paso «Recursos RH y Gente que Suma»).

## ❓ Pendientes
- El aviso de privacidad no menciona la importación de contactos ni «Gente que Suma» por nombre (decisión del dueño con
  su abogado).
- Las URLs de las fuentes de las guías (Diputados e ISO) no se pudieron abrir desde este entorno: revisarlas una vez.
