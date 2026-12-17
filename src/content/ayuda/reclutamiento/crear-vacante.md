---
titulo: Cómo crear una vacante
resumen: En tres pasos captura los datos del puesto, arma su cuestionario (página, WhatsApp y entrevista) y decide los avisos antes de publicar.
modulo: reclutamiento
audiencia: [rh, dueno]
pantallas: [/panel/reclutamiento/vacantes, /panel/reclutamiento/catalogos]
palabras: [crear vacante, nueva vacante, puesto, sueldo, modalidad, sucursal, formulario de postulación, cuestionario, preguntas, escala, borrador, catálogos, avisos]
orden: 10
actualizado: 2026-12-17
fuentes: [src/components/reclutamiento/VacancyWizard.jsx, src/components/reclutamiento/cuestionario/ListaCuestionario.jsx, src/components/reclutamiento/cuestionario/EditorPregunta.jsx, src/components/reclutamiento/VacanciesView.jsx, src/components/reclutamiento/CatalogDialog.jsx, src/components/reclutamiento/ModalidadDialogs.jsx, src/lib/reclutamiento/model.js]
---

## Para qué sirve

La vacante es la base de todo: de ella salen su página pública con formulario, su lugar en la bolsa de trabajo, su enlace de WhatsApp y los datos con los que el agente contesta dudas. Se crea con un asistente de tres pasos y puedes guardarla como borrador.

## Quién la usa

RH y el dueño.

## Antes de empezar

- Entra a **Talento › Reclutamiento › Vacantes** y presiona **Nueva vacante** (o **Crear vacante** si aún no tienes).
- Revisa tus **Catálogos** (**Configuración › Talento › Catálogos de reclutamiento**): las sucursales y las modalidades. Vienen Presencial, Híbrida y Remota; con **Agregar modalidad** creas otra (por ejemplo, «En campo») y decides si requiere sucursal. Las tuyas (marcadas **Propia**) se editan con el lápiz y se eliminan con el bote; si alguna vacante la usa no se puede eliminar y verás con cuántas. Las base no se cambian.

## Cómo crear una vacante

El asistente tiene tres pasos:

1. **Datos del puesto**: nombre, modalidad, sucursal, jornada, lugares, fecha de cierre, sueldo y descripción.
2. **Cuestionario**: las preguntas de la vacante y dónde se hace cada una (página, WhatsApp o entrevista).
3. **Publicación**: revisa la vista previa, decide los avisos y presiona **Publicar vacante** (o **Guardar borrador**).

Cada paso, en detalle:

### Paso 1 · Datos del puesto

1. **Nombre del puesto** (obligatorio), por ejemplo «Auxiliar administrativo».
2. **Modalidad** (obligatoria).
3. **Sucursal**: obligatoria si la modalidad la requiere; en remota puedes omitirla. La ubicación pública se toma de esta sucursal.
4. **Tipo de jornada**: Tiempo completo, Medio tiempo, Por proyecto o Prácticas profesionales.
5. **Lugares disponibles** (obligatorio).
6. **Fecha de cierre · opcional**: después de esta fecha la página de la vacante deja de recibir postulaciones.
7. **Sueldo**: marca **Mostrar rango de sueldo mensual** y escribe **Desde · MXN al mes** y **Hasta · opcional**, en pesos mexicanos. Si no lo marcas, la página dice que el sueldo no se publica.
8. **Acerca del puesto** (obligatorio): cuenta qué hará la persona, qué necesita y qué ofrece tu empresa. El editor permite títulos, listas, negritas y cursivas.

![Asistente para crear vacante, paso Datos del puesto](/ayuda/capturas/reclutamiento/crear-vacante.webp "Crea tu próxima vacante en tres pasos")

> **Consejo:** Lo que escribas en **Acerca del puesto**, el sueldo, la dirección y la jornada es lo que el agente de WhatsApp usa para contestar dudas. Mientras más claro, mejor contesta.

### Paso 2 · Cuestionario

Una sola lista de preguntas para la página de la vacante, la bolsa de trabajo, el asistente de WhatsApp y la entrevista:

- Siempre se piden **Nombre completo**, **Correo electrónico**, **Teléfono** y **Currículum**; no hace falta agregarlos.
- Con **Agregar pregunta** escribes la pregunta y eliges el **Tipo de respuesta**: Texto corto, Texto largo, Sí / No, Una opción, Varias opciones, Número, Fecha o Archivo (solo por WhatsApp).
- En **Se pregunta en** marca **Página**, **WhatsApp** y/o **Entrevista**. Si va por WhatsApp puedes escribir **Cómo la dice el asistente**.
- En **Uso** elige **Dato** (solo informa), **Filtro** (descarta o alerta según la respuesta) o **Se califica** (con la escala que tú elijas).
- Ordénalas con **Subir** y **Bajar**.

Límites: 30 preguntas en la página (contando las 4 fijas), 20 por WhatsApp y 8 filtros. Detalle en [Cuestionario de la vacante](/ayuda/reclutamiento/entrevista-y-requisitos).

### Paso 3 · Publicación

1. Revisa **Así está quedando tu vacante**: una vista previa de su página.
2. En **Avisos de nuevas postulaciones** decide:
   - **Avisar al equipo**: manda un correo por cada postulación al **Correo de tu equipo** (sin correo propio, llega al de tu empresa).
   - **Confirmar recepción al candidato**: le manda un correo de confirmación.
3. Presiona **Publicar vacante** o **Guardar borrador**.

Al publicar sale «Vacante publicada. Ya recibe postulaciones.». Sigue con [Publicar y compartir la vacante](/ayuda/reclutamiento/publicar-y-compartir-vacante).

## Preguntas frecuentes

### ¿Puedo guardar a medias?

Sí. Con **Guardar borrador** basta el nombre del puesto. Para publicar, todo lo obligatorio debe estar completo.

### ¿Puedo cambiar las preguntas después de publicar?

Sí, en **Configuración › Cuestionario** de la vacante. Si cambias el texto, el tipo, las opciones, la regla o la escala de una pregunta se crea una versión nueva; lo que ya respondieron conserva la versión de ese momento.

### ¿Las preguntas de la página son las mismas que hace el agente de WhatsApp?

Sí: ahora es una sola lista. Cada pregunta dice si va en la página, en WhatsApp o en la entrevista. Ver [Cuestionario de la vacante](/ayuda/reclutamiento/entrevista-y-requisitos).

## Qué pasa si…

### …sale «Revisa los campos señalados antes de publicar»

Falta algo obligatorio (título, modalidad, sucursal si aplica, descripción, lugares, sueldo válido o una fecha de cierre pasada). Los campos con error se marcan.

### …intento salir con cambios

Te pregunta «¿Salir sin guardar los cambios?».

### …no aparece mi sucursal

Dala de alta en tus sucursales (Catálogos › Unidades de negocio) y vuelve a abrir el asistente.

## Relacionado

- [Publicar y compartir la vacante](/ayuda/reclutamiento/publicar-y-compartir-vacante)
- [Entrevista y requisitos del agente](/ayuda/reclutamiento/entrevista-y-requisitos)
- [Reclutamiento: visión general](/ayuda/reclutamiento)
