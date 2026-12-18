---
titulo: Cuestionario, requisitos y sucursales de una vacante
resumen: Arma una sola lista de preguntas para la página, el asistente de WhatsApp y la entrevista; decide qué respuestas descartan o alertan, cómo se califica, los requisitos y las sucursales.
modulo: reclutamiento
audiencia: [rh, dueno]
pantallas: [/panel/whatsapp, /panel/reclutamiento/vacantes]
palabras: [cuestionario, juntar preguntas, escala, estrellas, caritas, calificar, preguntas de filtro, entrevista por whatsapp, descarta, alerta, requisitos, edad, experiencia, escolaridad, turno, zona, sucursal más cercana, ubicar en mapa, sugerir con ia, generar entrevista con ia]
orden: 70
actualizado: 2026-12-17
fuentes: [src/components/reclutamiento/cuestionario/ListaCuestionario.jsx, src/components/reclutamiento/cuestionario/EditorPregunta.jsx, src/components/reclutamiento/cuestionario/Escala.jsx, src/lib/reclutamiento/cuestionario.mjs, src/components/whatsapp/SugerenciasIA.jsx, src/components/whatsapp/EditorRequisitos.jsx, src/components/whatsapp/SucursalesVacante.jsx, src/components/whatsapp/UbicacionSucursal.jsx, src/components/whatsapp/EnlacesVacantes.jsx, src/lib/whatsapp/entrevista.mjs, src/lib/whatsapp/requisitos.mjs]
---

## Para qué sirve

Cada vacante tiene un **Cuestionario**: una sola lista de preguntas para la página de la vacante, la bolsa de trabajo, el asistente de WhatsApp y la entrevista. Cada pregunta dice dónde se hace, para qué sirve (dato, filtro o se califica) y, si se califica, con qué escala. También puedes indicar los **requisitos** del puesto y las **sucursales** que el agente puede proponer.

## Quién la usa

RH y el dueño.

## Antes de empezar

Abre la vacante en **Reclutamiento › Vacantes** y entra a **Configuración › Cuestionario**. También desde **Conversaciones (WhatsApp) › ⋮ › Enlaces de vacantes**: cada vacante abierta tiene **Cuestionario**, **Requisitos**, **Agenda** y **Sucursales**.

## Cómo armar el cuestionario

1. Presiona **Agregar pregunta**.
2. Escribe la pregunta y elige el **Tipo de respuesta**: Texto corto, Texto largo, Sí / No, Una opción, Varias opciones, Número, Fecha o Archivo (solo por WhatsApp).
3. En **Se pregunta en** marca **Página** (la llena el candidato al postularse), **WhatsApp** (la hace el asistente) y/o **Entrevista** (la hace RH). Si va por WhatsApp puedes escribir **Cómo la dice el asistente**; si lo dejas vacío usa el mismo texto.
4. Elige el **Uso**:
   - **Dato**: solo informa. Puedes marcarla **Obligatoria** u opcional.
   - **Filtro**: en **Sí / No** y **Una opción** marca las **Respuestas que descartan** y las **Respuestas que generan alerta**; en **Número** escribe el rango aceptado. Hoy la regla la aplica el asistente de WhatsApp.
   - **Se califica**: escribe **Qué buscar** (guía para quien califica) y arma la escala en **Cómo se califica**: estilo (Números, Estrellas, Caritas, Puntos o Solo etiquetas), de 2 a 10 **Niveles** y el nombre de cada nivel. Puedes usar una escala guardada o marcar **Guardar como escala de la empresa**. Si va por WhatsApp, puedes dejar que **el asistente sugiera una calificación; RH decide**.
5. Presiona **Agregar** (o **Guardar**). Se guarda al momento.
6. Ordena con **Subir** y **Bajar**. Para quitar una, ábrela y presiona **Quitar pregunta**: se deja de preguntar y lo que ya respondieron se conserva.

Límites: 30 preguntas en la página (contando nombre, correo, teléfono y CV), 20 por WhatsApp y 8 filtros; por WhatsApp, hasta 10 opciones por pregunta.

Si cambias el texto, el tipo, las opciones, la regla o la escala de una pregunta se crea una **versión** nueva: lo ya respondido se queda con la versión anterior.

> **Consejo:** Al guardar, ADAMIA recalcula la calificación de los candidatos de WhatsApp de esa vacante con las reglas nuevas.

### La primera vez: tus dos listas se juntan

