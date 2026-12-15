# Demo pública de Adamia HR360

Con el backend demo activo en `http://127.0.0.1:4100`, ejecuta en PowerShell, desde este repositorio:

```powershell
$env:ADAMIA_DEMO_SHARED = "true"
npm.cmd run dev -- --hostname 127.0.0.1 --port 3100
```

Abre [http://127.0.0.1:3100/demo](http://127.0.0.1:3100/demo). El puerto 3100 separa el origen de la demo de una aplicación normal que use el 3000. La única variable adicional es `ADAMIA_DEMO_SHARED` y se lee al iniciar o compilar Next. No se combina con `ADAMIA_DEMO_INSTANCE`. El upstream de la demo es fijo y local. El frontend no necesita el secreto JWT, credenciales, acceso a MySQL ni cambios en archivos de entorno.

Para compilar, usa `npm.cmd run build` con la misma variable. Para comprobar por HTTP la compilación, usa `npm.cmd run start -- --hostname 127.0.0.1 --port 3100`. Next avisa que el artefacto de distribución se genera en modo standalone. El comando de desarrollo es el indicado para la prueba local interactiva.

## Rutas habilitadas

| Pantalla | Ruta |
| --- | --- |
| Entrada pública | `/demo` |
| Dashboard | `/panel/dashboard` |
| Empleados, alta y edición | `/panel/empleados` |
| Asistencias, reloj del día y edición manual | `/panel/registro-asistencia` |
| Departamentos | `/panel/catalogos/departamentos` |
| Puestos | `/panel/catalogos/puestos` |
| Estados civiles | `/panel/catalogos/estado-civil` |
| Sucursales | `/panel/catalogos/unidades-de-negocio` |
| Tipos y motivos de permisos | `/panel/catalogos/tipos-registro` |
| Turnos y asignaciones | `/panel/turnos` |
| Vacaciones por ley | `/panel/vacaciones/por-ley` |
| Vacaciones por periodo | `/panel/vacaciones/por-periodo` |
| Contratos | `/panel/contratos` |

La raíz redirige a la entrada pública y `/panel` al dashboard. El middleware comprueba la vigencia de la visita con el backend antes de servir una página protegida. El proxy usa la cookie HttpOnly de demo y el identificador de visita de la pestaña. Las operaciones se limitan por método y ruta. Contratos usa los catálogos locales de moneda y periodicidad que ya tenía el formulario.

## Alcance del inventario

El backend fija el vencimiento al abrir la visita. El frontend envía presencia cada 22 segundos aproximadamente mientras la conexión está sana. Web Locks coordina una pestaña emisora en navegadores compatibles. En otros navegadores hay un temporizador por pestaña. La salida elimina la cookie, desmonta el panel y detiene la presencia. El backend libera el espacio después de 60 segundos sin presencia más su ciclo de limpieza. El limitador por IP del backend puede ver al proxy como un solo cliente. El comportamiento se debe medir al preparar el acceso público.

Las pantallas disponibles prescinden de estas dependencias del backend habitual:

| Función | Operaciones fuera del inventario |
| --- | --- |
| Perfil, módulos e imagen de usuario o empresa | `GET /api/users/verify/token`, `GET /api/users/:id`, `GET /api/users/imagen/:id`, `GET /api/empresas/:id`, `GET /api/checador/modulos/activos` |
| Campos personalizados de empleados | `GET /api/checador/campos-personalizados` |
| Contactos de emergencia | `GET, POST /api/checador/empleados/:id/contactos-emergencia` y `PUT, DELETE /api/checador/empleados/:id/contactos-emergencia/:idContacto` |
| Importaciones y relojes físicos | `POST /api/checador/empleados/importar`, `GET /api/checador/empleados/importar/plantilla`, `POST /api/checador/empleados/sincronizar-empresa/:id`, `GET /api/checador/reloj/eventos-checada` |
| Festivos complementarios y horas | `GET /api/checador/holidays/:empresa`, `GET /api/checador/reportes/horas-ley`, `GET, PUT /api/checador/horas-extra/empleado/:id`, `GET /api/checador/cuenta-horas`, `GET /api/checador/cuenta-horas/por-reponer` |
| Adjuntar PDF remoto a contrato | `PATCH /api/checador/contratos/:id/url` |
| Cerrar y liberar una visita inmediatamente | El backend carece de endpoint de cierre. La salida es local. |

También quedan fuera facturación, Stripe, Adamia AI, analítica externa, almacenamiento externo, fotos, biometría, mapas externos, notificaciones, correo, documentos, firmas, monitor en vivo, solicitudes de permisos, planeación de vacaciones, nómina y módulos ajenos al inventario. El reloj del día conserva la edición de registros asociados a una asistencia existente.

## Pruebas de la integración

`node --test scripts/test-demo-compartida.mjs` verifica el inventario, el transporte y las reglas de sesión. Con el frontend compilado levantado en 3100 y el puerto 4100 libre, `node scripts/smoke-demo-compartida.mjs` ejecuta una prueba HTTP mediante un servidor simulado local temporal. La prueba nunca usa la base de datos ni el backend normal. Verifica la entrada, capacidad, cookie, páginas RH, 401 y 410, paso de métodos y cuerpos por el proxy, y salida. Para verificar persistencia, réplicas de prueba independientes y el temporizador bajo interacción, usa el backend demo real y un navegador.

## Criterio permanente de paridad funcional

La demo debe reproducir la experiencia que tendrá el visitante al contratar Adamia. Conserva la interfaz, los nombres originales de los módulos y la estructura y jerarquía del menú lateral. Reutiliza los accesos, pantallas, componentes, formularios y flujos originales siempre que exista un equivalente. Mantén las adaptaciones de aislamiento principalmente en las capas internas e identifica claramente las operaciones externas simuladas.

En Asistencia, RH y Dueño abren el reloj aislado desde la opción «Reloj Checador» (fuera de la demo esa opción no está en el menú: el reloj es el botón «Reloj checador» de la barra de arriba, que la demo no muestra). La checada por código usa datos ficticios de la misma visita.

## Lightsail

El frontend desplegado usa el modo compartido con el prefijo `/demo/visita`. Nginx reenv?a ese prefijo al servidor standalone, incluidas las llamadas al proxy y los archivos de Next.js. La entrada p?blica est? en `/demo/visita/demo` y la cookie de visita se limita a `/demo/visita`. El servidor standalone comparte la red del host para acceder al backend de demo en `127.0.0.1:4100`, y escucha en el puerto 3100 de la interfaz del puente de Nginx.

El workflow `build-demo-compartida.yml` compila el frontend, ejecuta las pruebas del proxy y empaqueta el servidor standalone. El despliegue usa ese artefacto para que Next.js se compile en GitHub.
