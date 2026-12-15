# Correos y reuniones (frontend) — 15/12/2026

Pantalla del Super Admin en **Ventas › Correos y reuniones** (`/dashboard/correos-reuniones`), según la maqueta
«mockup-reuniones» aprobada por el dueño. Backend: `docs/correos-reuniones.md` del repositorio del backend.

## Qué hace

- Arriba, «Invitar a reunión» / «Solo correo con documentos» y las pestañas «Nuevo envío» / «Enviados».
- **Para quién**: chips de destinatarios; buscar prospectos del CRM (nombre, empresa o correo) o escribir cualquier
  correo (Enter, coma, al salir o pegando varios). Un prospecto «No contactar» aparece deshabilitado y no entra.
- **La reunión**: tipo (Demo, Seguimiento, Capacitación, Otra), fecha, hora de CDMX (cada 15 min), duración, «En línea»
  (enlace https) o «Presencial» (lugar) y «Agregar a su calendario» (invitación .ics con recordatorio).
- **El correo**: asunto, mensaje (`{nombre}` se cambia por el nombre de cada persona) y adjuntos (arrastrar o elegir;
  hasta 10 y 20 MB en total).
- **Así le llega**: el HTML que arma el servidor (`POST /vista-previa`) con el mismo cuerpo que el envío, en un iframe
  sin scripts. En celular va debajo del formulario.
- **Barra**: resumen («2 destinatarios · 2 adjuntos (2.7 MB)»), Cancelar, «Enviarme una prueba» (solo a tu correo) y
  «Enviar invitación» / «Enviar correo» (pide confirmación con la lista de correos).
- **Enviados**: lista estándar con detalle por destinatario (enviado o error de Gmail, ID del mensaje).
- Desde la ficha del prospecto, «Invitar a reunión» abre esta pantalla con `?prospecto=<id>` ya elegido. Su historial
  muestra «Invitación a reunión» y «Correo enviado».

## Criterio del texto al cambiar de tipo o modo

Si el asunto y el mensaje siguen igual a la plantilla anterior, se reescriben solos con la nueva. Si la persona ya los
editó, **no se pisan**: se pregunta «¿Usar la plantilla de «…»?» con «Conservar mi texto» / «Usar la plantilla».

## Piezas

| Pieza | Archivo |
| --- | --- |
| Página | `src/app/dashboard/correos-reuniones/page.jsx` (+ `Destinatarios.jsx`, `Adjuntos.jsx`, `VistaPrevia.jsx`, `Enviados.jsx`) |
| Reglas puras | `src/lib/correosReuniones/reglas.mjs` · pruebas `scripts/test-correos-reuniones.mjs` |
| Verificación en navegador | `scripts/verify-correos-reuniones.mjs` (API simulada, 1440 y 390) |
| Menú | `src/components/Sidebar/menuSuperAdmin.js` (Ventas, después de Cotizaciones) |
| Barra | `BarraAccionesFormulario` ganó la prop opcional `extra` (botones antes de la principal) |

Estándar: `PaginaFormulario` + `EncabezadoFormulario` + `SeccionFormulario` (campos en línea de 36 px y 13 px),
`BarraAccionesFormulario`, lista con `TARJETA_TABLA`/`BarraTabla`/`AccionesFila`. Los avisos de esta pantalla salen
arriba para no tapar la barra de Enviar en celular.
