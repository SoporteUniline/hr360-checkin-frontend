# INC · «ChunkLoadError: Loading chunk 10343 failed» en Checklists (16/12/2026)

- **Síntoma:** al abrir Checklists, la pantalla se caía con `ChunkLoadError: Loading chunk 10343 failed`
  (`/_next/static/chunks/6edf0643-9b9c59dd7193032d.js`, 933 KB). Ese archivo es **ExcelJS**: se descargaba al ABRIR el
  módulo aunque solo se usa al pulsar «Exportar a Excel».
- **Severidad:** alta. Un archivo cortado (red móvil, proxy) o borrado por un despliegue con la página abierta tiraba
  el módulo completo; `app/panel/error.jsx` recargaba sola la página y se perdía lo que la persona llevaba escrito.
- **Alcance de este documento:** la corrección **en la app** (`src/` y pruebas). Lo del despliegue (conservar los
  chunks de la versión anterior, caché del servidor) va aparte y aquí no se toca (`.github/workflows/deploy-prod.yml`
  sin cambios).

## Causa (con evidencia)

1. **Bibliotecas pesadas en la carga inicial.** `src/utils/exportExcelJS.js` importaba `exceljs` arriba del archivo y
   `Cumplimiento.jsx`, `Prenomina.jsx` y `EntradasSalidasTable.jsx` importaban ese archivo arriba; `jspdf` igual en
   aguinaldos, contratos, finiquitos, mapa de rutas, permisos y actas. Build de referencia
   (`NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build`, `.next/app-build-manifest.json`):
   **13 rutas** descargaban ExcelJS o jsPDF al abrir (actas-administrativas, aguinaldos, checklists, checklists/cumplimiento,
   checklists/revisar, contratos, finiquitos, mapa-de-rutas, nomina/[id], registro-de-entradas-y-salidas, tareas,
   tareas/proyectos, permisos/[id]).
2. **Sin reintento ni clasificación.** Una descarga cortada fallaba a la primera; nada distinguía «sin red», «archivo
   cortado» y «versión distinta (404)».
3. **`app/panel/error.jsx` recargaba sin saber si había algo escrito**, y `empleado/` y `dashboard/` no tenían
   pantalla de error propia.
4. **Hallazgo al reproducir:** el cliente de React Server Components (`react-server-dom-webpack`) guarda en su caché la
   promesa RECHAZADA del chunk de una pantalla; un `reset()` o `router.refresh()` en el mismo documento vuelve a fallar
   aunque la red ya esté bien (comprobado en navegador). Por eso el reintento se instala en la capa de webpack
   (`__webpack_require__.e`), ANTES de que React dé el archivo por perdido.

## Corrección en la app

| Pieza | Qué hace |
|---|---|
| `src/lib/cargaSegura.mjs` | Utilidad única para cargar código: 3 reintentos (0.5 s, 1.5 s, 4 s) **solo** para errores de carga de código; clasifica `sin_red` / `archivo_cortado` / `version_distinta` (sonda HEAD sin caché: 404/410 = versión distinta); mensajes («No se pudo preparar el Excel. Revisa tu conexión y vuelve a intentarlo.»); registro para soporte con versión, ruta limpia (números → `:id`, tokens/correos fuera, sin query), tipo y resultado. Sin nombres, tokens ni respuestas; solo en memoria (`window.__adamiaRegistroCarga`, últimos 20) y consola. |
| Importaciones al momento de la acción | `exceljs`, `jspdf`, `jspdf-autotable`, `html2canvas`, `pptxgenjs` y sus envoltorios se cargan con `await cargarCodigo(() => import(...))` al pulsar Exportar / PDF / Imprimir. El error se queda en la acción (aviso en su lugar), el botón vuelve a servir y un PDF fallido no impide guardar. |
| `src/components/carga/useAccionDescarga.js` | Estado «Preparando…», evita doble clic, error por acción. |
| `src/components/carga/AvisoCargaFallida.jsx` | Instala el reintento en webpack (cualquier pantalla) y es la red de seguridad: una acción sin manejo propio que falla por carga de código muestra el mensaje en vez de quedarse callada. |
| `src/lib/capturas/registroCapturas.mjs` + `src/components/cambios/RegistroCapturas.jsx` | Registro **en memoria** (nunca localStorage/sessionStorage) de lo escrito en el panel, por usuario y empresa. Excluye contraseñas, archivos, tarjetas, códigos de un uso, buscadores y `data-sin-borrador`. Un guardado confirmado (`lib/axios.js` → `adamia-escritura-ok`) lo da por guardado. Si la pantalla se cae, se rescata y se vuelve a poner en los campos vacíos al regresar, solo con el mismo usuario y la misma empresa, con el aviso «Recuperamos lo que habías escrito antes del error. Revísalo antes de guardar.» dentro del formulario. |
| `src/components/carga/PantallaConError.jsx` (panel, Mi espacio y Super Admin) | Error de carga: «Hay una versión nueva de ADAMIA o no se pudo cargar una parte. Lo que capturaste sigue aquí.» con «Reintentar» y «Actualizar» (confirma si hay o podría haber cambios). Recarga sola **solo** si se sabe que no hay nada escrito, con candado de 30 s contra ciclos (en sessionStorage solo la hora). Sin red no recarga ni navega. |

