# INC-013 · Descargas cortadas en el byte 130,515: «ChunkLoadError: Loading chunk 10343 failed» (15/12/2026)

> Parte de despliegue y verificación (plan integral, sección 3, I3–I6). La parte de la app (carga diferida de ExcelJS,
> recuperación en `src/app/panel/error.jsx`) va por separado.

- **Síntoma:** en el panel, al abrir Checklists/Tareas, «ChunkLoadError: Loading chunk 10343 failed». El chunk 10343 es
  `/_next/static/chunks/6edf0643-9b9c59dd7193032d.js` (ExcelJS, **933,108 bytes**). El health check de los flujos decía
  que todo estaba bien.
- **Evidencia (15/12):**
  - nginx de producción (`adamia_nginx`, contenedor Docker en el Lightsail que comparten DEV y PROD) respondía
    **HTTP 200 con el Content-Length correcto** y cortaba la descarga en el **byte 130,515** en TODOS los archivos de más
    de ~200 KB, en dev y en prod.
  - El despliegue a prod falló al copiar la imagen (`scp` con salida 1).
  - Revisión externa del plan: mismo recurso en adamia.com.mx y dev.adamia.com.mx, ambos 200 + 933,108 declarados y
    64,979 bytes antes de `HTTP/2 INTERNAL_ERROR` (atravesando un intermediario: el número cambia según el trayecto).
  - Luis liberó espacio; el 16/12 todo llega completo (ver GREEN).
  - 131,072 − 130,515 = **557 bytes**, del tamaño de unas cabeceras HTTP: el corte coincide con **128 KiB exactos de
    búfer en memoria**. Es lo que se espera si nginx guarda la respuesta del upstream en memoria (proxy_buffers) y falla
    al pasar el resto a su archivo temporal (`proxy_temp`). *Inferido, no medido.*
- **Causa más probable (INFERIDA, no comprobada):** disco lleno en el servidor. nginx ya había enviado 200 + Content-Length
  y, al no poder escribir el temporal, cortó la conexión; la misma falta de espacio explica el `scp` fallido. No hay
  medición de `df`, inodos ni logs de esa hora.
- **Por qué no lo vimos:** el health check hacía `curl -o /dev/null -w "%{http_code}"` a una URL: un 200 truncado pasa.
  Además, ningún paso medía el espacio antes de copiar, y dev y prod compartían el grupo de concurrencia
  `adamia-lightsail-deploy` con `cancel-in-progress: true` (un push a dev podía cancelar una publicación de prod a media
  copia o activación).

## Lo que falta comprobar (Luis, SOLO LECTURA, sin secretos)

1. `df -h` y `df -i` de `/`, de `~/adamia` y de la raíz de Docker (`docker info --format '{{.DockerRootDir}}'`).
2. `docker system df -v` (imágenes, contenedores, volúmenes y caché de compilación; tamaños y "reclaimable").
3. `du -sh ~/adamia/releases/* | sort -h` y `ls -la ~/adamia/releases` (enlaces simbólicos, carpetas raras).
4. `docker exec adamia_nginx nginx -T | grep -nE 'proxy_temp|proxy_buffer|proxy_max_temp_file_size|client_body_temp|sendfile|gzip'`
   y `docker exec adamia_nginx df -h /var/cache/nginx /tmp` (dónde escribe nginx sus temporales dentro del contenedor).
5. Logs de nginx del 15/12 con «No space left on device», «temp file», «upstream prematurely closed»:
   `docker logs adamia_nginx --since 2026-12-15T00:00:00 --until 2026-12-16T00:00:00 2>&1 | grep -iE 'no space|temp file|prematurely|writev'`.
6. Contenido de `~/adamia/rollback-prod.sh` y `~/adamia/rollback-dev.sh`: qué usan para revertir (¿la etiqueta
   `adamia-frontend-prod:rollback-<sha>`? ¿la carpeta `releases/frontend-prod-<sha>`? ¿recompila?). La retención real NO
   se puede definir sin esto.
