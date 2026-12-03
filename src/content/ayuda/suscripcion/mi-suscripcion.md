---
titulo: Mi suscripción, facturas y pagos
resumen: Consulta lo que pagas este mes y por qué (empleados, módulos, precio especial y cupón), tu estado de cuenta, las facturas pendientes y pagadas y paga en línea.
modulo: suscripcion
audiencia: [dueno]
pantallas: [/panel/mi-suscripcion]
palabras: [suscripción, suscripcion, mensualidad, factura, facturas, pagar, estado de cuenta, adeudo, saldo pendiente, plan, renovar, suspendido, stripe, desglose, precio, precio especial, cupón, cupon, descuento, módulos, próximo cobro]
orden: 10
actualizado: 2026-12-03
fuentes: [src/app/panel/mi-suscripcion/page.jsx, src/components/SubscriptionRequiredView.jsx, src/app/panel/layout.jsx]
---

## Para qué sirve

En **Mi suscripción** ves cuánto pagas por ADAMIA este mes y por qué, si estás al corriente, tus facturas y tus pagos. Desde aquí puedes pagar en línea las facturas pendientes.

## Quién la usa

**Solo el dueño de la cuenta.** Un usuario con acceso ve «Solo para el dueño de la cuenta». En la app de ADAMIA esta sección no aparece en el menú: consúltala desde el navegador.

## Antes de empezar

Entra por **Configuración › Cuenta › Mi suscripción**. Esta pantalla siempre está disponible, aunque la suscripción esté vencida.

## Cómo leer lo que pagas este mes

Arriba de todo está **Lo que pagas este mes**:

| Dato | Qué significa |
| --- | --- |
| Total del mes | Lo que se cobra este mes con tus empleados de hoy |
| Próximo cobro | El día de tu siguiente factura mensual (el día 1) |
| Precio | **Lista general** o **Especial hasta** la fecha en que termina tu precio especial |
| Cupón | El código que tienes y cuántos meses le quedan |

Debajo, la tabla del desglose:

- **Empleados activos** × su precio.
- **Empleados archivados (Inactivo y Baja)** × su precio, que es menor: guardan su expediente e historial.
- Cada **módulo con costo** que tienes activo (los incluidos no aparecen).
- **Cupón** con el descuento en verde y el signo −.
- **Total del mes**.

> **Consejo:** Si das de alta a alguien a mitad de mes, se cobra solo la parte proporcional del mes. Los precios son en MXN, más IVA si aplica.

## Cómo leer tu estado de cuenta

![Estado de cuenta de Mi suscripción](/ayuda/capturas/suscripcion/mi-suscripcion.webp "Arriba el estado financiero; abajo el resumen de tu suscripción")

Arriba tienes cuatro datos:

| Dato | Qué significa |
| --- | --- |
| Estado financiero | **Al corriente**, **Con adeudo**, **En segundo adeudo** o **Suspendido** |
| Saldo pendiente | Lo que debes hoy |
| Total pagado | Todo lo que has pagado |
| Facturas pendientes | Cuántas facturas faltan de pagar |

En **Resumen de suscripción** ves: Empresa, Contrato, Estado empresa, Estado contrato, **Mensualidad actual**, **Vencimiento**, **Empleados Activos**, **Empleados archivados (Inactivo y Baja)**, **Tarifa mensual por Activo**, **Tarifa mensual por archivado** y Origen.

> **Consejo:** En el resumen ves por separado cuántas personas tienes activas y cuántas archivadas (inactivas o dadas de baja), y la tarifa mensual de cada tipo. Si tienes dudas sobre tu mensualidad, escríbele al equipo de ADAMIA.

## Cómo pagar una factura pendiente

1. Si tienes facturas pendientes aparece el recuadro **Tienes facturas pendientes**.
2. Presiona **Pagar $…** en la factura. Se abre la página de pago segura de Stripe en otra pestaña.
3. Paga con los medios que te ofrezca la página.
4. Regresa y presiona **Actualizar** para ver el cambio.

Si ya pagaste por transferencia, espera a que ADAMIA aplique tu pago; aparecerá en **Pagos registrados**.

## Cómo consultar tus facturas y pagos

![Facturas y pagos registrados](/ayuda/capturas/suscripcion/facturas-y-pagos.webp "Cada factura con su periodo, estado y botones para pagar, ver o descargar")

En **Facturas** ves cada una con **Periodo**, **Concepto**, **Estado**, **Vencimiento** y **Total**. En **Acciones**:

- **Pagar** (si está Pendiente o Vencida) o **Ver** (si ya está pagada) abre la factura en línea;
- **PDF** descarga la factura.

| Estado de la factura | Qué significa |
| --- | --- |
| Pendiente | Por pagar, aún no vence |
| Vencida | Pasó su fecha de vencimiento |
| Pagada Stripe | Pagada en línea |
| Pagada Externa | Pagada por otro medio (por ejemplo, transferencia) |
| Cancelada | Ya no se cobra |

En **Pagos registrados** ves **Fecha**, **Método**, **Referencia**, **Periodo** y **Monto** de cada pago.

## Preguntas frecuentes

### ¿Qué es un precio especial?

Un precio que ADAMIA acordó solo con tu empresa. Reemplaza el precio de la lista general mientras esté vigente; cuando termina, pagas la lista general. Las facturas que ya se hicieron no cambian.

### ¿Cómo funciona un cupón?

Se aplica encima de tu precio (el de la lista o tu precio especial) durante los meses que diga el cupón. En **Cupón** ves cuántos meses le quedan.

### ¿Si cambian los precios, cambian mis facturas pasadas?

No. Un precio nuevo se aplica desde su fecha y en la siguiente factura. Las facturas pasadas nunca cambian.

### ¿Dónde cambio mi plan o agrego módulos?

En **Configuración › Cuenta › Módulos**, con el botón **Contratar** de cada módulo. Ve [Cómo encender o apagar módulos](/ayuda/modulos/encender-y-apagar-modulos).

### ¿Los créditos de Adamia AI se pagan aquí?

No. Los créditos de Adamia AI se recargan aparte en **Configuración › Cuenta › Créditos de Adamia AI**.

## Qué pasa si…

- **…tu empresa no tiene contrato activo.** Al entrar al panel verás «Suscripción Requerida» y el botón **Renovar ahora**, que abre WhatsApp con ADAMIA. Mi suscripción y Seguridad siguen disponibles. En la app se muestra «Acceso restringido».
- **…no tienes ninguna contratación registrada.** Verás «No tienes ninguna contratación registrada.».
- **…la pantalla no carga.** Verás «Error al cargar tu estado de cuenta.». Presiona **Actualizar** o intenta más tarde.

## Relacionado

- [Créditos de Adamia AI](/ayuda/creditos-ia/creditos-de-adamia-ai)
- [Cómo encender o apagar módulos](/ayuda/modulos/encender-y-apagar-modulos)
