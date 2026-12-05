# Ventas (prospectos) y partners — pantallas

Aprobado por el dueño el 05/12/2026 (maqueta «prospectos-partners»). Reglas de datos, API, atribución y comisiones:
`docs/ventas-partners.md` del backend. Solo el equipo de ADAMIA (Admin); el partner entra a su propio panel.

## Dónde
| Pieza | Archivo |
|---|---|
| Reglas puras (etapas, canales, rangos, consulta, siguiente acción, alta, tablero, CSV, partners, cookie, formulario público) | `src/lib/ventas/reglas.mjs` |
| Llamadas al backend con la sesión del Admin | `src/lib/ventas/api.js` |
| Lista (Lista · Tablero · Hoy), KPIs, etapas, filtros, CSV y «Avisar por WhatsApp a» | `src/app/dashboard/prospectos/page.jsx` |
| Tablero con arrastrar y soltar (@dnd-kit; mouse, dedo y teclado) y «Mover a…» | `src/app/dashboard/prospectos/Tablero.jsx` |
| Cambiar de etapa (ventana de motivo de Perdido / mensualidad de Ganado) | `useMoverEtapa.jsx`, `piezas.jsx` |
| Nuevo prospecto (aviso de duplicado y «Abrir el existente», consentimiento manual) | `src/app/dashboard/prospectos/nuevo/page.jsx` |
| Ficha: datos, «Mover a…», seguimientos, consentimiento, «No contactar», comisión, historial | `src/app/dashboard/prospectos/[id]/page.jsx` |
| Importar Excel/CSV con vista previa (lee el archivo en el navegador con exceljs) | `src/app/dashboard/prospectos/importar/page.jsx` |
| Partners: lista, alta/edición con foto, link, QR, comisiones y «Marcar comisión pagada» | `src/app/dashboard/partners/page.jsx` |
| Página pública del partner `/p/<slug>` (servidor, ISR 5 min, 404 si no existe) | `src/app/(public)/p/[slug]/` + `src/lib/partners/api.js` |
| Panel del partner `/partner` (enlace por correo; no se indexa) | `src/app/partner/` |
| Atribución desde el pop-up y /contacto (cookie + UTM) | `src/lib/prospectos/guardar.js` |
| Menú «Ventas» (Prospectos, Partners) y paleta de comandos | `src/components/Sidebar/nav-main.jsx`, `src/components/CommandPalette.jsx` |

## Reglas de pantalla
- Letra ≥ 16 px, títulos 700, botones ≥ 48 px con texto, sin degradados (como la lista de prospectos de antes). Colores de
  ADAMIA: tinta `#0B1033`, azul `#2C56E8`, violeta `#5A3CF4` (partners), azul suave `#EAEFFF`, lavanda `#F3F1FF`.
- Sin la migración de ventas la lista funciona igual que antes (aviso amarillo); Tablero y Hoy quedan deshabilitados.
  Si el backend aún no tiene `/ventas` (404), la pantalla usa `/checador/prospectos`.
- Tablero: arrastrar cambia la etapa; con teclado, cada tarjeta tiene «Mover a…». Perdido abre una ventana con el motivo
  obligatorio; Ganado de un partner con porcentaje pide la mensualidad; Propuesta avisa «Se crearon 3 seguimientos».
- Alta: al salir del WhatsApp o del correo pregunta si ya existe y ofrece «Abrir el existente»; el servidor lo vuelve a
  revisar al guardar (409). «Me dio sus datos para que lo contacte» viene marcada; noticias aparte y desmarcada.
- «No contactar» es una marca (no una etapa): sale de «Hoy» y de los vencidos y queda en el historial.
- Página `/p/<slug>`: encabezado y pie del sitio, logo e isotipo de ADAMIA, Outfit en títulos. Cuenta la visita y guarda la
  cookie funcional `adamia_partner` (solo el slug, 90 días; si ya había otra no la cambia). Aviso de privacidad
  obligatorio y noticias opcional (texto `NOTICIAS`). Trampa para robots `sitio_web`. Debajo dice qué ve el partner
  (empresa y avance, no teléfono ni correo). Contacto de ADAMIA: `WHATSAPP_VENTAS` (`src/lib/popups/reglas.mjs`) y
  `RESPONSABLE.correoPrivacidad` (`src/lib/legal/responsable.js`, sistema@adamia.com.mx). Canónica a sí misma.
- Panel del partner: el enlace `?acceso=` se quita de la barra de direcciones al usarlo; la sesión se guarda en este
  navegador (localStorage) y «Salir» la borra. QR generado en el navegador (`qrComoDataUrl`, sin servicios externos).
- Servidor de Next: `PARTNERS_API_URL` (opcional, dirección interna del backend) → si no, `BLOG_API_URL` →
  `NEXT_PUBLIC_RUTA_BACKEND`.

## Pruebas
- `scripts/test-ventas.mjs` (línea de pruebas unitarias de `ci-dev.yml`).
- `scripts/verify-ventas.mjs` (Playwright, 1440 y 390; paso «Ventas y partners»): lista, tablero (arrastrar y «Mover a…»
  con motivo), alta con duplicado, ficha, partners (QR, pagar), página pública (visita, cookie, formulario, 404) y panel
  del partner sin datos personales. `scripts/verify-prospectos.mjs` revisa la lista con las columnas nuevas.
