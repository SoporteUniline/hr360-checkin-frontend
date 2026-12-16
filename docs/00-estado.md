# Estado del proyecto — DOCUMENTO VIVO
> Se lee al iniciar cada sesión y se actualiza después de cada respuesta, decisión, cambio o hallazgo.
> **El orden de trabajo y todos los pendientes viven en [`plan-maestro.md`](plan-maestro.md).**

**Última actualización:** 2026-12-17 · **Agente:** desarrollador

## Dónde vamos
- **Regla vigente:** un solo proyecto activo a la vez (ver reglas permanentes en `plan-maestro.md`).
- **Proyecto recién terminado:** 1 · Piloto de homologación (Tareas, Proyectos, Checklists) — publicado en producción
  el 16/12/2026 (PR #474, deploy run 49885205893) y verificado; falta el visto bueno del dueño con su usuario.
- **Proyecto activo:** 4 · Optimización de pruebas — opción 1 aprobada y construida (en dev); falta ver la primera ejecución completa en CI. (Proyecto 3 movido al final por el dueño.)
- **Proyecto 2 (Cupones):** publicado en producción y aprobado por el dueño el 17/12/2026. Bloqueo externo: caso CPAI espera consultas y estado de Stripe del dueño.
- **Siguiente paso exacto:** revisar la primera ejecución completa en CI; corregir lo que falle sin quitar pruebas. **Desde ahora producción exige pruebas completas en verde** (`docs/estrategia-pruebas.md`).
