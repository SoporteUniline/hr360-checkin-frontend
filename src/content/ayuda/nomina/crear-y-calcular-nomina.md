---
titulo: Cómo crear y calcular una nómina
resumen: Crea la nómina en tres pasos (fechas, revisar solo lo pendiente de la asistencia y generar) y ajusta en la siguiente una nómina ya pagada.
modulo: nomina
audiencia: [rh, dueno]
pantallas: [/panel/nomina, /panel/nomina/nominas, /panel/nomina/nueva]
palabras: [nueva nómina, crear nómina, calcular nómina, periodo, semanal, quincenal, catorcenal, mensual, periodicidad, borrador, no entraron, quién no entró, falta un empleado, no aparece en la nómina, horas extra por autorizar, horas extra no pagadas, asistente, tres pasos, revisar asistencia, pendientes, así se pagaría, volver a la nómina, revisar sueldos, ajuste, justificante, incapacidad después de pagada, nómina pagada]
orden: 10
actualizado: 2026-12-19
fuentes: [src/app/panel/nomina/nominas/page.jsx, src/components/nomina/ModuloNomina.jsx, src/components/nomina/comun.jsx, src/lib/nomina/nomina.mjs, src/components/nomina/AvisoFueraDelPeriodo.jsx, src/lib/nomina/fuera.mjs, src/components/nomina/AvisoExtraPorAutorizar.jsx, src/lib/nomina/extraPorAutorizar.mjs, src/app/panel/nomina/nueva/page.jsx, src/components/nomina/asistente/AsistenteNomina.jsx, src/components/nomina/asistente/PasoFechas.jsx, src/components/nomina/asistente/PasoRevisar.jsx, src/components/nomina/asistente/PasoGenerar.jsx, src/lib/nomina/asistente.mjs, src/lib/nomina/volver.mjs, src/components/nomina/VolverNomina.jsx, src/components/nomina/AjusteNomina.jsx, src/lib/nomina/ajustes.mjs]
---

## Para qué sirve

Aquí empieza cada pago: eliges el periodo (por ejemplo, la semana del lunes 16 al domingo 22) y ADAMIA arma un recibo por persona con todo lo que le toca. La nómina queda en **Borrador** para que la revises antes de enviarla a autorizar.

## Quién la usa

Recursos Humanos y el dueño de la cuenta. Un usuario con acceso necesita permiso **Ver y editar** en Nómina para crearla; con permiso **Ver** solo puede consultarla.

## Antes de empezar

- El módulo Nómina debe estar encendido (**Configuración › Cuenta › Módulos**).
- Revisa que cada persona tenga en su ficha (pestaña **Nómina y pago**; para cambiarlo, `Editar` → pestaña **Pago**, sección **Datos de nómina**) su periodo de pago, su sueldo y su medio de pago.
- Revisa la asistencia del periodo: las horas extra solo se pagan si están **autorizadas** en Asistencias.

## Cómo entrar a Nómina

1. En el menú lateral abre **Nómina**: entras al **Resumen** (cuánto cuesta la nómina, a dónde se va el dinero y qué revisar antes de autorizar).
2. En el menú lateral, el grupo **Nómina** tiene las secciones del módulo: **Resumen**, **Nóminas**, **Bonos y descuentos**, **Préstamos**, **Finiquitos y liquidaciones** y **Aguinaldos** (la configuración, el timbrado y tus timbres están en **Configuración › Nómina**). Para crear una nómina elige **Nóminas**.
3. Si manejas varias empresas, aparece el selector **Empresa** junto al botón principal. Todo lo que ves y creas es de la empresa elegida.

![Pantalla de Nóminas con totales y lista de periodos](/ayuda/capturas/nomina/nominas-lista.webp "Nóminas: totales arriba y un renglón por periodo")

Arriba tienes cuatro totales:

| Total | Qué significa |
| --- | --- |
| Por autorizar | Nóminas que RH ya envió y esperan al dueño (se pinta en ámbar si hay alguna) |
| En borrador | Nóminas que todavía se pueden editar |
| Autorizadas | Nóminas cerradas y pagadas |
| Última autorizada | Neto total de la nómina autorizada más reciente |

En la tabla cada renglón es un periodo con su **Pago** (periodicidad), **Estado**, número de **Personas**, **Neto**, cuánto va por **Transferencias** y cuánto en **Efectivo**. Haz clic en cualquier parte del renglón para abrir su detalle.

