# Retencion y logs del frontend

Los workflows registran exito despues del health check y conservan cinco releases exitosas por entorno, mas la revision activa, el checkout y el rollback de dev. La limpieza de intentos identificados como pendientes espera 48 horas. Las releases antiguas sin marca se conservan. No se borran imagenes, volumenes ni respaldos. Rollback de produccion acepta cualquier commit y reconstruye desde Git: no depende de los archivos de release. Los rollbacks actuales siguen reconstruyendo, por lo que necesitan GOOGLE_MAPS_KEY en Compose; este cambio no corrige esa configuracion.

Todos los despliegues, rollbacks manuales y tareas de limpieza deben usar ~/adamia/.frontend-maintenance.lock. Los workflows de esta rama lo adquieren, y el instalador prepara un diff para insertar el bloqueo en los scripts existentes sin cambiar su cuerpo. La limpieza posterior al health check se ejecuta en el propio workflow solo cuando existe ~/adamia/.frontend-retention-enabled; el temporizador proporciona mantenimiento diario. Sin ese archivo se registran los exitos, pero no se elimina ninguna release. No activar el temporizador ni lanzar manualmente los scripts de limpieza hasta que los rollbacks del servidor esten protegidos y ambos workflows de despliegue publicados en las ramas correspondientes. El workflow de produccion en main actual aun no utiliza este bloqueo. Las tareas ajenas que no lo respeten requieren coordinacion.

## Orden de instalacion

1. En una ventana sin despliegues ni rollbacks, hacer disponibles los archivos de scripts desde un commit revisado. Ejecutar `python3 scripts/preparar-rollbacks-protegidos.py --preparar`, revisar el diff mostrado y ejecutar `python3 scripts/preparar-rollbacks-protegidos.py --aplicar DIRECTORIO`. Se guardan respaldos en ~/adamia/rollback-original-* y se aborta si los originales cambiaron. El directorio indicado es el que imprime --preparar.
2. Publicar el workflow de dev y despues incorporar el workflow de prod en main mediante el proceso habitual. La publicacion de dev puede iniciar un despliegue y su limpieza. No publicar ni desplegar hasta que los scripts manuales esten protegidos y la ventana este coordinada.
3. Instalar `retencion-frontend.sh`, `mantenimiento-frontend.sh`, `mantenimiento-dev-diario.sh` y `comprobar-mantenimiento-dev.sh` en ~/adamia/mantenimiento-dev/. Instalar ambos archivos de deploy/systemd en /etc/systemd/system/, ejecutar `systemctl daemon-reload` y solo despues de confirmar los bloqueos en ambos workflows crear `~/adamia/.frontend-retention-enabled` y habilitar `adamia-mantenimiento-dev.timer`. Crear el archivo activa tambien la retencion en el siguiente despliegue de cualquiera de los entornos. El timer es persistente y puede ejecutar limpieza inmediatamente al habilitarse. Ejecutar primero las simulaciones `bash ~/adamia/mantenimiento-dev/mantenimiento-frontend.sh dev --simular` y `bash ~/adamia/mantenimiento-dev/mantenimiento-frontend.sh prod --simular`.

## Logs

`deploy/docker-compose.logging.yml` limita los servicios de Compose a json-file, 20m y tres archivos. Integrar la configuracion con el Compose real y verificar que no existan otros overrides antes de usarla. Aplicar gradualmente solo al recrear cada servicio con la imagen existente (`--no-build --no-deps --pull never`), previa validacion de su configuracion y en una ventana adecuada; un contenedor recreado sufre interrupcion. No recrear MySQL automaticamente. Los contenedores externos a ese Compose requieren configuracion equivalente en su propio mecanismo de despliegue.

`deploy/docker/daemon-logging.json` es un ejemplo para el daemon, no un archivo para sobrescribir configuraciones existentes. Los valores predeterminados solo afectan contenedores nuevos y aplicar cambios del daemon puede requerir reiniciar Docker: programarlo separadamente, nunca como parte de la limpieza. No asegura limites para contenedores ya existentes.

`deploy/journald/adamia-limits.conf` limita el journal persistente a 500M y el journal de runtime a 100M. Instalarlo como drop-in de journald y reiniciar solo systemd-journald cuando sea apropiado. Los limites no garantizan reduccion inmediata de archivos existentes; no ejecutar vacuum automaticamente.

## Retencion de imagenes frontend

La retencion conserva las seis imagenes distintas mas recientes por fecha de creacion y tambien las usadas por cualquier contenedor, latest, el rollback de la revision activa y los asociados a las releases presentes o a los commits de checkout y rollback de dev. Si una imagen tiene etiquetas de otro repositorio, se conserva. Las etiquetas SHA y rollback-SHA obsoletas de imagenes elegibles se eliminan individualmente sin `--force`; Docker decide si puede liberar sus capas. Se registran en la salida del workflow o en el journal de systemd. El interruptor independiente `.frontend-image-retention-enabled` controla la limpieza de imagenes; el interruptor existente de releases no la activa. Se usa el mismo flock en cada ejecucion, sin adquirirlo de forma recursiva.

Instalacion para revision posterior, sin ejecutar todavia: distribuir desde la revision revisada `scripts/retencion-imagenes-frontend.py` y la nueva version de `scripts/mantenimiento-dev-diario.sh` a `~/adamia/mantenimiento-dev/`, junto con los scripts existentes. Se requiere Python 3, Docker y acceso a los checkouts. Las versiones modificadas de los workflows deben estar disponibles en GitHub para ejecutar la limpieza despues de un despliegue exitoso. No se requiere reiniciar servicios ni cambiar el timer existente. Antes de activar la version instalada, ejecutar y revisar:

```sh
python3 ~/adamia/mantenimiento-dev/retencion-imagenes-frontend.py dev --simular
python3 ~/adamia/mantenimiento-dev/retencion-imagenes-frontend.py prod --simular
journalctl -u adamia-mantenimiento-dev.service --since '1 day ago'
docker system df -v
```

El timer existente puede ejecutar la nueva version en cuanto se copien los archivos, pero sin `.frontend-image-retention-enabled` no eliminara imagenes. El registro de simulacion enumera las releases sin `.deploy-success`: no se borran por carecer de health check, y sus imagenes permanecen protegidas. Revisar manualmente su fecha, contenido, imagen y posible necesidad de rollback antes de decidir acciones separadas. La etiqueta `.verificada` historica no se convierte automaticamente en `.deploy-success`.

La cache de compilacion no se borra automaticamente: `docker system df -v` permite medirla y determinar su constructor y uso. `docker builder prune` puede afectar compilaciones de otros servicios, por lo que necesita una politica y alcance comprobados por separado; no se ejecuta en este cambio. Tampoco se borran imagenes sin etiqueta cuya procedencia no puede identificarse. Los nombres de etiquetas desconocidos se conservan; las etiquetas rollback-SHA no asociadas a revisiones protegidas se eliminan si la imagen completa es elegible.
