---
titulo: Categorías del expediente — cómo ordenarlas y administrarlas
resumen: Las categorías de los documentos del expediente de cada empleado: créalas, cámbiales nombre, color o descripción, desactívalas y ponlas en el orden que quieras.
modulo: catalogos
audiencia: [rh, dueno]
pantallas: [/panel/catalogos/categorias-expediente]
palabras: [categorías del expediente, expediente digital, documentos del empleado, orden, ine, contrato, constancias, desactivar categoría, catálogo, cuántos documentos]
orden: 65
actualizado: 2026-12-03
fuentes: [src/app/panel/catalogos/categorias-expediente/page.jsx, src/app/panel/catalogos/categorias-expediente/CategoriaExpedienteFormDialog.jsx, src/app/panel/catalogos/categorias-expediente/CategoriaExpedienteDeleteDialog.jsx, src/app/panel/catalogos/categorias-expediente/rutas.js, src/app/panel/panel-empleado/components/PanelEmpleadoDocumentos.jsx, src/lib/expedienteApi.js]
---

## Para qué sirve

Las **categorías del expediente** ordenan los documentos que guardas en el [expediente digital](/ayuda/empleados/expediente-digital) de cada persona (Identificación, Contractual, Fiscal, Médico…). Al subir un documento eliges una de estas categorías.

No son las [Categorías de documentos](/ayuda/documentos/categorias-de-documentos): esas son de la Biblioteca documental de la empresa.

Lo encuentras en **Configuración › Catálogos › Categorías del expediente**. También desde el expediente de una persona: `Categorías` y luego **Ver catálogo**.

## Quién la usa

Recursos Humanos y el dueño.

## Antes de empezar

Si manejas varias empresas, elige la **Empresa** en la fila de filtros: cada empresa tiene sus propias categorías.

Las marcadas como **Sistema** vienen con ADAMIA: solo puedes cambiar su orden.

## Cómo crear una categoría

1. Toca `Nueva categoría`. Se abre la ventana **Nueva categoría del expediente**.
2. Escribe el **Nombre de la categoría**, una **Descripción** (opcional) y elige el **Color**.
3. Toca `Guardar`. La categoría se agrega al final de la lista.

## Cuántos documentos tiene cada categoría

La columna **Documentos** dice cuántos documentos de los expedientes de tus empleados están en cada categoría (no cuenta los eliminados). Así sabes cuáles se usan antes de cambiarlas o eliminarlas.

## Cómo cambiar el orden

1. Usa las flechas **Subir** y **Bajar** de la columna **Orden**.
2. El orden se guarda al momento y es el mismo con el que aparecen al subir documentos.

Si escribiste algo en el buscador, las flechas se desactivan: toca `Limpiar` para ordenar.

## Cómo editar, desactivar o eliminar

- **Editar** (lápiz): cambia el nombre, la descripción o el color.
- **Desactivar** / **Activar**: una categoría inactiva ya no se ofrece al subir documentos; los documentos que ya la tienen no cambian.
- **Eliminar** (bote): la quita de la lista para subir documentos (queda **Inactiva**). La ventana te dice cuántos documentos la usan («La usan 3 documentos en los expedientes…»). Los documentos no se borran y puedes volver a activarla.

## Preguntas frecuentes

### ¿Si elimino una categoría se borran sus documentos?

No. La categoría queda **Inactiva** y sus documentos se quedan en el expediente. Puedes volver a activarla.

### ¿Por qué no puedo editar «Identificación» o «Contractual»?

Son categorías de **Sistema**: vienen con ADAMIA y solo se cambia su orden.

## Qué pasa si…

- **…la categoría parece prueba de embarazo o de VIH:** al guardar verás un aviso: la ley prohíbe pedirlas (artículo 133 de la Ley Federal del Trabajo).
- **…la empresa no tiene categorías:** toca `Agregar las categorías de ADAMIA` para crear las de sistema.
- **…repito un nombre:** verás «Ya existe una categoría con ese nombre.».

## Relacionado

- [Cómo subir documentos al expediente digital](/ayuda/empleados/expediente-digital)
- [Categorías de documentos (Biblioteca documental)](/ayuda/documentos/categorias-de-documentos)
- [Catálogos: las listas que usa tu empresa](/ayuda/catalogos)
