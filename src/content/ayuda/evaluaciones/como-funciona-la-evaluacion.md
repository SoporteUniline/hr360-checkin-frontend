---
titulo: Cómo funciona la evaluación de desempeño
resumen: El ciclo de una campaña (preparar, responder, revisar, publicar y planes), qué ve cada rol en el menú y cómo moverte entre las vistas del módulo.
modulo: evaluaciones
audiencia: [rh, dueno, jefe, empleado]
pantallas: [/panel/evaluaciones, /panel/evaluaciones/[[...secciones]], /empleado/panel/evaluaciones/[[...secciones]]]
palabras: [evaluación de desempeño, desempeño, campaña, ciclo, 360, 180, competencias, calificación, plantilla, resultados, pestañas, no tienes acceso]
orden: 1
actualizado: 2026-12-02
fuentes: [src/app/panel/evaluaciones/[[...secciones]]/page.jsx, src/app/empleado/panel/evaluaciones/layout.jsx, src/components/evaluaciones/EvaluationModule.jsx, src/lib/evaluaciones/vistas.mjs, src/lib/evaluaciones/model.mjs, src/lib/modulos/catalogo.mjs]
---

## Para qué sirve

**Evaluación de desempeño** te ayuda a medir cómo trabaja cada persona con un formato claro, recoger la opinión de su jefe, de sus compañeros, de su equipo y de sí misma, y convertir el resultado en un plan para mejorar. Todo queda guardado por campaña y por persona, con su evolución en el tiempo.

Esta guía es el mapa del módulo: el ciclo de una campaña y dónde está cada cosa.

![Evaluación de desempeño](/ayuda/capturas/evaluaciones/campanas.webp "Evaluaciones: la primera vista de RH")

## Quién la usa

- **RH y dueño** ven Campañas, Plantillas, Por responder, Objetivos, Calibración y bono, Feedback y Configuración. Diseñan plantillas, lanzan campañas, revisan, calibran y publican resultados.
- **Dirección** ve las mismas vistas, solo para consultar campañas y resultados.
- **Jefes** ven Por responder, Mi equipo, Mis resultados, Objetivos, 1:1 y Feedback. Evalúan a su equipo, aprueban objetivos y llevan sus 1:1.
- **Colaboradores** ven Por responder, Mis resultados, Objetivos, 1:1 y Feedback. Se autoevalúan, ven sus resultados publicados y confirman de recibido.

Cada quien ve solo las vistas que le tocan; las decide el servidor según su perfil. **Por responder** le aparece a RH solo cuando tiene evaluaciones asignadas, y **Calibración** a un jefe solo si RH lo designó.

## Antes de empezar

- Tu empresa debe tener encendido el módulo **Evaluación de desempeño**. Si no lo ves en el menú, RH o el dueño lo encienden en **Configuración › Cuenta › Módulos**.
- Para proponer quién evalúa a quién, cada empleado debe tener **jefe inmediato** en su ficha.
- RH y el dueño lo encuentran en el grupo **Talento** del menú, bajo el subtítulo **Evaluación de desempeño** (las plantillas y la configuración están en **Configuración › Talento**). Los empleados, en su app: **Mi espacio › Mis evaluaciones**.

## Cómo llevar una campaña de principio a fin

Cada campaña pasa por cinco pasos. Los ves arriba en el detalle de la campaña:

1. **Preparar**: [crea la plantilla](/ayuda/evaluaciones/plantillas) y [la campaña](/ayuda/evaluaciones/crear-campana).
2. **Responder**: cada evaluador [contesta sus evaluaciones](/ayuda/evaluaciones/responder-evaluacion).
3. **Revisar**: RH [sigue el avance y revisa resultados](/ayuda/evaluaciones/seguimiento-campana), y si quiere los [calibra en el 9-box](/ayuda/evaluaciones/calibracion-9-box-y-bono).
4. **Publicar**: RH publica y cada persona [ve su resultado y confirma de recibido](/ayuda/evaluaciones/resultados-y-acuse).
5. **Planes**: se acuerdan acciones de desarrollo con responsable y fecha.

Durante todo el año, jefes y colaboradores pueden llevar [objetivos](/ayuda/evaluaciones/objetivos) y [reuniones 1:1 y feedback](/ayuda/evaluaciones/uno-a-uno-y-feedback).

## Cómo moverte entre las vistas

1. Entra a **Evaluación de desempeño** desde el menú (o a **Mis evaluaciones** en Mi espacio). ADAMIA te lleva sola a tu primera vista: **Campañas** si eres RH, **Por responder** si eres jefe o colaborador. Mientras tanto verás «Abriendo evaluaciones…».
2. Si eres RH, cada vista tiene su entrada en el menú lateral, en **Talento › Evaluación de desempeño** (Plantillas y Configuración, en **Configuración › Talento**); la entrada en la que estás se resalta. Jefes y colaboradores cambian de vista con las **pestañas** de arriba.
3. Si manejas varias empresas, elige la empresa arriba a la derecha.
4. Al abrir una evaluación para contestarla o un resultado, la vista de donde vienes sigue resaltada.

## Preguntas frecuentes

### ¿Qué significan 180°, 270° y 360°?

Son combinaciones de quién evalúa. **Descendente** es solo el jefe. 180° suma la autoevaluación. 270° suma a los pares. 360° suma también al equipo que le reporta. Lo eliges al [crear la campaña](/ayuda/evaluaciones/crear-campana).

### ¿La calificación es de 1 a 5?

Sí. Todas las respuestas que califican usan una escala de 1 a 5, y el resultado final también.

### ¿Adamia AI califica a las personas?

No. Adamia AI solo sugiere (un borrador para el jefe, un resumen o un plan) y la persona decide. Nunca guarda, envía ni publica nada sola.

## Qué pasa si…

### …un empleado dice que no ve «Mis evaluaciones»

Tu empresa no tiene el módulo encendido, o esa persona no tiene evaluaciones asignadas ni resultados publicados todavía.

### …veo «No tienes acceso a esta sección»

Tu perfil no tiene permiso para esa vista. Presiona **Volver**. RH puede revisar los accesos en [Configuración](/ayuda/evaluaciones/configuracion).

### …veo «Vista no encontrada»

La dirección no corresponde a ninguna vista del módulo (por ejemplo, un enlace viejo). Usa el menú lateral (o las pestañas de arriba si eres jefe o colaborador).

## Relacionado

- [Crear una campaña](/ayuda/evaluaciones/crear-campana)
- [Responder una evaluación](/ayuda/evaluaciones/responder-evaluacion)
- [Ver tu resultado y confirmar de recibido](/ayuda/evaluaciones/resultados-y-acuse)
- [Configuración del módulo](/ayuda/evaluaciones/configuracion)
