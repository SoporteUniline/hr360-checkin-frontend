# Plan maestro de ADAMIA — DOCUMENTO PERMANENTE

> Toda sesión nueva (otra cuenta, otro agente, otra persona) empieza aquí y en `docs/00-estado.md`.
> Se actualiza al cerrar cada proyecto, al documentar un bloqueo y cuando el dueño cambia el orden.
> Origen: corte general y orden aprobado por el dueño el 16/12/2026.

## Reglas permanentes de trabajo (dictadas por el dueño, 16/12/2026)

1. **Un solo proyecto activo a la vez**, salvo incidentes críticos.
2. No se comienza otro proyecto sin **cerrar** el anterior o **documentar un bloqueo externo** en este archivo.
3. `docs/00-estado.md` siempre al día.
4. Se registran avances, pendientes, errores y decisiones (`docs/decisiones.md`, `docs/preguntas.md`,
   `docs/incidentes/`).
5. **No mezclar** cambios de módulos independientes en una misma publicación.
6. **Mockup antes** de cualquier cambio visual importante.
7. **Validar en DEV antes de producción**. Producción solo con autorización expresa del dueño.
8. Cada entrega dice **qué debe comprobar el dueño personalmente** para aprobarla.
9. Ningún pendiente se borra de este plan aunque cambie la sesión o la cuenta de Claude: se cierra con evidencia
   o se mueve con su motivo.
10. Toda vista que se toque en cualquier proyecto se deja homologada con `docs/sistema-diseno.md` §10.

Definición de **cerrado**: construido, probado (pruebas automáticas + verificación visual), validado en DEV, publicado
en producción con autorización, comprobado en producción, documentado, y con la lista de comprobación del dueño entregada.

## Orden de ejecución aprobado

