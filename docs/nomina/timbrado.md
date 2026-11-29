# Timbrado de nómina (CFDI 4.0 + Nómina 1.2 con Facturama) — frontend

Actualizado: 29/11/2026 (venta de timbres, recibo PDF propio con logo y ZIP). Reglas, API, migración y pendientes: `hr360-checkin-backend/docs/timbrado-nomina.md`.

| Pantalla | Archivo | Qué hace |
|---|---|---|
| Nómina › **Timbrado** (pestaña nueva) | `src/app/panel/nomina/timbrado/page.jsx` | Estado del PAC (sin configurar / sandbox), CSD con vigencia (aviso 30 días antes), subir .cer + .key + contraseña (multipart; la contraseña no se guarda), razón social, clase de riesgo y entidad, lo que falta de la empresa y los timbres del mes a $1.16 («todavía no se cobra»). |
| Detalle de una nómina autorizada | `src/app/panel/nomina/[id]/page.jsx` (enganche: botón «Timbrar recibos (CFDI)») | Lleva a la página de timbrado del periodo. |
| Timbrar recibos | `src/app/panel/nomina/[id]/timbrado/page.jsx` | Botón deshabilitado con la razón visible, lo que falta y quién lo completa, avance del lote (consulta cada 1.5 s), por recibo: UUID, XML, PDF, reenviar, cancelar en la página con motivo SAT (01 = timbrar el sustituto y cancelar), acuse. |
| Mis recibos (empleado) | `src/app/empleado/panel/mis-recibos/page.jsx` | «Timbrado», UUID, XML y PDF timbrados (solo los suyos). Sin timbrado configurado, nada cambia. |
| Admin de ADAMIA | `src/app/dashboard/timbres/page.jsx` → `src/components/nomina/TimbresAdmin.jsx` (menú «Timbres de nómina») | (29/11/2026) Cobro de timbres (mismo `CobroInterruptor` de Adamia AI con `ruta`, `textos` y `estilo="adamia"`), resumen del mes (ventas, usados, costo estimado de Facturama, margen, regalos, ajustes, saldo), **precio de venta** (precio con IVA, mínimo, múltiplo, «Permitir cantidad libre»), **paquetes** (nombre, timbres, total con IVA, etiqueta, activo; precio por timbre, ahorro y advertencia si queda por debajo del costo), por empresa con «Regalo o ajuste», costos de Facturama (por confirmar) e historial por mes. |
| **Mis timbres** (dueño y RH) | `src/app/panel/nomina/timbres/page.jsx` → `src/components/nomina/MisTimbres.jsx` (pestaña «Mis timbres» de Nómina) | Mockup del dueño `Timbres.dc.html`: saldo grande, usados y cancelados del mes, aviso de menos de 50, comprar (paquetes del admin con ahorro y, si se permite, cantidad libre con atajos 100/500/1,000/5,000, − / +, total con IVA incluido), «Pagar con tarjeta» (Stripe; manda `id_paquete` o `cantidad` y el `total_mxn` que se vio: el servidor recalcula y rechaza si cambió) y movimientos (tabla en escritorio, tarjetas en celular). Al volver de Stripe espera la confirmación del webhook. |

Apoyos puros: `src/lib/nomina/timbrado.mjs` (`scripts/test-timbrado.mjs`) y `src/lib/nomina/timbres.mjs` (`scripts/test-timbres.mjs`), en la línea de CI.

(29/11/2026) También: en **Nómina › Timbrado** la sección «Logo del recibo» (es la imagen de la empresa; PNG, JPG o WebP de
hasta 2 MB; un WebP se convierte a PNG en el navegador porque el PDF del servidor no lo lee) con «Vista previa del recibo
(PDF)», y el saldo de timbres. En **Timbrar recibos**: sin timbres suficientes el botón se deshabilita, el aviso dice «Te
faltan N timbres» y aparece «Comprar timbres»; «Descargar todo (ZIP)» (una carpeta por persona con XML y PDF) y «Vista previa
del PDF». El PDF de cada recibo ya es el de ADAMIA con el logo (no el de Facturama). Cancelar no devuelve el timbre. Navegador:
`scripts/verify-timbrado.mjs` (1920, 1366 y 390, backend simulado; incluye compra, saldo, bloqueo, ZIP, logo y panel del admin). Aviso con la letra del cuerpo: `src/components/nomina/AvisoTimbrado.jsx`.
Nota: la instancia de axios manda JSON por omisión; subir el CSD necesita `Content-Type: multipart/form-data` (lo
detectó la verificación en navegador).
