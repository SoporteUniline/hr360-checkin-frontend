---
titulo: Checadores físicos (ZKTeco y Hikvision)
resumen: Conecta tú mismo tu reloj ZKTeco o Hikvision desde Configuración › Checador › Relojes checadores; el asistente te dice qué escribir en el reloj y lo pruebas con una checada.
modulo: reloj-checador
audiencia: [dueno, rh]
pantallas: [/panel/integraciones/relojes, /panel/integraciones/relojes/nuevo, /panel/integraciones/relojes/[id], /panel/integraciones/relojes/[id]/personas]
palabras: [traer personas del reloj, personas del reloj, por completar, checador físico, reloj checador, ZKTeco, Hikvision, reloj de huella, biométrico, dispositivo, número de serie, ADMS, HTTP Listening, PIN, código, asistencia automática, probar reloj, recibe checadas, quién está en el reloj, enviar empleados]
orden: 80
actualizado: 2027-01-16
fuentes: [src/components/relojes/TraerPersonas.jsx, src/components/relojes/PersonasDelReloj.jsx, src/lib/relojes/traerReloj.mjs, src/app/panel/empleados/PorCompletar.jsx, src/components/relojes/RelojesEmpresa.jsx, src/components/relojes/AsistenteReloj.jsx, src/components/relojes/DetalleReloj.jsx, src/lib/relojes/relojes.mjs, src/app/panel/empleados/tabs/TabLaborales.jsx]
---

## Para qué sirve

Si prefieres un **checador físico** (de huella, rostro o tarjeta) en la entrada, ADAMIA puede recibir sus checadas. Las checadas del equipo llegan al sistema igual que las del reloj en tableta: aparecen en **Asistencias**, **Entradas y salidas** y el **Monitor**.

ADAMIA es compatible con relojes **ZKTeco** y **Hikvision** conectados a internet, y **tú mismo** los das de alta y los pruebas en **Configuración › Checador › Relojes checadores** (también llegas desde **Configuración › Cuenta › Integraciones**).

## Quién la usa

El dueño o Recursos Humanos con permiso de **Asistencias**. Si tienes varias empresas, eliges la empresa arriba y solo ves los relojes de tus empresas.

## Antes de empezar

- Ten a la mano el **número de serie (SN)** del reloj; viene en una etiqueta del aparato, en la caja o en su menú.
- El reloj debe tener **conexión a internet** (cable o Wi-Fi).
- Ten acceso al menú del reloj (ZKTeco) o a su página web con el usuario administrador del reloj (Hikvision).

## Cómo agregar un reloj

1. Entra a **Configuración › Checador › Relojes checadores** y da clic en **Agregar reloj**.
2. **Marca:** elige ZKTeco o Hikvision. El asistente te da una pista para reconocerlo.
3. **Número de serie:** escríbelo como aparece en el reloj y ponle un nombre, por ejemplo «Entrada principal». Al dar **Registrar reloj** queda dado de alta en tu empresa.
4. **Configurar el reloj:** el asistente te muestra en qué menú entrar y los valores exactos que debes escribir, cada uno con su botón para **copiar**.
   - **ZKTeco:** en el menú **Comunicación › Servidor en la nube (ADMS)** escribe la **dirección del servidor**. El **puerto** te lo indica soporte de ADAMIA.
   - **Hikvision:** en su página web, en **HTTP Listening**, escribe protocolo, servidor, puerto y la URL que te muestra el asistente. Da clic en **Generar usuario y contraseña** y escríbelos también. Después activa **Notify Surveillance Center** en la vinculación de los eventos de acceso; sin eso el reloj no manda las checadas.
5. **Dar de alta a las personas:** en el reloj, el número de usuario de cada persona debe ser **igual a su código** en ADAMIA. En un **ZKTeco** puedes dar clic en **Enviar empleados al reloj**: ADAMIA manda a todos tus relojes ZKTeco activos a las personas activas con código y Asistencia Automática apagada; el reloj las toma en 1 a 2 minutos. El rostro o la huella se registran después en el reloj. A un **Hikvision** ADAMIA no le puede mandar personas: se dan de alta en el reloj.
6. **Probar:** haz una checada en el reloj y quédate en la pantalla. ADAMIA revisa cada 5 segundos, hasta 3 minutos, y te avisa «Llegó la checada de las 10:32». Si no llega, te muestra qué revisar. Puedes saltar la prueba y terminar.

> **Importante:** la contraseña del reloj Hikvision solo se muestra **una vez**. Si la pierdes, usa **Generar credenciales** en la lista y escribe las nuevas en el reloj: las anteriores dejan de funcionar.

> **Consejo:** los nombres del menú pueden cambiar un poco según el modelo y la versión del reloj.

## La lista de relojes

En **Configuración › Checador › Relojes checadores** ves cada reloj con su nombre, número de serie, marca y **Último evento**:

- **Registrada:** la última checada entró bien.
- **Nunca ha llegado una checada:** el reloj todavía no se comunica; revisa su configuración y pruébalo.
- **Código de empleado no encontrado:** el número de usuario del reloj no coincide con el código de una persona activa.

Da clic en el **nombre** del reloj (o en **Ver detalle**) para abrir su detalle. Desde cada renglón también puedes **editar el nombre**, **configurar y probar** otra vez, **generar credenciales** (Hikvision), apagarlo con el interruptor **Activo** o **eliminarlo**.

## Ver si tu reloj recibe checadas y quién está

Abre el reloj desde la lista (clic en su nombre). Arriba ves su estado:

- **Recibiendo checadas:** llegó al menos una checada en las últimas 24 horas.
- **Sin checadas recientes:** ya ha mandado checadas, pero ninguna en las últimas 24 horas. Revisa que esté prendido y con internet.
- **Nunca ha mandado:** todavía no llega nada; usa **Configurar y probar**.