| # | Proyecto | Estado | Siguiente paso exacto |
|---|---|---|---|
| 1 | Piloto de homologación (Tareas, Proyectos, Checklists) | ✅ **Cerrado** — publicado 16/12/2026 y aprobado por el dueño en producción 17/12/2026 (incluida la letra de las tarjetas) | — |
| 2 | Cupones y facturación | ✅ Publicado y aprobado por el dueño 17/12/2026 · ⛔ **Bloqueo externo:** caso CPAI espera consultas y estado de Stripe del dueño | Dueño: entregar datos de CPAI | CPAI: esperando consultas y estado de Stripe del dueño |
| 3 | Infraestructura y estabilidad | ⏸️ **Movido al final** por el dueño (17/12/2026); propuesta A–D guardada abajo | Retomar después del proyecto 8 |
| 4 | Optimización de pruebas | ✅ **Publicado en producción** 17/12/2026 (back #304 run 49931551556, front #481 run 49931960060; la puerta pasó en ambos) | Luis (18/12): 2 SELECT de solo lectura de INC-COBRO-001 |
| 5 | Talento — Reclutamiento (replanteo centrado en la vacante) | En espera de requerimientos del dueño | El dueño entrega los requerimientos al llegar aquí |
| 6 | Evaluación de desempeño — modo sencillo y decisiones pendientes | En espera | — |
| 7 | Cumplimiento STPS 2027 | **Pendiente formal** — en espera de documentos del dueño | El dueño entrega auditoría independiente, matriz de cumplimiento y plan |
| 8 | Homologación integral (todas las vistas) | 🔎 **Activo** 17/12/2026 por indicación del dueño (5, 6 y 7 esperan insumos del dueño) | Fase 1 «botón de crear arriba a la derecha + listas en tabla»: publicada en producción 17/12/2026 |

## 1. Piloto de homologación — CERRADO (aprobado por el dueño 17/12/2026)

- **Hecho:** 7 vistas (Proyectos, Checklists, Revisar, Detalle de revisión, Cumplimiento, Tablero de Tareas, celular).
  Las 7 decisiones definitivas quedaron como estándar en `docs/sistema-diseno.md` §10 y en piezas compartidas.
- **Publicado:** DEV PR #473 (run 49881138228) · producción PR #474, deploy run 49885205893 (16/12/2026).
- **Pruebas:** `verify-piloto-homologacion` 12/12 a 1440 y 390 sobre el código exacto de producción; integridad de
  estáticos en producción OK. Detalle en `docs/homologacion-inventario.md`.
- **Comprobación personal del dueño** (con su usuario en adamia.com.mx):
  1. Tareas › Proyectos: «Nuevo proyecto» arriba a la derecha; filtro Activos/Archivados con caja; Archivar azul y
     Restaurar verde.
  2. Checklists: «Nuevo checklist» en el encabezado; «N checklists por revisar» en la fila de filtros.
  3. Revisar checklists: tabla; nada se abre solo; abrir uno, volver con «←» y con Atrás → misma búsqueda, filtros,
     página y fila.
  4. Detalle de revisión: «Aprobar» en verde; el comentario se conserva al recargar.
  5. Cumplimiento: filtros en una fila con caja; «Exportar personas» descarga el mismo Excel de antes.
  6. Tablero de Tareas: «Nueva tarea» arriba; letra de las tarjetas (12–13 px) — **confirmar si la escala gusta**.
  7. Lo mismo en el celular: sin desplazamiento lateral y botones cómodos al dedo.
- ~~Abierto: escala de letra de las tarjetas~~ → aprobada por el dueño el 17/12/2026 («lo del piloto ya, pa' arriba»).

## 2. Cupones y facturación — ACTIVO

Pedido del dueño: resolver por completo el incidente del cupón CPAI, las facturas anuladas de Stripe y los mensajes de
error. **Antes de cualquier operación financiera, presentar estado actual y acción necesaria.**

- Contrato afectado: CTR-20261216-GV564R (contratación 93, empresa 84, cupón 2 «CPAI», 1 mes gratis, «Solo nuevas»).
- Ya hecho (16/12/2026): el dueño ejecutó en una transacción el INSERT en `cupones_aplicaciones` y la nota de bitácora.
- Por confirmar: que hizo `COMMIT`; anulación o reembolso de la factura de $30.97 en Stripe (lo hace el dueño).
- Defectos conocidos:
  - Administración › Precios › Cupón llama `validarParaEmpresa(cupon, {esNueva:false})` y rechaza siempre los cupones
    «Solo nuevas» (`para` NULL se normaliza a «nuevas»).
  - El error se muestra en un aviso que desaparece.
  - ADAMIA no procesa `invoice.voided` de Stripe: Mi suscripción puede seguir mostrando la factura como pendiente.
- ~~Decisión pendiente «empresa nueva»~~ → resuelta por el dueño (16/12/2026): nueva = sin pago efectivo y sin haber
  usado antes un beneficio para nuevas; el Super Admin puede aplicar por excepción con motivo, confirmación y registro.

### Avance 16–17/12/2026 (mockups aprobados por el dueño: «Apruebo mockups»)
- Backend (`claude-diego`): migración `20261217_cupones_excepcion_y_sincronizacion_stripe.sql`; regla automática
  (pagos efectivos, facturas cubiertas al 100 %, reembolsos, pagos parciales); vista previa del impacto; excepción con
  motivo (10–300) y bitácora; historial; Stripe: anuladas → «Cancelada» (nunca deuda), incobrables, reembolsos,
  eventos duplicados o desordenados, reactivación al quedar sin deuda; conciliación diaria **solo informe** (aplicar
  requiere `CONCILIACION_STRIPE_APLICAR=true`, con autorización). Detalle: `docs/cupones-y-stripe.md` e
  `INC-CUPON-001` del backend.
- Frontend: pestaña **Cupones** en la ficha de empresa (aplicar, impacto, excepción, historial, cómo cuentan las
  facturas); Precio especial ya no aplica cupones; estados «Compensada» y «Reembolsada» en Facturación,
  Facturas de la empresa y Mi suscripción.
- Pruebas: backend 12 con BD + 6 sin BD nuevas (mutaciones detectadas), línea rápida 1984 sin fallas; frontend
  `test-cupones-empresa` y `verify-cupones-empresa` (1440 y 390) en CI.
- Pendiente aparte (preexistente, otro módulo): en 390 px el botón «Ver facturas» del encabezado de la ficha de
  empresa se sale de la tarjeta. Va al proyecto 8.
- Caso CPAI: **sin movimientos financieros ni cambios en producción** hasta recibir del dueño las consultas y el
  estado en Stripe.

## 3. Infraestructura y estabilidad

Alcance: retención de versiones anteriores · monitoreo y alertas · limpieza segura de Docker · validación automática de
migraciones · pendientes de seguridad · coordinación con Luis.

- Ya en producción: despliegue seguro con integridad de estáticos (INC-013), arreglo de ChunkLoadError, candado y
  espacio en el despliegue del backend (INC-DESPLIEGUE-001), retención de versiones y rotación de logs (Luis), colas
  de producción separadas sin cancelación.
- Pendiente:
  - **I7:** Luis confirma la retención en el servidor.
  - **I8:** monitoreo y alertas, sin construir.
  - `docker image prune -af` y `docker builder prune -af` de DEV limpian **todo** el servidor compartido con
    producción (`ci-dev.yml:834-835`, backend `ci-cd-backend-dev.yml:149-150`): acotarlos con Luis.
  - Validar al desplegar que no falten migraciones ni columnas (causa de INC-REC-004).
  - Números de referencia en los errores 5xx (propuesta no aprobada).
  - P-005: validaciones de seguridad del backend.
- Dependencia externa: **Luis** (servidor; el agente no tiene acceso a producción).
- Propuesta del 17/12/2026 (sin aprobar; el dueño lo movió al final): **A.** salud real `/api/health` (hoy NO existe:
  el Health Check cae a `/`, que responde OK sin base de datos ni migraciones); **B.** aviso automático si producción
  se cae; **C.** número de referencia en errores 5xx; **D.** con Luis: retención (I7) y acotar el `docker image prune
  -af --filter until=72h` del CI de DEV del backend (`ci-cd-backend-dev.yml:149-150`), que puede borrar versiones
  guardadas de producción en el servidor compartido.

## 4. Optimización de pruebas

Pedido completo del dueño (sesión de diciembre): diagnóstico de cómo se ejecutan las pruebas y cuánto tarda cada grupo;
estrategia por etapas (durante el desarrollo: lo afectado; al cerrar un cambio: módulo y dependientes; antes de
producción: todo); paralelo, caché y sin ejecuciones redundantes; **sin eliminar pruebas, sin bajar cobertura, sin
flexibilizar validaciones**; causa raíz de las pruebas inestables; dejarlo como regla en CLAUDE.md. Primero el
diagnóstico con ahorro estimado y riesgos; esperar aprobación antes de implementar.

- Hecho: corregidas las inestables de recursos, domiciliación y cobranza.
- Hallazgo: el job **Validate** de `ci-dev.yml` (las 46 verificaciones visuales) solo corre con `workflow_dispatch`
  manual: hoy no frena los envíos a DEV. Automatizarlo sin perder cobertura.
- **Diagnóstico 17/12/2026:** desde el 08/12/2026 (commit «ci: agilizar despliegue de desarrollo», ambos repos) un
  envío a dev solo corre lint y 2 pruebas de despliegue; las suites completas (frontend 906 unitarias + 47 visuales;
  backend ~1984 rápidas + ~796 con BD) quedaron en el job manual y **no se han lanzado en las últimas 100
  ejecuciones**. La publicación a producción tampoco las corre (solo lint). Hoy solo corren en la sesión del agente.
  Duración local secuencial de las 47 visuales ≈ 45 min. Clasificación: brecha QA / desviación de proceso, no defecto
  del producto.
- Conocido: `tests/passkeysSesiones.test.cjs` del backend se cuelga si hay una MariaDB local encendida durante la suite
  sin base de datos.

## 5. Talento — Reclutamiento

Replanteo completo de la experiencia operativa, centrado en cada vacante. **Esperar los requerimientos del dueño.**
Requerimientos del dueño (17/12/2026): «Definir procesos de contratación paso 1 2 3 4, que ahí aparezca en qué paso va,
poder agendar, subir documentos, ver su CV… haz un análisis completo del módulo, dime qué tenemos, qué falta y cómo
propones; debe ser un módulo perfecto de reclutamiento y selección y de personal». También: en Candidatos sobra
«Nueva vacante» y se debe poder agendar desde la ficha del candidato, no solo desde el chat (prototipo guardado sin
publicar en `git stash`: «prototipo agendar desde ficha candidato (sin aprobar)»).
Análisis hecho (17/12/2026). Rebanadas propuestas: R1 ficha clara (pasos 1-4, agendar, ver CV y archivos de WhatsApp,
origen correcto) · R2 documentos (lista por vacante, carga, pasan al expediente) · R3 entrevistas (también candidatos de
la página, entrevistador usuario, evaluación) · R4 oferta y alta (sueldo/fecha/aceptación, CURP/RFC/NSS/contrato, puesto
del catálogo, avisos por etapa) · R5 reportes (tiempo de contratación, embudo, origen, motivos de descarte).
Decisión del dueño (17/12/2026, «Con paso Documentos»): pasos 1 Revisión · 2 Entrevista · 3 Documentos · 4 Oferta →
Contratado (requiere la etapa nueva `documentos` en la BD). Mockup R1 enviado; prototipo en `git stash` («prototipo R1
reclutamiento…»). Pendiente: aprobación del mockup R1.
Ya en producción (16/12/2026): postulación pública con campos opcionales (INC-REC-004), mensaje claro del código SMS
(INC-REC-005), aviso de nueva postulación al correo del dueño de la cuenta (INC-REC-006), botón «Escribir por WhatsApp».
Por confirmar: por qué una postulación web de prueba apareció como «Llegó por WhatsApp» (revisar su Seguimiento).

## 6. Evaluación de desempeño

- En producción: galería de 8 plantillas (también en la pantalla principal), plantilla copiada con su contenido,
  aviso de cambios sin guardar de ADAMIA, pestaña «Pesos y escala».
- Modo sencillo: mockup hecho; faltan las 7 decisiones del dueño (plazo «En 1 mes», periodo «año en curso»,
  recordatorios 7/3/0, «Elegir su jefe» ventana o enlace, guardar el preset en las copias, conservar «Prefiero el
  formulario completo», pares del mismo nivel o de la misma área).
- Decisiones de negocio ❓ (backend `docs/evaluaciones-desempeno.md`, `docs/desempeno-talento.md`): cerrar con lo
  disponible (`closeWithAvailable`), ponderación de objetivos, definición del bono e ISR, visibilidad del 9-box.
- Externas: texto del aviso de privacidad (abogado); aprobación de Meta de la plantilla `adamia_reconocimiento_recibido`.
- Migración 20261222 (`desempeno_objetivos_calibracion`) «pendiente de conciliación» en producción.

## 7. Cumplimiento STPS 2027 — PENDIENTE FORMAL

- Fuente oficial indicada por el dueño: https://dof.gob.mx/nota_detalle_popup.php?codigo=5807804
- El dueño entregará: auditoría independiente, matriz de cumplimiento y plan de desarrollo.
- Relacionado: P-004 (reforma LFT 48→40 h sin verificar contra el DOF); backend `docs/jornadas-legales.md`,
  `reporte-horas-ley.md`, `calculos-lft.md`, `expediente-ley.md`; rama de marketing
  `claude/amazing-gauss-jxy087` («Registro digital obligatorio 2027»).
- Nada se construye hasta tener esos documentos.

## 8. Homologación integral

- Avance: 7 de 267 rutas (≈3 %) del inventario del dueño (`ADAMIA_Inventario.xlsx`: 5 piloto, 5 listas, 154 recorrido,
  23 empleado, 74 otros, 6 referencia).
- Candado de diseño: 56 casos señalados (27 `boton-color-propio`, 22 `filtro-propio`, 7 `intencion-color`) + 260
  casos antiguos. Detalle en `docs/homologacion-inventario.md`.
- Método: módulo por módulo, empezando por el lote «2 Listas»; inventario permanente al día (fase 4).
- **Alcance aclarado por el dueño (17/12/2026):** «los problemas eran las vistas que no están en tabla y las que no tienen
  el botón crear a la derecha, no las demás». Asistencias se deja como está (el dueño la considera correcta).
- **Fase 1 (mockup aprobado 17/12/2026, «Aprobar botón crear»):** inventario de 66 pantallas del panel (navegador +
  código). En computadora casi todas cumplen; en celular ~30 listas bajaban el botón de crear debajo del título
  (`acciones` de EncabezadoPagina). Cambio: el alta pasa a `alta`/`BotonAlta` (arriba a la derecha también en celular)
  en todas las listas; casos puntuales: Integraciones («Crear llave» estaba a media página), Clima (sin alta en el
  encabezado), Tipos de registro › Motivos (no era tabla y su «Agregar» estaba al final). Candado nuevo para que no
  regrese.
- Reglas de aviso (dueño 17/12/2026: «Sí, agregar Nueva regla»): «Nueva regla» arriba a la derecha → empresa (si hay
  varias) y tipo de aviso (sin «Felicitar», que es solo encendido/apagado) → el mismo formulario de Editar/Duplicar. Guarda
  por la ruta que ya existía (POST /reglas-aviso/duplicar, tras verificar duplicado); el servidor la crea desactivada y
  el formulario lo avisa. Prueba nueva en CI: `verify-reglas-aviso-nueva.mjs` (grupo 6).
- Hallazgo previo del backend en reglas de aviso: anotado en el repositorio privado del backend (`docs/pendientes-seguridad.md`); se corrige aparte con OK del dueño.
- Construido (17/12/2026): 30 listas con el alta en `alta`/`BotonAlta` (incluye Campos personalizados, que el primer
  inventario no vio porque el botón venía en una variable), Integraciones, Clima (Resultados y Encuestas) y Motivos en
  tabla real con «Nuevo motivo» arriba a la derecha. Candado nuevo `alta-en-acciones` (contra el código anterior detecta
  29 casos; punto de partida: 5 herramientas del Super Admin). Revisión en navegador a 390: todas las listas con el
  botón arriba a la derecha.

## Otros pendientes conservados (sin proyecto asignado todavía)

- Ramas sin fusionar, decidir si siguen o se archivan:
  - Frontend: `ChatGPT`, `claude-diego` (móvil y tiendas, 21/11), `claude/amazing-gauss-jxy087`,
    `claude/banners-animados`, `claude/correo-oficial`, `claude/fix-scroll-whatsapp`, `claude/gestor-rs-facebook`,
    `codex/inicio-operativo`.
  - Backend: `devluis`, `feat/ia-code`, `hotfix/employee-token-context`.
- Jornadas laborales R1–R5 (propuesta del 13/11/2026, sin APROBADO): verificar con el dueño si sigue vigente
  (se relaciona con STPS 2027).
- P-001 a P-005 en `docs/preguntas.md`.
- (17/12/2026, brecha de QA hallada en el proyecto 8) **69 de 116 verificaciones en navegador (`scripts/verify-*.mjs`) no
  corren en el CI** y por eso el selector de afectadas tampoco las propone (su catálogo es `ci-dev.yml`). Dos de ellas ya
  fallaban antes de este cambio (comprobado sobre la versión anterior): `verify-ficha-empleado` («estado civil no muestra
  sin-seleccion») y `verify-permiso-acta-pagina` (acomodo de la barra de «acta editar» a 390). `verify-reclutamiento-real`
  necesita una base de prueba real. Proponer al dueño sumarlas al CI (proyecto 4) sin quitar ni aflojar ninguna.

## Bitácora de este plan

| Fecha | Cambio |
|---|---|
| 16/12/2026 | Creado con el corte general y el orden aprobado. Proyecto 1 cerrado y publicado. Siguiente: proyecto 2. |
| 17/12/2026 | Proyecto 2 activo: mockups aprobados, desarrollo y pruebas terminados; PR a DEV. CPAI en espera de datos del dueño. |
| 17/12/2026 | Migración 20261217 corrida por el dueño en DEV y prod. Publicado en producción con su autorización (back run 49910956380, front run 49911433468, Health Check en verde, main = dev). Proyecto 2 sigue abierto por el caso CPAI. |
| 17/12/2026 | Dueño: «ya todo eso quedó bien, siguiente punto». Proyecto 2 aprobado; CPAI queda como bloqueo externo documentado. Proyecto 3 activo. |
| 17/12/2026 | Dueño: «déjalo al último, avanza siguiente punto». Proyecto 3 pasa al final; proyecto 4 activo con diagnóstico. |
| 17/12/2026 | Dueño aprueba la opción 1 (DEV rápido, producción exige todo en verde). Construido: jobs Validate en cada envío (frontend 1+4 grupos, backend 2), puerta en deploy-prod, selector de afectadas, passkeys corregida. Ver `docs/estrategia-pruebas.md`. |
| 17/12/2026 | Primera ejecución completa en CI: halló INC-COBRO-001 (colación en cobro domiciliado, defecto real), una prueba vieja del reloj y 3 exclusiones de ayuda faltantes; corregidos sin quitar pruebas. 6 grupos; segunda ejecución toda en verde. |
| 17/12/2026 | Dueño autoriza producción. Publicado back y front; la puerta «Pruebas completas en DEV» pasó en ambas publicaciones reales; main = dev. INC-COBRO-001 corregido en producción; falta confirmar con SELECT si afectó a clientes. |
| 17/12/2026 | Dueño: «sigue mañana, que lo haga Luis». Pausa; Luis corre los SELECT el 18/12. |
| 17/12/2026 | Dueño aprueba el piloto en producción y pide arrancar la homologación (proyecto 8). 5, 6 y 7 quedan en espera de sus insumos. |
| 17/12/2026 | Dueño acota el proyecto 8 a dos problemas (listas sin tabla y botón de crear fuera de arriba a la derecha) y aprueba el mockup del botón de crear. En desarrollo. |
| 17/12/2026 | Fase 1 del proyecto 8 publicada en DEV (PR #482; CI 49979131686: 7 Validate, build, deploy y Health Check en verde). Espera revisión del dueño. |
| 17/12/2026 | Dueño autoriza producción. Fase 1 publicada (PR #483; Deploy run 49981757530: «Pruebas completas en DEV», build, deploy y Health Check en verde; main = dev). |
