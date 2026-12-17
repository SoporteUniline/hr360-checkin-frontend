---
titulo: Candidatos y proceso de selección
resumen: Revisa a tus candidatos de la página o de WhatsApp en tabla o en tablero, muévelos por etapas uno por uno o varios a la vez, deja notas y descártalos con motivo.
modulo: reclutamiento
audiencia: [rh, dueno]
pantallas: [/panel/reclutamiento/candidatos, /panel/reclutamiento/vacantes]
palabras: [candidatos, expediente, etapas, selección, tablero, kanban, mover varios, contrataciones, nuevo, en revisión, entrevista, oferta, descartar, notas, sugerencia del agente, descargar candidatos]
orden: 40
actualizado: 2026-12-17
fuentes: [src/components/reclutamiento/CandidatesView.jsx, src/components/reclutamiento/CandidatePanel.jsx, src/components/reclutamiento/KanbanCandidatos.jsx, src/components/reclutamiento/TablaCandidatos.jsx, src/components/reclutamiento/MoverVarios.jsx, src/components/reclutamiento/ProcesoWhatsapp.jsx, src/components/reclutamiento/RecruitmentModule.jsx, src/lib/reclutamiento/model.js, src/lib/reclutamiento/adaptador.mjs]
---

## Para qué sirve

Todas las personas que se postulan por la página de la vacante o que aceptan el aviso de privacidad por WhatsApp llegan a **Candidatos**. Ahí revisas su expediente y las mueves por etapas hasta contratarlas o descartarlas, en **Tabla** o en **Kanban** (lo que antes era Selección).

## Quién la usa

RH y el dueño. Todo tu equipo ve los mismos candidatos, notas e historial.

## Antes de empezar

Entra a **Talento › Reclutamiento › Candidatos** (todas tus vacantes) o abre una vacante: su primera pestaña es **Candidatos** (solo los de esa vacante, con sus lugares libres).

Las etapas son:

| Etapa | Para qué |
|---|---|
| Nuevo | Acaba de llegar. |
| En revisión | Lo estás evaluando. |
| Entrevista | Tiene o tendrá entrevista. |
| Oferta | Le ofreciste el puesto. Desde aquí se contrata. |
| Contratado | Ya tiene ficha de empleado. Solo se llega con **Contratar**. |
| Descartado | Ya no sigue en el proceso. Se puede regresar. |

## Cómo buscar candidatos

Arriba ves cuántos candidatos hay en cada etapa; toca una etapa para ver solo esa. Abajo filtra por etapa, origen (página de empleo o WhatsApp), vacante y periodo (últimos 7, 30 o 90 días); ordena por más recientes, más antiguos, última actividad, nombre o etapa, y busca por nombre, correo o teléfono. Elige ver 25, 50 o 100 por página. Con **Exportar página** bajas en CSV lo que estás viendo.

Debajo de cada nombre ves su origen: **Página de empleo**, **WhatsApp** o ambos. El botón de cada fila cambia según la etapa: **Abrir**, **Contratar** (en Oferta) o **Ver ingreso** (contratados).

Los filtros quedan en la dirección: si abres a alguien y regresas, o compartes el enlace, se ven igual. Las direcciones de antes siguen funcionando: **Selección** abre la vista Kanban y **Contrataciones** abre Candidatos con Oferta y Contratados.

![Lista de candidatos con filtros y etapas](/ayuda/capturas/reclutamiento/candidatos.webp "Candidatos")

## Cómo revisar el expediente

Abre a un candidato. El expediente tiene tres pestañas:

- **Respuestas**: sus datos de contacto, las respuestas al formulario de la vacante y si mandó currículum. Si llegó por WhatsApp, verás además la **Entrevista del agente por WhatsApp**: calificación, resumen, puntajes (Comunicación, Actitud, Experiencia, Confiabilidad y Disponibilidad) y sus respuestas.
- **Seguimiento**: **Notas del equipo** (internas, el candidato no las ve), sus **Entrevistas** y el **Historial del proceso**.
- **Contratar**: ver [Contratar a un candidato](/ayuda/reclutamiento/contratar).

