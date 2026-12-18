# INC-MI-EQUIPO-001 · «Solicitudes de mi equipo» vacía para el jefe inmediato

- **Fecha:** 18/12/2026 · **Severidad:** alta (el jefe no puede autorizar desde la app) · **Estado:** corregido en rama, pendiente DEV.
- **Reporte:** el equipo del cliente: «marcó errores: los permisos de mi equipo».
- **Causa comprobada:** el BFF de Next (`src/lib/solicitudes-equipo/server.js`, `scope`) y `canReview` (`model.mjs`) armaban el equipo solo con `id_autoriza_vacaciones` / `id_autoriza_permisos`. El backend (`solicitudPermisoController.js`: `listarPorAutorizar` y `PATCH /:id/estado`) también acepta al **jefe inmediato** y le manda el correo. Un jefe sin «autoriza» capturado recibía el aviso pero veía la pantalla vacía. La regla de la pantalla estaba documentada así desde su creación, distinta al backend.
- **RED:** `test-solicitudes-equipo.mjs` («el jefe inmediato ve a su gente…») y `verify-solicitudes-equipo.cjs` (equipo `[2,3]` en lugar de `[2,3,6]`) fallaron con el código anterior.
- **Arreglo:** `esDeMiEquipo` y `canReview` con la misma regla que el backend.
- **GREEN:** unitarias 8/0 (solicitudes + monitor), verify en navegador ✓. La unitaria se agregó a la lista de CI (no estaba).
- **Aprendizaje:** una pantalla que decide permisos debe usar la regla del backend y tener una prueba con cada camino de autorización (jefe inmediato, responsable de vacaciones, de permisos).
- **Pendiente aparte → resuelto en INC-PRIV-EQUIPO-001 (backend, 18/12/2026):** privacidad: `permitirConsultaEquipo` (backend) deja a cualquier empleado de la empresa leer solicitudes de un compañero; y el menú «Solicitudes de mi equipo» se muestra a todos.