## Cómo crear una nómina nueva

Presiona **Nueva nómina**: se abre el asistente en tres pasos. Arriba ves los pasos (**1 Fechas**, **2 Revisar asistencia**, **3 Generar**) y puedes ir a cualquiera con un clic. Lo que eliges queda en la dirección de la página: si recargas, usas «Atrás» del navegador o regresas de otra pantalla, sigues en el mismo paso y con las mismas fechas.

1. **Fechas.** En **¿Cada cuándo se paga?** elige Semanal, Catorcenal, Quincenal, Mensual, Diario o Por hora. ADAMIA llena **Desde** y **Hasta** según la periodicidad (ver la tabla de abajo); cámbialas si tu periodo es distinto. Al momento ves «Entran N personas con pago quincenal.» y, si alguien no entraría, el aviso **No entrarían N personas a esta nómina** con el motivo de cada quien y su arreglo. Presiona **Continuar: revisar asistencia →**.
2. **Revisar asistencia.** Solo aparecen los días con algo por decidir del periodo, de las personas que entran: horas extra por autorizar, checadas sin salida, faltas sin justificar y retardos. Resuelve cada uno con su botón (ve [Cómo revisar la asistencia antes de generar](#como-revisar-la-asistencia-antes-de-generar)). A la derecha, **Así se pagaría hoy** te dice personas, pendientes, horas extra a pagar, faltas a descontar y el **Neto estimado**, calculado igual que la nómina. Nada te bloquea: presiona **Continuar →** cuando quieras.
3. **Generar.** Revisa el resumen («Listo para generar: 7 personas · Quincenal · 16/11 al 30/11/2026 · 2 pendientes sin resolver (se calculan como están).») y presiona **Generar nómina (borrador)**. El botón cambia a «Calculando…» y al terminar se abre el detalle de la nómina en **Borrador**. **← Volver a revisar** te regresa al paso 2.

![Paso 1 del asistente Nueva nómina: periodicidad, fechas y quién entra](/ayuda/capturas/nomina/nueva-nomina.webp "Paso 1: elige la periodicidad; las fechas se llenan solas y ves al momento quién entra y quién no")

| Periodicidad | Fechas que sugiere ADAMIA |
| --- | --- |
| Semanal | De lunes a domingo de la semana actual |
| Catorcenal | 14 días a partir del lunes de la semana actual |
| Quincenal | Del 1 al 15, o del 16 al último día del mes (según el día de hoy) |
| Mensual | Del primer al último día del mes actual |
| Por hora | De lunes a domingo de la semana actual |
| Diario | Solo el día de hoy |

> **Consejo:** Puedes tener al mismo tiempo una nómina semanal y una quincenal de las mismas fechas: cada una toma a las personas con ese periodo de pago.

## Cómo revisar la asistencia antes de generar

En el paso **2 Revisar asistencia** cada renglón dice quién, qué día, qué pasó y qué pasa si no lo decides. Filtra con **Todos**, **Horas extra**, **Sin salida**, **Faltas** o **Retardos**. Lo que corrijas aquí se guarda en Asistencias, igual que si lo hicieras allá (con tu nombre en el historial).

1. **Horas extra.** Elige arriba quién **Autoriza** y cómo **Se pagan** (se recuerda para la próxima vez). **Autorizar** registra las horas que marcó el reloj después de su salida. **No pagar** solo las deja marcadas como revisadas: sin autorizar no se pagan.
2. **Sin salida.** **Poner 6:00 p.m.** (la hora de salida de su horario) cierra el día a esa hora.
3. **Faltas.** **Permiso con goce**, **Incapacidad** (te pide el folio) o **Vacaciones** cambian ese día en Asistencias, con los tipos de tu empresa. **Dejar como falta** solo la marca como revisada: se descuenta.
4. **Retardos.** No descuentan sueldo, pero quitan los bonos de puntualidad. **Dejar así** la marca como revisada; para justificarlo usa el reloj del día.
5. Para cualquier otra corrección, **Reloj del día** abre aquí mismo la ventana de Asistencias de esa persona y ese día. **Ver el día** y **Abrir Asistencias completo** te llevan a Asistencias.

Lo resuelto queda con una palomita y, cuando se puede, el botón **Deshacer** (autorizar horas extra y las marcas de «Dejar…»). Lo que no resuelvas se calcula como está: las horas extra sin autorizar no se pagan y las faltas se descuentan. Puedes corregir después y **Recalcular** la nómina mientras esté en borrador.

![Paso 2 del asistente: pendientes del periodo y Así se pagaría hoy](/ayuda/capturas/nomina/nueva-nomina-revisar.webp "Paso 2: solo lo pendiente, con su acción de un clic, y a la derecha cómo se pagaría hoy")

## Cómo regresar a la nómina desde otra pantalla

Cuando la nómina te manda a otra pantalla (Asistencias, la ficha de un empleado, horas extra, el Centro de incidencias o Revisar sueldos), arriba aparece el botón **← Volver a la nueva nómina** (o **← Volver a la nómina** si vienes del detalle de una nómina).

1. Corrige lo que necesites en esa pantalla: puedes filtrar y cambiar de pestaña, el botón sigue ahí.
2. Presiona **← Volver a la nueva nómina**: regresas al mismo paso, con las mismas fechas y lo que ya habías revisado.

**Revisar sueldos** no te saca de la nómina: si hay sueldos por revisar, el aviso «No se puede crear esta nómina: hay sueldos por revisar.» tiene el botón **Revisar sueldos**, que abre la revisión en una ventana. Decide cuál sueldo es el correcto y ciérrala: sigues en el mismo paso. Desde el detalle de una nómina, ese botón abre la página de Revisar sueldos con su **← Volver a la nómina**.

## Quién entra en la nómina

ADAMIA incluye automáticamente a las personas de la empresa que:

- tienen en su ficha **el mismo periodo de pago** que elegiste;
- están **activas**, o se dieron de baja **dentro** de las fechas de la nómina (se les pagan solo sus días activos);
- **no están ya** en otra nómina vigente que se cruce con esas fechas.

Quien entra o sale a mitad del periodo aparece con un aviso como «Ingresó el 2026-11-18: se pagan solo sus días activos.».

## Por qué alguien no entró

Si alguien de la empresa quedó fuera, el detalle de la nómina lo dice con el aviso **No entraron N personas a esta nómina** (también verás un mensaje al crearla). Presiona **Ver quiénes y por qué**: cada persona aparece con su motivo y un enlace para arreglarlo.

| Motivo | Qué significa | Cómo se arregla |
| --- | --- | --- |
| Sin datos de nómina | Su ficha no tiene periodo de pago (ni sueldo) | **Completar datos de nómina**: abre su ficha en la pestaña **Pago** |
| Su periodo de pago es Semanal, no Quincenal | Su ficha dice otro periodo de pago | **Cambiar periodo de pago**: pestaña **Pago** de su ficha |
| Su periodo de pago tiene un formato raro | El periodo se guardó con espacios u otra escritura (por ejemplo «quincenal ») y no empata | **Cambiar periodo de pago**: vuelve a elegirlo de la lista y guarda |
| Ingresó el 04/12/2026, después del periodo | Su fecha de ingreso es posterior al último día de la nómina (pasa cuando se capturó la fecha de alta en el sistema en vez de la fecha real de ingreso) | **Corregir fecha de ingreso**: pestaña **Trabajo** de su ficha |
| Ya está en la nómina #41 (…) sin cancelar | Ya tiene recibo en otra nómina que se cruza con estas fechas | **Abrir nómina #41**: revísala y cancélala si sobra |
| Dado de baja antes del periodo | Su baja es anterior al primer día de la nómina | Nada que arreglar, salvo que la baja esté mal: **Ver ficha** |
| Ya cumple las reglas de esta nómina | Ya lo corregiste, pero la nómina aún no se recalcula | **Recalcular** |

Cuando termines de corregir, regresa a la nómina con **← Volver a la nómina** y presiona **Recalcular para que entren** (o **Recalcular** en el menú «⋯»): las personas que ya cumplen entran solas y lo que ajustaste a mano en los demás recibos se conserva. El recálculo solo existe en **Borrador**: si la nómina está **Por autorizar**, primero regrésala a borrador; si ya está **Autorizada**, lo que corrijas aplica a la siguiente nómina (ve [Cómo ajustar una nómina ya pagada](#como-ajustar-una-nomina-ya-pagada)).

## Horas extra por autorizar

Las horas extra solo se pagan si están **autorizadas** en Asistencias. Si en las fechas de la nómina hay horas de más que nadie ha decidido, el detalle lo dice con un aviso ámbar como «Hay 3 h 30 min de horas extra por autorizar (2 personas) en este periodo. No se pagan hasta que las autorices.». Se calcula con la misma regla de Asistencias (lo trabajado de más sobre la jornada del día, desde 30 minutos).

1. Presiona **Ver quiénes** para ver a cada persona con sus horas y en cuántos días.
2. Presiona **Revisar horas extra** (o **Revisar sus horas extra** junto a una persona): se abre Asistencias con las fechas de la nómina. Ahí autoriza o no cada día con el botón morado «por autorizar» de la columna **Horas extra**.
3. Regresa con **← Volver a la nómina** y presiona **Recalcular** (en el aviso o en el menú «⋯»): las horas que autorizaste entran a los recibos y el aviso se actualiza.

El aviso sale en **Borrador** y en **Por autorizar**. Si la nómina ya está **Por autorizar**, primero regrésala a borrador (menú «⋯») para poder recalcular. En una nómina **Autorizada** o **Cancelada** ya no aparece.

## Cómo ajustar una nómina ya pagada

A veces alguien trae su justificante cuando la nómina ya está **Autorizada**: por ejemplo, Carlos trae el 04/12 la incapacidad del 17/11 y la quincena del 16 al 30 ya se pagó. El recibo firmado no se reescribe y la asistencia de esas fechas sigue cerrada; la diferencia se paga (o se descuenta) en su siguiente nómina.

1. Abre la nómina autorizada, pestaña **Asistencia y pago**, y despliega a la persona con la flecha de su renglón.
2. En el día de la falta (o del permiso) presiona **Ajustar**.
3. Elige qué fue ese día: **Permiso con goce**, **Incapacidad (con justificante)**, **Vacaciones** o **Justificada, sin goce**; si era un permiso con goce que en realidad fue falta, **Era falta (se descuenta)**.
4. ADAMIA calcula la diferencia con el mismo cálculo de la nómina, por ejemplo «Se le devuelven $333.33 en la siguiente nómina quincenal de la persona como «Ajuste: falta del 17/11 justificada (incapacidad)»». Escribe el motivo si quieres y presiona **Aplicar ajuste**.

El ajuste entra como un renglón **Ajuste: …** en la siguiente nómina de esa persona con la misma periodicidad, al crearla o recalcularla. En la nómina pagada queda la nota **Ajustes después de pagada** con quién lo registró y cuándo, y a dónde fue: «Va en la nómina 01/12–15/12/2026 (aún sin autorizar)» o, ya autorizada, «Ajustada en la nómina 01/12–15/12/2026 (+$333.33)». Mientras esté pendiente puedes **Cancelar ajuste**; si la nómina que lo trae ya estaba creada, recalcúlala: al autorizarla sin recalcular verás «El ajuste #N ya no está pendiente (se canceló o se pagó en otra nómina): recalcula la nómina.» y no se paga. Si en Asistencias intentas corregir un día de una nómina autorizada, el aviso te ofrece ir al ajuste de ese día.

Si el dueño cancela la nómina pagada, sus ajustes que todavía no se pagaban se cancelan con ella (si se rehace la nómina, se calcula con la asistencia ya corregida).

Si la nómina todavía está en **Borrador** o **Por autorizar** no hace falta ajuste: corrige la asistencia y recalcula ahí mismo.

## Qué sigue después de crearla

1. Revisa cada recibo y corrige lo necesario: [Cómo revisar y ajustar los recibos](/ayuda/nomina/revisar-y-ajustar-recibos).
2. Si cambiaste algo en Asistencias, presiona **Recalcular** en el detalle.
3. Envíala a autorizar: [Cómo autorizar la nómina y enviar los recibos](/ayuda/nomina/autorizar-y-enviar-recibos).

## Preguntas frecuentes

### ¿La nómina se timbra ante el SAT?

No. Los recibos de ADAMIA no son CFDI. Si tu empresa maneja nómina formal, ADAMIA puede calcular el ISR y el IMSS de cada recibo (pre-nómina, no timbrada): ve [Cómo manejar la nómina formal](/ayuda/nomina/nomina-formal).

### ¿Cuánto puede durar un periodo?

Hasta 31 días. Si eliges fechas más largas verás el mensaje «Un periodo no puede pasar de 31 días.».

### ¿Puedo crear dos nóminas iguales?

Puedes crear otra nómina con las mismas fechas, pero una persona no entra en dos nóminas vigentes que se crucen. Si cancelas una nómina, sus personas quedan libres para una nueva de esas fechas. Aunque dos personas creen la nómina al mismo tiempo, ADAMIA las genera una después de otra, así que nadie queda en las dos; si una tarda, la otra verá «Otra persona está creando o recalculando una nómina de esta empresa. Espera unos segundos e inténtalo de nuevo.».

### ¿Qué pasa si después alguien corrige una checada?

Mientras la nómina esté en borrador, presiona **Recalcular** y se vuelve a calcular con la asistencia actual. Lo que ajustaste a mano se conserva. Si ya está autorizada, usa **Ajustar** en ese día: la diferencia va en la siguiente nómina.

### ¿Tengo que resolver todos los pendientes para generar?

No. Nada bloquea: puedes continuar y generar con pendientes. Lo que no resolviste se calcula como está y lo puedes corregir después y recalcular.

### ¿El neto de «Así se pagaría hoy» es el definitivo?

Es el mismo cálculo de la nómina con la asistencia de este momento, sin guardar nada. Cambia si corriges algo, y el recibo puede cambiar después por lo que ajustes a mano en el borrador.

### ¿Por qué el botón Nueva nómina está gris?

Todavía se está cargando la empresa de tu sesión. Espera unos segundos o recarga la página.

### ¿Por qué no puedo generar la nómina?

Si hay sueldos por revisar, el paso 3 muestra «No se puede crear esta nómina: hay sueldos por revisar.» y el botón queda gris. Presiona **Revisar sueldos**, decide cada caso y cierra la ventana: el botón se habilita.

## Qué pasa si…

- **…nadie entra en la nómina.** El detalle muestra «Nadie entra en esta nómina. Revisa que tus empleados tengan «Semanal» como periodo de pago y que no estén ya en otra nómina de esas fechas.». El aviso **No entraron N personas a esta nómina** dice el motivo de cada quien: corrige las fichas y presiona **Recalcular**.
- **…solo entró una persona y todos tienen el mismo periodo de pago.** Abre **Ver quiénes y por qué**: lo más común es una **fecha de ingreso** posterior al periodo o otra nómina de las mismas fechas sin cancelar.
- **…hay horas extra que no quieres pagar.** Márcalas como **No autorizar** en Asistencias: dejan de contar como «por autorizar» y el aviso desaparece al recalcular.
- **…una persona no tiene horario.** Se le pagan todos sus días activos y su recibo muestra el aviso «No tiene horario: se pagaron todos sus días activos. Revísalo.».
- **…una persona no tiene sueldo o cobra por comisión.** Su recibo sale con aviso «No tiene sueldo registrado: captúralo.» o «Cobra por comisión: captura su pago.»; captura el importe a mano en su recibo.
- **…la fecha Hasta es anterior a Desde.** El paso 1 avisa en rojo que **Hasta** no puede ser antes de **Desde** y no te deja continuar.
- **…«Autorizar» no encuentra horas extra.** Pasa cuando el reloj no marcó salida después de su horario (por ejemplo, trabajó en su descanso): ADAMIA te avisa y abre el **Reloj del día** para decidirlo ahí.
- **…cierras el navegador a la mitad.** Abre otra vez la dirección del asistente (o vuelve con «Atrás»): las fechas y el paso están en la dirección. Las marcas de «Dejar…» se recuerdan mientras no cierres la pestaña.
- **…no tienes permiso.** Verás «No tienes permiso sobre esa empresa.» o el aviso de que solo puedes ver el módulo. Pídele al dueño permiso de edición en Nómina.

## Relacionado

- [Cómo calcula ADAMIA la nómina](/ayuda/nomina/como-se-calcula-la-nomina)
- [Cómo crear bonos y descuentos](/ayuda/nomina/bonos-y-descuentos)
- [Nómina: visión general](/ayuda/nomina)
- [Cómo revisar y exportar las asistencias de un periodo](/ayuda/asistencias/revisar-asistencias)
- [Cómo revisar y resolver incidencias antes de la prenómina](/ayuda/incidencias/centro-de-incidencias)
- [Cómo autorizar o no las horas extra del día](/ayuda/asistencias/autorizar-horas-extra)
