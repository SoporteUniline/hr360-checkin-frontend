# Estado del proyecto — DOCUMENTO VIVO
> Se lee al iniciar cada sesión y se actualiza después de cada respuesta, decisión, cambio o hallazgo.
> **El orden de trabajo y todos los pendientes viven en [`plan-maestro.md`](plan-maestro.md).**

**Última actualización:** 2026-12-17 · **Agente:** desarrollador

## Dónde vamos
- **Regla vigente:** un solo proyecto activo a la vez (ver reglas permanentes en `plan-maestro.md`).
- **Proyecto recién terminado:** 1 · Piloto de homologación (Tareas, Proyectos, Checklists) — publicado en producción
  el 16/12/2026 (PR #474, deploy run 49885205893) y verificado; falta el visto bueno del dueño con su usuario.
- **Proyecto activo:** 2 · Cupones y facturación — **publicado en producción el 17/12/2026** (back PR #301 run 49910956380, front PR #478 run 49911433468; main = dev en ambos). Falta el caso CPAI (`plan-maestro.md` §2).
- **Siguiente paso exacto:** migración 20261217 corrida por el dueño en DEV y en producción (17/12/2026, sin errores); el dueño da su visto bueno en producción; caso CPAI en
  espera de sus consultas y del estado en Stripe. Conciliación automática: solo informe hasta que la autorice.

## Decisiones recientes
- 16/12/2026 · cupones · «empresa nueva» = sin pago efectivo ni beneficio previo para nuevas; excepción del Super Admin con motivo; mockups aprobados.
- 16/12/2026 · plataforma · orden de 8 proyectos y reglas permanentes de trabajo (`plan-maestro.md`).
- 16/12/2026 · homologación · piloto aprobado por el dueño; 7 decisiones definitivas en `sistema-diseno.md` §10.
- [D-002](decisiones.md) · jornadas · motor y tablas en el backend.
- [D-001](decisiones.md) · plataforma · método Uniline instalado desde `uniline-plantilla` (PR #39).

## Pendientes de autorización o decisión del dueño
- Visto bueno del piloto en producción (lista en `plan-maestro.md` §1) y escala de letra de las tarjetas de Tareas.
- Cupones: migración 20261217 en DEV y validación; CPAI: consultas y estado de Stripe; autorizar producción y, después, la conciliación automática (§2).
- Evaluación sencilla: 7 decisiones (§6).
- STPS 2027: entregar auditoría, matriz y plan (§7).
- Jornadas R1–R5 (13/11/2026, sin APROBADO): confirmar si sigue vigente.

## Bloqueos externos
- Luis: I7 retención, I8 monitoreo, limpieza de Docker de DEV (§3).
- Reforma LFT sin verificar contra el DOF (P-004).

## Módulos
Ver `00-mapa.md` (29 módulos, conocimiento 45–85% solo desde el frontend).
