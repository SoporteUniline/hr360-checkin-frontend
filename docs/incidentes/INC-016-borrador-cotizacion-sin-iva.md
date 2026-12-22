# INC-016 · El borrador de una cotización perdía «sin IVA» y el descuento general

- **Fecha:** 22/12/2026 · **Severidad:** media (dinero: el borrador guardaba otro total que el que veía el administrador).
- **Dónde:** `src/app/panel/cotizaciones/nueva/page.jsx` («Guardar borrador»).

## Qué pasaba
El administrador quitaba «Cobrar IVA (16%)» y ponía un descuento general: en pantalla veía $9,000.00. Al guardar el
borrador, el servidor recibía la cotización sin esos dos datos y, como recalcula siempre, guardaba IVA del 16 % y
descuento 0: **$11,600.00**. Al reabrirla, la pantalla los deducía de lo guardado y mostraba los totales equivocados.
«Enviar» y «Así le llega» sí los mandaban: solo el borrador estaba mal.

## Causa
Tres armados distintos del mismo cuerpo; el de «Guardar borrador» no tenía `con_iva` ni `descuento_general`.

## Reproducción (RED)
- Cálculo del servidor con el cuerpo del borrador: $11,600 contra $9,000 en pantalla.
- `scripts/verify-cotizaciones-borrador.mjs` contra la versión anterior: falla «el borrador lleva «sin IVA»».

## Corrección (GREEN)
Un solo armado, `src/lib/cotizaciones/cuerpo.mjs` (`cuerpoCotizacion`), para borrador, vista previa y envío.
Pruebas: `scripts/test-cotizaciones-cuerpo.mjs` (2) y `verify-cotizaciones-borrador.mjs` (1440 y 390), ambas en CI.

## Pendiente
Los borradores ya guardados con este error conservan sus totales (no se modifican datos existentes). Al reabrir uno,
revisar «Cobrar IVA» y el descuento general antes de enviarlo.

## Aprendizaje
Cuando varias acciones mandan el mismo objeto al servidor, armarlo en una sola función probada.
