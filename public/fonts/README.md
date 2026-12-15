# Fuentes para PDF (public/fonts)

jsPDF necesita TTF estáticos (no lee los woff2 variables de `src/fonts`). Se descargan solo al generar un PDF.

| Archivo | Uso | Origen | Licencia |
| --- | --- | --- | --- |
| `Poppins-Regular.ttf`, `Poppins-SemiBold.ttf` | PDF corporativos (reporte de horas, cotización…) — `src/lib/pdfAdamiaTheme` | Google Fonts | SIL OFL 1.1 (`OFL.txt`) |
| `Outfit-Bold.ttf` | Títulos de la «Presentación ADAMIA» (PDF) — `src/lib/propuesta/pdf.mjs` | Instancia peso 700 de `src/fonts/outfit-latin-var.woff2` (Google Fonts) | SIL OFL 1.1 |
| `PlusJakartaSans-Regular.ttf`, `-SemiBold.ttf`, `-Bold.ttf` | Texto de la «Presentación ADAMIA» (PDF) | Instancias 400 / 600 / 700 de `src/fonts/plus-jakarta-sans-latin-var.woff2` (Google Fonts, `@fontsource-variable/plus-jakarta-sans` 5.3.0) | SIL OFL 1.1 |

Las instancias de Outfit y Plus Jakarta Sans (15/12/2026) se hicieron con fontTools 4.69 (`varLib.instancer`, peso fijo;
nombres de familia simples «Outfit» y «Plus Jakarta Sans»). Solo el subconjunto latino (español con acentos, «», —, ·,
×, −, %). La OFL permite incrustarlas en documentos. `OFL.txt` trae el texto de la licencia (Poppins); Outfit y Plus
Jakarta Sans usan la misma licencia (SIL Open Font License 1.1, Copyright de sus autores: The Outfit Project Authors,
The Plus Jakarta Sans Project Authors).