Debajo están el **último evento**, las **checadas de hoy** y de los **últimos 7 días**, y cuántas personas hay. En las pestañas:

- **Checadas recibidas:** las últimas 30 que mandó el reloj, con la hora, el código, la persona y si se registró. Se actualiza sola cada 15 segundos mientras la tienes abierta, así que puedes checar en el reloj y ver cómo llega.
- **Personas:** las personas activas con código de empleado y su **última checada en ese reloj** (últimos 90 días). Filtra por **Nunca han checado aquí** para ver a quién falta registrar.
  - En un **ZKTeco** también ves su **estado en el reloj**: **Enviado ✓** (el reloj confirmó que la recibió), **Pendiente** (en camino), **Error** (el reloj no la confirmó; vuelve a sincronizar) o **No enviado**. Con **Sincronizar empleados** las mandas otra vez a todos tus relojes ZKTeco activos.
  - En un **Hikvision** ADAMIA no puede leer la lista de personas del reloj: solo sabe quién ha checado en él.

> **Importante:** el rostro y la huella viven en cada reloj; ADAMIA no los manda. «Enviado ✓» quiere decir que el reloj ya tiene a la persona, pero ella todavía tiene que registrar ahí su rostro o huella.

## Traer a ADAMIA las personas que ya tiene un reloj ZKTeco

Si tu reloj **ZKTeco** ya tiene personas registradas (con su rostro o huella), no tienes que darlas de alta una por una:

1. Abre el reloj y presiona **Traer personas del reloj**. ADAMIA le pide su lista y verás **Pidiendo la lista al reloj…**; el reloj la manda en su siguiente conexión (normalmente en menos de un minuto). Puedes salir: la lista queda guardada en el reloj.
2. Cuando llega, entra a **Ver personas del reloj**. ADAMIA compara el **número del reloj (PIN)** con el **código de checador** de los empleados de la empresa del reloj:
   - **Nueva:** nadie tiene ese código.
   - **Ya está:** ese código ya es de un empleado con un nombre parecido.
   - **Revisar:** el código es de un empleado con un nombre muy distinto, o el reloj no trae nombre (escríbelo al crearla).
3. Usa **Seleccionar las N nuevas** (o elige una por una), escoge si quieres el **departamento** que se les pondrá y presiona **Crear empleados**. Se crean **activos**, con su nombre y su número del reloj como código; sin horario, correo, puesto ni sueldo. No se manda correo ni WhatsApp a nadie y no se cambia nada en el reloj: sus rostros y huellas siguen sirviendo.
4. Con **Completar información** llegas a **Empleados › Por completar**, donde ves qué le falta a cada quien (puesto, CURP, NSS, sueldo o correo). Complétalo en su ficha o con **Descargar Excel para completar**, que baja la plantilla de **Importar Excel › Actualizar** con esas personas.

Si el reloj nunca se ha comunicado con ADAMIA, o hace rato que no lo hace, el botón dice **Conecta el reloj primero**: revisa su configuración con esta guía.

## Preguntas frecuentes

### ¿ADAMIA manda a las personas al reloj?

En los relojes **ZKTeco activos**, sí: ADAMIA manda a las personas que das de alta, reactivas o a las que les cambias el código o el nombre (si tienen código y Asistencia Automática apagada). Para mandar a las que ya tenías, usa **Sincronizar empleados** en el detalle del reloj (o **Sincronizar con reloj** en Empleados). Las huellas o el rostro se registran en el propio reloj. En los relojes **Hikvision** das de alta a cada persona en el reloj o en su página web.

### ¿Tengo que hacer algo en la ficha del empleado?

Revisa en la ficha, pestaña **Checador y rostro** (para cambiarlo, `Editar` → **Checador y acceso**), que su **código** sea el mismo que en el checador y que **Asistencia Automática** esté apagada. Con Asistencia Automática encendida el sistema genera sus registros con su horario y no toma sus checadas del equipo.

### ¿Las checadas del equipo hacen la pregunta «¿Sales a comer?»?

No: el equipo físico solo manda la hora de cada checada. Si necesitas controlar la comida con detalle, el reloj de ADAMIA en tableta pregunta y tiene **Voy a comer**.

### ¿Puedo corregir una checada que vino del equipo?

Sí, igual que cualquier otra, en el reloj del día con su motivo. Ver [Cómo corregir la checada de un día](/ayuda/asistencias/corregir-checada-del-dia).

### ¿Qué pasa si una persona checa dos veces seguidas en el equipo?

El sistema ignora la checada repetida para no duplicar el registro.

## Qué pasa si…

- **…el número de serie ya está registrado:** el asistente te avisa. Si el reloj es tuyo y no aparece en tu lista, avísale a soporte de ADAMIA.
- **…apagas el reloj con el interruptor Activo:** ADAMIA deja de tomar sus checadas hasta que lo vuelvas a encender.
- **…eliminas el reloj:** sus checadas dejan de llegar; las que ya llegaron no se borran.
- **…el empleado no existe o tiene otro código:** la checada no se registra; revisa el código en su ficha.
- **…el equipo pierde internet:** no podrá enviar sus checadas a ADAMIA mientras no tenga conexión.

## Relacionado

- [Cómo instalar el reloj checador de la empresa](/ayuda/reloj-checador/abrir-el-reloj-de-la-empresa)
- [Cómo elegir la forma de checar de cada empleado](/ayuda/reloj-checador/como-checa-cada-empleado)
- [Cómo consultar y corregir entradas y salidas](/ayuda/asistencias/entradas-y-salidas)
