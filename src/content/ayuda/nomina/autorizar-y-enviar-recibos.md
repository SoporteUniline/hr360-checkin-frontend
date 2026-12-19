---
titulo: Cómo autorizar la nómina y enviar los recibos
resumen: Envía la nómina al dueño, autorízala, manda los recibos en PDF por correo para firmar, revisa los envíos, descarga el Excel de pagos y cancela si hace falta.
modulo: nomina
audiencia: [rh, dueno]
pantallas: [/panel/nomina, /panel/nomina/nominas]
palabras: [autorizar nómina, enviar a autorizar, regresar a borrador, recibos por correo, firma del recibo, reintentar envíos, excel de pagos, cancelar nómina, candado, checadas bloqueadas, no puedes cancelar esta nómina, recibos fiscales, CFDI vigentes, cancelación en proceso, ya está en la nómina, nómina duplicada]
orden: 40
actualizado: 2026-12-19
fuentes: [src/app/panel/nomina/[id]/page.jsx, src/lib/nomina/nomina.mjs, src/components/nomina/comun.jsx, src/components/nomina/EditorRecibo.jsx, src/components/nomina/AvisoCfdiVigentes.jsx]
---

## Para qué sirve

Cuando la nómina ya está revisada, Recursos Humanos la envía al dueño de la cuenta. El dueño la autoriza y en ese momento ADAMIA cierra el periodo y le manda a cada persona su recibo en PDF por correo, con un enlace para firmarlo desde el celular.

## Quién la usa

| Acción | Quién |
| --- | --- |
| Enviar a autorizar, Regresar a borrador | Recursos Humanos o el dueño |
| Autorizar y enviar recibos | **Solo el dueño de la cuenta** |
| Cancelar una nómina en borrador o por autorizar | Recursos Humanos o el dueño |
| Cancelar una nómina autorizada | **Solo el dueño de la cuenta** |
| Reintentar envíos, Excel de pagos | Recursos Humanos o el dueño |

> **Ojo:** Los usuarios con acceso (aunque tengan rol Administrador) no pueden autorizar ni cancelar una nómina autorizada. Lo hace la cuenta principal.

## Antes de empezar

- La nómina debe estar en **Borrador** y revisada: [Cómo revisar y ajustar los recibos](/ayuda/nomina/revisar-y-ajustar-recibos).
- Ningún recibo puede tener neto negativo.
- Para que el correo llegue, cada persona necesita un correo en su ficha.

## Cómo enviar la nómina a autorizar (RH)

1. En el detalle de la nómina presiona **Enviar a autorizar**.
2. Lee el aviso «El dueño de la cuenta la revisará y autorizará. Mientras tanto ya no se puede editar; si hace falta, se regresa a borrador.» y presiona **Enviar**.
3. La nómina pasa a **Por autorizar** y verás el letrero «Enviada al dueño de la cuenta para su autorización.».

![Confirmación para enviar la nómina a autorizar](/ayuda/capturas/nomina/enviar-a-autorizar.webp "Al enviarla ya no se puede editar")

Si te diste cuenta de un error después de enviarla, abre el menú **⋯** (Más acciones) junto a los botones del encabezado, elige **Regresar a borrador**, corrige y vuelve a enviarla.

## Cómo autorizar la nómina (dueño)

1. En **Nómina → Nóminas**, el total **Por autorizar** te dice cuántas te esperan. Abre la nómina.
2. Revisa los totales y los recibos. Puedes abrir cualquier recibo en PDF.
3. Presiona **Autorizar y enviar recibos**.
4. Lee la confirmación: «Se cierra el periodo (ya no se podrán editar las checadas de esas fechas) y se envía a cada persona su recibo en PDF por correo para firmarlo.», con el neto total. Presiona **Autorizar**.

![Nómina por autorizar vista por el dueño](/ayuda/capturas/nomina/nomina-por-autorizar.webp "El dueño ve el botón Autorizar y enviar recibos")

![Confirmación para autorizar la nómina](/ayuda/capturas/nomina/autorizar-confirmar.webp "Revisa el neto total antes de autorizar")

