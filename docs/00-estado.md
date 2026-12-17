# Estado del proyecto — DOCUMENTO VIVO
> Se lee al iniciar cada sesión y se actualiza después de cada respuesta, decisión, cambio o hallazgo.
> **El orden de trabajo y todos los pendientes viven en [`plan-maestro.md`](plan-maestro.md).**

**Última actualización:** 2026-12-17 · **Agente:** desarrollador

## Dónde vamos
- **Regla vigente:** un solo proyecto activo a la vez (ver reglas permanentes en `plan-maestro.md`).
- **Piloto de homologación:** cerrado y aprobado por el dueño en producción (17/12/2026).
- **Proyecto activo:** 5 · Reclutamiento (pedido del dueño 17/12/2026; análisis hecho, mockup R1 en revisión). Proyecto 8 · Homologación integral cerrado con lo publicado — fase 1 (botón de crear arriba a la derecha + Motivos en tabla) **publicada en producción** el 17/12/2026 con autorización del dueño (PR #483, Deploy run 49981757530: puerta, build, deploy y Health Check en verde). Reglas de aviso «Nueva regla» (dueño: «Sí, agregar Nueva regla») **validada en DEV** (PR #484 + PR #485, run 49985435212 todo en verde; el primer intento falló por falta de memoria al compilar en CI, no por la función: se subió el tope a 4 GB). **Publicada en producción** el 17/12/2026 con autorización del dueño (PR #486, Deploy run 49987753894: puerta, build, deploy y Health Check en verde; árbol de main igual a dev). Siguiente: el dueño confirma en producción. Proyecto 4 publicado en producción; 5, 6 y 7 esperan insumos del dueño; 3 al final.
- **Proyecto 2 (Cupones):** publicado en producción y aprobado por el dueño el 17/12/2026. Bloqueo externo: caso CPAI espera consultas y estado de Stripe del dueño.
- **Siguiente paso exacto (18/12/2026):** **Luis** corre los 2 SELECT de solo lectura de `INC-COBRO-001` (backend, sección «Qué falta comprobar en producción») y comparte el resultado; con eso se decide si hubo reintentos de cargo sin hacer. Después, proyecto 5 (Reclutamiento) con los requerimientos del dueño. **Producción exige pruebas completas en verde.**
