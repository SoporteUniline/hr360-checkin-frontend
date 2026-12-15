# Videos de módulos en el sitio (29/11/2026)

Doce módulos estrella tienen página propia en `/funcionalidades/{slug}` con dos videos de 15 s cada uno:
computadora (1280×720) y celular (540×960). Los videos no tienen audio: se reproducen silenciados y en bucle.

- **Datos y textos:** `src/lib/sitio/videosModulos.js`. Es la lista de módulos, con su slug, nombre del video, textos y preguntas frecuentes.
- **Página:** `src/app/(public)/funcionalidades/{slug}/page.jsx`. Usa `PaginaDetalle` con la sección «Míralo en acción» (`VideosModulo.jsx`).
  - `reloj-checador` conserva su contenido de `detalles.js` y solo suma los videos.
- **Reproducción:** `VideoModulo.jsx` descarga el video solo cuando entra en pantalla y lo pausa al salir.
  - Con «reducir movimiento» no arranca solo: muestra el póster y los controles.
- **Archivos:** `public/landing/videos/{video}-escritorio.mp4|webp` y `{video}-movil.mp4|webp`.
  - El `.webp` es el póster.
  - Algunos módulos usan otro video para el celular, indicado en el campo `movil` del módulo; por ejemplo, horas extra usa `semana`.
- **Lista de Funciones:** la sección «Míralo en video» de `/funcionalidades` enlaza a cada página.
- **Mapa del sitio:** las 12 rutas están en `src/app/sitemap.js`.

## Cómo se hicieron

Cada video es una escena HTML que recrea las pantallas reales del sistema con datos de ejemplo. Los nombres, montos y fechas son inventados.

1. Las escenas se graban cuadro por cuadro con Playwright y se codifican con ffmpeg.
2. Las fuentes de las escenas están en `marketing/videos-modulos/` de la rama `claude/amazing-gauss-jxy087`.
3. Para regenerar:
   - Construye la escena:
     ```
     LANDING=1 python3 build.py s_nomina d_nomina
     ```
   - Graba cada escena:
     ```
     ./make.sh nomina
     ./make.sh nomina-desk
     ```
   - Saca la versión ligera y el póster:
     ```
     ./web.sh destino
     ```

Para la versión web se usa H.264 con CRF 30 y sin audio. El póster es el cuadro del segundo 9.

## Reglas

- **Agregar un módulo:** agrega su entrada en `videosModulos.js`, crea su carpeta de página y agrégala a `sitemap.js`.
- **Cuando cambie una pantalla del sistema:** actualiza la escena y vuelve a grabar. El video debe mostrar lo que el sistema hace hoy.
- **Lo que no está en producción:** no se anuncia. Ejemplo: el timbrado CFDI; la nómina dice «Pre-nómina, no timbrada».
- **Pesos:** cada video debe pesar menos de 1.5 MB. El total de `public/landing/videos` debe quedarse por debajo de 25 MB.
