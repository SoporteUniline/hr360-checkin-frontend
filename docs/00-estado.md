# Estado del proyecto — DOCUMENTO VIVO
> Se lee al iniciar cada sesión y se actualiza después de cada respuesta, decisión, cambio o hallazgo.
> **El orden de trabajo y todos los pendientes viven en [`plan-maestro.md`](plan-maestro.md).**

**Última actualización:** 2026-12-17 · **Agente:** desarrollador

## Dónde vamos
- **Regla vigente:** un solo proyecto activo a la vez (ver reglas permanentes en `plan-maestro.md`).
- **Proyecto recién terminado:** 1 · Piloto de homologación (Tareas, Proyectos, Checklists) — publicado en producción
  el 16/12/2026 (PR #474, deploy run 49885205893) y verificado; falta el visto bueno del dueño con su usuario.
- **Proyecto activo:** 4 · Optimización de pruebas — **publicado en producción 17/12/2026**; espera visto bueno del dueño. (Proyecto 3 movido al final por el dueño.)
- **Proyecto 2 (Cupones):** publicado en producción y aprobado por el dueño el 17/12/2026. Bloqueo externo: caso CPAI espera consultas y estado de Stripe del dueño.
- **Siguiente paso exacto:** el dueño corre 2 SELECT de solo lectura (`INC-COBRO-001` del backend) y da visto bueno; después, proyecto 5 (Reclutamiento) con sus requerimientos. **Producción exige pruebas completas en verde.**
