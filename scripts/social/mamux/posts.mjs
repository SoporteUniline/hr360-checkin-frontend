// Calendario: 15 publicaciones, un día sí y uno no, del 9 dic 2026 al 6 ene 2027, 20:30 CDMX.
import { PANT, img, badge } from "./lib.mjs";

const RUTA = img("assets/movil-ruta.png");
const VENTA = img("assets/movil-venta.png");
const u = (c) => `https://mamu.mx/?utm_source=facebook&utm_medium=social&utm_campaign=${c}`;
export const HORA = "20:30";

export const POSTS = [
  {
    id: "2026-12-09-mapa-en-vivo", fecha: "2026-12-09", formato: "imagen", tema: "Mapa en vivo tipo Uber",
    slides: [{ layout: "lateral", eyebrow: "Logística en vivo", titulo: "Ve tu ruta <b>moverse en el mapa.</b>", h1Size: 78,
      sub: "Ubicación de cada repartidor en tiempo real, como en Uber.", pantalla: PANT.mapa(),
      badge: badge("pin", "#fff", "#FF6B00", "Última señal", "hace 1 min · con dirección", "left:64px;top:1150px") }],
    content: `¿Dónde va tu camión en este momento? 🚚📍

Con Mamux lo ves en el mapa, en vivo, como en Uber:
✅ Ubicación de cada repartidor en tiempo real
✅ Dirección y hora de su última señal
✅ Sigue compartiendo aunque la app esté cerrada (app Android, con aviso y consentimiento)
✅ Recorrido del día para revisar la ruta que siguió

Todo dentro de tu ERP, sin pagar servicios de mapas aparte.

👉 Conoce más en ${u("funcion")}

#Mamux #VentaEnRuta #Distribuidoras #ERP #Logística`,
  },
  {
    id: "2026-12-11-erp-completo", fecha: "2026-12-09", formato: "carrusel", tema: "ERP completo: de la bodega al cobro",
    slides: [
      { tipo: "portada", eyebrow: "ERP para distribuidoras", titulo: "Un solo sistema, <b style='color:#FF6B00'>de la bodega al cobro.</b>", h1Size: 92,
        sub: "Ventas, inventario, entregas, cobranza y factura conectados.", pantalla: RUTA, telX: 625, telY: 360 },
      { tipo: "lamina", icono: "cart", titulo: "Vende como <b>tú vendes</b>", vinetas: ["Cotizaciones, pedidos y venta directa", "Precio de la lista de cada cliente", "Crédito con límite controlado", "Punto de venta para mostrador"], pantalla: VENTA },
      { tipo: "lamina", icono: "box", titulo: "Inventario <b>que cuadra</b>", vinetas: ["Físico, apartado y disponible", "Varios almacenes y camiones", "Lotes y caducidad (FEFO)", "Traspasos, mermas y kardex"], pantalla: PANT.inventario() },
      { tipo: "lamina", icono: "wallet", titulo: "Cobra y <b>factura</b>", vinetas: ["Cobranza en campo y CxC", "Liquidación de efectivo de la ruta", "Factura CFDI 4.0 desde la venta", "Comisiones y gastos por ruta"], pantalla: PANT.cfdi() },
      { tipo: "cierre", titulo: "Tan grande como <b>tu operación.</b>", sub: "App de ruta + panel web, en una misma plataforma." },
    ],
    content: `Tu operación no cabe en una libreta y tres Excel. 🦣

Mamux es un ERP completo para distribución y venta en ruta. Desliza 👉
✅ Ventas: cotizaciones, pedidos, venta directa y punto de venta
✅ Inventario: físico, apartado y disponible, con lotes y caducidad
✅ Cobranza, liquidación de efectivo y factura CFDI 4.0
✅ App de ruta + panel web conectados

Un solo sistema, de la bodega al cobro.

👉 ${u("carrusel")}

#Mamux #ERP #Distribuidoras #VentaEnRuta #Pymes`,
  },
  {
    id: "2026-12-13-factura-cfdi", fecha: "2026-12-11", formato: "imagen", tema: "Factura CFDI 4.0 desde la venta",
    slides: [{ layout: "navy", eyebrow: "Facturación", titulo: "Factura desde la venta, <b style='color:#FF6B00'>sin recapturar.</b>", h1Size: 76, top: 340,
      sub: "CFDI 4.0 timbrado desde la venta, con PDF y XML.", pantalla: PANT.cfdi(),
      telX: 610, telS: 1.0, telY: 290 }],
    content: `¿Sigues capturando la venta dos veces para poder facturarla? 🧾

En Mamux timbras directo desde la venta:
✅ Factura CFDI 4.0 desde la propia venta
✅ PDF con tu logotipo y XML
✅ Saldo de timbres siempre a la vista
✅ Facturas libres y cancelación con los motivos del SAT

Menos captura, menos errores, cierre de mes más tranquilo.

👉 ${u("funcion")}

#Mamux #CFDI #FacturaElectronica #ERP #Distribuidoras`,
  },
  {
    id: "2026-12-15-reel-sin-senal", fecha: "2026-12-13", formato: "reel", tema: "Funciona sin internet (reel)", reel: "sin-senal",
    content: `Sin señal… ¿y la venta? 📵

Con Mamux tu vendedor sigue trabajando:
✅ Ventas, pedidos, cobros y visitas se guardan en el teléfono
✅ Se suben solos cuando vuelve la señal
✅ Sin duplicar nada

Tu ruta sigue, aunque no haya señal.

👉 ${u("reel")}

#Mamux #VentaEnRuta #Preventa #ERP #Distribuidoras`,
  },
  {
    id: "2026-12-17-inventario-apartado", fecha: "2026-12-15", formato: "imagen", tema: "Inventario físico, apartado y disponible",
    slides: [{ layout: "dato", eyebrow: "Inventario", titulo: "Sabe qué tienes… <b>y qué ya está comprometido.</b>", h1Size: 80,
      datos: [["Físico", "70", "cajas en bodega"], ["Apartado", "20", "por 2 pedidos"], ["Disponible", "50", "para vender hoy", 1]],
      sub: "Los pedidos apartan sin descontar; se descuenta con la entrega real. Ejemplo con datos ilustrativos.", datoY: 600, subY: 1010 }],
    content: `¿Vendiste algo que ya estaba prometido a otro cliente? 📦

En Mamux cada producto te muestra:
✅ Físico: lo que hay en el almacén
✅ Apartado: lo comprometido en pedidos (y cuál pedido lo tiene)
✅ Disponible: lo que sí puedes vender
✅ Lotes y caducidad: sale primero lo que caduca primero

Inventario que cuadra con la realidad.

👉 ${u("funcion")}

#Mamux #Inventario #Distribuidoras #ERP #Almacén`,
  },
  {
    id: "2026-12-19-precios-promociones", fecha: "2026-12-17", formato: "carrusel", tema: "Listas de precios y promociones",
    slides: [
      { tipo: "portada", eyebrow: "Precios y promociones", titulo: "Cada cliente, <b style='color:#FF6B00'>su precio.</b> Siempre.", h1Size: 88,
        sub: "Lo defines una vez y se aplica en oficina, ruta y tienda en línea.", pantalla: PANT.precios(), telX: 625, telY: 360 },
      { tipo: "lamina", icono: "layers", titulo: "Listas que <b>se actualizan solas</b>", vinetas: ["«Mayoreo» = General − 8 %", "Reglas por producto o categoría", "% sobre costo o sobre otra lista"], pantalla: PANT.precios() },
      { tipo: "lamina", icono: "tag", titulo: "Promociones <b>automáticas</b>", vinetas: ["Descuentos o regalos", "«Por cada 10 llévate 1»", "Por días de la semana", "Regalo solo si hay existencia"], pantalla: PANT.promos() },
      { tipo: "cierre", titulo: "Vende sin calcular <b>a mano.</b>", sub: "IVA e IEPS configurables y redondeo incluidos." },
    ],
    content: `¿Tu vendedor calcula precios y promociones a mano en la calle? 🧮

Con Mamux lo defines una vez y se aplica solo. Desliza 👉
✅ Listas de precios que dependen de otras (Mayoreo = General − 8 %)
✅ Promociones automáticas: descuentos o regalos por días
✅ El mismo precio en oficina, app de ruta y tienda en línea
✅ IVA e IEPS configurables

👉 ${u("carrusel")}

#Mamux #ListasDePrecios #Promociones #ERP #VentaEnRuta`,
  },
  {
    id: "2026-12-21-venta-a-cuotas", fecha: "2026-12-19", formato: "imagen", tema: "Venta a cuotas con cobrador",
    slides: [{ layout: "naranja", eyebrow: "Cobranza", titulo: "Vende a cuotas <b>y cobra a tiempo.</b>", h1Size: 80, top: 320,
      sub: "Enganche, calendario y cobrador asignado.", pantalla: PANT.cuotas() }],
    content: `¿Vendes a plazos y la cobranza se te escapa? 💳

Con la venta a cuotas de Mamux:
✅ Planes con enganche, interés y mora
✅ Calendario de pagos y contrato con firma en pantalla
✅ Asignas un cobrador y lo ve en su app de ruta
✅ Cartera de cobranza siempre al día

Vende más, cobra mejor.

👉 ${u("funcion")}

#Mamux #Cobranza #VentasAPlazos #ERP #Pymes`,
  },
  {
    id: "2026-12-23-reel-dia-en-ruta", fecha: "2026-12-21", formato: "reel", tema: "Un día en ruta (reel)", reel: "dia-en-ruta",
    content: `Así se ve un día en ruta con Mamux 🚚

✅ Inicias jornada con kilometraje
✅ Visitas con GPS y resultado
✅ Vendes con el precio de cada cliente
✅ Ticket por Bluetooth o PDF por WhatsApp
✅ Liquidas el efectivo al cierre

Todo desde el teléfono, con o sin señal.

👉 ${u("reel")}

#Mamux #VentaEnRuta #Repartidores #ERP #Distribuidoras`,
  },
  {
    id: "2026-12-25-analisis-ia", fecha: "2026-12-23", formato: "imagen", tema: "Análisis semanal con IA",
    slides: [{ layout: "centro", eyebrow: "Reportes e IA", titulo: "Cada semana, <b>una IA te dice qué atender.</b>", h1Size: 80,
      sub: "Hallazgos concretos con prioridad sobre ventas, cartera e inventario.", pantalla: PANT.ia(), telX: 600, telY: 640, btnY: 760,
      badge: badge("sparkles", "#fff", "#FF6B00", "Hallazgos", "con prioridad", "left:64px;top:1020px") }],
    content: `Mientras descansas, tu ERP revisa el negocio. 🤖

El análisis semanal con IA de Mamux:
✅ Revisa ventas, cartera, inventario y promociones
✅ Te deja hallazgos concretos con prioridad
✅ Ejemplo: «12 clientes llevan 3 semanas sin visita»
✅ Todo queda en tu historial, semana a semana

Felices fiestas de parte de Mamux 🦣🎄

👉 ${u("funcion")}

#Mamux #InteligenciaArtificial #ERP #Reportes #Pymes`,
  },
  {
    id: "2026-12-27-compras-sugeridas", fecha: "2026-12-25", formato: "carrusel", tema: "Compras: sugerida, recepciones y CxP",
    slides: [
      { tipo: "portada", eyebrow: "Compras", titulo: "Compra lo que <b style='color:#FF6B00'>de verdad se vende.</b>", h1Size: 92,
        sub: "Sin quedarte corto ni llenar la bodega de más.", pantalla: PANT.compras(), telX: 625, telY: 360 },
      { tipo: "lamina", icono: "chart", titulo: "Compra <b>sugerida</b>", vinetas: ["Según lo que vendes por día", "Respeta mínimos y máximos", "Múltiplos de compra", "Por producto y proveedor"], pantalla: PANT.compras() },
      { tipo: "lamina", icono: "box", titulo: "Recibe <b>con lotes</b>", vinetas: ["Recepciones parciales o completas", "Lotes y caducidad desde la entrada", "Actualiza el costo del producto"], pantalla: PANT.inventario() },
      { tipo: "lamina", icono: "coins", titulo: "Paga <b>sin perder el saldo</b>", vinetas: ["Cuentas por pagar por proveedor", "Pagos a lo más antiguo o a mano", "Saldo a favor", "Días de crédito"], pantalla: PANT.cxp() },
      { tipo: "cierre", titulo: "Compras <b>con datos,</b> no con corazonadas.", h1Size: 88, sub: "Proveedores, órdenes, recepciones y pagos en Mamux." },
    ],
    content: `¿Compras «a ojo»? 👀📦

Con Mamux la compra sale de tus datos. Desliza 👉
✅ Compra sugerida según lo que vendes por día, mínimos, máximos y múltiplos
✅ Órdenes de compra con folio automático
✅ Recepciones parciales o completas, con lotes
✅ Cuentas por pagar y saldo a favor por proveedor

👉 ${u("carrusel")}

#Mamux #Compras #Inventario #ERP #Distribuidoras`,
  },
  {
    id: "2026-12-29-dashboard", fecha: "2026-12-27", formato: "imagen", tema: "Dashboard: tu negocio de un vistazo",
    slides: [{ layout: "escritorio", eyebrow: "Panel web", titulo: "Cierra el año <b style='color:#FF6B00'>viendo tus números.</b>", h1Size: 84,
      sub: "Ventas, cobranza, gastos, cartera e inventario en una sola pantalla.", captura: img("assets/escritorio-dashboard-rec.png"), pcY: 760, btnY: 600 }],
    content: `Cierra el año con los números claros. 📊

El dashboard de Mamux te muestra en una sola pantalla:
✅ Ventas, cobrado y gastos del periodo
✅ Cartera vencida y pedidos pendientes
✅ Cobertura de clientes y entregas completadas
✅ Reportes en Excel y PDF cuando los necesites

Sin capturar nada dos veces: sale de la operación real.

👉 ${u("funcion")}

#Mamux #Dashboard #ERP #Reportes #Pymes`,
  },
  {
    id: "2026-12-31-reel-pedido-entrega", fecha: "2026-12-31", formato: "reel", tema: "Del pedido a la entrega (reel)", reel: "pedido-entrega",
    content: `Del pedido a la entrega, sin perder nada en el camino 🚚

✅ El pedido aparta inventario sin descontarlo
✅ Armas la carga del día y asignas camión y repartidor
✅ Lo sigues en el mapa en vivo
✅ Entrega con cobro y todo cuadra solo

¡Feliz año nuevo de parte de Mamux! 🦣🎆

👉 ${u("reel")}

#Mamux #Logística #Entregas #ERP #Distribuidoras`,
  },
  {
    id: "2027-01-02-roles-y-permisos", fecha: "2026-12-29", formato: "imagen", tema: "Roles, permisos y PIN",
    slides: [{ layout: "lateral", eyebrow: "Seguridad", titulo: "Cada quien ve <b>solo lo que le toca.</b>", h1Size: 86, ancho: 505,
      sub: "Permisos por módulo y PIN para acciones sensibles.", pantalla: PANT.seguridad(),
      badge: badge("shield", "#fff", "#0B3155", "Verificación en 2 pasos", "e historial de accesos", "left:64px;top:1150px") }],
    content: `Empieza el año con tu operación bajo control. 🔐

En Mamux tú decides qué puede hacer cada quien:
✅ Roles y permisos por módulo y acción
✅ «Ver solo lo propio» y ocultar costos y crédito
✅ PIN y motivo para cancelar o corregir
✅ Verificación en dos pasos e historial de accesos

👉 ${u("funcion")}

#Mamux #Seguridad #ERP #Pymes #Distribuidoras`,
  },
  {
    id: "2027-01-04-canales-whatsapp-tienda", fecha: "2027-01-02", formato: "carrusel", tema: "WhatsApp Business, tienda B2B y correo",
    slides: [
      { tipo: "portada", eyebrow: "Canales", titulo: "Tus clientes también <b style='color:#FF6B00'>te piden solos.</b>", h1Size: 92,
        sub: "WhatsApp, tienda en línea y correo dentro de tu ERP.", pantalla: PANT.whatsapp(), telX: 625, telY: 360 },
      { tipo: "lamina", icono: "msg", titulo: "WhatsApp <b>Business</b>", vinetas: ["Tu número dentro de Mamux", "Chats ligados a cada cliente", "Recordatorios de cobranza"], pantalla: PANT.whatsapp() },
      { tipo: "lamina", icono: "globe", titulo: "Tienda en línea <b>B2B</b>", vinetas: ["Cada cliente con su usuario", "Su lista de precios", "Existencia real", "Llega como un pedido más"], pantalla: PANT.tienda() },
      { tipo: "cierre", titulo: "Vende también <b>cuando no estás.</b>", h1Size: 90, sub: "Y envía tickets, cotizaciones y facturas desde tu Gmail." },
    ],
    content: `¿Tus clientes te piden por WhatsApp y se pierden los mensajes? 💬

Con Mamux los canales viven dentro de tu ERP. Desliza 👉
✅ WhatsApp Business: chats ligados a la ficha del cliente
✅ Tienda en línea B2B con su precio y existencia real
✅ El pedido llega a Mamux como uno más
✅ Tickets, cotizaciones y facturas desde tu Gmail

👉 ${u("carrusel")}

#Mamux #WhatsAppBusiness #TiendaEnLinea #ERP #Distribuidoras`,
  },
  {
    id: "2027-01-06-punto-de-venta", fecha: "2027-01-04", formato: "imagen", tema: "Punto de venta para mostrador",
    slides: [{ layout: "naranja", eyebrow: "Punto de venta", titulo: "También en <b>tu mostrador.</b>", h1Size: 82, top: 380,
      sub: "Turnos de caja, escáner, báscula y pagos combinados.", pantalla: PANT.pos(),
 }],
    content: `Ruta y mostrador, en el mismo sistema. 🏪

El punto de venta de Mamux:
✅ Turnos de caja con corte en PDF
✅ Escáner y báscula
✅ Pagos combinados (efectivo + tarjeta)
✅ Ventas en espera mientras atiendes a otro cliente

Mismo inventario, mismos precios, mismos reportes.

👉 ${u("funcion")}

#Mamux #PuntoDeVenta #ERP #Abarrotes #Pymes`,
  },
];
