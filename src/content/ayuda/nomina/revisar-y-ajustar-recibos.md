---
titulo: Cómo revisar y ajustar los recibos de una nómina
resumen: Revisa la nómina renglón por renglón, corrige asistencias, cambia importes con motivo, agrega o quita bonos y descuentos y ajusta el reparto antes de enviarla.
modulo: nomina
audiencia: [rh, dueno]
pantallas: [/panel/nomina]
palabras: [revisar nómina, recibo, ajustar importe, motivo, volver al sugerido, agregar bono, quitar bono, corregir asistencia, recalcular, transferencia, avisos, pdf, horas extra por autorizar, puesto, tus días del periodo, se descuenta, debía]
orden: 30
actualizado: 2026-12-19
fuentes: [src/components/nomina/AvisoFueraDelPeriodo.jsx, src/components/nomina/AvisoExtraPorAutorizar.jsx, src/components/nomina/EditorRecibo.jsx, src/components/nomina/AsistenciaRecibo.jsx, src/components/nomina/FormConcepto.jsx, src/components/nomina/DiasDelRecibo.jsx, src/lib/nomina/nomina.mjs]
---

## Para qué sirve

Antes de mandar la nómina al dueño, revisa que cada persona tenga lo correcto. En el detalle de la nómina ves la asistencia y el pago de todos en una sola tabla, y puedes abrir el recibo de cada quien para ajustar lo que haga falta. Todo esto solo se puede hacer mientras la nómina está en **Borrador**.

## Quién la usa

Recursos Humanos y el dueño de la cuenta (o un usuario con acceso con permiso **Ver y editar** en Nómina).

## Antes de empezar

- Crea la nómina: [Cómo crear y calcular una nómina](/ayuda/nomina/crear-y-calcular-nomina).
- Ábrela desde **Nómina → Nóminas** haciendo clic en su renglón.

## Cómo leer el detalle de la nómina

![Detalle de una nómina en borrador](/ayuda/capturas/nomina/nomina-borrador.webp "Detalle de la nómina: totales, botones y un renglón por persona")

Arriba está el título con las fechas («Nómina del 16/11/2026 al 22/11/2026»), la periodicidad, quién la creó y el estado (**Borrador**, **Por autorizar**, **Autorizada** o **Cancelada**).

Luego vienen los totales: **Personas** (y cuántas tienen avisos por revisar), **Neto a pagar**, **Por transferencia** y **En efectivo**; y debajo **Faltas**, **Retardos** (con la nota «no descuentan sueldo») y **Horas extra** del periodo.

La tabla tiene dos bloques:

| Bloque | Columnas |
| --- | --- |
| Asistencia del periodo | Trabajó (días y horas), Faltas, Retardos, Horas extra, Días pagados (por ejemplo 5.83 / 7) |
| Pago | Percepciones, Descuentos, Neto, Transferencia, Efectivo |

Junto al nombre ves el **Puesto** de cada persona, el que tiene en su ficha (pestaña **Trabajo**).

La última columna, **Avisos**, muestra con ⚠ lo que conviene revisar (por ejemplo, alguien que ingresó a mitad del periodo o que no tiene medio de pago). Si hay más de un aviso verás «(+1)»; pasa el cursor para leerlos todos.

## Cómo ver la asistencia de una persona día por día

1. Haz clic en el renglón de la persona (o en el triángulo junto a su nombre).
2. Se despliega su asistencia: una franja con **Trabajó**, **Faltas**, **Retardos**, **Horas extra** y **Días pagados**, una explicación en palabras de cómo se calculó su sueldo y la tabla día por día con **Día**, **Qué pasó**, **Entrada**, **Salida**, **Trabajó**, **Su jornada** y **Pagos y descuentos**.
3. En **Pagos y descuentos** ves lo que se pagó de más o se descontó ese día (por ejemplo «+$150.00 2 h extra al doble»).

![Asistencia de una persona con explicación del sueldo](/ayuda/capturas/nomina/asistencia-del-recibo.webp "La explicación del sueldo y los días con su estado: trabajó, retardo, falta o descanso")

## Cómo corregir una asistencia desde la nómina

1. En la tabla día por día, presiona **Corregir** en el día equivocado.
2. Se abre la misma ventana de edición que usas en Asistencias. Corrige la checada y guarda.
3. Al cerrar, la nómina se recalcula sola y verás «Asistencia corregida: la nómina se recalculó. Lo que ajustaste a mano se conserva.».