Si la vacante ya tenía «Formulario de postulación» y «Preguntas de la entrevista», al abrir el Cuestionario se vuelven una sola lista. Las preguntas idénticas se juntan solas. Si dos se parecen, verás el aviso con **Juntar en una** (el candidato la contesta una sola vez) o **Dejar separadas** (el aviso ya no vuelve).

### Copiar y sugerir

- **Copiar de otra vacante** agrega sus preguntas al final; luego puedes editarlas.
- **Sugerir con IA** y **Generar entrevista con IA** proponen preguntas para WhatsApp; las que elijas se agregan al cuestionario. Adamia AI solo ve los datos de la vacante y cada sugerencia usa créditos.

## Cómo poner requisitos

1. Presiona **Requisitos** en la vacante.
2. Presiona **Agregar requisito** y elige: **Edad**, **Experiencia mínima** (años), **Escolaridad mínima**, **Turno** (matutino, vespertino, nocturno, mixto, fin de semana) o **Zona** (municipios, colonias o estados separados por comas).
3. En **De dónde se toma el dato** deja **Automático** o elige la pregunta de la entrevista de la que sale.
4. Cada requisito puede estar **Activo** o **Pausado**.
5. Presiona **Guardar requisitos**.

En la ficha de cada candidato verás **Requisitos de la vacante** con **Cumple**, **No cumple** o **Falta dato**.

> **Importante:** Los requisitos **nunca rechazan** a nadie: son una alerta para que tú decidas. La Ley Federal del Trabajo (art. 133) prohíbe filtrar por edad; solo una norma que lo exija lo permite. Por eso la edad mayor de 18 o cualquier edad máxima pide el **Fundamento legal (obligatorio)** (por ejemplo, «Licencia federal de la SCT exige 21 años»).

![Editor de requisitos de la vacante](/ayuda/capturas/reclutamiento/requisitos.webp "Requisitos: alerta, nunca rechazo")

## Cómo elegir las sucursales que propone el agente

El agente puede proponer al candidato las 3 sucursales más cercanas a la colonia o ciudad que le diga.

1. Presiona **Sucursales** en la vacante.
2. Deja **Todas las sucursales** o, en **O elige cuáles**, marca las que aplican.
3. Presiona **Guardar**. Verás «Guardado. El agente propondrá solo estas sucursales.».

Cada sucursal dice **Ubicada** o **Sin ubicar**. Una sucursal sin ubicar no se puede proponer.

### Cómo ubicar una sucursal

1. Ve a **Catálogos → Unidades de negocio** y edita la sucursal.
2. Escribe el domicilio completo.
3. En **Ubicación en el mapa** presiona **Ubicar en mapa**. Revisa el punto; si hace falta corrige la **Latitud** y la **Longitud**.
4. Presiona **Guardar ubicación**. Verás «Ubicación guardada. El agente ya puede proponer esta sucursal.».

![Ubicación de una sucursal en el mapa](/ayuda/capturas/reclutamiento/ubicar-sucursal.webp "Ubicar la sucursal para proponer la más cercana")

## Preguntas frecuentes

### ¿Qué pasa con la ubicación del candidato?

Solo se guarda el texto de colonia o ciudad que escribió y la sucursal que eligió. No se guardan sus coordenadas.

### ¿Si una respuesta descarta, el agente le dice que fue rechazado?

No. Agradece con amabilidad, cierra y puede sugerirle otra vacante de tu empresa.

### ¿Puedo cambiar las preguntas con candidatos en proceso?

Sí. Las calificaciones de WhatsApp se recalculan con las reglas nuevas y cada respuesta conserva la versión de la pregunta que contestó.

## Qué pasa si…

### …sale «Máximo 8 preguntas de filtro por WhatsApp»

Ya tienes 8. Cambia alguna a **Dato** o quítala de WhatsApp.

### …la vacante no tiene preguntas

El agente igual platica con el candidato, pero sin tus preguntas de filtro: agrégalas para que la calificación refleje lo que pide el puesto.

### …una pantalla de antes dice «Esta vacante ya usa el Cuestionario»

Esa vacante ya se edita en **Configuración › Cuestionario**; ahí están todas sus preguntas.

### …dice que falta configurar el mapa

Mientras tanto puedes escribir la latitud y la longitud a mano (cópialas de Google Maps).

## Relacionado

- [El agente de WhatsApp](/ayuda/reclutamiento/agente-de-whatsapp)
- [Agenda de entrevistas](/ayuda/reclutamiento/agenda-de-entrevistas)
- [Base de conocimiento](/ayuda/reclutamiento/base-de-conocimiento)
