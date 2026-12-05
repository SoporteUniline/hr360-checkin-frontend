"use client";
import { demoCompartida, paginasDemo } from "@/lib/demo-compartida.mjs";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarInput,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/context/AuthContext";
import { Capacitor } from "@capacitor/core";
import {
  MessageSquareText,
  UsersIcon,
  ClipboardCheck,
  CircleUserRoundIcon,
  ClockIcon,
  ClockArrowUp,
  BellRing,
  UserRound,
  BookOpen,
  Building,
  Store,
  HeartHandshake,
  Gift,
  Wallet,
  Stamp,
  Megaphone,
  Contact,
  Handshake,
  HandCoins,
  MapPin,
  Route,
  BriefcaseBusiness,
  BarChart3,
  FileBarChart2,
  LayoutDashboard,
  Newspaper,
  FileText,
  CalendarDays,
  CalendarCheck2,
  FolderClosed,
  ShieldCheck,
  Plug,
  UserCog,
  Monitor,
  CreditCard,
  Landmark,
  LayoutTemplate,
  FilePlus2,
  FolderOpen,
  FolderCog,
  FolderTree,
  FileWarning,
  SlidersHorizontal,
  ListPlus,
  ReceiptText,
  BadgeDollarSign,
  CalendarClock,
  TriangleAlert,
  Package,
  ListChecks,
  PenLine,
  ClipboardList,
  Settings2,
  MessageCircle,
  LayoutGrid,
  Activity,
  PartyPopper,
  Target,
  Grid3x3,
  MessageSquareHeart,
  UserPlus,
  FolderCheck,
  ClipboardPen,
  Sparkles,
  ShieldAlert,
  CircleHelp,
  Fingerprint,
  House,
} from "lucide-react";
import {
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Search,
  X as XIcon,
} from "lucide-react";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { useModulosActivos } from "@/components/modulos/useModulos";
import { useConfirmarSalida } from "@/components/cambios/CambiosPendientes";
import { filtrarGrupos, rutaPermitida } from "@/lib/modulos/menu.mjs";
import { filtrarGruposPorPermisos, rutaPermitidaAcceso } from "@/lib/permisos/permisos.mjs";
import {
  RECRUITMENT_NAV,
  isRecruitmentNavActive,
} from "@/components/reclutamiento/navigation";
import { VISTAS_RH } from "@/lib/evaluaciones/vistas.mjs";
import { SECCIONES_NOMINA } from "@/lib/nomina/secciones.mjs";
import { useMenuEvaluaciones } from "./useMenuEvaluaciones";
import useMonitorEquipo from "@/hooks/useMonitorEquipo";
import { ContadorEncuestas, useMisEncuestas } from "@/components/clima/AvisoEncuestas";
import { RUTA_PANEL as RUTA_MIS_ENCUESTAS } from "@/lib/clima/pendientes.mjs";
const ICONOS_EVALUACION = {
  campanas: ClipboardList,
  plantillas: LayoutTemplate,
  "mis-pendientes": PenLine,
  objetivos: Target,
  calibracion: Grid3x3,
  reconocimientos: MessageSquareHeart,
  configuracion: Settings2,
};
const ICONOS_NOMINA = {
  resumen: LayoutDashboard,
  nominas: Wallet,
  bonos: ReceiptText,
  prestamos: Landmark,
  configuracion: Settings2,
  timbrado: Stamp,
  timbres: CreditCard,
};
const dashboardItems = [
  {
    // RH o dueño que también son empleados (tienen ficha con su correo): contestan Clima y NOM-035 desde el panel.
    // Solo aparece con ficha; el número son las que faltan por contestar.
    title: "Mis encuestas",
    url: RUTA_MIS_ENCUESTAS,
    rol: "Recruiter",
    icon: ClipboardList,
    matchPrefix: RUTA_MIS_ENCUESTAS,
    soloConFicha: true,
  },
  {
    title: "Mis activos y uniformes",
    url: "/empleado/panel/mis-recursos",
    rol: "Empleado",
    icon: Package,
    matchPrefix: "/empleado/panel/mis-recursos",
  },
  {
    title: "Evaluación de desempeño",
    url: "/empleado/panel/evaluaciones",
    rol: "Empleado",
    icon: ClipboardCheck,
    matchPrefix: "/empleado/panel/evaluaciones",
  },
  {
    title: "Encuestas",
    url: "/empleado/panel/encuestas",
    rol: "Empleado",
    icon: ClipboardList,
    matchPrefix: "/empleado/panel/encuestas",
  },
  {
    title: "Solicitudes de mi equipo",
    url: "/empleado/panel/solicitudes-equipo",
    rol: "Empleado",
    icon: ClipboardCheck,
  },
  {
    // Solo si es jefe (GET /checador/mi-equipo/hoy dice es_jefe).
    title: "Monitor de mi equipo",
    url: "/empleado/panel/monitor-equipo",
    rol: "Empleado",
    icon: UsersIcon,
    soloJefe: true,
  },
  {
    title: "Empresas",
    url: "/dashboard/empresas",
    rol: "Admin",
    icon: Building,
  },
  {
    title: "Usuarios",
    url: "/dashboard/usuarios",
    rol: "Admin",
    icon: UsersIcon,
  },
  {
    title: "Checadores",
    url: "/dashboard/checadores",
    rol: "Admin",
    icon: Monitor,
  },
  // {
  //   title: "Contrataciones",
  //   url: "/dashboard/contrataciones",
  //   rol: "Admin",
  //   icon: CreditCard,
  // },
  {
    title: "Facturación",
    url: "/dashboard/facturacion",
    rol: "Admin",
    icon: ReceiptText,
  },
  // (03/12/2026) Una sola lista de precios: la usan la facturación, Contratar plan, el cotizador y la página /precios.
  {
    title: "Precios",
    url: "/dashboard/precios",
    rol: "Admin",
    icon: BadgeDollarSign,
  },
  {
    title: "Cupones",
    url: "/dashboard/cupones",
    rol: "Admin",
    icon: Gift,
  },
  {
    title: "Pop-ups de la página",
    url: "/dashboard/popups",
    rol: "Admin",
    icon: Megaphone,
  },
  // (04/12/2026) Blog automático: un artículo cada lunes con fuentes verificadas (docs/blog-automatico.md).
  {
    title: "Blog",
    url: "/dashboard/blog",
    rol: "Admin",
    icon: Newspaper,
  },
  {
    title: "Mensajes sistema",
    url: "/dashboard/mensajes-sistema",
    rol: "Admin",
    icon: BellRing,
  },
  {
    title: "Cotizaciones",
    url: "/dashboard/cotizaciones",
    rol: "Admin",
    icon: FileText,
  },
  {
    title: "Cuentas bancarias",
    url: "/dashboard/cuentas-bancarias",
    rol: "Admin",
    icon: Landmark,
  },
  {
    title: "WhatsApp (reclutamiento)",
    url: "/dashboard/whatsapp",
    rol: "Admin",
    icon: MessageCircle,
  },
  // (26/11/2026) Plantillas de WhatsApp de Meta (Zernio): crear, editar, enviar a aprobación y comparar con el sistema.
  {
    title: "Plantillas de WhatsApp",
    url: "/dashboard/plantillas-whatsapp",
    rol: "Admin",
    icon: MessageSquareText,
  },
  // (25/11/2026) Créditos de Adamia AI: costo, cobro y ganancia por empresa; tipo de cambio, margen, regalos y paquetes.
  {
    title: "Créditos de Adamia AI",
    url: "/dashboard/creditos-ia",
    rol: "Admin",
    icon: Wallet,
  },
  // (28/11/2026) Timbres de nómina por empresa y mes (CFDI con Facturama): dato para cobrar, sin cobro todavía.
  {
    title: "Timbres de nómina",
    url: "/dashboard/timbres",
    rol: "Admin",
    icon: Stamp,
  },
  // Módulos por empresa: qué incluye cada plan (los extras de una empresa, en su detalle).
  {
    title: "Módulos por plan",
    url: "/dashboard/modulos",
    rol: "Admin",
    icon: LayoutGrid,
  },
  // (27/11/2026) Prospectos: quienes dejaron sus datos en los pop-ups y en Contacto, con su permiso de noticias y CSV.
  // (05/12/2026, docs/ventas-partners.md) Sección «Ventas»: el CRM de prospectos (lista, tablero, hoy, ficha, alta e
  // importación) y los partners que recomiendan ADAMIA (su página /p/<slug>, link, QR y comisiones).
  {
    title: "Prospectos",
    url: "/dashboard/prospectos",
    matchPrefix: true,
    rol: "Admin",
    icon: Contact,
    seccion: "Ventas",
  },
  {
    title: "Partners",
    url: "/dashboard/partners",
    rol: "Admin",
    icon: Handshake,
    seccion: "Ventas",
  },
  {
    // (27/11/2026, pedido del dueño) El muro tipo Facebook del Centro de comunicados: primera entrada del menú y
    // primera pantalla después de entrar (src/lib/inicioPanel.mjs). Se oculta sin el módulo o sin permiso de verlo.
    title: "Muro",
    url: "/panel/muro",
    rol: "Recruiter",
    icon: Newspaper,
  },
  {
    // «Resumen» y no «Inicio»: sin el muro, la primera pantalla de RH es el Monitor.
    title: "Resumen",
    url: "/panel/dashboard",
    rol: "Recruiter",
    icon: LayoutDashboard,
  },
  {
    title: "Solicitud de permisos",
    url: "/empleado/panel/solicitudes",
    rol: "Empleado",
    icon: FileText,
  },
  {
    title: "Reloj Checador",
    url: "/empleado/reloj-checador",
    rol: "Empleado",
    icon: ClockIcon,
  },
];
// (02/12/2026, menú ordenado aprobado por el dueño) Diez grupos, mismas pantallas y rutas de antes: Inicio (Muro y Resumen,
// arriba en dashboardItems) · Asistencia · Personas · Ausencias · Nómina · Talento · Comunicación y tareas · Documentos y
// activos · Configuración · Ayuda. `seccion`: subtítulo dentro del grupo (no es clic; solo se pinta si alguna de sus
// entradas se ve). Lo que oculta cada entrada (rol, módulo, permiso del acceso, demo) sigue saliendo de su url.
const ES_CONFIG = (x) => !!x.enConfiguracion;
const itemNomina = (s, title = s.texto) => ({ title, url: s.href, activa: s.activa, rol: "Recruiter", icon: ICONOS_NOMINA[s.clave] });
const itemEvaluacion = (v, title = v.texto) => ({
  title,
  url: `/panel/evaluaciones/${v.path}`,
  // «Campañas» sigue tomando el grupo en el resultado de una persona (/panel/evaluaciones/resultados/…).
  matchPrefix: v.path === "campanas" ? "/panel/evaluaciones" : true,
  rol: "Recruiter",
  icon: ICONOS_EVALUACION[v.path],
  vistaEvaluacion: v,
});
const itemReclutamiento = (item, title = item.label) => ({ title, url: item.href, icon: item.icon, rol: "Recruiter", matchPrefix: item.matchPrefix });
const conSeccion = (seccion, items) => items.map((it) => ({ ...it, seccion }));
const menuGroups = [
  {
    group: "Asistencia",
    groupIcon: ClockIcon,
    items: [
      { title: "Monitor", url: "/panel/monitor", rol: "Recruiter", icon: Activity },
      { title: "Asistencias", url: "/panel/registro-asistencia", rol: "Recruiter", icon: ClipboardCheck },
      { title: "Entradas y salidas", url: "/panel/registro-de-entradas-y-salidas", rol: "Recruiter", icon: ClockArrowUp },
      // El reloj de la empresa es el botón «Reloj checador» de la barra de arriba (mismo destino, mismos roles y módulo).
      // En la demo compartida esa barra no lo trae: ahí sigue en el menú y lleva a /panel/reloj-demo (ver NavMain).
      { title: "Reloj Checador", url: "/seleccionar-reloj", rol: "Recruiter", icon: ClockIcon, soloDemo: true },
      { title: "Centro de incidencias", url: "/panel/incidencias", rol: "Recruiter", icon: TriangleAlert },
      { title: "Turnos extra", url: "/panel/turnos-extra", rol: "Recruiter", icon: CalendarClock },
      { title: "Reporte de horas", url: "/panel/reporte-horas", rol: "Recruiter", icon: BarChart3 },
      { title: "Reportes personalizados", url: "/panel/reportes-personalizados", rol: "Recruiter", icon: FileBarChart2 },
      { title: "Mapa de rutas", url: "/panel/mapa-de-rutas", rol: "Recruiter", icon: Route },
    ],
  },
  {
    group: "Personas",
    groupIcon: UsersIcon,
    items: [
      { title: "Empleados", url: "/panel/empleados", rol: "Recruiter", icon: UsersIcon },
      // (27/12/2026) Inducción digital: tablero de quienes están por entrar y su checklist del primer día.
      { title: "Nuevos ingresos", url: "/panel/nuevos-ingresos", matchPrefix: true, rol: "Recruiter", icon: UserPlus },
      { title: "Contratos", url: "/panel/contratos", rol: "Recruiter", icon: FileText },
      // (28/11/2026) Expediente por etapas y cumplimiento de ley (lo que falta a cada persona, ZIP y paquete para juicio).
      { title: "Expediente y cumplimiento", url: "/panel/expediente", matchPrefix: true, rol: "Recruiter", icon: FolderCheck },
      { title: "Actas administrativas", url: "/panel/actas-administrativas", rol: "Recruiter", icon: FolderClosed },
      { title: "Turnos", url: "/panel/turnos", rol: "Recruiter", icon: CalendarClock },
      { title: "Panel empleado", url: "/panel/panel-empleado", rol: "Recruiter", icon: UserRound },
    ],
  },
  {
    group: "Ausencias",
    groupIcon: CalendarDays,
    items: [
      { title: "Solicitudes de mi equipo", url: "/panel/solicitudes-equipo", rol: "Recruiter", icon: ClipboardCheck },
      {
        // «Vacaciones» abre directo el panel de vacaciones; debajo, sus cuatro vistas.
        title: "Vacaciones",
        url: "/panel/vacaciones",
        rol: "Recruiter",
        icon: CalendarDays,
        children: [
          { title: "Planeación", url: "/panel/vacaciones/planeacion", icon: CalendarDays },
          { title: "Por ley", url: "/panel/vacaciones/por-ley", icon: BookOpen },
          { title: "Por periodo", url: "/panel/vacaciones/por-periodo", icon: CalendarDays },
          { title: "Registro", url: "/panel/vacaciones/registro", icon: CalendarDays },
        ],
      },
      { title: "Permisos", url: "/panel/permisos", rol: "Recruiter", icon: CalendarCheck2 },
      { title: "Días festivos", url: "/panel/festivos", rol: "Recruiter", icon: CalendarDays },
    ],
  },
  {
    // Nómina es su propio módulo; incluye Finiquitos y Aguinaldos porque también son pagos. Sus secciones salen de
    // src/lib/nomina/secciones.mjs; Configuración, Timbrado y Mis timbres van en Configuración › Nómina.
    group: "Nómina",
    groupIcon: Wallet,
    items: [
      ...SECCIONES_NOMINA.filter((s) => !ES_CONFIG(s)).map((s) => itemNomina(s)),
      { title: "Finiquitos y liquidaciones", url: "/panel/finiquitos-y-liquidaciones", rol: "Recruiter", icon: HandCoins },
      { title: "Aguinaldos", url: "/panel/aguinaldos", rol: "Recruiter", icon: Gift },
    ],
  },
  {
    // Reclutamiento depende del módulo de la empresa; NEXT_PUBLIC_RECRUITMENT_ENABLED="false" queda como interruptor
    // de emergencia que lo oculta para todos (filtrarGrupos). Evaluación: una entrada por vista de RH
    // (src/lib/evaluaciones/vistas.mjs); se ocultan las que el servidor no permite (useMenuEvaluaciones).
    group: "Talento",
    groupIcon: Target,
    items: [
      ...conSeccion("Reclutamiento", [
        ...RECRUITMENT_NAV.filter((item) => !ES_CONFIG(item)).map((item) => itemReclutamiento(item)),
        // Bandeja real de WhatsApp (R1): ruta propia, fuera del layout demo de /panel/reclutamiento.
        { title: "Conversaciones (WhatsApp)", url: "/panel/whatsapp", icon: MessageCircle, rol: "Recruiter" },
      ]),
      ...conSeccion("Evaluación de desempeño", VISTAS_RH.filter((v) => !ES_CONFIG(v)).map((v) => itemEvaluacion(v))),
      // Clima organizacional y NOM-035 (src/components/clima/ModuloClima.jsx): una dirección por vista.
      ...conSeccion("Clima y NOM-035", [
        { title: "Resultados", url: "/panel/clima", rol: "Recruiter", icon: LayoutDashboard },
        { title: "Encuestas", url: "/panel/clima/encuestas", matchPrefix: true, rol: "Recruiter", icon: ClipboardList },
        { title: "Analítica", url: "/panel/clima/analitica", rol: "Recruiter", icon: BarChart3 },
        { title: "NOM-035", url: "/panel/clima/nom035", matchPrefix: true, rol: "Recruiter", icon: ShieldCheck },
      ]),
    ],
  },
  {
    // (27/11/2026) Centro de comunicados (el muro es la entrada «Muro» de Inicio). Tareas y Checklists son dos módulos,
    // cada uno con su subtítulo y sus vistas.
    group: "Comunicación y tareas",
    groupIcon: Megaphone,
    items: [
      ...conSeccion("Comunicados", [
        { title: "Administrar", url: "/panel/comunicados/administrar", matchPrefix: true, rol: "Recruiter", icon: Megaphone },
        { title: "Automáticos", url: "/panel/comunicados/automaticos", rol: "Recruiter", icon: Sparkles },
        { title: "Moderar el muro", url: "/panel/comunicados/moderacion", rol: "Recruiter", icon: ShieldAlert },
      ]),
      ...conSeccion("Tareas", [
        { title: "Tablero", url: "/panel/tareas", rol: "Recruiter", icon: LayoutDashboard },
        { title: "Proyectos", url: "/panel/tareas/proyectos", matchPrefix: true, rol: "Recruiter", icon: FolderClosed },
      ]),
      ...conSeccion("Checklists", [
        { title: "Checklists", url: "/panel/checklists", rol: "Recruiter", icon: ListChecks },
        { title: "Revisar", url: "/panel/checklists/revisar", matchPrefix: true, rol: "Recruiter", icon: ShieldCheck },
        { title: "Cumplimiento", url: "/panel/checklists/cumplimiento", matchPrefix: true, rol: "Recruiter", icon: BarChart3 },
      ]),
    ],
  },
  {
    group: "Documentos y activos",
    groupIcon: FolderOpen,
    items: [
      { title: "Biblioteca documental", url: "/panel/gestion-documental/biblioteca", rol: "Recruiter", icon: FolderOpen },
      { title: "Plantillas de documentos", url: "/panel/gestion-documental/plantillas", rol: "Recruiter", icon: LayoutTemplate },
      { title: "Generar documento", url: "/panel/gestion-documental/generar", rol: "Recruiter", icon: FilePlus2 },
      { title: "Documentos emitidos", url: "/panel/gestion-documental/documentos", rol: "Recruiter", icon: FolderOpen },
      // Un solo módulo con pestañas Inicio · Inventario · Personas y Ajustes (src/app/panel/activos).
      { title: "Activos y uniformes", url: "/panel/activos", matchPrefix: "/panel/activos", rol: "Recruiter", icon: Package },
    ],
  },
  {
    group: "Configuración",
    groupIcon: SlidersHorizontal,
    items: [
      ...conSeccion("Catálogos", [
        { title: "Departamentos", url: "/panel/catalogos/departamentos", rol: "Recruiter", icon: Building },
        { title: "Puestos", url: "/panel/catalogos/puestos", rol: "Recruiter", icon: BriefcaseBusiness },
        { title: "Estado civil", url: "/panel/catalogos/estado-civil", rol: "Recruiter", icon: HeartHandshake },
        { title: "Áreas de Check", url: "/panel/catalogos/areas-check", rol: "Recruiter", icon: MapPin },
        { title: "Unidades de negocio", url: "/panel/catalogos/unidades-de-negocio", rol: "Recruiter", icon: Store },
        { title: "Tipos de registro", url: "/panel/catalogos/tipos-registro", rol: "Recruiter", icon: BookOpen },
        // (03/12/2026) Categorías de la Biblioteca documental: solo con el módulo Gestión documental (RUTAS_MODULO).
        { title: "Categorías de documentos", url: "/panel/catalogos/categorias-documentos", rol: "Recruiter", icon: FolderCog },
        // (03/12/2026) Tipos de acta administrativa y categorías del expediente del empleado: módulo base Empleados.
        { title: "Tipos de acta", url: "/panel/catalogos/tipos-acta", rol: "Recruiter", icon: FileWarning },
        { title: "Categorías del expediente", url: "/panel/catalogos/categorias-expediente", rol: "Recruiter", icon: FolderTree },
      ]),
      ...conSeccion("Checador", [
        { title: "Config. checador", url: "/panel/configuracion-checador", rol: "Recruiter", icon: SlidersHorizontal },
        // (01/12/2026) Relojes físicos ZKTeco y Hikvision de la empresa: alta con asistente y prueba. Dueño o RH con Asistencias.
        { title: "Relojes checadores", url: "/panel/integraciones/relojes", matchPrefix: true, rol: "Recruiter", icon: Fingerprint },
      ]),
      ...conSeccion("Nómina", SECCIONES_NOMINA.filter(ES_CONFIG).map((s) => itemNomina(s, s.enConfiguracion))),
      ...conSeccion("Avisos y plantillas", [
        { title: "Reglas de aviso", url: "/panel/reglas-aviso", rol: "Recruiter", icon: BellRing },
        // Avisos y felicitaciones: plantillas de correo de cumpleaños y aniversario (las de WhatsApp son fijas).
        { title: "Plantillas de felicitación", url: "/panel/plantillas-felicitacion", rol: "Recruiter", icon: PartyPopper },
        // (27/12/2026) Inducción digital: qué pide, qué se firma, la ruta de bienvenida y las tareas (por empresa).
        { title: "Plantillas de inducción", url: "/panel/plantillas-induccion", matchPrefix: true, rol: "Recruiter", icon: ClipboardPen },
        { title: "Campos personalizados", url: "/panel/campos-personalizados", rol: "Recruiter", icon: ListPlus },
      ]),
      ...conSeccion("Talento", [
        ...VISTAS_RH.filter(ES_CONFIG).map((v) => itemEvaluacion(v, v.enConfiguracion)),
        ...RECRUITMENT_NAV.filter(ES_CONFIG).map((item) => itemReclutamiento(item, item.enConfiguracion)),
      ]),
      ...conSeccion("Cuenta", [
        // Qué módulos usa la empresa: prender, apagar y contratar.
        { title: "Módulos", url: "/panel/modulos", rol: "Recruiter", icon: LayoutGrid },
        { title: "Usuarios con acceso", url: "/panel/usuarios-con-acceso", rol: "Recruiter", icon: ShieldCheck },
        // (26/12/2026) Llaves de API de la empresa (solo el dueño): docs/api-integracion.md del backend.
        { title: "Integraciones", url: "/panel/integraciones", rol: "Recruiter", icon: Plug },
        { title: "Mi suscripción", url: "/panel/mi-suscripcion", rol: "Recruiter", icon: CreditCard },
        // (25/11/2026) Saldo en pesos de Adamia AI, recargas e historial.
        { title: "Créditos de Adamia AI", url: "/panel/creditos-ia", rol: "Recruiter", icon: Wallet },
        // «Mi cuenta» está en el menú de usuario (abajo), salvo para un usuario con acceso o un empleado: a ellos ese
        // menú no se lo muestra (Sidebar/nav-user.jsx), así que para ellos «Perfil» sigue aquí.
        { title: "Perfil", url: "/panel/cuenta", rol: "Recruiter", icon: CircleUserRoundIcon, soloSinMiCuenta: true },
      ]),
    ],
  },
  {
    // (27/11/2026) Centro de ayuda: las guías filtradas por rol y módulos (src/components/ayuda/CentroAyudaApp.jsx). El
    // botón «?» del encabezado abre la guía de cada pantalla.
    group: "Ayuda",
    groupIcon: CircleHelp,
    items: [{ title: "Centro de ayuda", url: "/panel/ayuda", rol: "Recruiter", icon: BookOpen }],
  },
];
// Normaliza para el buscador: minúsculas y sin acentos ("Días" -> "dias")
const normalizar = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
// Estilos del item activo: fondo azul suave + barrita redondeada a la
// izquierda (sin sombras), iconos en gris tenue que se encienden en azul.
const ITEM_ACTIVO =
  "bg-[#f0f5ff] text-[#1d4ed8] font-semibold relative before:absolute before:left-[3px] before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-[#2563EB] [&_svg]:text-[#2563EB]";
