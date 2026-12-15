---
titulo: Cómo importar desde Excel
resumen: Da de alta a muchas personas, actualiza datos de muchas a la vez o carga sus saldos de vacaciones con una plantilla de Excel, revisando cada fila antes de guardar.
modulo: empleados
audiencia: [rh, dueno]
pantallas: [/panel/empleados, /panel/empleados/importar]
palabras: [importar, excel, xlsx, carga masiva, plantilla, zip, fotos, alta masiva, migrar, actualizar, sueldos, vacaciones, saldos, revisar]
orden: 40
actualizado: 2026-12-04
fuentes: [src/app/panel/empleados/importar/ImportarExcelPagina.jsx, src/lib/importarExcel.mjs, src/app/panel/empleados/page.jsx]
---

## Para qué sirve

Si vas a empezar a usar ADAMIA, contrataste a varias personas o necesitas cambiar el sueldo u horario de muchas, no tienes que hacerlo una por una. Descargas una plantilla de Excel, la llenas y la subes. **Antes de guardar revisas cada fila**: lo que está bien entra y lo que tiene errores te lo explicamos.

Hay tres tipos de importación:

| Tipo | Para qué |
| --- | --- |
| **Empleados nuevos** | Alta de muchas personas con su horario, sueldo y, si quieres, sus fotos en un ZIP. |
| **Actualizar empleados** | Cambiar sueldo, puesto, horario y otros datos de muchas personas que ya están en ADAMIA. |
| **Saldos de vacaciones** | Cargar cuántos días de vacaciones ya tomó cada persona en su periodo actual. |

## Quién la usa

Recursos Humanos y el dueño. Los empleados no tienen acceso.

## Antes de empezar

- Elige una **empresa específica** en el filtro **Unidad de negocio** de la pantalla Empleados. Con **Todas las empresas** el botón `Importar empleados` está desactivado.
- Usa **siempre la plantilla que descargas de ADAMIA** para el tipo que elegiste: trae los catálogos de tu empresa (y, en actualizar y vacaciones, a tus empleados ya llenos).

## Cómo importar en cuatro pasos

1. Entra a **Personas › Empleados** y toca `Importar empleados`. Se abre **Importar desde Excel**.
2. Arriba elige qué quieres importar: **Empleados nuevos**, **Actualizar empleados** o **Saldos de vacaciones**.
3. **Descargar plantilla:** toca `Descargar plantilla`. La plantilla trae una hoja **Instrucciones**, la hoja para llenar y una hoja con las **listas** de tu empresa.
4. **Subir archivo:** llena la plantilla, toca `Elegir Excel` y elige tu archivo `.xlsx`. En empleados nuevos también puedes subir las fotos con `Fotos (ZIP)`.
5. **Revisar:** ADAMIA revisa el archivo y te muestra cada fila en verde (**Lista**), ámbar (**Aviso**) o rojo (**Error**). **Nada se ha guardado todavía.** Usa los filtros **Todas**, **Con error**, **Con aviso** y **Listas**. La celda con el problema se marca en rojo y debajo del estado ves el motivo.
6. **Importar:** toca el botón azul (`Importar N filas`, `Guardar cambios de N empleados` o `Guardar N saldos`). Entran solo las filas correctas; las que tienen error no se guardan.
7. Si quedaron filas con error, toca `Descargar filas con error (.xlsx)`: te llega la misma plantilla solo con esas filas y una columna **Motivo**. Corrígelas y súbela otra vez.

![Importar desde Excel: tipos, pasos y la revisión de empleados nuevos](/ayuda/capturas/empleados/importar-empleados.webp "Cada fila en verde o rojo antes de guardar")

## Empleados nuevos

- Llena una fila por persona, a partir de la primera fila en blanco. Las 2 filas grises son de ejemplo: se ignoran solas.
- **Puesto** y **Turno** se eligen de la lista de tu empresa. Si eliges un turno, no hace falta escribir días y horas.
- Para las fotos, nombra cada foto con el **correo exacto** del empleado, por ejemplo `juan@empresa.com.jpg`, y súbelas en un `.zip` (máximo 20 MB).
- Al importar, las personas nuevas se mandan a los relojes checadores en una sola pasada.

Los **errores** más comunes (la fila no entra):

| Mensaje | Cómo se corrige |
| --- | --- |
| Falta «…» | Llena la columna obligatoria que indica. |
| «Correo» no tiene un formato válido | Revisa que tenga @ y dominio, sin espacios. |
| El correo está duplicado dentro del mismo archivo | Cada persona necesita su propio correo. |
| El correo ya está registrado como empleado / como usuario | Esa persona ya existe; búscala en Empleados (también en Inactivos). |
| El puesto «…» no existe en el catálogo de esta empresa | Elige un puesto de la lista o créalo primero en Catálogos. |
| Falta «Días Laborales», «Hora de Entrada» u «Hora de Salida» (o selecciona un «Turno») | Pon el horario o elige un turno de la lista. |
| «Hora de Entrada» debe tener formato HH:mm (24h) | Escribe las horas como 09:00 o 18:30. |
| «Fecha de Ingreso» no es una fecha válida (usa DD/MM/AAAA) | Escribe la fecha como 04/03/2024. |
| «CURP» debe tener 18 caracteres / «RFC» entre 12 y 13 / «NSS» 11 dígitos | Corrige la longitud. |
| Falta «Banco» porque se capturó información bancaria | Si pones número de cuenta, también pon el banco. |

