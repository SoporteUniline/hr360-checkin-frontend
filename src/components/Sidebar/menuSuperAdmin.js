// Menú del Super Admin (tipo_usuario «Admin», rutas /dashboard/*). Lo usan el menú lateral (Sidebar/nav-main.jsx) y
// los accesos rápidos del Resumen (/dashboard). La paleta de búsqueda (CommandPalette.jsx) usa las mismas secciones.
import {
  BadgeDollarSign, BellRing, Building, CalendarPlus, CircleUserRoundIcon, Contact, FileText, Gift, HandCoins, Handshake, Landmark, LayoutDashboard,
  LayoutGrid, Mail, Megaphone, MessageCircle, MessageSquareText, Monitor, Newspaper, ReceiptText, Settings2, ShieldCheck,
  Stamp, Table2, UsersIcon, Wallet,
} from "lucide-react";

// (14/01/2027, maqueta «Super Admin ordenado» aprobada por el dueño) El Super Admin (tipo_usuario «Admin», rutas
// /dashboard/*) usa el mismo mecanismo de grupos que RH: 7 grupos con las mismas pantallas y rutas de antes (y Newsletter,
// Tablas fiscales, Seguridad y Mi cuenta, que existían pero no estaban en el menú). Antes: 18 entradas sueltas.
//   Resumen (/dashboard) · Clientes · Ventas · Cobranza · Marketing · WhatsApp · Sistema
// (27/11/2026) Prospectos: quienes dejaron sus datos en los pop-ups y en Contacto, con su permiso de noticias y CSV.
// (05/12/2026, docs/ventas-partners.md) Ventas: el CRM de prospectos y los partners que recomiendan ADAMIA.
// (15/12/2026, docs/correos-reuniones.md) Correos y reuniones: invitaciones con .ics y correos con documentos por Gmail.
// (03/12/2026) Una sola lista de precios: la usan la facturación, Contratar plan, el cotizador y la página /precios.
// (04/12/2026) Blog automático: un artículo cada lunes con fuentes verificadas (docs/blog-automatico.md).
// (15/01/2027) Redes sociales: el blog y los ebooks salen solos en Facebook (Adamia.oficial) por Hades (antes Zernio).
// (26/11/2026) Plantillas de WhatsApp de Meta (Hades): crear, editar, enviar a aprobación y comparar con el sistema.
// (25/11/2026) Créditos de Adamia AI: costo, cobro y ganancia por empresa; tipo de cambio, margen, regalos y paquetes.
// (28/11/2026) Timbres de nómina por empresa y mes (CFDI con Facturama): dato para cobrar, sin cobro todavía.
// Módulos por plan: qué incluye cada plan (los extras de una empresa, en su detalle).
// Por omisión solo se abre el grupo de la pantalla actual (en /dashboard, Resumen); los demás, cerrados.
// `corto`: el nombre en los accesos rápidos del Resumen (src/app/dashboard/page.jsx).
const itemAdmin = (title, url, icon, extra = {}) => ({ title, url, icon, rol: "Admin", ...extra });
export const menuGroupsAdmin = [
  {
    group: "Resumen",
    groupIcon: LayoutDashboard,
    items: [itemAdmin("Resumen", "/dashboard", LayoutDashboard)],
  },
  {
    group: "Clientes",
    groupIcon: Building,
    items: [
      itemAdmin("Empresas", "/dashboard/empresas", Building),
      itemAdmin("Usuarios", "/dashboard/usuarios", UsersIcon),
      itemAdmin("Checadores", "/dashboard/checadores", Monitor),
      itemAdmin("Módulos por plan", "/dashboard/modulos", LayoutGrid, { corto: "Módulos" }),
    ],
  },
  {
    group: "Ventas",
    groupIcon: Handshake,
    items: [
      itemAdmin("Prospectos", "/dashboard/prospectos", Contact, { matchPrefix: true }),
      itemAdmin("Partners", "/dashboard/partners", Handshake, { matchPrefix: true }),
      itemAdmin("Cotizaciones", "/dashboard/cotizaciones", FileText),
      itemAdmin("Correos y reuniones", "/dashboard/correos-reuniones", CalendarPlus, { corto: "Correos" }),
      itemAdmin("Cupones", "/dashboard/cupones", Gift),
    ],
  },
  {
    group: "Cobranza",
    groupIcon: ReceiptText,
    items: [
      // (18/01/2027, maqueta «cobranza») Por cobrar: empresas con saldo, comprobantes por revisar y acciones de cobro.
      itemAdmin("Por cobrar", "/dashboard/cobranza", HandCoins, { matchPrefix: true }),
      itemAdmin("Facturación", "/dashboard/facturacion", ReceiptText),
      itemAdmin("Precios", "/dashboard/precios", BadgeDollarSign),
      itemAdmin("Cuentas bancarias", "/dashboard/cuentas-bancarias", Landmark, { corto: "Cuentas" }),
      itemAdmin("Timbres de nómina", "/dashboard/timbres", Stamp, { corto: "Timbres" }),
      itemAdmin("Créditos de Adamia AI", "/dashboard/creditos-ia", Wallet, { corto: "Créditos IA" }),
    ],
  },
  {
    group: "Marketing",
    groupIcon: Megaphone,
    items: [
      itemAdmin("Blog", "/dashboard/blog", Newspaper),
      // (09/12/2026) «Redes sociales» fuera del menú: las publicaciones las lleva el Gestor de RS AI. La página sigue en /dashboard/redes.
      itemAdmin("Newsletter", "/dashboard/newsletter", Mail),
      itemAdmin("Pop-ups de la página", "/dashboard/popups", Megaphone, { corto: "Pop-ups" }),
      itemAdmin("Mensajes del sistema", "/dashboard/mensajes-sistema", BellRing, { corto: "Mensajes" }),
    ],
  },
  {
    group: "WhatsApp",
    groupIcon: MessageCircle,
    items: [
      itemAdmin("Reclutamiento", "/dashboard/whatsapp", MessageCircle),
      itemAdmin("Plantillas", "/dashboard/plantillas-whatsapp", MessageSquareText),
    ],
  },
  {
    group: "Sistema",
    groupIcon: Settings2,
    items: [
      itemAdmin("Tablas fiscales", "/dashboard/tablas-fiscales", Table2),
      itemAdmin("Seguridad y autenticador", "/dashboard/seguridad", ShieldCheck, { corto: "Seguridad" }),
      itemAdmin("Mi cuenta", "/dashboard/cuenta", CircleUserRoundIcon),
    ],
  },
];
