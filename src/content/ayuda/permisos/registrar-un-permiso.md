---
titulo: Cómo registrar un permiso
resumen: Desde Permisos, RH registra un permiso por días o por horas para una persona, con su motivo y su goce, y lo ve en su detalle.
modulo: permisos
audiencia: [rh, dueno]
pantallas: [/panel/permisos, /panel/permisos/nuevo, /panel/permisos/[id]]
palabras: [permiso, nuevo permiso, registrar permiso, inasistencia justificada, motivo, goce, empleado, días completos, días hábiles, por horas, observaciones, traslape, detalle del permiso]
orden: 10
actualizado: 2026-12-02
fuentes: [src/app/panel/permisos/page.jsx, src/app/panel/permisos/[id]/DetallePermiso.jsx, src/lib/permisos/detallePermiso.mjs, src/app/panel/permisos/formulario/FormularioPermiso.jsx, src/app/panel/permisos/formulario/usePermisoFormulario.js, src/app/panel/permisos/CamposQuePaso.jsx, src/app/panel/permisos/CamposPermisoHoras.jsx, src/app/panel/permisos/PermisosTable.jsx, src/lib/asistencia/quePasoMotivo.mjs]
---

## Para qué sirve

En **Permisos** se registran las ausencias **planeadas**: un día por un trámite, una mañana por una cita médica, unas horas para salir antes. Cada permiso es de **una persona** (desde el 28/11/2026: antes se podían marcar varias). Si varias personas faltan por lo mismo, registra uno para cada una.

Un permiso pasa por estados: **Pendiente** → **Aprobado** o **Rechazado**, y un aprobado se puede **Cancelar**.

## Quién la usa

Recursos Humanos y el dueño. Los empleados piden sus permisos desde su app ([Cómo pedir un permiso](/ayuda/permisos/pedir-un-permiso)) y sus jefes los aprueban en [Solicitudes de mi equipo](/ayuda/solicitudes-equipo/aprobar-solicitudes-de-mi-equipo).

## Antes de empezar

- Entra a **Ausencias › Permisos**.
- Revisa que tus tipos y motivos estén configurados: [Tipos de registro y motivos](/ayuda/asistencias/tipos-de-registro).

## Cómo leer la pantalla

![Pantalla de Permisos con los contadores, los filtros y la tabla](/ayuda/capturas/permisos/permisos-tabla.webp "Los permisos con su tipo, fechas, días totales y hábiles, estado y acciones")

- **Tarjetas:** Todos, Pendientes, Aprobados y Rechazados, con cuántos hay. **Toca una para filtrar** la lista (la elegida lleva borde azul).
- **Filtros:** una sola barra con el buscador (persona, área, unidad o empresa), el **Rango de fechas** (al entrar, **Todo el historial**), **Tipo o motivo** y **Limpiar**.
- **Vistas:** **Tabla** o **Calendario** (a la derecha de los filtros). Arriba, **Exportar** (a Excel, con lo que se ve) y **Nuevo permiso**.
- **Tabla:** una línea por permiso con el **Empleado**, su **Unidad** y **Departamento**, el **Tipo de permiso** con su ícono (los permisos por horas dicen, por ejemplo, «Llega tarde · hasta 11:00 a.m.»), **Inicio**, **Fin**, **Días totales**, **Días hábiles** (sin domingos ni festivos), el **Estado** (Pendiente en ámbar, Aprobado en verde, Rechazado en rojo) y los íconos de acción a la vista: **✓ Aprobar** y **✕ Rechazar** en los pendientes, **Editar** (lápiz) y **Eliminar** (bote rojo).
- **Toca un renglón** para abrir el detalle del permiso.

## Cómo registrar un permiso por días

1. Toca **Nuevo permiso**. Se abre la página **Nuevo permiso** (ya no es una ventana): arriba está **‹ Permisos** para regresar.
2. En **Persona**: si tienes varias empresas, elige la **Empresa**. Luego abre **Persona**, escribe parte del nombre o del puesto y elige a **una** persona. (Si llegaste desde la ficha de alguien, ya viene elegida.)
3. En **Razón del permiso**, en **Qué pasó** elige el tipo (por ejemplo **Inasistencia**).
4. Elige el **Motivo** (por ejemplo **Visita al médico**). El **Goce del día** viene del motivo; si dice «Viene del motivo; puedes cambiarlo en este caso.», puedes cambiarlo. Si dice «Lo fija el motivo.» o «Lo fija la ley.», no.
5. En **Cuándo** deja **Días completos** y elige **Fecha inicio** y **Fecha fin**. A la derecha ves en grande los **días hábiles** que cubre (sin sus días de descanso ni festivos).
6. Escribe **Observaciones** si quieres.
7. Toca **Guardar y ver permiso** (abajo a la derecha; en el celular dice **Guardar**).

