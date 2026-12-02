---
titulo: Permisos por horas: llegar tarde, salir antes o salir y regresar
resumen: Registra permisos de unas horas en un solo día; el tiempo que la persona no trabaje se repone (va a su cuenta de horas), se descuenta o se paga.
modulo: permisos
audiencia: [rh, dueno, jefe, empleado]
pantallas: [/panel/permisos, /panel/permisos/nuevo]
palabras: [permiso por horas, llega tarde, sale antes, sale y regresa, unas horas, reponer, rebajar, descontar, pagar, cuenta de horas, cita médica, tiempo por tiempo]
orden: 30
actualizado: 2026-12-02
fuentes: [src/app/panel/permisos/CamposPermisoHoras.jsx, src/app/panel/permisos/formulario/FormularioPermiso.jsx, src/app/panel/permisos/formulario/usePermisoFormulario.js, src/lib/asistencia/permisoHoras.mjs, src/lib/asistencia/tiposGoce.mjs, src/components/Permission/PermissionDialog.jsx]
---

## Para qué sirve

Un **permiso por horas** cubre una parte de un día: llegar más tarde, salir antes o salir y regresar (por ejemplo, para una cita médica). Con él:

- No se marca retardo ni salida anticipada dentro del permiso.
- El tiempo que la persona no trabajó **se repone** (va a su cuenta de horas por reponer), **se descuenta** en nómina o **se paga**, según lo que se decida.

## Quién la usa

- **Recursos Humanos y el dueño**: lo registran en Permisos.
- **Empleados**: lo piden desde su app con **Unas horas**. Ver [Cómo pedir un permiso](/ayuda/permisos/pedir-un-permiso).
- **Jefes**: lo aprueban en [Solicitudes de mi equipo](/ayuda/solicitudes-equipo/aprobar-solicitudes-de-mi-equipo).

## Antes de empezar

Entra a **Ausencias › Permisos**.

## Los tres tipos

| Tipo | Qué pides | Ejemplo |
|---|---|---|
| Llega tarde | **Puede llegar hasta las** | Entra a las 9:00, permiso hasta las 11:00 |
| Sale antes | **Sale desde las** | Sale a las 4:00 en lugar de 6:00 |
| Sale y regresa | **Sale a las** y **Regresa a las** | Sale de 12:00 a 2:00 y regresa |

Si en **Qué pasó** eliges **Entrada tarde**, **Salida temprano** o **Salir en medio turno**, el tipo ya está decidido y solo pones la hora.

## Cómo registrar un permiso por horas

1. Toca **Nuevo permiso** y elige la **Empresa**.
2. En **Qué pasó** elige el tipo (por ejemplo **Entrada tarde**) y su **Motivo**. O deja otro tipo y en **Duración** elige **Por horas**.
3. Elige al empleado o empleados.
4. Elige el **Día** (es de un solo día).
5. Escribe la hora o las horas que pide el tipo.
6. Decide cómo se cubre el tiempo:
   - Con un tipo de parte del día, en **Horas no trabajadas**: Se reponen (tiempo por tiempo), Se descuentan o Se pagan. Si dice «🔒 Lo fija el tipo de registro.», no se puede cambiar.
   - Con **Por horas**, en **¿Cómo se cubre el tiempo?**: **Se repone** («Va a su cuenta de horas; lo repone otro día o el mismo día.») o **Se rebaja** («Queda como permiso con descuento para nómina.»).
7. Toca **Guardar y ver permiso**. Verás «Permiso por horas creado.» y se abre su detalle. Mientras llenas, a la derecha ves en grande cuántas horas son (si sale y regresa) o la hora límite.

![Página Nuevo permiso por horas con el día, la hora y las horas no trabajadas](/ayuda/capturas/permisos/permiso-por-horas.webp "Un permiso por horas es de un solo día y dice cómo se cubre el tiempo")

> **Importante:** en **Llega tarde** y **Sale antes** se cuenta lo que **realmente faltó** según sus checadas, sin pasar del permiso; si llegó más tarde de lo que permitía, lo de más cuenta como retardo normal. En **Sale y regresa** las horas del permiso son lo que pidió: se cuenta **todo lo que realmente estuvo fuera** ese día, aunque saliera a otra hora o regresara más tarde, y todo va con el tratamiento del permiso (se repone o se rebaja). Su comida no cuenta.

