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
  SlidersHorizontal,
  ListPlus,
  ReceiptText,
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
} from "lucide-react";
import {
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Search,
  X as XIcon,
} from "lucide-react";
import { useSearchParams, usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
  // (27/11/2026) Quienes dejaron sus datos en los pop-ups y en Contacto, con su permiso de noticias y CSV.
  {
    title: "Prospectos",
    url: "/dashboard/prospectos",
    rol: "Admin",
    icon: Contact,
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
const menuGroups = [
  {
    group: "CONTROL DE TIEMPO",
    groupIcon: ClockIcon,
    items: [
      {
        title: "Monitor",
        url: "/panel/monitor",
        rol: "Recruiter",
        icon: Activity,
      },
      {
        title: "Asistencias",
        url: "/panel/registro-asistencia",
        rol: "Recruiter",
        icon: ClipboardCheck,
      },
      {
        title: "Turnos extra",
        url: "/panel/turnos-extra",
        rol: "Recruiter",
        icon: CalendarClock,
      },
      {
        title: "Entradas y salidas",
        url: "/panel/registro-de-entradas-y-salidas",
        rol: "Recruiter",
        icon: ClockArrowUp,
      },
      {
        title: "Reloj Checador",
        url: "/seleccionar-reloj",
        rol: "Recruiter",
        icon: ClockIcon,
      },
      {
        title: "Centro de incidencias",
        url: "/panel/incidencias",
        rol: "Recruiter",
        icon: TriangleAlert,
      },
      {
        title: "Reporte de horas",
        url: "/panel/reporte-horas",
        rol: "Recruiter",
        icon: BarChart3,
      },
      {
        title: "Reportes personalizados",
        url: "/panel/reportes-personalizados",
        rol: "Recruiter",
        icon: FileBarChart2,
      },
    ],
  },
  {
    group: "GESTIÓN DE PERSONAL",
    groupIcon: UsersIcon,
    items: [
      {
        title: "Empleados",
        url: "/panel/empleados",
        rol: "Recruiter",
        icon: UsersIcon,
      },
      // (27/12/2026) Inducción digital: tablero de quienes están por entrar y su checklist del primer día.
      {
        title: "Nuevos ingresos",
        url: "/panel/nuevos-ingresos",
        matchPrefix: true,
        rol: "Recruiter",
        icon: UserPlus,
      },
      // (28/11/2026) Expediente por etapas y cumplimiento de ley (lo que falta a cada persona, ZIP y paquete para juicio).
      {
        title: "Expediente y cumplimiento",
        url: "/panel/expediente",
        matchPrefix: true,
        rol: "Recruiter",
        icon: FolderCheck,
      },
      // {
      //   title: "Reclutamiento",
      //   url: "/panel/reclutamiento",
      //   rol: "Recruiter",
      //   icon: BriefcaseBusiness,
      // },
      {
        title: "Turnos",
        url: "/panel/turnos",
        rol: "Recruiter",
        icon: CalendarClock,
      },
      {
        title: "Panel empleado",
        url: "/panel/panel-empleado",
        rol: "Recruiter",
        icon: UserRound,
      },
      {
        title: "Perfil",
        url: "/panel/cuenta",
        rol: "Recruiter",
        icon: CircleUserRoundIcon,
      },
      {
        title: "Departamentos",
        url: "/panel/catalogos/departamentos",
        rol: "Recruiter",
        icon: Building,
      },
      {
        title: "Puestos",
        url: "/panel/catalogos/puestos",
        rol: "Recruiter",
        icon: BriefcaseBusiness,
      },
      {
        title: "Estado civil",
        url: "/panel/catalogos/estado-civil",
        rol: "Recruiter",
        icon: HeartHandshake,
      },
      {
        title: "Contratos",
        url: "/panel/contratos",
        rol: "Recruiter",
        icon: FileText,
      },
      {
        title: "Actas administrativas",
        url: "/panel/actas-administrativas",
        rol: "Recruiter",
        icon: FolderClosed,
      },
      {
        title: "Mapa de rutas",
        url: "/panel/mapa-de-rutas",
        rol: "Recruiter",
        icon: Route,
      },
    ],
  },
  {
    // Nómina es su propio módulo; incluye Finiquitos y Aguinaldos porque también son pagos.
    // (01/12/2026, pedido del dueño: «no quiero tabs cuando tienen vista») Las secciones del módulo ya no son pestañas:
    // son estas entradas, en el orden y con el nombre de las antiguas pestañas (src/lib/nomina/secciones.mjs).
    group: "NÓMINA",
    groupIcon: Wallet,
    items: [
      ...SECCIONES_NOMINA.map((s) => ({ title: s.texto, url: s.href, activa: s.activa, rol: "Recruiter", icon: ICONOS_NOMINA[s.clave] })),
      { title: "Finiquitos y liquidaciones", url: "/panel/finiquitos-y-liquidaciones", rol: "Recruiter", icon: HandCoins },
      { title: "Aguinaldos", url: "/panel/aguinaldos", rol: "Recruiter", icon: Gift },
    ],
  },
  {
    group: "AUSENCIAS Y PERMISOS",
    groupIcon: CalendarDays,
    items: [
      {
        title: "Solicitudes de mi equipo",
        url: "/panel/solicitudes-equipo",
        rol: "Recruiter",
        icon: ClipboardCheck,
      },
      {
        title: "Vacaciones",
        rol: "Recruiter",
        icon: CalendarDays,
        children: [
          {
            title: "Panel vacaciones",
            url: "/panel/vacaciones",
            icon: CalendarDays,
          },
          {
            title: "Planeación de vacaciones",
            url: "/panel/vacaciones/planeacion",
            icon: CalendarDays,
          },
          {
            title: "Vacaciones por ley",
            url: "/panel/vacaciones/por-ley",
            icon: BookOpen,
          },
          {
            title: "Vacaciones por periodo",
            url: "/panel/vacaciones/por-periodo",
            icon: CalendarDays,
          },
          {
            title: "Registro de vacaciones",
            url: "/panel/vacaciones/registro",
            icon: CalendarDays,
          },
        ],
      },
      {
        title: "Permisos",
        url: "/panel/permisos",
        rol: "Recruiter",
        icon: CalendarCheck2,
      },
      {
        title: "Días festivos",
        url: "/panel/festivos",
        rol: "Recruiter",
        icon: CalendarDays,
      },
    ],
  },
  {
    group: "CATÁLOGOS BASE",
    groupIcon: BookOpen,
    items: [
      {
        title: "Áreas de Check",
        url: "/panel/catalogos/areas-check",
        icon: MapPin,
        rol: "Recruiter",
      },
      {
        title: "Unidades de negocio",
        url: "/panel/catalogos/unidades-de-negocio",
        icon: Store,
        rol: "Recruiter",
      },
      {
        title: "Tipos de registro",
        url: "/panel/catalogos/tipos-registro",
        icon: BookOpen,
        rol: "Recruiter",
      },
    ],
  },
  {
    group: "GESTIÓN DOCUMENTAL",
    groupIcon: FolderOpen,
    items: [
      {
        title: "Biblioteca documental",
        url: "/panel/gestion-documental/biblioteca",
        rol: "Recruiter",
        icon: FolderOpen,
      },
      {
        title: "Plantillas",
        url: "/panel/gestion-documental/plantillas",
        rol: "Recruiter",
        icon: LayoutTemplate,
      },
      {
        title: "Generar documento",
        url: "/panel/gestion-documental/generar",
        rol: "Recruiter",
        icon: FilePlus2,
      },
      {
        title: "Documentos emitidos",
        url: "/panel/gestion-documental/documentos",
        rol: "Recruiter",
        icon: FolderOpen,
      },
    ],
  },
  {
    // Un solo módulo con pestañas Inicio · Inventario · Personas y Ajustes (src/app/panel/activos).
    group: "ACTIVOS Y UNIFORMES",
    groupIcon: Monitor,
    items: [
      {
        title: "Activos y uniformes",
        url: "/panel/activos",
        matchPrefix: "/panel/activos",
        rol: "Recruiter",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    // Tareas y Checklists son dos módulos, cada uno con su entrada y sus vistas.
    group: "TAREAS",
    groupIcon: ListChecks,
    items: [
      { title: "Tablero", url: "/panel/tareas", rol: "Recruiter", icon: LayoutDashboard },
      { title: "Proyectos", url: "/panel/tareas/proyectos", matchPrefix: true, rol: "Recruiter", icon: FolderClosed },
    ],
  },
  {
    group: "CHECKLISTS",
    groupIcon: ClipboardCheck,
    items: [
      { title: "Checklists", url: "/panel/checklists", rol: "Recruiter", icon: ListChecks },
      { title: "Revisar", url: "/panel/checklists/revisar", matchPrefix: true, rol: "Recruiter", icon: ShieldCheck },
      { title: "Cumplimiento", url: "/panel/checklists/cumplimiento", matchPrefix: true, rol: "Recruiter", icon: BarChart3 },
    ],
  },
  {
    // Una entrada por vista de RH (src/lib/evaluaciones/vistas.mjs); se ocultan las que el servidor no permite
    // (useMenuEvaluaciones). «Campañas» sigue resaltado en el resultado de una persona (/panel/evaluaciones/resultados/…).
    group: "EVALUACIÓN DE DESEMPEÑO",
    groupIcon: BarChart3,
    items: VISTAS_RH.map((v) => ({
      title: v.texto,
      url: `/panel/evaluaciones/${v.path}`,
      matchPrefix: v.path === "campanas" ? "/panel/evaluaciones" : true,
      rol: "Recruiter",
      icon: ICONOS_EVALUACION[v.path],
      vistaEvaluacion: v,
    })),
  },
  {
    // (27/11/2026) Centro de comunicados: muro de la empresa y avisos con confirmación de leído (src/components/comunicados).
    group: "COMUNICADOS",
    groupIcon: Megaphone,
    items: [
      // El muro es la entrada «Muro» de arriba del menú (y la primera pestaña de Comunicados).
      { title: "Administrar", url: "/panel/comunicados/administrar", matchPrefix: true, rol: "Recruiter", icon: Megaphone },
      { title: "Automáticos", url: "/panel/comunicados/automaticos", rol: "Recruiter", icon: Sparkles },
      { title: "Moderar el muro", url: "/panel/comunicados/moderacion", rol: "Recruiter", icon: ShieldAlert },
    ],
  },
  {
    // Clima organizacional y NOM-035 (src/components/clima/ModuloClima.jsx): una dirección por vista.
    group: "CLIMA Y NOM-035",
    groupIcon: HeartHandshake,
    items: [
      { title: "Resultados", url: "/panel/clima", rol: "Recruiter", icon: LayoutDashboard },
      { title: "Encuestas y plantillas", url: "/panel/clima/encuestas", matchPrefix: true, rol: "Recruiter", icon: ClipboardList },
      // (01/12/2026) Analítica era solo una pestaña del módulo; ahora es su entrada (mismo orden que las pestañas).
      { title: "Analítica", url: "/panel/clima/analitica", rol: "Recruiter", icon: BarChart3 },
      { title: "NOM-035", url: "/panel/clima/nom035", matchPrefix: true, rol: "Recruiter", icon: ShieldCheck },
    ],
  },
  // Reclutamiento depende del módulo de la empresa; NEXT_PUBLIC_RECRUITMENT_ENABLED="false" queda como interruptor
  // de emergencia que lo oculta para todos (filtrarGrupos).
  {
    group: "RECLUTAMIENTO Y SELECCIÓN",
    groupIcon: BriefcaseBusiness,
    items: [
      ...RECRUITMENT_NAV.map((item) => ({
        title: item.label,
        url: item.href,
        icon: item.icon,
        rol: "Recruiter",
        matchPrefix: item.matchPrefix,
      })),
      // Bandeja real de WhatsApp (R1): ruta propia, fuera del layout demo de /panel/reclutamiento.
      {
        title: "Conversaciones (WhatsApp)",
        url: "/panel/whatsapp",
        icon: MessageCircle,
        rol: "Recruiter",
      },
    ],
  },
  {
    // (27/11/2026) Centro de ayuda: las guías filtradas por rol y módulos (src/components/ayuda/CentroAyudaApp.jsx). El
    // botón «?» del encabezado abre la guía de cada pantalla.
    group: "AYUDA",
    groupIcon: CircleHelp,
    items: [{ title: "Centro de ayuda", url: "/panel/ayuda", rol: "Recruiter", icon: BookOpen }],
  },
  {
    group: "AJUSTES",
    groupIcon: SlidersHorizontal,
    items: [
      {
        title: "Reglas de aviso",
        url: "/panel/reglas-aviso",
        rol: "Recruiter",
        icon: BellRing,
      },
      // Avisos y felicitaciones: plantillas de correo de cumpleaños y aniversario (las de WhatsApp son fijas).
      {
        title: "Plantillas de felicitación",
        url: "/panel/plantillas-felicitacion",
        rol: "Recruiter",
        icon: PartyPopper,
      },
      // (27/12/2026) Inducción digital: qué pide, qué se firma, la ruta de bienvenida y las tareas (por empresa).
      {
        title: "Plantillas de inducción",
        url: "/panel/plantillas-induccion",
        matchPrefix: true,
        rol: "Recruiter",
        icon: ClipboardPen,
      },
      {
        title: "Campos personalizados",
        url: "/panel/campos-personalizados",
        rol: "Recruiter",
        icon: ListPlus,
      },
      {
        title: "Config. checador",
        url: "/panel/configuracion-checador",
        rol: "Recruiter",
        icon: SlidersHorizontal,
      },
      // Qué módulos usa la empresa: prender, apagar y contratar.
      {
        title: "Módulos",
        url: "/panel/modulos",
        rol: "Recruiter",
        icon: LayoutGrid,
      },
      {
        title: "Usuarios con acceso",
        url: "/panel/usuarios-con-acceso",
        rol: "Recruiter",
        icon: ShieldCheck,
      },
      // (26/12/2026) Llaves de API de la empresa (solo el dueño): docs/api-integracion.md del backend.
      {
        title: "Integraciones",
        url: "/panel/integraciones",
        rol: "Recruiter",
        icon: Plug,
      },
      // (01/12/2026) Relojes físicos ZKTeco y Hikvision de la empresa: alta con asistente y prueba (vista propia, sin
      // pestañas dentro de Integraciones). Dueño o RH con Asistencias.
      {
        title: "Relojes checadores",
        url: "/panel/integraciones/relojes",
        matchPrefix: true,
        rol: "Recruiter",
        icon: Fingerprint,
      },
      {
        title: "Mi suscripción",
        url: "/panel/mi-suscripcion",
        rol: "Recruiter",
        icon: CreditCard,
      },
      // (25/11/2026) Saldo en pesos de Adamia AI, recargas e historial.
      {
        title: "Créditos de Adamia AI",
        url: "/panel/creditos-ia",
        rol: "Recruiter",
        icon: Wallet,
      },
    ],
  },
];
// Normaliza para el buscador: minúsculas y sin acentos ("Días" -> "dias")
const normalizar = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
const GRUPOS_ABIERTOS_KEY = "sidebar-grupos-abiertos";
// Estilos del item activo: fondo azul suave + barrita redondeada a la
// izquierda (sin sombras), iconos en gris tenue que se encienden en azul.
const ITEM_ACTIVO =
  "bg-[#f0f5ff] text-[#1d4ed8] font-semibold relative before:absolute before:left-[3px] before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-[#2563EB] [&_svg]:text-[#2563EB]";
const ITEM_NORMAL =
  "text-gray-700 [&_svg]:text-gray-400 hover:[&_svg]:text-[#2563EB]";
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
    item.children
      ? item.children.some((child) => isRecruitmentNavActive(path, child, consulta))
      : isRecruitmentNavActive(path, item, consulta),
  );
  const enlace = (it) => (
    <button
      key={it.title}
      type="button"
      onClick={() => {
        setOpen(false);
        onNavigate(it.url);
      }}
      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] font-medium transition-colors ${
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
          {items.map((item) =>
            item.children ? (
              <div key={item.title}>
                <div className="px-2.5 pb-1 pt-2 text-[11px] font-semibold text-gray-400">
                  {item.title}
                </div>
                {item.children.map((child) => enlace(child))}
              </div>
            ) : (
              enlace(item)
            ),
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
// «CONTROL DE TIEMPO» → «Control de tiempo» (los nombres de módulo se guardan en mayúsculas).
const tituloGrupo = (t) => { const s = String(t ?? "").toLocaleLowerCase("es-MX"); return s.charAt(0).toLocaleUpperCase("es-MX") + s.slice(1); };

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
  const [open, setOpen] = useState();
  const [busqueda, setBusqueda] = useState("");
  // Colapso por módulo: todos abiertos por defecto; se recuerda en localStorage.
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

  useEffect(() => {
    try {
      const guardado = window.localStorage.getItem(GRUPOS_ABIERTOS_KEY);
      if (guardado) setGruposAbiertos(JSON.parse(guardado));
    } catch {
      // si falla la lectura se quedan todos abiertos
    }
  }, []);
  const persistirGrupos = (next) => {
    try {
      window.localStorage.setItem(GRUPOS_ABIERTOS_KEY, JSON.stringify(next));
    } catch {
      // sin persistencia si localStorage no está disponible
    }
    return next;
  };
  const toggleGrupo = (nombre) => {
    setGruposAbiertos((prev) =>
      persistirGrupos({
        ...prev,
        [nombre]: prev[nombre] === false ? true : false,
      }),
    );
  };
  // ¿Hay al menos un módulo contraído? (para alternar expandir/contraer todo)
  const hayContraidos = grupos.some(
    (g) => gruposAbiertos[g.group] === false,
  );
  const toggleTodos = () => {
    const next = {};
    grupos.forEach((g) => {
      next[g.group] = hayContraidos ? true : false;
    });
    setGruposAbiertos(persistirGrupos(next));
  };
  const q = normalizar(busqueda.trim());
  const buscando = q.length > 0;
  // Un item coincide si su título (o el del grupo) contiene la búsqueda;
  // en items con submenú también cuentan los títulos de los hijos.
  const filtrarItems = (items, grupoCoincide) =>
    items.filter((item) => {
      if (!buscando || grupoCoincide) return true;
      if (normalizar(item.title).includes(q)) return true;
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
  let perfilRoute = "/home/cuenta";
  if (effectiveRole === "Recruiter") {
    perfilRoute = "/panel/cuenta";
  } else if (effectiveRole === "Admin") {
    perfilRoute = "/dashboard/empresas";
  }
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
          {itemsInicio.map((item) => {
            if (item.rol && item.rol !== effectiveRole) return null;
            if (buscando && !normalizar(item.title).includes(q)) return null;
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  onClick={() => handleClick(item.url)}
                  aria-current={isRecruitmentNavActive(path, item, consulta) ? "page" : undefined}
                  className={`${
                    isRecruitmentNavActive(path, item, consulta)
                      ? ITEM_ACTIVO
                      : ITEM_NORMAL
                  } cursor-pointer flex justify-between`}
                >
                  <div className="flex items-center gap-2">
                    {item.icon && <item.icon size={16} />}
                    <span>{item.title}</span>
                  </div>
                  <ContadorEncuestas n={contadorDe(item)} />
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
          {effectiveRole !== "Admin" &&
            grupos.map((group) => {
              const grupoCoincide = buscando
                ? normalizar(group.group).includes(q)
                : false;
              const itemsVisibles = filtrarItems(
                group.items.filter(itemVisible),
                grupoCoincide,
              );
              if (itemsVisibles.length === 0) return null;
              const grupoActivo = itemsVisibles.some((item) => [item.url, ...(item.children ?? []).map((c) => c.url)].filter(Boolean).some((u) => path === u || path?.startsWith(`${u}/`)) || (typeof item.matchPrefix === "string" && path?.startsWith(item.matchPrefix)));
              // Al buscar siempre se muestra expandido; si no, manda el usuario.
              const abierto = buscando
                ? true
                : gruposAbiertos[group.group] !== false;
              return (
                <div key={group.group} className="mt-1.5">
                  {/* Títulos de módulo más legibles: texto normal en azul marino, su ícono y el módulo donde
                      estás resaltado (antes: MAYÚSCULAS grises con mucho espaciado). */}
                  <button
                    type="button"
                    onClick={() => toggleGrupo(group.group)}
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
                    <span className="min-w-0 flex-1 truncate">{tituloGrupo(group.group)}</span>
                    <ChevronDown
                      size={15}
                      className={`shrink-0 text-slate-400 transition-transform duration-200 group-hover/titulo:text-slate-600 ${
                        abierto ? "" : "-rotate-90"
                      }`}
                    />
                  </button>
                  {abierto &&
                    itemsVisibles.map((item) => {
                      return (
                        <SidebarMenuItem key={item.title}>
                          <SidebarMenuButton
                            tooltip={item.title}
                            onClick={() => {
                              if (item.children) {
                                setOpen(
                                  open === item.title ? null : item.title,
                                );
                              } else {
                                handleClick(item.url);
                              }
                            }}
                            aria-current={isRecruitmentNavActive(path, item, consulta) ? "page" : undefined}
                            className={`${
                              isRecruitmentNavActive(path, item, consulta)
                                ? ITEM_ACTIVO
                                : ITEM_NORMAL
                            } cursor-pointer flex justify-between`}
                          >
                            <div className="flex items-center gap-2">
                              {item.icon && <item.icon size={16} />}
                              <span>{item.title}</span>
                            </div>
                            {item.children && (
                              <span className="text-xs">
                                {open === item.title ? "▲" : "▼"}
                              </span>
                            )}
                          </SidebarMenuButton>
                          {item.children &&
                            (open === item.title || buscando) && (
                              <div className="ml-6 mt-1 flex flex-col gap-1">
                                {item.children
                                  .filter(
                                    (child) =>
                                      !buscando ||
                                      grupoCoincide ||
                                      normalizar(item.title).includes(q) ||
                                      normalizar(child.title).includes(q),
                                  )
                                  .map((child) => (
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
                      );
                    })}
                </div>
              );
            })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
