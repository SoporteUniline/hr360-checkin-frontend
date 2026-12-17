# Estrategia de pruebas (17/12/2026)

Proyecto 4 del plan maestro. Opción 1 aprobada por el dueño: DEV publica rápido y producción exige las pruebas completas
en verde. Regla: **sin eliminar pruebas, sin bajar cobertura, sin flexibilizar validaciones.**

## Por etapas

| Etapa | Qué corre | Cómo |
|---|---|---|
| Durante el desarrollo | Solo lo afectado | `node scripts/pruebas-afectadas.mjs` (frontend) lista y con `--correr` corre las pruebas y verificaciones que alcanzan los archivos cambiados (grafo real de imports → pantallas → rutas que abre cada verificación). Un cambio global (dependencias, configuración, layout raíz, estilos globales, el CI) pide todo. |
| Al cerrar un cambio | El módulo y sus dependientes | Lo mismo, revisando la lista; si toca algo compartido (p. ej. `Ficha.jsx`) la lista crece sola. Backend: las pruebas del módulo y las de BD que use. |
| Envío a dev | Todo, en paralelo, sin frenar DEV | Frontend: `Validate · lógica` + `Validate · navegador 1/6…6/6`. Backend: `Validate · rápidas` + `Validate · base de datos`. La publicación a DEV no los espera. |
| Producción | Exige todo en verde | `deploy-prod.yml` de cada repo arranca con «Pruebas completas en DEV» (`scripts/ci/exigir-validacion-dev.sh`): busca la ejecución de DEV con **el mismo árbol de archivos** y exige todos sus jobs `Validate · …` en verde. Si siguen corriendo, espera hasta 40 min. Si fallaron o no existen, la publicación se detiene sin tocar producción. |

Rollback no tiene puerta (es la salida de emergencia).

## Diagnóstico que lo originó (17/12/2026)

Desde el 08/12/2026 («ci: agilizar despliegue de desarrollo», ambos repos) un envío a dev solo corría lint y 2 pruebas
de despliegue; las suites completas quedaron en un job manual que no se lanzó en las 100 ejecuciones siguientes, y la
publicación a producción solo corría lint. Clasificación: brecha QA / desviación de proceso (no defecto del producto).

## Tiempos

- Rebalancear: cambiar el `if: matrix.grupo == N` de los pasos en `ci-dev.yml` con los tiempos por paso de GitHub.

## Costo

- Frontend: repositorio público → minutos de GitHub Actions sin costo.
- Backend: repositorio privado → cuentan contra el plan de la organización (no comprobado: la sesión no puede leer la
  facturación). Son 2 jobs por envío.

## Inestables corregidas

- `tests/passkeysSesiones.test.cjs` (backend) se colgaba con una base de datos encendida: la baja de empleado lanza en
  segundo plano la encuesta de salida de Clima, que se cargaba sin sustituto y abría una conexión real que dejaba vivo
  el proceso. Ahora se sustituye y la prueba espera lo de segundo plano (además comprueba que la baja pide la encuesta).
- Antes (diciembre): recursos, domiciliación y cobranza.

## Medición en CI

Primera ejecución completa (16/12/2026, frontend run 49923450261, backend run 49923350102):

| Grupo | Tiempo |
|---|---|
| Frontend · las 45 verificaciones en navegador sumadas | 29.4 min (la página de inicio sola: 4.6 min) |
| Frontend · instalación + compilación por grupo | 3–4 min |
| Frontend · 4 grupos (primer reparto, con tiempos locales) | 9.0 / 9.7 / 12.7 / 13.3 min |
| Frontend · `Validate · lógica` | < 1 min |
| Backend · rápidas / base de datos | 1.2 / 3.7 min (en paralelo) |

Con los tiempos reales se pasó a **6 grupos**. Segunda ejecución (frontend run 49926315056, backend run 49926268043),
todo en verde: grupos de 8.1 a 10.0 min → **validación completa del frontend en ~10 min** (antes, en serie: ~33 min solo
de navegador, y en la práctica no corría). Backend completo en ~3.7 min.

Puerta comprobada en sus tres caminos (17/12/2026): versión en verde → «Se puede publicar»; versión con un job en rojo
(run 49923450261) → «NO pasó»; versión sin pruebas (main actual) → «No encontré pruebas». **Consecuencia:** la próxima
publicación a producción debe salir de dev (main = dev) con sus pruebas en verde.

Lo que encontró la primera ejecución (ocultos desde el 08/12 porque no corrían):
- Backend: **INC-COBRO-001** (colación en cobro domiciliado, 5 pruebas; defecto real) y `relojDiaBd` desactualizada
  frente al motivo «Comida que no checó» del 15/12 (prueba vieja, no defecto).
- Frontend: 3 pantallas hijas de Cotizaciones (herramienta del Super Admin) sin su exclusión en la cobertura de ayuda.
Se corrigieron sin quitar ni flexibilizar pruebas.