Los **avisos** no impiden importar la fila; solo te piden revisar algo: el código (NIP), la CURP, el RFC o el NSS ya los tiene otra persona, la sucursal o el departamento no están en tu catálogo (se guardan como texto nuevo), no hay fecha de ingreso (se usa la de hoy), se usará el horario del turno o no hay foto con ese correo en el ZIP.

## Actualizar empleados

- La plantilla sale con tus **empleados activos y sus datos de hoy**. Cambia solo las celdas que quieras actualizar.
- El **ID ADAMIA** identifica a cada persona: esa columna, el nombre y el NIP están bloqueados (🔒).
- Puedes cambiar: puesto, departamento, sucursal, teléfono, correo de notificaciones, turno o días y horas, periodo y forma de pago, sueldo, porcentaje, cuenta bancaria y método de chequeo.
- **Lo que dejes igual no se toca.** Una celda **vacía tampoco borra nada**: se conserva el dato que ya tiene (te sale un aviso).
- En la revisión ves cada cambio como **Antes → Después**. Los cambios se guardan **igual que al editar la ficha** de cada persona (con su historial de horario y la sincronización con los relojes).
- Para pasar a alguien de un turno a un horario propio, borra el **Turno** y escribe **Días Laborales** y horas. «Varía» en una hora quiere decir que su horario cambia por día: déjalo así o edítalo en su ficha.

![Actualizar empleados: cada cambio como antes y después](/ayuda/capturas/empleados/importar-actualizar.webp "Solo se guardan las celdas que cambiaste")

| Mensaje | Qué significa |
| --- | --- |
| No encontramos a nadie con el ID … en esta empresa | El ID no es de esta empresa o se cambió. Usa las filas que trae la plantilla. |
| «…» no está en tus puestos | Elige un puesto de la lista o créalo primero. |
| «…» debe ser uno de: … | Elige un valor de la lista. |
| El sueldo sube … veces. ¿Es correcto? (aviso) | Revisa que no sobre o falte un cero. |
| «…» cambió en ADAMIA después de descargar la plantilla | Alguien lo cambió mientras tanto. Descarga una plantilla nueva. |

## Saldos de vacaciones

- La plantilla sale con tus empleados activos, su **fecha de ingreso**, **antigüedad**, **periodo actual** y los **días del periodo** (por la ley de vacaciones dignas, o por la tabla de tu empresa si da más). Esas columnas no se cambian.
- En **Ya tomados en su periodo actual** escribe el **TOTAL** de días que ya tomó desde su último aniversario. Ya viene con lo que ADAMIA tiene hoy.
- **Solo se guarda la diferencia** con lo que ADAMIA ya tiene, como un ajuste de vacaciones. Nada se borra del historial, y subir el mismo archivo dos veces no carga nada de más. En la revisión ves **Se guarda** (por ejemplo «+3 días tomados») y el **Saldo** que le queda en el periodo.
- No puedes poner menos de lo que ADAMIA ya registra en el periodo (permisos y solicitudes aprobadas): eso se corrige en **Vacaciones**.
- Es **error** si tomó más días de los que le tocan. Es **aviso** si aún no cumple su primer año: sus días se cargan en su aniversario.

![Saldos de vacaciones: días del periodo, ya tomados y saldo](/ayuda/capturas/empleados/importar-vacaciones.webp "Solo se guarda la diferencia")

## Preguntas frecuentes

### ¿Se guarda algo al subir el archivo?

No. Subir el archivo solo lo revisa. Se guarda hasta que tocas el botón azul.

### ¿Puedo dar de alta y actualizar en el mismo archivo?

No. Usa **Empleados nuevos** para altas y **Actualizar empleados** para cambiar a quienes ya existen.

### ¿Les llega su contraseña para la app?

No automáticamente. Genera su contraseña desde la llave de **Acciones**. Ve [Cómo cambiar la contraseña de un empleado](/ayuda/empleados/contrasena-del-empleado).

## Qué pasa si…

- **…subo un archivo que no es la plantilla:** verás un mensaje que te pide descargar la plantilla de ese tipo desde ADAMIA.
- **…dejo filas de ejemplo o vacías:** se ignoran.
- **…el ZIP está dañado:** las personas se importan, pero ninguna foto se asocia. Vuelve a comprimir las fotos o cámbialas en cada ficha.
- **…una fila falla al guardarse:** aparece en el resultado con su número de fila; las demás sí se guardan.

## Relacionado

- [Cómo dar de alta a un empleado](/ayuda/empleados/dar-de-alta)
- [Sincronizar con reloj](/ayuda/empleados/sincronizar-con-reloj)
- [Empleados: tu plantilla en una sola pantalla](/ayuda/empleados)