7. `journalctl` o `/var/log/syslog` de esa hora con «No space left».
8. Que `flock` exista en el servidor (`command -v flock`, paquete util-linux): los flujos nuevos lo exigen.

Si el disco tiene margen y los logs no muestran saturación, no borrar para «probar» la hipótesis: buscar la primera capa
donde los bytes dejan de coincidir (imagen → `frontend-prod:3000` directo → nginx local → dominio).

## Corrección (rama `agente/inc-deploy`, frontend y backend)

- **I5 · Concurrencia.** Producción en su propio grupo `adamia-frontend-prod-publicacion` sin cancelación. En
  `ci-dev.yml` la concurrencia pasó a cada job: validación y compilación obsoletas se cancelan
  (`frontend-dev-validacion`, `frontend-dev-compilacion`); la publicación `frontend-dev-publicacion` no se cancela nunca
  (la nueva espera; GitHub solo deja una en cola y descarta la pendiente vieja ANTES de empezar). Los rollbacks usan el
  grupo de su entorno. **Candado del servidor** `~/adamia/.candado-despliegue` con `flock -w 1200` (20 min) en toda
  activación y todo rollback de frontend y backend, dev y prod: nunca dos operaciones de Docker a la vez. La copia (scp)
  va a la carpeta de su propio entorno y SHA, así que no necesita candado; dentro del candado se comprueba el
  **SHA-256 del paquete** copiado contra el del runner y se vuelve a medir el espacio antes de `docker load`. Se compara
  también el ID de la imagen (aviso, no error: depende del almacén de imágenes de Docker).
- **I3 · Espacio previo** (`scripts/servidor/espacio-previo.sh`, solo lectura, prod y dev, frontend y backend): mide
  `df` e inodos de `~/adamia`, la raíz de Docker y `/tmp` (scp deja ahí el tar antes de extraer); frena con mensaje
  claro si libre < paquete × 3 + 2 GB o inodos > 90 %; avisa al 75 % y 85 % de uso; imprime `docker system df`. En el
  backend (compila en el servidor) la referencia es la imagen actual del contenedor.
- **I4 · Retención SIMULADA** (`scripts/servidor/retencion-simulada.sh`): lista prod y dev por separado (carpetas
  `frontend-prod-*` / `frontend-dev-*` e imágenes por etiqueta), protege activa, rollback (`rollback-<sha activo>`), las
  3 sanas más recientes (marca `.verificada` que deja el health check) y toda imagen en uso; rechaza nombres inesperados
  y enlaces simbólicos; **solo imprime**. Una prueba revisa que el script no contenga `rm`, `mv`, `rmi` ni `prune`.
- **I6 · Integridad.** `scripts/manifiesto-estaticos.mjs` (en el Dockerfile: `.next/manifiesto-estaticos.json` dentro de
  la imagen; el runner lo extrae de la MISMA imagen y lo guarda como artifact `estaticos-<entorno>-<sha>`).
  `scripts/verificar-estaticos.mjs <base> <manifiesto>` descarga TODOS los .js/.css y el HTML de `/` y `/login`, con
  identity y gzip, concurrencia 6; exige 200, bytes completos, MIME y SHA-256 del contenido decodificado; reintenta una
  vez (INTERMITENTE vs PERSISTENTE; ambos fallan salvo `--tolerar-intermitentes`). Modo `--sin-manifiesto`: rutas del
  HTML y del runtime webpack (todas las de `__webpack_require__.u` y `miniCssF`), compara Content-Length contra bytes y
  que identity y gzip den el mismo contenido. Conectado tras activar: prod en «Health Check», dev en «Upload & Deploy»
  (dentro del grupo serializado), y en ambos rollbacks (modo sin manifiesto). Si falla, el job falla y el resumen dice
  cómo revertir (flujo «Rollback — Prod» → `~/adamia/rollback-prod.sh <sha>`); **no revierte solo**: si el corte es de
  infraestructura un rollback no lo arregla.