> **Ojo:** El botón **Corregir** solo aparece con la nómina en borrador. Si cambias la asistencia directo en Asistencias, regresa y presiona **Recalcular**.

## Cómo cambiar un importe

1. En el desplegable de la persona presiona **Revisar recibo y ajustar importes**. Se abre su recibo a la derecha.
2. Arriba ves sus avisos y su asistencia; abajo, **Percepciones** y **Descuentos** con un campo de importe en cada renglón.
3. Escribe el nuevo importe. Aparece el campo **Motivo del cambio (opcional)**: escribe por qué (queda registrado).
4. Presiona **Guardar cambios (1)**. El número indica cuántos renglones cambiaste.

![Panel del recibo de una persona](/ayuda/capturas/nomina/recibo-panel.webp "El recibo se abre a la derecha con avisos, asistencia, percepciones y descuentos")

![Recibo con un importe cambiado y su motivo](/ayuda/capturas/nomina/recibo-editar-importe.webp "Cambia el importe, escribe el motivo y guarda")

Después de guardar, el renglón dice «Editado por Laura Ríos: el motivo · sugerido $0.00». Para deshacerlo presiona **Volver al sugerido**.

## Cómo agregar un bono o descuento a una persona

En el recuadro **Agregar bono o descuento** del recibo tienes tres opciones:

1. **Del catálogo.** Elige uno en «Del catálogo…», escribe el importe y presiona **Agregar**. Si dejas marcada la casilla **Dejárselo asignado para las próximas nóminas**, también se le asigna en su ficha y saldrá solo la próxima vez.
2. **Crear uno nuevo.** Presiona **Crear uno nuevo**, llena el formulario del bono o descuento y guárdalo: se crea en el catálogo y se agrega a este recibo.
3. **A mano.** Escribe el concepto en «O escribe un concepto», elige **Bono** o **Descuento**, escribe el importe y presiona **Agregar**. Este renglón solo existe en esta nómina y se puede borrar con **Quitar**.

![Recadro para agregar un bono o descuento](/ayuda/capturas/nomina/recibo-agregar-bono.webp "Del catálogo, uno nuevo o a mano")

## Cómo quitar un bono o descuento

En un bono o descuento del catálogo con importe mayor a cero verás dos opciones:

- **Quitar en esta nómina**: lo deja en $0 solo en este recibo.
- **Quitárselo para siempre**: lo deja en $0 aquí y además se lo quita de su ficha para las próximas nóminas.

## Cómo cambiar cuánto va por transferencia

Abajo del recibo están los totales (**Percepciones**, **Descuentos**, **Neto** y **Transferencia · Efectivo**) y el medio de pago de su ficha. Para cambiar el reparto solo en esta nómina:

1. Escribe el monto en **Transferencia en esta nómina**.
2. Presiona **Aplicar**. El resto se paga en efectivo.

Para volver a lo que dice su ficha, deja el campo vacío y presiona **Aplicar**. La transferencia nunca puede ser mayor que el neto.

## Cómo revisar «Tus días del periodo» (lo que verá la persona en su recibo)

En el recibo, abajo de **Descuentos**, está **Tus días del periodo · así sale en el recibo**: la misma tabla que lleva el PDF. En la computadora se ve abierta; en el celular toca **Ver sus días** para abrirla (la tabla se desliza a los lados).

Cada renglón es un día con:

- **Entrada** y **Salida**: la primera entrada y la última salida del día, en la hora de tu empresa.
- **Trabajó**: las horas trabajadas sin la comida.
- **Debía**: lo que marca su horario ese día (nada en descanso o festivo).
- **Extra**: las horas extra autorizadas que se le pagan.
- **Se descuenta**: «1 día» en una falta o un permiso sin goce; una parte del día en el descanso de una semana con faltas (por ejemplo «0.4 días»), y horas cuando un permiso por horas se descuenta.
- **Qué pasó**: Asistió, Falta, Incompleto (retardo o salió antes), Hora extra o No laboral, con una explicación corta («Retardo de 42 min», «Salió 2 h 50 min antes», «Festivo (Revolución): se paga», «Vacaciones: se paga»…).

Las faltas se ven en rojo y los descansos y festivos en gris. Abajo está el renglón **Total** y la cuenta, por ejemplo «15 días − 4 faltas − 1.6 días de descanso no pagados = 9.4 días × $333.33 = $3,133.33», con los mismos números del recibo.