## Qué pasa al autorizar

- **Se cierra el periodo.** Ya no se pueden corregir checadas, comidas ni asistencias de esas fechas (ni con el registro masivo). Si alguien lo intenta verá «Esa fecha pertenece a la nómina del … al …, que ya está autorizada. Para corregirla, el dueño debe cancelar esa nómina.».
- **Se cobran los préstamos.** El abono de cada préstamo baja su saldo; cuando llega a cero, el préstamo queda **Pagado**.
- **Se generan y envían los recibos.** Para cada persona se crea su recibo en PDF con folio, se prepara su firma (el enlace dura 30 días) y se le manda por correo con el PDF adjunto y el enlace para firmar. La pantalla se actualiza sola mientras se envían.
- **La persona lo ve en Mi espacio.** En **Mis recibos de pago** puede abrirlo y firmarlo aunque no le haya llegado el correo.

## Cómo revisar los envíos

En una nómina autorizada, la pestaña **Asistencia y pago** tiene la columna **Envío** con el estado de cada recibo:

| Estado | Qué significa |
| --- | --- |
| Enviando… | Se está generando y enviando |
| Enviado | El correo salió con el PDF y el enlace de firma |
| Sin correo | La persona no tiene correo en su ficha; puede firmar desde Mi espacio |
| No se envió | Hubo un problema al generar o enviar |

![Nómina autorizada con el estado de cada envío](/ayuda/capturas/nomina/nomina-autorizada.webp "En una nómina autorizada aparece la columna Envío; si algo falló, Reintentar envíos está en el menú ⋯")

Si algún recibo quedó como **No se envió**, abre el menú **⋯** (Más acciones) del encabezado y elige **Reintentar envíos** (solo aparece cuando hay envíos pendientes o fallidos). Los marcados **Sin correo** no se reintentan: pídele a la persona que firme desde Mi espacio.

## Cómo descargar el Excel de pagos

En el detalle de cualquier nómina abre el menú **⋯** (Más acciones) del encabezado y elige **Excel de pagos**. Se descarga un archivo de Excel con una fila por persona y las columnas **Empleado**, **Banco**, **Cuenta / CLABE**, **Neto**, **Transferencia**, **Efectivo** y **Aviso**. Úsalo para dispersar en tu banco o para tu contador. Solo trae el neto, sin el desglose por concepto: no sirve por sí solo para timbrar en otro sistema.

> **Ojo:** Si una persona tiene más de una cuenta bancaria, el Excel usa la **más reciente** y lo dice en la columna **Aviso**. Revísala antes de pagar.

## Cómo cancelar una nómina

1. En el detalle presiona **Cancelar nómina**.
2. Escribe el **Motivo** (es obligatorio; sin motivo el botón no se activa).
3. Presiona **Cancelar nómina** en la ventana.

![Ventana para cancelar una nómina autorizada](/ayuda/capturas/nomina/cancelar-nomina.webp "Cancelar una nómina pide un motivo")

Según el estado:

- **Borrador o Por autorizar:** «La nómina queda cancelada. Podrás crear otra para esas fechas.»
- **Autorizada (solo el dueño):** «Los recibos quedan cancelados, sus firmas pendientes se anulan y las checadas de esas fechas se pueden volver a corregir.» Además, los abonos de préstamos que se habían cobrado se regresan al saldo (en el historial del préstamo aparecen como «Regresado (nómina cancelada)»).

La nómina cancelada se queda en la lista con estado **Cancelada** y el letrero «Cancelada por … : motivo».

### Si ya timbraste los recibos (CFDI)

Una nómina con recibos fiscales **no se cancela** mientras alguno siga vivo ante el SAT. Al presionar **Cancelar nómina** verás la ventana **«No puedes cancelar esta nómina»** con «Esta nómina tiene recibos fiscales pendientes de cancelación ante el SAT.» y cuántos hay en cada estado:

| Estado | Qué significa |
|---|---|
| Vigentes | Timbrados y activos en el SAT. |
| Cancelación en proceso | Ya pediste cancelarlos y el SAT aún no lo confirma. |
| Cancelados | Ya cancelados ante el SAT (estos no estorban). |
| Sin confirmar | Solo aparece si hay: se están timbrando o no se pudo saber su estado con el SAT. |

