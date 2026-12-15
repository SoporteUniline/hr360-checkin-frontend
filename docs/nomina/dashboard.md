# Dashboard de nómina y prenómina (frontend)

Actualizado: 29/11/2026. Pedido del dueño: «ver la prenómina, un dashboard de nómina que no sea plano y que responda».
Mockup aprobado: «12 · Dashboard de nómina» (`DashboardNomina.dc.html`, interactivo) con el estilo de `EstiloDetalle` y
`EstiloAsistencias`. Backend: `hr360-checkin-backend/docs/nomina-dashboard.md` (reglas, endpoint y rendimiento).

## 1. Dónde vive

| Pantalla | Ruta | Archivos |
|---|---|---|
| **Resumen** (entrada del módulo, primera pestaña) | `/panel/nomina` | `src/components/nomina/resumen/DashboardNomina.jsx`, `GraficaCostoPeriodos.jsx` |
| Lista de nóminas (antes en `/panel/nomina`) | `/panel/nomina/nominas` | `src/app/panel/nomina/nominas/page.jsx` (sin cambios de lógica) |
| **Prenómina** (vista principal del detalle) | `/panel/nomina/[id]` | `src/components/nomina/Prenomina.jsx`; la tabla de asistencia y pago sigue en la pestaña «Asistencia y pago» |
| Reglas puras | — | `src/lib/nomina/resumen.mjs` (prueba `scripts/test-nomina-resumen.mjs`) |

`ModuloNomina` agrega la pestaña «Resumen» (coincidencia exacta) y acepta `descripcion` (la línea de debajo del título).
Las pestañas pasaron a 15 px y al gris del estilo ADAMIA (#4b5270). El «← Nóminas» del detalle lleva a `/panel/nomina/nominas`.

## 2. Resumen

- Encabezado: «Nómina», «Quincena del 16 al 30 de noviembre · 42 personas · Todos los departamentos» (o «Filtrado: X»),
  selector suave **Esta quincena / Mes / Año** (el texto sigue la periodicidad: semana, catorcena…), **Ver prenómina**
  (contorno) y **Autorizar y timbrar** (el único azul).
- Tarjetas #F5F6FB con el número en Outfit (2 columnas en celular, 5 desde 1280 px): costo total (con la variación solo
  si hay dato; si no, de qué se compone), neto con personas, ISR, IMSS (trabajador + patrón), recibos timbrados «de N» con
  el saldo de timbres («—» mientras no exista: adaptador del backend con TODO).
- Gráfica de 12 periodos (meses en Mes; los meses del año en Año): barras apiladas neto + «impuestos, cuotas y
  descuentos» (la barra completa = costo, como el mockup). Detalle al pasar el mouse, al tocar y con el teclado (Tab y
  flechas), con neto, impuestos y cuotas, préstamos y otros y costo; «Ver como tabla». En celular se desplaza a lo ancho y
  arranca en lo más reciente. **No hay librería de gráficas en el proyecto** (se buscó recharts y otras): SVG propio, el
  mismo patrón que `components/whatsapp/GraficaSalud.jsx`. Paleta validada con dataviz (`COLORES` en `resumen.mjs`).
- **Por departamento**: barras horizontales que son botones (`aria-pressed`). Picar uno vuelve a pedir el resumen con
  `?departamento=` y TODO se filtra; aparece «Filtrado: X · Ver todos». Picar el mismo otra vez o «Ver todos» lo quita.
- «¿A dónde se va el dinero?» (neto, ISR, IMSS, préstamos y otros, con porcentaje e importe), «Horas extra y préstamos».
- **Antes de autorizar**: lo que bloquea (autorizar o timbrar), lo que hay que revisar, lo listo y lo informativo, cada
  uno con su enlace a donde se arregla (las reglas son del servidor: reutilizan las validaciones de nómina formal y
  timbrado). Los de la prenómina llegan con `?filtro=cambios|nuevas|avisos`.
- Los botones no duplican lógica: «Ver prenómina» → `/panel/nomina/[id]`; «Autorizar y timbrar» → borrador o por
  autorizar: `/panel/nomina/[id]?paso=autorizar` (abre la confirmación de siempre si se puede enviar o autorizar);
  autorizada: `/panel/nomina/[id]/timbrado`.

## 3. Prenómina

Totales arriba (personas, percepciones, deducciones, ISR, IMSS, neto; siguen el filtro), buscador sin acentos, filtro por
departamento, «Exportar Excel» (lo que se ve, con `utils/exportExcelJS`), y por persona: percepciones, deducciones (sin
ISR ni IMSS), ISR, IMSS, neto, diferencia contra la nómina anterior (ámbar si cambió más de 15 %, «Nueva») y avisos.
Picar a una persona abre su recibo (`EditorRecibo`, el de siempre). En celular, una tarjeta por persona.

## 4. Pruebas

- `node --test scripts/test-nomina-resumen.mjs` (en la línea unitaria de `ci-dev.yml`).
- `scripts/verify-dashboard-nomina.mjs` (en `ci-dev.yml`, 1920, 1366 y 390, reglas de `scripts/lib/reglasDiseno.mjs`).
- `verify-nomina-formal.mjs` y `verify-nomina.mjs` abren la pestaña «Asistencia y pago» antes de desplegar la asistencia.

## 5. ❓ Pendiente

- Saldo de timbres: llega con la rama `agente/timbres-venta` (TODO en el backend, `nominaResumenTimbres.saldo`).
- Las tarjetas viejas del detalle (personas, neto, transferencia, efectivo, faltas, retardos) siguen arriba de la
  prenómina; migrarlas al estilo ADAMIA cuando el dueño lo pida.