## Cómo sabe el reloj que sale con su permiso

Ese día, cuando la persona checa su salida a media jornada en el reloj de ADAMIA (de la empresa o su celular), el reloj le pregunta **«¿A qué sales?»**:

- **Salgo con mi permiso** (sugerida, con las horas y el motivo del permiso). Si no elige, a los 10 segundos se guarda así.
- **Voy a comer**: su salida a comer de siempre.
- **Ya me voy**: termina su jornada.

Al regresar checa su entrada y el reloj le dice «Bienvenido de tu permiso» con la hora en que salió, la de regreso y cuánto estuvo fuera. Si pasó de lo pedido, le avisa que esos minutos también van a su permiso.

Quien no tiene un permiso «Sale y regresa» aprobado ese día no ve la pregunta. Los checadores físicos no preguntan: lo que cae en su horario de comida se toma como comida y lo demás como permiso.

![Reloj de la empresa preguntando «¿A qué sales?» con «Salgo con mi permiso» sugerida](/ayuda/capturas/permisos/reloj-a-que-sales.webp "Solo con un permiso «Sale y regresa» aprobado ese día el reloj pregunta a qué sale")

## Cómo ver lo que realmente estuvo fuera

- En **Asistencias**, la columna **Motivo** dice, por ejemplo, «Permiso 10:00–11:00 a.m. · salió 11:15 a.m. a 12:20 p.m. (1 h 05 min)» con la etiqueta **+5 min más de lo pedido** (ámbar) o **Dentro de lo pedido** (verde).
- En el detalle del permiso ves **Pidió**, **Salió**, **Fuera** y **A su cuenta de horas**, y en **Su día** una línea con lo que pidió (punteado violeta), lo que estuvo fuera (violeta) y su comida (naranja).

## Qué pasa con el tiempo no trabajado

| Opción | Resultado |
|---|---|
| Se reponen / Se repone | El día se paga completo y el tiempo va a su **cuenta de horas por reponer**. Lo repone otro día (o el mismo día si se queda más) |
| Se descuentan / Se rebaja | Se descuenta en la nómina como horas no trabajadas |
| Se pagan | El día se paga completo y no debe nada |

Las horas por reponer se controlan en [Cómo controlar las horas por reponer](/ayuda/asistencias/horas-por-reponer). El empleado ve lo que debe en su Inicio, en **Tiempo por reponer**.

## Preguntas frecuentes

### ¿Puedo dar un permiso por horas de varios días?

No: cada permiso por horas es de un solo día. Si se repite, registra uno por día.

### ¿El permiso aparece en el Monitor?

Sí. Si está aprobado, el Monitor lo muestra en violeta (por ejemplo «Permiso 10:00 a.m.–12:00 p.m. · cita médica») y no marca falta ni retardo dentro del permiso.

### ¿Se puede registrar después de que pasó?

Sí. También puedes registrarlo directo en el reloj del día: [Cómo registrar que alguien llegó tarde o salió antes con permiso](/ayuda/asistencias/permiso-del-dia).

## Qué pasa si…

- **…no indicas el día o la hora:** verás «Indica el día del permiso.», «Indica desde qué hora.» o «Indica hasta qué hora.».
- **…en «Sale y regresa» la hora de regreso es antes de la de salida:** verás «La hora de regreso debe ser después de la de salida.».
- **…no eliges cómo se cubre:** verás «Elige si el tiempo se repone o se rebaja.».
- **…se cancela el permiso:** deja de contar en su cuenta de horas.
- **…eligió «Salgo con mi permiso» por error:** en el reloj del día toca **No fue permiso** en la franja violeta y elige el motivo.

## Relacionado

- [Cómo controlar las horas por reponer](/ayuda/asistencias/horas-por-reponer)
- [Cómo registrar que alguien llegó tarde o salió antes con permiso](/ayuda/asistencias/permiso-del-dia)
- [Cómo registrar un permiso](/ayuda/permisos/registrar-un-permiso)
- [Cómo pedir un permiso](/ayuda/permisos/pedir-un-permiso)
- [Cómo aprobar las solicitudes de mi equipo](/ayuda/solicitudes-equipo/aprobar-solicitudes-de-mi-equipo)