**«Reintentar»:** sin cambios → recarga; con lo escrito en otra pantalla → regresa a ella (allí se recupera); en la
misma → `reset()` + recuperación. Es más que un `reset()` porque, por el hallazgo 4, un `reset()` solo no basta.

## Pruebas (RED → GREEN)

- **RED:** el build de referencia muestra 13 rutas con ExcelJS/jsPDF en su carga inicial (ver arriba); el `error.jsx`
  anterior recargaba con cualquier error de carga, sin revisar lo escrito.
- **Unitarias** `scripts/test-carga-segura.mjs` (12, en la línea «Asistencias — cálculo de horas y exportación» de
  `ci-dev.yml`): clasificación, sonda HEAD, tiempos de reintento, mensajes, ruta limpia y registro, qué campos se anotan,
  estado de cambios, rescate/recuperación por usuario y empresa, olvido de ruta, decisión de recarga y candado, envoltura
  de webpack.
- **Navegador** `scripts/verify-carga-resistente.mjs` (paso Playwright en `ci-dev.yml`, 1440 y 390): (a) ExcelJS cortado:
  Checklists y Entradas y salidas abren, consultan y editan; Exportar avisa en su lugar tras 4 intentos y luego
  descarga; (b) checklist a medio llenar + código de «Revisar» cortado: sin recarga, «Actualizar» confirma, sin red no
  recarga, «Reintentar» devuelve lo escrito y se guarda con UN POST de la misma empresa; (c) sin nada escrito + 404:
  una recarga y el candado detiene la segunda. Además verifica que ninguna ruta de Checklists/Entradas y salidas
  descargue ExcelJS al abrir.
- **Después:** 0 rutas con ExcelJS/jsPDF al abrir. Checklists 2242 → 1351 KB (685 → 443 KB gzip).

## Límites conocidos

- Lo rescatado vive en memoria: una recarga completa o cerrar la pestaña lo borra (por diseño: sin datos personales en
  el navegador). Por eso, con algo escrito, la app no recarga sola.
- Solo se marcan como guardadas las escrituras que pasan por `lib/axios.js`; una pantalla que guarde con `fetch` deja
  lo escrito como «posible cambio» y pide confirmación al actualizar (lado seguro).
- La recuperación pone valores en campos nativos (`input`, `textarea`, `select`); selectores hechos a mano sin campo
  nativo no se recuperan.
- La versión en el registro de soporte sale de `NEXT_PUBLIC_ADAMIA_VERSION`; hasta que el despliegue la pase al build,
  aparece como «desconocida».
- En carga completa (no navegación), si el HTML pide un archivo que no llega, Next se queda en «Cargando…»: no lo
  atrapa ninguna pantalla de error. Lo corrige el lado del despliegue (no borrar chunks de la versión anterior).
