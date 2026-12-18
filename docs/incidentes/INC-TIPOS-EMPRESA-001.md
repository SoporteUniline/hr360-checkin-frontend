# INC-TIPOS-EMPRESA-001 · Un tipo nuevo («Permiso personal») no aparece en «Qué pasó» de Asistencias

- **Fecha:** 18/12/2026 · **Severidad:** alta (RH no puede registrar el día con el tipo que dio de alta) · **Estado:** corregido en rama, pendiente DEV.
- **Reporte del dueño:** «agregué un permiso personal y no aparece para elegirlo» (selector de Asistencias).
- **Causa comprobada en código:** `useTiposPermisoData` pedía siempre los tipos de la **primera empresa del usuario**
  (`dataUser.id_empresa`), aunque Asistencias muestra por defecto **todas** las empresas. Un tipo propio de otra empresa no
  llegaba al selector, y uno de la primera se ofrecía también a empleados de otras empresas (el servidor lo rechaza:
  `relojDatos.tiposDeEmpresa` solo acepta generales + los de la empresa del empleado).
  No se pudo comprobar en la base del cliente en qué empresa quedó su «Permiso personal».
- **Decisión del dueño (18/12/2026):** «El catálogo tiene que ser para todas las empresas de mi correo» → una **copia del tipo
  por empresa** (opción segura: el reloj, la nómina y los reportes siguen leyendo los tipos de la empresa del empleado).
- **RED:** `test-tipos-empresa.mjs` (módulo inexistente) y `verify-tipos-empresas.mjs` con el código anterior; backend
  `tests/tiposVariasEmpresasBd.test.cjs` 3/4 en rojo («todas» → 403, copiar no existía).
- **Arreglo:**
  - Frontend: Asistencias pide `?id_empresa=all` (o la empresa elegida) y cada fila filtra los generales + los de su empresa
    (`lib/asistencia/tiposEmpresa.mjs`); el cambio masivo ofrece solo los que valen en todas las filas elegidas; el reloj del
    día pide los de la empresa del registro.
  - Catálogo: «Todas mis empresas» al crear y «Copiar a mis otras empresas» en cada tipo propio.
  - Backend: `POST /tiposPermiso` con `id_empresa: "todas"` y `POST /tiposPermiso/:id/copiar-empresas` (una fila por empresa
    del usuario, en transacción, sin repetir nombres ni tocar empresas ajenas).
- **GREEN:** ver bitácora del 18/12/2026.
- **Aprendizaje:** una pantalla que muestra datos de varias empresas no puede usar catálogos de «la empresa de la sesión»;
  cada renglón usa el catálogo de su empresa y la prueba debe tener al menos dos empresas.
