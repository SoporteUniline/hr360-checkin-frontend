# Seguridad de dependencias (frontend)

Revisión del 05/12/2026 con `npm audit --omit=dev` (Node 20 en CI).

## Resultado

| Gravedad | Antes | Después |
|---|---|---|
| Crítica | 7 | 0 |
| Alta | 17 | 1 |
| Moderada | 11 | 7 |
| Baja | 2 | 0 |
| **Total** | **37** | **8** |

Con dependencias de desarrollo (`npm audit` completo): 52 antes (8 críticas, 24 altas) → 8 después (1 alta, 7 moderadas; son las mismas de la tabla).

## Qué se actualizó

- `npm audit fix` (sin `--force`) para dependencias indirectas: cross-spawn, protobufjs, @xmldom/xmldom, nanoid, form-data, brace-expansion, minimatch, follow-redirects, fflate, yaml, tmp, entre otras.
- Parche dentro de la misma versión mayor, fijado en `package.json`:
  `next` ^15.5.29 (último 15.x), `@capacitor/android|ios|core|cli` ^7.6.11, `axios` ^1.22.0, `js-cookie` ^3.0.8, `mysql2` ^3.26.1.
- `overrides`:
  - `next` → `postcss` ^8.5.34 (next 15.5 trae fijo `postcss` 8.4.31, vulnerable).
  - `@tensorflow/tfjs-core` → `node-fetch` ^2.7.0 (face-api.js 0.22 trae `node-fetch` 2.1.2; misma versión mayor). La salida que ofrecía npm era bajar face-api.js a 0.20.0.
- Versiones mayores (única salida):
  - `jspdf` 2.5.2 → 4.2.1. Críticas de inclusión de archivos locales (≤3.0.4) e inyección de HTML (≤4.2.0), y varias altas de inyección de objetos PDF; también arregla `dompurify`. El cambio incompatible de la 4.0 es que en Node ya no lee archivos del disco; el código registra las fuentes con `addFileToVFS` (base64), así que no hubo que ajustarlo. Pasan `test-pdf-marca` y `test-paginacion-pdf`.
  - `zod` 3.25 → 4.6.7. Alta (GHSA-mrhx-c7xc-m3w5) sin arreglo en 3.x. Código ajustado:
    - `invalid_type_error` → `error` (mismo mensaje; no aplica a campo vacío, igual que en zod 3), en `schemaEmpleado.jsx` y `configuracion-checador/page.jsx`.
    - `z.record(z.string())` → `z.record(z.string(), z.string())`.
    - En zod 4 `.default()` dentro de `.optional()` sí se aplica; en zod 3 no. Se quitaron esos `.default()` de `schemaEmpleado.jsx` (`checar_gps`, `enviar_asistencia_automatica`, `autoriza_horas_extra`, `metodo_chequeo`) para que el formulario mande exactamente lo mismo que antes.
    - Los esquemas de activos (`src/lib/activos/server/validation.mjs`) dan el mismo resultado; se probaron con datos reales de cada operación.
  - `sharp` 0.34.5 → 0.35.6. Altas heredadas de libvips, libheif y librsvg, corregidas solo desde 0.35.5.
  - `@capacitor/assets` 3.0.5 → 4.0.0 (solo desarrollo). Quita el `@capacitor/cli` 5 anidado (con `tar` crítico) y su `sharp` viejo. Se probó `npx capacitor-assets generate --android --ios`.
- Prueba ajustada: `scripts/test-fetch-seguro.mjs` reproducía un fallo de axios 1.12 con `DOMException` que axios 1.22 ya corrige. Ahora comprueba que el mensaje llega bien; `fetchSeguro` se queda como protección.

`npx cap sync` pasa sin cambios en `android/` ni `ios/`.

## Lo que quedó sin arreglar

| Paquete | Gravedad | Por qué no se actualizó | ¿Runtime o build? |
|---|---|---|---|
| `tar` 7.5.24 (vía `@capacitor/cli` 7.6.11) | Alta | El arreglo es `tar` 8.0.2+, que exige Node ≥ 22 y es ESM; ningún `@capacitor/cli` (7.x ni 8.x) lo usa todavía y CI usa Node 20. Forzarlo podría romper `cap add`/`cap sync`. | Solo build/desarrollo: la CLI de Capacitor lo usa para desempaquetar plantillas propias; no llega al navegador ni al servidor de Next. |
| `exceljs` 4.4.0 | Moderada | Por `archiver` 5 y `uuid` 8. No hay 4.x parcheada; npm solo ofrece bajar a 3.4.0 (retroceso). | Runtime (navegador): exportar e importar Excel. |
| `archiver`, `archiver-utils`, `zip-stream` (vía `exceljs`) | Moderada | Por `glob` 7. Requiere versión mayor dentro de `exceljs`. Los ZIP se arman en memoria, sin patrones glob de usuarios. | Runtime (indirecto). |
| `glob` 7 / 14 (vía `exceljs` y `@capacitor/cli` → `rimraf`) | Moderada | Los avisos tocan `AbortSignal` e `ignore`; no se usan con datos de usuarios. Sin versión compatible de los padres. | Runtime (indirecto, `exceljs`) y build (`@capacitor/cli`). |
| `rimraf` 2.7.1 (vía `exceljs` → `unzipper` → `fstream`) | Moderada | Por `glob`. Sin versión compatible del padre. | Runtime (indirecto; no se usa para borrar archivos en el navegador). |
| `uuid` 8.3.2 (vía `exceljs`) | Moderada | Solo afecta a v3/v5/v6 con `buf`; `exceljs` usa v4. El arreglo es `uuid` 11, versión mayor dentro de `exceljs`. | Runtime (indirecto). |