Verás «Permiso creado correctamente.» y se abre el **detalle** del permiso. Si falta algo, arriba sale **Corrige lo siguiente**, los datos que faltan se marcan en rojo y el cursor va al primero. Ver [Cómo aprobar o rechazar un permiso](/ayuda/permisos/aprobar-o-rechazar-un-permiso).

![Página Nuevo permiso con la persona, Qué pasó, el motivo y el goce](/ayuda/capturas/permisos/permiso-nuevo.webp "El goce del día viene del motivo elegido")

## Cómo registrar un permiso por horas

Elige **Por horas** en Duración, o un tipo de parte del día (Entrada tarde, Salida temprano, Salir en medio turno). Todo se explica en [Permisos por horas](/ayuda/permisos/permisos-por-horas).

## Cómo ver o imprimir un permiso

1. Toca el renglón del permiso.
2. Se abre su página: arriba la persona, su estado y la línea con el tipo, el folio y las fechas; debajo una franja con el tipo, las fechas (o el horario), los días totales y hábiles, la unidad y el departamento; y abajo las secciones **Persona**, **Motivo y goce**, **Fechas** (o **Fecha y horario**, si es por horas) y **Observaciones y seguimiento** (cuándo se pidió y quién lo cambió por última vez).
3. Abre el menú **⋯** (Más acciones) del encabezado y toca **Descargar PDF** o **Imprimir**: sale el formato «Solicitud de permiso» (o «Solicitud de vacaciones») con espacios para la firma del trabajador y del representante de la empresa.
4. Desde ahí también puedes **Aprobar** y **Rechazar** (si está pendiente) y **Editar** con los botones del encabezado, o **Eliminar** desde el menú **⋯**.

![Detalle de un permiso con su folio, su franja de datos y sus secciones](/ayuda/capturas/permisos/permiso-detalle.webp "Desde el menú ⋯ del detalle se descarga o imprime el formato para firmar")

## Cómo ver el calendario

Toca **Calendario**. Verás el mes con una barra por permiso: color por tipo; los aprobados en sólido, los pendientes punteados y los rechazados tachados. Cambia de mes con las flechas.

![Calendario mensual de permisos](/ayuda/capturas/permisos/permisos-calendario.webp "Cada permiso es una barra en los días que abarca")

## Preguntas frecuentes

### ¿Qué tipos aparecen en «Qué pasó»?

Inasistencia, Entrada tarde, Salida temprano, Salir en medio turno y los tipos que tu catálogo marque como **Es un Permiso**.

### ¿Cuál es la diferencia entre días totales y días hábiles?

Los totales cuentan todos los días del rango; los hábiles no cuentan domingos ni los [días festivos](/ayuda/festivos/dias-festivos) de tu empresa.

### ¿Puedo cambiar la empresa de un permiso ya creado?

No. Si te equivocaste, elimínalo y créalo de nuevo.

## Qué pasa si…

- **…la persona ya tiene un permiso en esas fechas:** verás «Existe un traslape con otro permiso activo o pendiente.».
- **…no eliges a nadie:** verás «Selecciona un empleado.».
- **…no eliges el tipo:** verás «Selecciona el tipo de permiso.».
- **…la fecha fin es antes que la de inicio:** verás «La fecha fin no puede ser anterior a la fecha inicio.».
- **…eliminas un permiso:** usa el ícono **Eliminar** (bote rojo) de la fila (o **⋯ → Eliminar** en el detalle) y confirma; verás «Permiso eliminado correctamente». Si estaba aprobado, sus días regresan a como estaban.

## Relacionado

- [Cómo aprobar o rechazar un permiso](/ayuda/permisos/aprobar-o-rechazar-un-permiso)
- [Permisos por horas: llegar tarde, salir antes o salir y regresar](/ayuda/permisos/permisos-por-horas)
- [Cómo cancelar un permiso aprobado](/ayuda/permisos/cancelar-un-permiso)
- [Tipos de registro y motivos](/ayuda/asistencias/tipos-de-registro)
