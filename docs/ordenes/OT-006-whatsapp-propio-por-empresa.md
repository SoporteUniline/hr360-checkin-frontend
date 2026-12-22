# OT-006 · WhatsApp propio por empresa (asistente de contratación) · 21/12/2026
Pedido original del dueño: «ya no quiero que el numero de asietnte de contratacion sea uno de adamia, quero que cada empresa pueda conectar el suy»
Decisión del dueño (21/12/2026): las empresas que hoy usan el número compartido quedan **apagadas hasta que conecten el suyo**.
Dato del dueño: +52 1 317 128 8029 es el número oficial de ADAMIA (conexión Hades `c6edd2b2-…`). Sigue mandando los avisos de ADAMIA (aprobaciones, códigos, clima, cobranza…), pero ya no atiende candidatos.

## Objetivo
Cada empresa conecta su propio WhatsApp desde ADAMIA con el enlace de Hades. El asistente de contratación solo habla por el número de cada empresa, nunca por el de ADAMIA.

## Contexto (comprobado en código y en la API de Hades, solo lectura)
- Tabla `wa_ajustes_empresa`: `modo` (apagado / compartido / propio), `zernio_account_id` (id de la conexión propia, único) y `numero_whatsapp`.
- Lugares que usan el número compartido:
  - `whatsappController.js:133,598-633`: ajustes y validación;
  - `bandeja.js:194-198`: número del enlace wa.me;
  - `entrada.js:61-70,166`: de qué empresa es el mensaje y el código de la vacante en el número compartido;
  - `ruteo.js:55`, `salida.js:8,13`, `media.js:116`: el prefijo con el nombre de la empresa;
  - `contextoAgente.js:38`: el agente sabe si va por el número compartido;
  - `hades.js:27-29`: `HADES_CONEXION_RECLUTAMIENTO` y `WHATSAPP_NUMERO_ADAMIA`.
- Hades: perfiles (`POST/GET /perfiles`, `referencia_externa`), enlace de conexión (`POST /enlaces` → `url`, 72 h, un solo uso, vuelve a `url_retorno` con `conexion_id`), eventos `conexion.conectada` / `conexion.desconectada` / `conexion.error` y `DELETE /conexiones/:id`.
- Aprobaciones por WhatsApp (`aprobacionWhatsapp/entrada.js:120`) usan el número de notificaciones. No se tocan.

## Alcance
Incluye:
- **Backend:**
  - `POST /api/reclutamiento/whatsapp/conectar`: crea o reutiliza el perfil Hades `adamia-empresa-<id>` y devuelve el enlace.
  - Al volver del enlace y al recibir `conexion.conectada` se guarda la conexión y se pasa a modo propio.
  - El número sale de Hades; ya no se escribe a mano.
  - `conexion.desconectada` y `conexion.error` marcan el estado y apagan el asistente de esa empresa.
  - Desconectar: `DELETE /conexiones/:id` y modo apagado.
  - El modo «compartido» ya no se acepta.
  - Los mensajes que lleguen al número de ADAMIA ya no se atribuyen a ninguna empresa (se ignoran como ajenos).
  - Al conectar se dan de alta en el número de la empresa las plantillas del asistente.
- **Migración aditiva (la corres tú):**
  - columnas `hades_perfil_id`, `estado_conexion` y `conexion_error`;
  - `UPDATE modo='compartido' → 'apagado'` (cambia datos existentes: decidido por ti);
  - el valor del ENUM se queda para no romper historial.
- **Pantallas:**
  - Ajustes de WhatsApp de la empresa: «Conectar mi WhatsApp», estado (conectado / desconectado / error), número y «Desconectar».
  - El diálogo del administrador pierde «compartido» y la captura manual del id (queda solo para ver).
- **Pruebas** con Hades simulado: fallan antes y pasan después.
- **Documentación:** `docs/hades-migracion.md` y la ayuda de la pantalla.

No incluye:
- cobro o paquetes de entrevistas (❓ «acceso libre» sin aclarar);
- avisos de ADAMIA por el número oficial;
- publicar a DEV o producción;
- borrar `HADES_CONEXION_RECLUTAMIENTO`, que lo quitas tú en los servidores.

## Reglas que NO se pueden romper
- Ningún mensaje de una empresa sale por el número de otra ni por el de ADAMIA.
- Si Hades no contesta o la respuesta es incierta, no se cambia el estado y se puede reintentar.
- Un enlace o aviso repetido no duplica nada (idempotente).
- La conexión es única por empresa.
- Conectar o desconectar queda registrado (quién y cuándo).
- Solo el admin de la empresa o el de ADAMIA puede conectar o desconectar.

## Criterios de aceptación
- **Dada** una empresa apagada, **cuando** toca «Conectar», **entonces** recibe un enlace de Hades de su propio perfil. Si vuelve a tocar, se reutiliza el mismo perfil.
- **Dado** el aviso `conexion.conectada` de su perfil, **entonces** la empresa queda en modo propio con su número. Si el aviso llega dos veces, no pasa nada más.
- **Dado** el aviso de una conexión de un perfil que no es de ninguna empresa, **entonces** se ignora.
- **Dada** una empresa conectada, **cuando** se desconecta en Hades o en Meta, **entonces** el asistente se apaga y la pantalla lo muestra.
- **Dada** una empresa antes «compartida», **después** de la migración queda apagada y su enlace wa.me deja de mostrarse hasta que conecte su número.
- **Dado** un candidato que escribe al número de ADAMIA, **entonces** no se crea conversación de ninguna empresa.
- **Qué pasa si** Hades falla al crear el enlace: se muestra un error claro y nada cambia.

## Verificación
- Pruebas del backend sin BD y con BD.
- Frontend: lógica, `verify-whatsapp` y la pantalla a 1440 y 390 px.
- Prueba real en DEV (cuando la autorices) conectando un número de prueba (UNILINE).
