---
titulo: Cómo generar el reporte de horas trabajadas
resumen: Genera por persona y periodo las horas trabajadas, programadas, extra dobles y triples, comida y alertas de la Ley Federal del Trabajo, listo para imprimir y firmar.
modulo: reporte-horas
audiencia: [rh, dueno]
pantallas: [/panel/reporte-horas]
palabras: [reporte de horas, horas trabajadas, LFT, ley federal del trabajo, horas extra, dobles, triples, firma, PDF, Excel, periodo de pago, quincena, alertas de ley]
orden: 10
actualizado: 2026-11-30
fuentes: [src/app/panel/reporte-horas/page.jsx, src/app/panel/reporte-horas/FiltrosReporte.jsx, src/app/panel/reporte-horas/TablaResumen.jsx, src/app/panel/reporte-horas/HojaDiaPorDia.jsx, src/app/panel/reporte-horas/ResumenLey.jsx, src/app/panel/registro-asistencia/EditarDiaAsistencia.jsx]
---

## Para qué sirve

El **Reporte de horas** junta, para cada persona y el periodo que elijas:

- Horas **trabajadas** y **programadas**.
- Horas **extra dobles**, **extra triples** y **por autorizar**.
- Su **comida** y cuánto se excedió.
- Las **alertas de la ley** (más de 4 h extra en un día, extra en más de 4 días, jornada de más de 12 h, trabajo en domingo o festivo, etc.).

Cada persona tiene su hoja **día por día**; el **PDF para firmar** trae el espacio para la **firma del empleado** y la **firma de autorización**.

## Quién la usa

Recursos Humanos y el dueño.

## Antes de empezar

Entra a **Control de tiempo → Reporte de horas**. Al entrar ya ves **este mes** de todas las personas.

## Cómo elegir qué ver

1. Cambia los filtros de arriba:
   - **Unidad de negocio**: una o todas.
   - **Puesto**: uno o todos.
   - **Periodo de pago**: Diario, Semanal, Catorcenal, Quincenal, Mensual, Por hora o todos.
   - **Personas**: toca para buscar y marcar a varias y luego **Aplicar selección**. Si no eliges a nadie, se toman todas las del filtro.
   - **Fechas**: por ejemplo **Este mes** o **Semana pasada**.
2. El reporte **se actualiza solo** al cambiar cualquier filtro (no hay botón). Mientras se calcula verás «Actualizando…» junto a las fechas.

![Reporte de horas con los filtros, las tarjetas y el resumen por persona](/ayuda/capturas/reporte-horas/reporte-de-horas.webp "Arriba los totales del periodo; abajo el resumen por persona")

## Cómo leer los totales

Seis tarjetas: **Horas trabajadas** (contra las programadas), **Extra al doble**, **Extra al triple** (en rojo si hay), **Por autorizar** (en ámbar; **Ir a autorizar →** te lleva a Asistencias), **Comida de más** y **Personas con alertas de ley** («1 de 3»; **Ver solo ellas →** deja en la tabla solo a esas personas).

## Cómo leer el resumen por persona

Una fila por persona con **Trabajadas**, **Programadas**, **Diferencia** (trabajadas menos programadas; en ámbar si trabajó de más), **Extra doble**, **Extra triple**, **Por autorizar**, **Comida de más** y sus **Alertas de ley**. Al final, el **Total**.

- Busca por nombre en **Buscar persona**.
- Usa **Todas**, **Con alertas** o **Por autorizar** para ver solo a quienes te interesan.

## Cómo ver el día por día de una persona

Toca **Ver día por día** en su fila: se abre su hoja debajo con **Día**, **Entrada**, **Salida**, **Horas**, **Comida** (su horario y, si se pasó, «+10 min» en ámbar), **Estado** y **Extra / ley**, y el subtotal de cada semana. Solo se abre una a la vez; **Cerrar día por día** la cierra.

## Cómo corregir un día desde el reporte

1. Abre el **día por día** de la persona.
2. Toca el día que quieras revisar (cualquier parte del renglón, o el día en azul con el lápiz).
3. Se abre **el reloj de ese día**, la misma ventana que usas en Asistencias: corrige las checadas, elige el motivo y toca **Guardar**.
4. La ventana se cierra y el reporte **se actualiza al instante**: la hoja de la persona sigue abierta y las tarjetas y el resumen ya traen el cambio.

Con el teclado: pasa con **Tab** a «Corregir Lun 18 ene de …» y oprime **Enter**.

**Cómo se calculan** (abajo) explica las reglas de la Ley Federal del Trabajo: ordinaria máxima por semana, extra máximo 4 h al día en 4 días, horas dobles y triples y jornada máxima de 12 h. Recuerda que **solo cuentan las horas extra autorizadas** en Asistencias.

## Cómo exportar o imprimir

- **Excel**: descarga el reporte con sus columnas (incluida la comida).
- **PDF para firmar**: descarga el PDF con la hoja de cada persona, lista para imprimir y firmar.
- **PDF de su hoja para firmar** (dentro del día por día): el PDF de esa sola persona.

## Preguntas frecuentes

### ¿Por qué hay horas «por autorizar»?

Son horas trabajadas de más que nadie ha autorizado. No se cuentan como extra hasta que se autorizan. Ver [Cómo autorizar o no las horas extra del día](/ayuda/asistencias/autorizar-horas-extra).

### ¿Cuándo una hora extra es doble o triple?

Las primeras horas extra autorizadas de la semana (lunes a domingo) son dobles hasta el tope legal; las que pasan del tope son triples.

### ¿Qué periodo puedo pedir?

Hasta unos tres meses por reporte. Para periodos más largos, genera varios.

### ¿Por qué dice que algunos días «se midieron con el horario actual»?

Porque no hay registro del horario que esa persona tenía esos días; se usó su horario de hoy.

## Qué pasa si…

- **…no hay datos en el periodo:** verás «Sin datos en el periodo».
- **…ninguna persona cumple los filtros:** verás «No hay horas para mostrar · Ninguna persona cumple estos filtros…».
- **…el día no tiene registro en Asistencias** (no checó y no se le capturó nada): la ventana te lo dice y no hay horas que corregir ahí.
- **…ese día ya está en una nómina autorizada:** el reloj no deja guardar y te dice que el dueño debe cancelar esa nómina para corregirlo.
- **…falla la exportación:** verás «No se pudo exportar a Excel» o «No se pudo generar el PDF».

## Relacionado

- [Cómo revisar las horas de la semana contra el límite de la ley](/ayuda/asistencias/horas-de-ley)
- [Cómo autorizar o no las horas extra del día](/ayuda/asistencias/autorizar-horas-extra)
- [Cómo crear y ejecutar un reporte personalizado](/ayuda/reportes-personalizados/crear-y-ejecutar-un-reporte)