- **Etiqueta `mx.adamia.entorno=<prod|dev>`** en las imágenes nuevas, para poder acotar una futura limpieza a dev.

## RED / GREEN

- **RED (reproducido en local):** `scripts/test-verificar-estaticos.mjs` levanta un servidor que responde 200 +
  Content-Length 933,108 y corta a los 130,515 bytes. El criterio anterior (solo código HTTP) lo da por bueno
  (prueba «RED de referencia»); el verificador lo marca `PERSISTENTE · TRUNCADO: Content-Length 933108 y llegaron 130515
  bytes` y sale con 1.
- **GREEN (16/12/2026):** `node --test scripts/test-verificar-estaticos.mjs scripts/test-servidor-despliegue.mjs` →
  22/22 (corte, hash distinto, 404, MIME, intermitente, runtime webpack, CLI con código de salida, manifiesto con
  enlace simbólico rechazado; espacio insuficiente, inodos, respaldo del backend, retención que protege y no borra).
- **Producción y dev reales, modo sin manifiesto** (no hay compilación local del commit desplegado: los nombres de chunk
  dependen de variables de compilación que no tenemos):
  `node scripts/verificar-estaticos.mjs https://adamia.com.mx --sin-manifiesto` → 92 recursos, 184 descargas (identity
  + gzip), 184 OK, 0 intermitentes, 0 persistentes; el chunk de ExcelJS llegó con sus 933,108 bytes; 7 archivos de más
  de 200 KB completos. `https://dev.adamia.com.mx` → 92 recursos, 184/184 OK. (Corrido desde un entorno con proxy de
  salida, HTTP/1.1.)
- **No comprobado:** los flujos de GitHub no se ejecutaron (prohibido en esta tarea); `script_path`/`envs` de
  `appleboy/ssh-action@v1` se tomaron de su documentación; el modo sin manifiesto no cubre los chunks de rutas que no
  enlazan `/` ni `/login` (el modo con manifiesto sí); el tamaño real de paquete e imagen en el servidor.

## Riesgos que quedan (decisión de Luis)

- **«Liberar espacio en Lightsail» de dev** (`ci-dev.yml` y su copia en el backend) sigue igual: `docker image prune -af
  --filter until=72h` borra TODA imagen sin contenedor creada hace más de 72 h, **incluidas `adamia-frontend-prod:rollback-*`
  y las etiquetas de versiones anteriores de prod** (el filtro `until` mira la fecha de creación de la imagen, no del
  despliegue). Corre sin candado, así que puede cruzarse con una activación de prod. Propuesta (no aplicada):
  (1) envolverlo con el mismo candado; (2) cambiar `prune -af` por `docker image prune -af --filter "until=72h" --filter
  "label=mx.adamia.entorno=dev"` (la etiqueta ya se pone desde esta rama; las imágenes viejas no la tienen, así que al
  principio no borraría nada de prod), o por `docker rmi` de etiquetas `adamia-frontend-dev:<sha>` que la retención
  simulada marque «SE QUITARÍA»; (3) dejar `builder prune` (solo caché, no imágenes; afecta la velocidad de la
  compilación del backend en el servidor). El backend borra releases de **frontend-dev** desde su propio flujo: sobra.
- I3 pide alertas al 75/85 % fuera de los despliegues y por crecimiento: aquí solo hay avisos en cada despliegue; falta
  un monitor periódico (I8).
- La retención real (borrar) no existe: falta conocer `rollback-prod.sh` y aprobar la política.
- `deploy-prod.yml` hace checkout de `ref: main` al compilar mientras etiqueta con `github.sha`; si main avanza entre el
  disparo y la compilación, la imagen trae otro código con la etiqueta vieja (anterior a este incidente).
- Este número (INC-013) pudo usarlo también la parte de la app: si choca, renumerar al unir ramas.
- **Aprendizaje:** un health check que solo mira el código HTTP no prueba que la app cargue; verificar bytes y hash de
  cada estático, medir espacio antes de copiar y nunca cancelar una publicación a la mitad.
