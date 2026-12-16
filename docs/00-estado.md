# Estado del proyecto — DOCUMENTO VIVO
> Se lee al iniciar cada sesión y se actualiza después de cada respuesta, decisión, cambio o hallazgo.
> **El orden de trabajo y todos los pendientes viven en [`plan-maestro.md`](plan-maestro.md).**

**Última actualización:** 2026-12-16 · **Agente:** desarrollador

## Dónde vamos
- **Regla vigente:** un solo proyecto activo a la vez (ver reglas permanentes en `plan-maestro.md`).
- **Proyecto recién terminado:** 1 · Piloto de homologación (Tareas, Proyectos, Checklists) — publicado en producción
  el 16/12/2026 (PR #474, deploy run 49885205893) y verificado; falta el visto bueno del dueño con su usuario.
- **Proyecto activo:** ninguno. El dueño pidió detenerse al cierre del proyecto 1.
- **Siguiente paso exacto:** proyecto 2 · Cupones y facturación — presentar al dueño el estado actual del cupón CPAI
  y la acción necesaria **antes** de cualquier operación financiera. No empezar sin su indicación.

## Decisiones recientes
- 16/12/2026 · plataforma · orden de 8 proyectos y reglas permanentes de trabajo (`plan-maestro.md`).
- 16/12/2026 · homologación · piloto aprobado por el dueño; 7 decisiones definitivas en `sistema-diseno.md` §10.
- [D-002](decisiones.md) · jornadas · motor y tablas en el backend.
- [D-001](decisiones.md) · plataforma · método Uniline instalado desde `uniline-plantilla` (PR #39).

## Pendientes de autorización o decisión del dueño
- Visto bueno del piloto en producción (lista en `plan-maestro.md` §1) y escala de letra de las tarjetas de Tareas.
- Cupones: confirmar `COMMIT` del SQL manual, anular la factura en Stripe, elegir a/b/c (§2).
- Evaluación sencilla: 7 decisiones (§6).
- STPS 2027: entregar auditoría, matriz y plan (§7).
- Jornadas R1–R5 (13/11/2026, sin APROBADO): confirmar si sigue vigente.

## Bloqueos externos
- Luis: I7 retención, I8 monitoreo, limpieza de Docker de DEV (§3).
- Reforma LFT sin verificar contra el DOF (P-004).

## Módulos
Ver `00-mapa.md` (29 módulos, conocimiento 45–85% solo desde el frontend).