const ITEM_NORMAL =
  "text-gray-700 [&_svg]:text-gray-400 hover:[&_svg]:text-[#2563EB]";
// Subtítulo dentro de un grupo (p. ej. Configuración › Catálogos): texto chico, sin clic.
const SUBTITULO = "select-none px-2 pb-0.5 pt-2 text-[13px] font-medium text-slate-500";
// Todas las direcciones de una entrada (la suya y las de su submenú).
const urlsDe = (item) => [item.url, ...(item.children ?? []).map((c) => c.url)].filter(Boolean);
// ¿Qué tanto le toca la ruta actual a un grupo? `exacto`: alguna entrada se resalta; `prefijo`: la dirección más larga
// que contiene a la ruta (para el detalle de algo que no tiene entrada propia, p. ej. /panel/empleados/12).
function cercania(items, path, consulta) {
  let exacto = false;
  let prefijo = 0;
  for (const item of items) {
    if ([item, ...(item.children ?? [])].some((it) => isRecruitmentNavActive(path ?? "", it, consulta))) exacto = true;
    for (const u of [...urlsDe(item), typeof item.matchPrefix === "string" ? item.matchPrefix : null].filter(Boolean)) {
      const base = u.split("?")[0];
      if (path === base || path?.startsWith(`${base}/`)) prefijo = Math.max(prefijo, base.length);
    }
  }
  return { exacto, prefijo };
}
// Grupo de la ruta actual: el que tiene la entrada resaltada; si ninguna, el de la dirección más larga que la contiene.
function grupoDeRuta(grupos, path, consulta) {
  const medidas = grupos.map((g) => ({ g: g.group, ...cercania(g.items, path, consulta) }));
  const exacto = medidas.find((m) => m.exacto);
  if (exacto) return exacto.g;
  const mejor = medidas.reduce((a, m) => (m.prefijo > (a?.prefijo ?? 0) ? m : a), null);
  return mejor?.g ?? null;
}
// Módulo del rail contraído: icono + panel flotante con todos sus items.
// `consulta` llega como prop porque aquí no está definida (sin ella, contraer el menú lanza ReferenceError).
function RailModule({ icon: Icon, title, items, path, onNavigate, consulta = "", contador = 0 }) {
  const [open, setOpen] = useState(false);
  const cierreRef = useRef(null);
  const abrir = () => {
    if (cierreRef.current) clearTimeout(cierreRef.current);
    setOpen(true);
  };
  const cerrar = () => {
    cierreRef.current = setTimeout(() => setOpen(false), 140);
  };
  const moduloActivo = items.some((item) =>
    [item, ...(item.children ?? [])].some((it) => it.url && isRecruitmentNavActive(path, it, consulta)),
  );
  const enlace = (it, sangria = false) => (
    <button
      key={`${it.url}-${it.title}`}
      type="button"
      onClick={() => {
        setOpen(false);
        onNavigate(it.url);
      }}
      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] font-medium transition-colors ${sangria ? "pl-6" : ""} ${
        isRecruitmentNavActive(path, it, consulta)
          ? "bg-[#f0f5ff] font-semibold text-[#1d4ed8]"
          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
      }`}
    >
      {it.icon ? (
        <it.icon
          size={15}
          className={
            isRecruitmentNavActive(path, it, consulta)
              ? "text-[#2563EB]"
              : "text-gray-400"
          }
        />
      ) : null}
      <span>{it.title}</span>
    </button>
  );
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={title}
          onMouseEnter={abrir}
          onMouseLeave={cerrar}
          onFocus={abrir}
          onBlur={cerrar}
          className={`relative grid h-10 w-10 place-items-center rounded-xl transition-colors ${
            moduloActivo
              ? "bg-[#f0f5ff] text-[#2563EB] before:absolute before:-left-3 before:top-2.5 before:bottom-2.5 before:w-[3px] before:rounded-full before:bg-[#2563EB]"
              : "text-gray-500 hover:bg-[#f0f4ff] hover:text-[#2563EB]"
          }`}
        >
          <Icon size={19} />
          {contador ? <ContadorEncuestas n={contador} className="absolute -right-1 -top-1 ring-2 ring-white" /> : null}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="right"
        align="start"
        sideOffset={10}
        onMouseEnter={abrir}
        onMouseLeave={cerrar}
        className="w-60 overflow-hidden rounded-2xl p-0"
      >
        <div className="border-b border-gray-100 px-3.5 pb-2 pt-2.5 text-[10px] font-bold uppercase tracking-widest text-gray-400">
          {title}
        </div>
        <div className="max-h-80 overflow-auto p-1.5">
          {items.map((item, i) => (
            <div key={`${item.url}-${item.title}`}>
              {item.seccion && item.seccion !== items[i - 1]?.seccion ? (
                <div className="px-2.5 pb-1 pt-2 text-[11px] font-semibold text-gray-400">{item.seccion}</div>
              ) : null}
              {item.url ? enlace(item, !!item.seccion) : (
                <div className="px-2.5 pb-1 pt-2 text-[11px] font-semibold text-gray-400">{item.title}</div>
              )}
              {item.children?.map((child) => enlace(child, true))}
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// `consulta`: la vista de la URL (?vista=…), para resaltar «Entrevistas» y no «Conversaciones» en /panel/whatsapp.
export function NavMainConConsulta() {
  const params = useSearchParams();
  const vista = params?.get("vista");
  return <NavMain consulta={vista ? `vista=${vista}` : ""} />;
}

export function NavMain({ consulta = "" } = {}) {
  const router = useRouter();
  const path = usePathname();
  const { dataUser, permisosSesion } = useAuth();
  const { state: sidebarState, isMobile, setOpenMobile } = useSidebar();
  // Con cambios sin guardar (p. ej. la ficha del empleado) pregunta antes de navegar.
  const confirmarSalida = useConfirmarSalida();
  const [busqueda, setBusqueda] = useState("");
  // (02/12/2026, menú ordenado) Abierto por defecto solo el grupo de la pantalla actual (e Inicio); lo que la persona
  // abre o cierra vale hasta que cambia de pantalla.
  const [gruposAbiertos, setGruposAbiertos] = useState({});
  const [isNative, setIsNative] = useState(false);
  const effectiveRole =
    dataUser?.tipo_usuario === "User" ? "Recruiter" : dataUser?.tipo_usuario;
  // Módulos por empresa: fuera lo que la empresa no tiene activo. Llega junto con la sesión (sin parpadeo).
  const { activos, opciones: opcionesModulo } = useModulosActivos();
  // (16/12/2026) Usuario con acceso: fuera lo que no tiene permiso de ver y lo que es solo del dueño.
  const gruposPermitidos = filtrarGruposPorPermisos(filtrarGrupos(menuGroups, activos, opcionesModulo), permisosSesion);
  const grupos = demoCompartida
    ? gruposPermitidos.map((grupo) => ({
        ...grupo,
        items: grupo.items.map((item) =>
          item.url === "/seleccionar-reloj" ? { ...item, url: "/panel/reloj-demo" } : item,
        ),
      }))
    : gruposPermitidos;
  // «Monitor de mi equipo» solo para jefes (lo decide el servidor con la sesión).
  const { esJefe } = useMonitorEquipo();
  // «Mis encuestas» de RH o dueño: solo con ficha de empleado (si no, el servidor responde SIN_FICHA y no se muestra).
  const misEncuestas = useMisEncuestas(!demoCompartida && effectiveRole === "Recruiter");
  const contadorDe = (item) => (item.url === RUTA_MIS_ENCUESTAS ? misEncuestas.pendientes : 0);
  const itemsInicio = dashboardItems.filter((item) =>
    (!demoCompartida || paginasDemo.has(item.url)) && rutaPermitida(item.url, activos, opcionesModulo) && rutaPermitidaAcceso(item.url, permisosSesion) && (!item.soloJefe || esJefe) && (!item.soloConFicha || misEncuestas.conFicha));
  const vistasEvaluacion = useMenuEvaluaciones(dataUser, !demoCompartida && effectiveRole === "Recruiter" && rutaPermitida("/panel/evaluaciones", activos, opcionesModulo));
  // Rol, app nativa (sin «Mi suscripción») y, en Evaluaciones, los permisos del servidor. Mientras no se
  // saben se muestran por rol, salvo «Por responder», que solo aparece si hay evaluaciones asignadas.
  const itemVisible = (item) => {
    if (demoCompartida && item.url && !paginasDemo.has(item.url)) return false;
    if (item.rol && item.rol !== effectiveRole) return false;
    if (isNative && item.url === "/panel/mi-suscripcion") return false;
    // El reloj de la empresa ya es el botón de la barra de arriba, salvo en la demo compartida (esa barra no lo trae).
    if (item.soloDemo && !demoCompartida) return false;
    // «Perfil»: solo a quien el menú de usuario no le muestra «Mi cuenta» (misma regla que Sidebar/nav-user.jsx).
    if (item.soloSinMiCuenta && !(dataUser?.esEmpleado || dataUser?.esAcceso)) return false;
    const v = item.vistaEvaluacion;
    if (!v) return true;
    return vistasEvaluacion ? vistasEvaluacion.has(v.path) : !v.soloConPendientes;
  };
  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsNative(
        Capacitor.isNativePlatform() ||
          navigator.userAgent.includes("AdamiaAppNative"),
      );
    }
  }, []);
  // Al cambiar de pantalla se vuelve a abrir solo el grupo de la pantalla nueva.
  useEffect(() => {
    setGruposAbiertos({});
  }, [path]);
  const q = normalizar(busqueda.trim());
  const buscando = q.length > 0;
  // Un item coincide si su título (o el del grupo, o su subtítulo) contiene la búsqueda;
  // en items con submenú también cuentan los títulos de los hijos.
  const filtrarItems = (items, grupoCoincide) =>
    items.filter((item) => {
      if (!buscando || grupoCoincide) return true;
      if (normalizar(item.title).includes(q)) return true;
      if (item.seccion && normalizar(item.seccion).includes(q)) return true;
      if (item.children) {
        return item.children.some((c) => normalizar(c.title).includes(q));
      }
      return false;
    });
  const handleClick = (href) => {
    if (isMobile) setOpenMobile(false);
    confirmarSalida(({ reemplazar }) => { navegar(href, reemplazar); }, { navega: true });
  };
  // reemplazar: la guardia de cambios pide reemplazar su entrada extra del historial en vez de agregar otra.
  const navegar = (href, reemplazar = false) => {
    if (reemplazar) router.replace(href);
    else router.push(href);
  };
  // ——— Modo rail: contraído en escritorio, un icono por módulo con flyout ———
  if (sidebarState === "collapsed" && !isMobile) {
    const gruposVisibles =
      effectiveRole !== "Admin"
        ? grupos
            .map((g) => ({
              ...g,
              items: g.items.filter(itemVisible),
            }))
            .filter((g) => g.items.length > 0)
        : [];
    return (
      <SidebarGroup>
        <SidebarGroupContent className="flex flex-col items-center gap-1 pt-1">
          {itemsInicio
            .filter((item) => !item.rol || item.rol === effectiveRole)
            .map((item) => (
              <RailModule
                key={item.title}
                icon={item.icon}
                title={item.title}
                items={[item]}
                path={path}
                consulta={consulta}
                onNavigate={handleClick}
                contador={contadorDe(item)}
              />
            ))}
          {gruposVisibles.length > 0 && (
            <div className="my-1 h-px w-7 bg-gray-200" aria-hidden="true" />
          )}
          {gruposVisibles.map((g) => (
            <RailModule
              key={g.group}
              icon={g.groupIcon}
              title={g.group}
              items={g.items}
              path={path}
              consulta={consulta}
              onNavigate={handleClick}
            />
          ))}
        </SidebarGroupContent>
      </SidebarGroup>
    );
  }
  // Entradas sueltas de arriba (empleado y administrador) o, para RH y dueño, el grupo «Inicio» (Muro y Resumen).
  const esRH = effectiveRole === "Recruiter";
  const sueltos = itemsInicio.filter((item) => !item.rol || item.rol === effectiveRole);
  const gruposMenu = effectiveRole === "Admin" ? [] : [
    ...(esRH && sueltos.length ? [{ group: "Inicio", groupIcon: House, items: sueltos, abiertoSiempre: true }] : []),
    ...grupos,
  ];
  const grupoActual = grupoDeRuta(gruposMenu, path, consulta);
  // Lo que se pinta de cada grupo: sus entradas visibles (y que coinciden con la búsqueda) y si está abierto.
  const gruposRender = gruposMenu
    .map((group) => {
      const grupoCoincide = buscando ? normalizar(group.group).includes(q) : false;
      const items = filtrarItems(group.abiertoSiempre ? group.items : group.items.filter(itemVisible), grupoCoincide);
      const activo = group.group === grupoActual;
      const abierto = buscando ? true : gruposAbiertos[group.group] ?? (activo || !!group.abiertoSiempre);
      return { group, items, grupoCoincide, activo, abierto };
    })
    .filter((g) => g.items.length > 0);
  // ¿Hay al menos un módulo contraído? (para alternar expandir/contraer todo)
  const hayContraidos = gruposRender.some((g) => !g.abierto);
  const toggleGrupo = (nombre, abierto) => setGruposAbiertos((prev) => ({ ...prev, [nombre]: !abierto }));
  const toggleTodos = () => {
    const next = {};
    gruposRender.forEach((g) => {
      next[g.group.group] = hayContraidos;
    });
    setGruposAbiertos(next);
  };
  const boton = (item, { sangria = false, conContador = false } = {}) => (
    <SidebarMenuButton
      tooltip={item.title}
      onClick={() => handleClick(item.url)}
      aria-current={isRecruitmentNavActive(path, item, consulta) ? "page" : undefined}
      className={`${
        isRecruitmentNavActive(path, item, consulta)
          ? ITEM_ACTIVO
          : ITEM_NORMAL
      } cursor-pointer flex justify-between ${sangria ? "h-auto min-h-8 py-1.5 text-sm" : ""}`}
    >
      <div className="flex min-w-0 items-center gap-2">
        {item.icon && <item.icon size={16} className="shrink-0" />}
        <span>{item.title}</span>
      </div>
      {conContador ? <ContadorEncuestas n={contadorDe(item)} /> : null}
    </SidebarMenuButton>
  );
  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        <div className="relative px-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
          <SidebarInput
            placeholder="Buscar en el menú..."
            className={busqueda ? "pl-8 pr-8" : "pl-8"}
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Escape" && busqueda) { e.preventDefault(); setBusqueda(""); } }}
          />
          {/* (02/12/2026) Borrar lo escrito: aparece solo cuando hay texto; Esc también lo borra. */}
          {busqueda ? (
            <button
              type="button"
              onClick={() => setBusqueda("")}
              aria-label="Borrar búsqueda"
              title="Borrar búsqueda"
              className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
            >
              <XIcon className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        {effectiveRole !== "Admin" && !buscando && (
          <div className="flex justify-end px-1">
            <button
              type="button"
              onClick={toggleTodos}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 hover:text-gray-800 cursor-pointer transition-colors"
            >
              {hayContraidos ? (
                <>
                  <ChevronsUpDown size={13} /> Expandir todo
                </>
              ) : (
                <>
                  <ChevronsDownUp size={13} /> Contraer todo
                </>
              )}
            </button>
          </div>
        )}
        <SidebarMenu>
          {!esRH && sueltos.map((item, i) => {
            if (buscando && !normalizar(item.title).includes(q) && !normalizar(item.seccion).includes(q)) return null;
            // (05/12/2026) Subtítulo de sección (p. ej. «Ventas» del administrador): antes de la primera entrada.
            const subtitulo = item.seccion && item.seccion !== sueltos[i - 1]?.seccion && !buscando;
            return (
              <Fragment key={item.title}>
                {subtitulo ? <div className={SUBTITULO} data-menu-subtitulo="">{item.seccion}</div> : null}
                <SidebarMenuItem>
                  {boton(item, { conContador: true })}
                </SidebarMenuItem>
              </Fragment>
            );
          })}
          {gruposRender.map(({ group, items: itemsVisibles, grupoCoincide, activo: grupoActivo, abierto }) => (
                <div key={group.group} className="mt-1.5">
                  {/* Títulos de módulo más legibles: texto normal en azul marino, su ícono y el módulo donde
                      estás resaltado (antes: MAYÚSCULAS grises con mucho espaciado). */}
                  <button
                    type="button"
                    onClick={() => toggleGrupo(group.group, abierto)}
                    className={`group/titulo mb-0.5 flex w-full cursor-pointer select-none items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left text-[13.5px] font-semibold transition-colors hover:bg-slate-100 ${
                      grupoActivo ? "text-[#2563EB]" : "text-[#080d36]"
                    }`}
                    aria-expanded={abierto}
                  >
                    {group.groupIcon ? (
                      <span className={`grid size-6 shrink-0 place-items-center rounded-md ${grupoActivo ? "bg-[#2563EB] text-white" : "bg-blue-50 text-[#2563EB]"}`}>
                        <group.groupIcon size={14} strokeWidth={2.2} />
                      </span>
                    ) : null}
                    <span className="min-w-0 flex-1 truncate">{group.group}</span>
                    <ChevronDown
                      size={15}
                      className={`shrink-0 text-slate-400 transition-transform duration-200 group-hover/titulo:text-slate-600 ${
                        abierto ? "" : "-rotate-90"
                      }`}
                    />
                  </button>
                  {abierto &&
                    itemsVisibles.map((item, i) => {
                      const sangria = !!item.seccion;
                      const hijos = (item.children ?? []).filter(
                        (child) =>
                          !buscando ||
                          grupoCoincide ||
                          normalizar(item.title).includes(q) ||
                          normalizar(child.title).includes(q),
                      );
                      return (
                        <Fragment key={`${item.url}-${item.title}`}>
                          {item.seccion && item.seccion !== itemsVisibles[i - 1]?.seccion ? (
                            <div className={SUBTITULO} data-menu-subtitulo="">{item.seccion}</div>
                          ) : null}
                          <SidebarMenuItem className={sangria ? "ml-6" : undefined}>
                            {boton(item, { sangria, conContador: !!group.abiertoSiempre })}
                            {hijos.length > 0 && (
                              <div className="ml-6 mt-1 flex flex-col gap-1">
                                {hijos.map((child) => (
                                  <SidebarMenuButton
                                    key={child.title}
                                    tooltip={child.title}
                                    onClick={() => handleClick(child.url)}
                                    aria-current={isRecruitmentNavActive(path, child, consulta) ? "page" : undefined}
                                    className={`${
                                      isRecruitmentNavActive(path, child, consulta)
                                        ? ITEM_ACTIVO
                                        : ITEM_NORMAL
                                    } cursor-pointer flex items-center gap-2 text-sm`}
                                  >
                                    {child.icon && <child.icon size={16} />}
                                    <span>{child.title}</span>
                                  </SidebarMenuButton>
                                ))}
                              </div>
                            )}
                          </SidebarMenuItem>
                        </Fragment>
                      );
                    })}
                </div>
              ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