Presiona **Revisar recibos fiscales** para ir a **Timbrado** de esa misma nómina, o **Cerrar** para volver. Mientras esté bloqueada **no cambia nada**: ni los recibos, ni los préstamos, ni las firmas.

Solo se puede cancelar cuando **todos** sus recibos fiscales están **cancelados** o **nunca se timbraron**. Cada intento (bloqueado o no) queda registrado con quién, cuándo, el motivo y el resultado.

> **Ojo:** Para corregir a **una sola persona** no hace falta cancelar la nómina: en Timbrado usa **Sustituir** en su recibo (se timbra el correcto y se cancela el anterior), o haz un ajuste en la nómina siguiente. Si **toda** la nómina estaba mal, primero cancela sus recibos fiscales en Timbrado, espera a que el SAT los confirme y luego cancela la nómina.

## Preguntas frecuentes

### ¿Puedo editar una nómina autorizada?

No. Para corregirla, el dueño la cancela, se corrige lo necesario y se crea una nueva nómina de esas fechas. Si ya está timbrada, primero cancela o sustituye sus recibos fiscales (ver «Si ya timbraste los recibos (CFDI)»).

### ¿Qué recibe el empleado por correo?

Un correo con el asunto «Tu recibo de pago del … al …», su **Neto a pagar**, el PDF adjunto y el botón **Revisar y firmar mi recibo** (también puede firmarlo desde Mi espacio). El correo aclara que es un recibo de pago y no es un CFDI.

### ¿Cuánto tiempo tiene para firmar?

El enlace de firma del recibo dura 30 días. Después, la persona verá que ya no tiene un enlace vigente.

### ¿Se puede autorizar si hay préstamos que cambiaron?

ADAMIA revisa antes de autorizar que cada descuento de préstamo siga vigente y no pase del saldo. Si algo cambió verás, por ejemplo, «El préstamo #2 ya no está vigente: recalcula la nómina.». Regresa la nómina a borrador, elige **Recalcular** en el menú **⋯** y vuelve a enviarla. Si alguien registró un abono en efectivo o canceló el préstamo justo mientras autorizabas, verás «El préstamo #N cambió mientras se autorizaba: recalcula la nómina.»: no se autorizó nada y el préstamo quedó como estaba; haz lo mismo.

## Qué pasa si…

- **…un usuario con acceso intenta autorizar.** No ve el botón; si llegara a intentarlo, el servidor responde «Solo el dueño de la cuenta puede hacer esto.».
- **…hay recibos con neto negativo.** No se puede enviar ni autorizar: «Hay recibos con neto negativo: corrígelos antes de continuar.».
- **…alguien de esta nómina también está en otra nómina de fechas que se cruzan.** No se puede enviar ni autorizar ninguna de las dos. Verás, por ejemplo, «Ana Torres ya está en la nómina del 04/01/2027 al 10/01/2027…». Cancela la nómina que sobra (o la que tenga menos avance) y luego envía o autoriza la otra.
- **…presionas «Reintentar envíos» mientras los recibos todavía se están enviando.** Verás «Los recibos de esta nómina ya se están enviando. Espera a que terminen y revisa los envíos.»: nadie recibe el correo dos veces.
- **…cancelas la nómina mientras se envían los recibos.** Los recibos que faltaban ya no se envían; los que ya salieron quedan cancelados y su firma se anula.
- **…alguien más cambió la nómina mientras la veías.** Verás «Alguien más cambió esta nómina. Recarga para ver la versión actual.».
- **…cancelas una nómina autorizada después de que alguien firmó.** Su recibo queda cancelado; las firmas que estaban pendientes se anulan.

## Relacionado

- [Mis recibos de pago (empleados)](/ayuda/nomina/mis-recibos-de-pago)
- [Cómo manejar préstamos a empleados](/ayuda/nomina/prestamos)
- [Cómo crear y calcular una nómina](/ayuda/nomina/crear-y-calcular-nomina)