> **Importante:** Los retardos y las salidas antes se explican, pero no descuentan sueldo: solo quitan los bonos de puntualidad. Si cambias el sueldo a mano, la cuenta lo dice («Recursos Humanos ajustó el sueldo a …»).

Si un recibo se calculó antes de esta función, no trae la tabla: presiona **Recalcular** (solo en borrador) para que aparezca. Los recibos de nóminas ya autorizadas no cambian.

## Cómo ver el recibo en PDF

En el recibo presiona **Ver recibo en PDF**. Se abre en otra pestaña tal como lo recibirá la persona: con sus datos (puesto, departamento, sueldo, diario y horario), **Tus días del periodo**, la cuenta, las percepciones y los descuentos, el neto y la firma. Una quincena cabe en una hoja; un mes o una nómina formal pueden pasar a una segunda hoja.

## Preguntas frecuentes

### ¿Si presiono Recalcular pierdo mis cambios?

No. Los importes que cambiaste a mano y los renglones que agregaste se conservan; solo se actualizan las sugerencias.

### ¿Puedo dejar un importe en cero?

Sí. Los importes pueden ser cero o más; no se aceptan negativos.

### ¿Puedo cambiar el abono de un préstamo?

Sí, pero no puede pasar del saldo del préstamo. Si lo intentas verás «El abono no puede pasar del saldo del préstamo».

### ¿Por qué no veo los campos para editar?

La nómina ya no está en borrador (está por autorizar, autorizada o cancelada), o tu permiso en Nómina es solo **Ver**.

## Qué pasa si…

- **…un recibo queda con neto negativo.** Se marca en rojo y aparece «Hay 1 recibo(s) con neto negativo: corrígelos antes de enviar.». El botón **Enviar a autorizar** se desactiva hasta corregirlo.
- **…un importe pasa de $10,000,000 o es negativo.** Verás «Revisa los importes: cada uno debe ser de $0 a $10,000,000.» y no se guarda nada. Para la transferencia: «Revisa el monto por transferencia: debe ser de $0 a $10,000,000.».
- **…algo de lo que guardas está mal.** Se guarda **todo o nada**: si un renglón no es válido no se guarda ninguno, y los totales del recibo y de la nómina siempre cuadran con sus renglones.
- **…el renglón que editabas ya no existe** (alguien recalculó mientras lo tenías abierto). Verás «La nómina cambió mientras la tenías abierta. Recarga la página e inténtalo de nuevo.» y la pantalla se actualiza.
- **…otra persona cambió la nómina al mismo tiempo.** Verás «Alguien más cambió esta nómina. Recarga para ver la versión actual.» y la pantalla se actualiza. Vuelve a hacer tu cambio.
- **…un recibo dice «Presiona «Recalcular» para ver la asistencia de este recibo.».** Ese recibo todavía no tiene el detalle de asistencia: presiona **Recalcular** (con la nómina en borrador).
- **…aparece «Hay … de horas extra por autorizar».** Esas horas no se pagan hasta que las autorices. Presiona **Revisar horas extra**: se abre Asistencias con las fechas de la nómina para autorizarlas o no; luego regresa y presiona **Recalcular**. Si la nómina ya está **Por autorizar**, primero regrésala a borrador. Ve [Horas extra por autorizar](/ayuda/nomina/crear-y-calcular-nomina#horas-extra-por-autorizar).
- **…el Puesto sale «—».** La persona no tiene puesto en su ficha: captúralo en `Editar` → pestaña **Trabajo** y presiona **Recalcular**.
- **…falta alguien en la nómina.** Arriba del detalle aparece **No entraron N personas a esta nómina**: presiona **Ver quiénes y por qué**, corrige lo que dice cada motivo con su enlace y luego **Recalcular para que entren**. Ve [Por qué alguien no entró](/ayuda/nomina/crear-y-calcular-nomina#por-que-alguien-no-entro).
- **…agregas un concepto sin nombre o sin tipo.** El servidor responde «Indica el nombre y si es percepción o descuento.».

## Relacionado

- [Cómo calcula ADAMIA la nómina](/ayuda/nomina/como-se-calcula-la-nomina)
- [Cómo autorizar la nómina y enviar los recibos](/ayuda/nomina/autorizar-y-enviar-recibos)
- [Cómo asignar bonos y descuentos a las personas](/ayuda/nomina/asignar-bonos-y-descuentos)
