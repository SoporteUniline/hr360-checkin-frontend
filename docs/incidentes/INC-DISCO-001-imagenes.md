# INC-DISCO-001 · Disco del servidor lleno por imágenes de Docker que nadie quitaba (18/12/2026)

- **Síntoma:** el 18/12 el despliegue del backend a prod y el del frontend a dev se frenaron en «Espacio previo»
  (INC-013): libre 2,287 MB < requerido 2,448 MB (backend) y 2,241 MB < 2,969 MB (frontend). Disco `/` al 97 %.
- **Evidencia (registros de los flujos, `docker system df`):** 57 imágenes, 40.7 GB, solo 10 en uso. En
  `adamia-frontend-prod` había 15 versiones con imagen (~920 MB cada una) y 14 carpetas (~306 MB cada una). Cada
  publicación del frontend dejaba ~1.2 GB. Tras la limpieza manual de Luis: 20.6 GB libres (66 %).
- **Causa (comprobada en el código):**
  - `scripts/retencion-frontend.sh` (retención real, tras el health check) borraba **solo carpetas** (conservaba 5) y
    **nunca imágenes**.
  - El paso «Liberar espacio» del CI de dev del backend usaba `docker image prune -af --filter until=72h`: no alcanzaba
    (las imágenes eran de < 72 h por los despliegues frecuentes) y, además, podía quitar la imagen de **rollback** del
    frontend (ningún contenedor la usa) y carpetas del frontend sin proteger la activa.
  - Dos reglas distintas: la retención real conservaba 5 y la simulada (`scripts/servidor/retencion-simulada.sh`) 3.
- **Corrección (rama, sin publicar):**
  - `retencion-frontend.sh` conserva la activa, el checkout, el rollback (dev: `.last-dev-commit`; prod: revisión de
    `rollback-<activa>`) y **3** versiones sanas más (decisión del dueño, 18/12). Ahora también quita las etiquetas de
    imagen de las demás. Nunca: imagen que use un contenedor, `latest`, `rollback-<activa>`, versión conservada o versión
    cuya carpeta siga sin marca de éxito (en curso). `docker rmi` sin `-f`, con el candado `.candado-despliegue`, y al final
    solo `docker image prune -f` (capas sin etiqueta). Sigue apagable con `~/adamia/.frontend-retention-enabled`.
  - Backend: dev ya no borra carpetas ni imágenes con etiqueta del frontend (solo capas sin etiqueta y caché de
    compilación > 72 h); prod hace lo mismo tras desplegar, con el candado.
- **Regresión:** `scripts/test-retencion-imagenes.sh` (docker falso con estado). RED con el script anterior: «la simulación
  no propone la imagen vieja». GREEN: conserva activa, latest, rollback, 3 recientes, en uso, en curso y otra app; quita
  las viejas y sus capas. `scripts/test-mantenimiento-frontend.sh` ajustada a 3 (activa y rollback no cuentan). Ambas al
  CI de dev (antes no corrían en CI).
- **Pendiente:** Luis revisa antes de publicar; después, comprobar en la primera publicación que «Etiquetas de imagen
  quitadas» > 0 y que el espacio libre no baja entre publicaciones.
