# Timbrado de nómina (CFDI 4.0 + Nómina 1.2 con Facturama) — frontend

Actualizado: 28/11/2026. Reglas, API, migración y pendientes: `hr360-checkin-backend/docs/timbrado-nomina.md`.

| Pantalla | Archivo | Qué hace |
|---|---|---|
| Nómina › **Timbrado** (pestaña nueva) | `src/app/panel/nomina/timbrado/page.jsx` | Estado del PAC (sin configurar / sandbox), CSD con vigencia (aviso 30 días antes), subir .cer + .key + contraseña (multipart; la contraseña no se guarda), razón social, clase de riesgo y entidad, lo que falta de la empresa y los timbres del mes a $1.16 («todavía no se cobra»). |
| Detalle de una nómina autorizada | `src/app/panel/nomina/[id]/page.jsx` (enganche: botón «Timbrar recibos (CFDI)») | Lleva a la página de timbrado del periodo. |
| Timbrar recibos | `src/app/panel/nomina/[id]/timbrado/page.jsx` | Botón deshabilitado con la razón visible, lo que falta y quién lo completa, avance del lote (consulta cada 1.5 s), por recibo: UUID, XML, PDF, reenviar, cancelar en la página con motivo SAT (01 = timbrar el sustituto y cancelar), acuse. |
| Mis recibos (empleado) | `src/app/empleado/panel/mis-recibos/page.jsx` | «Timbrado», UUID, XML y PDF timbrados (solo los suyos). Sin timbrado configurado, nada cambia. |
| Admin de ADAMIA | `src/app/dashboard/timbres/page.jsx` (menú «Timbres de nómina») | Timbres y cancelaciones por empresa y mes con importe informativo. |

Apoyos puros: `src/lib/nomina/timbrado.mjs` (`scripts/test-timbrado.mjs`, en la línea de CI). Navegador:
`scripts/verify-timbrado.mjs` (1440 y 390, backend simulado). Aviso con la letra del cuerpo: `src/components/nomina/AvisoTimbrado.jsx`.
Nota: la instancia de axios manda JSON por omisión; subir el CSD necesita `Content-Type: multipart/form-data` (lo
detectó la verificación en navegador).