![Expediente de un candidato con etapa, respuestas y notas](/ayuda/capturas/reclutamiento/expediente.webp "Expediente del candidato")

### Cómo agregar una nota

En **Seguimiento**, escribe en **Agregar una nota** (por ejemplo, «Buen manejo de herramientas administrativas…») y guárdala. Los cambios los ve todo tu equipo. Si intentas salir con una nota sin guardar, te avisa.

## Cómo cambiar la etapa

- En el expediente, usa **Etapa del proceso**.
- En **Kanban**, arrastra la tarjeta a otra columna. A **Descartado** te pide el motivo; a **Contratado** abre **Contratar**. En celular no se arrastra: elige la **Etapa a mostrar** y usa **Mover a…** en cada tarjeta. El tablero muestra hasta 100; si hay más, filtra o usa la tabla.

### Cómo mover o descartar varios a la vez

1. En la tabla, marca la casilla de cada candidato (o la del encabezado para toda la página, hasta 100).
2. Presiona **Mover a…** y elige la etapa, o **Descartar** y escribe un motivo para todos (opcional).
3. Te decimos cuántos se movieron y cuáles se omitieron y por qué: ya estaban en esa etapa, ya fueron contratados o llegaron por WhatsApp y aún no tienen proceso.

Cada uno queda con su historial. Para contratar se va uno por uno, porque **Contratar** crea su ficha de empleado.

El cambio se ve al instante. Cambiar de etapa no le manda correos al candidato.

### Sugerencia del agente

En candidatos de WhatsApp puede aparecer «El agente sugiere pasar a «Entrevista»» con su motivo (por ejemplo, porque ya agendó su entrevista). Presiona **Pasar a Entrevista** para aceptarla con un clic.

### Avisarle por WhatsApp

Si el candidato llegó por WhatsApp, al pasarlo a Oferta, descartarlo o contratarlo aparece **Avisarle por WhatsApp** con un mensaje que puedes editar. Solo se manda al presionar **Enviar aviso**. Si pasaron más de 24 horas desde su último mensaje, WhatsApp solo permite mandarle la plantilla de seguimiento (**Enviar plantilla**).

## Cómo descartar

1. Elige la etapa **Descartado** (o usa **Descartar** desde el chat).
2. Escribe un **Motivo (opcional)**: solo lo ve tu equipo y queda en el historial.
3. Presiona **Descartar**.

En candidatos de WhatsApp, además el agente deja de entrevistarlo; si vuelve a escribir, la conversación te pedirá atención. Para regresarlo, elige otra etapa.

## Candidatos de WhatsApp que aún no aceptan el aviso

Se ven en solo lectura: «Aún no acepta el aviso de privacidad; su conversación sigue en la bandeja de WhatsApp». Cuando lo acepta entra al proceso como **Nuevo**. Si aceptó pero no tiene proceso, presiona **Iniciar proceso**. Con **Abrir conversación** vas a su chat.

## Preguntas frecuentes

### ¿Puedo mover a alguien a «Contratado» desde el tablero?

No. Contratado solo se alcanza con **Contratar**, porque crea su ficha de empleado. En el tablero, soltarla en Contratado (o elegir **Contratar…**) abre **Contratar**.

### ¿El candidato ve mis notas?

No. Las notas son internas.

## Qué pasa si…

### …no se pudo cambiar la etapa

Verás «No se pudo cambiar la etapa.» y la tarjeta regresa a su lugar. Intenta de nuevo.

### …el candidato ya está contratado

Su etapa ya no se puede cambiar.

### …un candidato de WhatsApp no se puede mover

Si aún no acepta el aviso de privacidad no tiene proceso: aparece con su etapa, pero solo se abre. Cuando acepta (o presionas **Iniciar proceso**) ya se mueve como cualquier otro.

### …moví varios y algunos no cambiaron

Verás cuáles se omitieron y por qué. Los demás sí se movieron.

## Relacionado

- [Contratar a un candidato](/ayuda/reclutamiento/contratar)
- [Conversaciones de WhatsApp](/ayuda/reclutamiento/conversaciones-de-whatsapp)
- [Agenda de entrevistas](/ayuda/reclutamiento/agenda-de-entrevistas)
