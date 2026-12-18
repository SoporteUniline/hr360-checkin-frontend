"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useConfirmarSalida } from "@/components/cambios/CambiosPendientes";
import { Command } from "cmdk";
import axiosInstance from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";
import { RECRUITMENT_NAV } from "@/components/reclutamiento/navigation";
import { useModulosActivos } from "@/components/modulos/useModulos";
import { rutaPermitida } from "@/lib/modulos/menu.mjs";
import { isNativeClient } from "@/lib/native-app";
import { SECCIONES_NOMINA } from "@/lib/nomina/secciones.mjs";
import {
  FolderCog,
  FolderTree,
  Network,
  FileWarning,
  Users,
  Building2,
  BriefcaseBusiness,
  FileText,
  CalendarClock,
  ClipboardList,
  ReceiptText,
  ClipboardCheck,
  LogIn,
  Search,
  ArrowRight,
  ArrowUpRight,
  Loader2,
  LayoutDashboard,
  ClockArrowUp,
  Clock,
  BarChart3,
  CalendarDays,
  CalendarCheck2,
  BookOpen,
  MapPin,
  Store,
  BellRing,
  ShieldCheck,
  Plug,
  CreditCard,
  Landmark,
  Monitor,
  HeartHandshake,
  Gift,
  BadgeDollarSign,
  HandCoins,
  Route,
  UserRound,
  MessageCircle,
  Activity,
  MessageSquareText,
  Fingerprint,
  Newspaper,
  Contact,
  Handshake,
  UserPlus,
  LayoutGrid,
  Stamp,
  Mail,
  Megaphone,
  Table2,
  CalendarPlus,
} from "lucide-react";

// ─── Nav items estáticos (espejo del sidebar) ────────────────────────────────
// rol: "Admin" | "Recruiter" (User también mapea a Recruiter)
const ALL_NAV_ITEMS = [
  {title:"Evaluación de desempeño",url:"/panel/evaluaciones",rol:"Recruiter",section:"Talento › Evaluación de desempeño",icon:ClipboardCheck},
  {title:"Evaluación de desempeño",url:"/panel/evaluaciones/campanas",rol:"Recruiter",section:"Talento › Evaluación de desempeño",icon:ClipboardCheck},
  {title:"Plantillas de evaluación",url:"/panel/evaluaciones/plantillas",rol:"Recruiter",section:"Configuración › Talento",icon:ClipboardCheck},
  {title:"Config. de evaluaciones",url:"/panel/evaluaciones/configuracion",rol:"Recruiter",section:"Configuración › Talento",palabras:"configuración de evaluaciones",icon:ClipboardCheck},
  {title:"Mis evaluaciones",url:"/empleado/panel/evaluaciones",rol:"Empleado",section:"Evaluaciones",icon:ClipboardCheck},
  {
    title: "Solicitudes de mi equipo",
    url: "/panel/solicitudes-equipo",
    rol: "Recruiter",
    section: "Ausencias",
    icon: ClipboardCheck,
  },
  {
    title: "Solicitudes de mi equipo",
    url: "/empleado/panel/solicitudes-equipo",
    rol: "Empleado",
    section: "Mi equipo",
    icon: ClipboardCheck,
  },
  // (14/01/2027, maqueta «Super Admin ordenado») Admin: las mismas 7 secciones del menú lateral (Sidebar/nav-main.jsx:
  // Resumen · Clientes · Ventas · Cobranza · Marketing · WhatsApp · Sistema), mismas rutas.
  { title: "Resumen", url: "/dashboard", rol: "Admin", section: "Resumen", palabras: "inicio tablero kpi indicadores", icon: LayoutDashboard },
  { title: "Empresas", url: "/dashboard/empresas", rol: "Admin", section: "Clientes", icon: Building2 },
  { title: "Usuarios", url: "/dashboard/usuarios", rol: "Admin", section: "Clientes", icon: Users },
  { title: "Checadores", url: "/dashboard/checadores", rol: "Admin", section: "Clientes", icon: Monitor },
  { title: "Módulos por plan", url: "/dashboard/modulos", rol: "Admin", section: "Clientes", palabras: "modulos planes", icon: LayoutGrid },
  // Admin · Ventas (05/12/2026, docs/ventas-partners.md)
  { title: "Prospectos", url: "/dashboard/prospectos", rol: "Admin", section: "Ventas", palabras: "crm clientes leads ventas", icon: Contact },
  { title: "Tablero de prospectos", url: "/dashboard/prospectos?vista=tablero", rol: "Admin", section: "Ventas", palabras: "kanban etapas embudo", icon: Contact },
  { title: "Seguimientos de hoy", url: "/dashboard/prospectos?vista=hoy", rol: "Admin", section: "Ventas", palabras: "pendientes vencidos tareas", icon: CalendarCheck2 },
  { title: "Nuevo prospecto", url: "/dashboard/prospectos/nuevo", rol: "Admin", section: "Ventas", palabras: "alta lead", icon: UserPlus },
  { title: "Partners", url: "/dashboard/partners", rol: "Admin", section: "Ventas", palabras: "contadores consultores comisiones referidos", icon: Handshake },
  { title: "Cotizaciones", url: "/dashboard/cotizaciones", rol: "Admin", section: "Ventas", icon: FileText },
  // (15/12/2026, docs/correos-reuniones.md) Invitaciones con .ics y correos con documentos por Gmail.
  { title: "Correos y reuniones", url: "/dashboard/correos-reuniones", rol: "Admin", section: "Ventas", palabras: "invitar reunion demo calendario correo documentos adjuntos gmail", icon: CalendarPlus },
  { title: "Cupones", url: "/dashboard/cupones", rol: "Admin", section: "Ventas", icon: Gift },
  { title: "Facturación", url: "/dashboard/facturacion", rol: "Admin", section: "Cobranza", icon: ReceiptText },
  { title: "Precios", url: "/dashboard/precios", rol: "Admin", section: "Cobranza", icon: BadgeDollarSign },
  { title: "Cuentas bancarias", url: "/dashboard/cuentas-bancarias", rol: "Admin", section: "Cobranza", icon: Landmark },
  { title: "Timbres de nómina", url: "/dashboard/timbres", rol: "Admin", section: "Cobranza", palabras: "timbrado cfdi facturama", icon: Stamp },
  { title: "Créditos de Adamia AI", url: "/dashboard/creditos-ia", rol: "Admin", section: "Cobranza", palabras: "ia creditos", icon: CreditCard },
  { title: "Blog", url: "/dashboard/blog", rol: "Admin", section: "Marketing", icon: Newspaper },
  { title: "Newsletter", url: "/dashboard/newsletter", rol: "Admin", section: "Marketing", palabras: "boletin correo", icon: Mail },
  { title: "Pop-ups de la página", url: "/dashboard/popups", rol: "Admin", section: "Marketing", palabras: "popups ventanas", icon: Megaphone },
  { title: "Mensajes del sistema", url: "/dashboard/mensajes-sistema", rol: "Admin", section: "Marketing", palabras: "mensajes sistema avisos", icon: BellRing },
  { title: "Reclutamiento", url: "/dashboard/whatsapp", rol: "Admin", section: "WhatsApp", palabras: "whatsapp reclutamiento", icon: MessageCircle },
  { title: "Plantillas", url: "/dashboard/plantillas-whatsapp", rol: "Admin", section: "WhatsApp", palabras: "plantillas de whatsapp meta", icon: MessageSquareText },
  { title: "Tablas fiscales", url: "/dashboard/tablas-fiscales", rol: "Admin", section: "Sistema", palabras: "isr imss uma salario minimo", icon: Table2 },
  { title: "Seguridad y autenticador", url: "/dashboard/seguridad", rol: "Admin", section: "Sistema", palabras: "autenticador dos pasos 2fa face id sesiones", icon: ShieldCheck },
  { title: "Mi cuenta", url: "/dashboard/cuenta", rol: "Admin", section: "Sistema", palabras: "perfil contraseña", icon: UserRound },
  // Recruiter — mismos grupos y nombres que el menú lateral (Sidebar/nav-main.jsx, menú ordenado del 02/12/2026)
  {
    title: "Muro",
    url: "/panel/muro",
    rol: "Recruiter",
    section: "Inicio",
    icon: Newspaper,
  },
  {
    title: "Resumen",
    url: "/panel/dashboard",
    rol: "Recruiter",
    section: "Inicio",
    icon: LayoutDashboard,
  },
  // Personas
  {
    title: "Empleados",
    url: "/panel/empleados",
    rol: "Recruiter",
    section: "Personas",
    icon: Users,
  },
  {
    title: "Organigrama",
    url: "/panel/organigrama",
    rol: "Recruiter",
    section: "Personas",
    icon: Network,
  },
  ...RECRUITMENT_NAV.map((item) => ({
    title: item.enConfiguracion ?? `${item.label} · Reclutamiento`,
    url: item.href,
    rol: "Recruiter",
    section: item.enConfiguracion ? "Configuración › Talento" : "Talento › Reclutamiento",
    icon: item.icon,
  })),
  {
    title: "Conversaciones (WhatsApp)",
    url: "/panel/whatsapp",
    rol: "Recruiter",
    section: "Talento › Reclutamiento",
    icon: MessageCircle,
  },
  {
    title: "Panel empleado",
    url: "/panel/panel-empleado",
    rol: "Recruiter",
    section: "Personas",
    icon: UserRound,
  },
  {
    title: "Departamentos",
    url: "/panel/catalogos/departamentos",
    rol: "Recruiter",
    section: "Configuración › Catálogos",
    icon: Building2,
  },
  {
    title: "Puestos",
    url: "/panel/catalogos/puestos",
    rol: "Recruiter",
    section: "Configuración › Catálogos",
    icon: BriefcaseBusiness,
  },
  {
    title: "Estado civil",
    url: "/panel/catalogos/estado-civil",
    rol: "Recruiter",
    section: "Configuración › Catálogos",
    icon: HeartHandshake,
  },
  {
    title: "Contratos",
    url: "/panel/contratos",
    rol: "Recruiter",
    section: "Personas",
    icon: FileText,
  },
  {
    title: "Actas administrativas",
    url: "/panel/actas-administrativas",
    rol: "Recruiter",
    section: "Personas",
    icon: ClipboardList,
  },
  {
    title: "Finiquitos y liquidaciones",
    url: "/panel/finiquitos-y-liquidaciones",
    rol: "Recruiter",
    section: "Nómina",
    icon: HandCoins,
  },
  {
    title: "Aguinaldos",
    url: "/panel/aguinaldos",
    rol: "Recruiter",
    section: "Nómina",
    icon: Gift,
  },
  // (01/12/2026) Secciones de Nómina: las mismas entradas del menú lateral (antes eran pestañas del módulo).
  ...SECCIONES_NOMINA.map((s) => ({
    title: s.clave === "resumen" ? "Resumen de nómina" : s.enConfiguracion ?? s.texto,
    url: s.href,
    rol: "Recruiter",
    section: s.enConfiguracion ? "Configuración › Nómina" : "Nómina",
    icon: s.clave === "prestamos" ? Landmark : ReceiptText,
  })),
  {
    title: "Mapa de rutas",
    url: "/panel/mapa-de-rutas",
    rol: "Recruiter",
    section: "Asistencia",
    icon: Route,
  },
  // Asistencia
  {
    title: "Monitor",
    url: "/panel/monitor",
    rol: "Recruiter",
    section: "Asistencia",
    icon: Activity,
  },
  {
    title: "Asistencias",
    url: "/panel/registro-asistencia",
    rol: "Recruiter",
    section: "Asistencia",
    icon: ClipboardCheck,
  },
  {
    title: "Entradas y salidas",
    url: "/panel/registro-de-entradas-y-salidas",
    rol: "Recruiter",
    section: "Asistencia",
    icon: ClockArrowUp,
  },
  {
    title: "Reloj checador",
    url: "/seleccionar-reloj",
    rol: "Recruiter",
    section: "Asistencia",
    icon: Clock,
  },
  {
    title: "Reporte de horas",
    url: "/panel/reporte-horas",
    rol: "Recruiter",
    section: "Asistencia",
    icon: BarChart3,
  },
  {
    title: "Turnos extra",
    url: "/panel/turnos-extra",
    rol: "Recruiter",
    section: "Asistencia",
    icon: CalendarClock,
  },
  // Ausencias
  {
    title: "Vacaciones",
    url: "/panel/vacaciones",
    rol: "Recruiter",
    section: "Ausencias",
    icon: CalendarDays,
  },
  {
    title: "Por ley",
    url: "/panel/vacaciones/por-ley",
    rol: "Recruiter",
    section: "Ausencias › Vacaciones",
    icon: BookOpen,
  },
  {
    title: "Por periodo",
    url: "/panel/vacaciones/por-periodo",
    rol: "Recruiter",
    section: "Ausencias › Vacaciones",
    icon: CalendarDays,
  },
  {
    title: "Permisos",
    url: "/panel/permisos",
    rol: "Recruiter",
    section: "Ausencias",
    icon: CalendarCheck2,
  },
  {
    title: "Días festivos",
    url: "/panel/festivos",
    rol: "Recruiter",
    section: "Ausencias",
    icon: CalendarDays,
  },
  // Configuración › Catálogos
  {
    title: "Áreas de Check",
    url: "/panel/catalogos/areas-check",
    rol: "Recruiter",
    section: "Configuración › Catálogos",
    icon: MapPin,
  },
  {
    title: "Unidades de negocio",
    url: "/panel/catalogos/unidades-de-negocio",
    rol: "Recruiter",
    section: "Configuración › Catálogos",
    icon: Store,
  },
  {
    title: "Tipos de registro",
    url: "/panel/catalogos/tipos-registro",
    rol: "Recruiter",
    section: "Configuración › Catálogos",
    icon: BookOpen,
  },
  {
    title: "Categorías de documentos",
    url: "/panel/catalogos/categorias-documentos",
    rol: "Recruiter",
    section: "Configuración › Catálogos",
    icon: FolderCog,
    palabras: "categorias biblioteca documental gestion documental carpetas",
  },
  {
    title: "Tipos de acta",
    url: "/panel/catalogos/tipos-acta",
    rol: "Recruiter",
    section: "Configuración › Catálogos",
    icon: FileWarning,
    palabras: "tipos de acta administrativa faltas sanciones gravedad catalogo",
  },
  {
    title: "Categorías del expediente",
    url: "/panel/catalogos/categorias-expediente",
    rol: "Recruiter",
    section: "Configuración › Catálogos",
    icon: FolderTree,
    palabras: "categorias expediente digital empleado documentos del empleado orden",
  },
  // Configuración
  {
    title: "Reglas de aviso",
    url: "/panel/reglas-aviso",
    rol: "Recruiter",
    section: "Configuración › Avisos y plantillas",
    icon: BellRing,
  },
  {
    title: "Usuarios con acceso",
    url: "/panel/usuarios-con-acceso",
    rol: "Recruiter",
    section: "Configuración › Cuenta",
    icon: ShieldCheck,
  },
  {
    title: "Integraciones",
    palabras: "api llaves",
    url: "/panel/integraciones",
    rol: "Recruiter",
    section: "Configuración › Cuenta",
    icon: Plug,
  },
  {
    title: "Relojes checadores",
    palabras: "zkteco hikvision",
    url: "/panel/integraciones/relojes",
    rol: "Recruiter",
    section: "Configuración › Checador",
    icon: Fingerprint,
  },
  {
    title: "Mi suscripción",
    url: "/panel/mi-suscripcion",
    rol: "Recruiter",
    section: "Configuración › Cuenta",
    icon: CreditCard,
  },
  {
    title: "Créditos de Adamia AI",
    url: "/panel/creditos-ia",
    rol: "Recruiter",
    section: "Configuración › Cuenta",
    icon: CreditCard,
  },
];

// ─── Grupos de resultados de API ──────────────────────────────────────────────
const GROUPS = [
  {
    key: "empleados",
    label: "EMPLEADOS",
    icon: Users,
    route: (item) => `/panel/empleados?id=${item.id}`,
    hint: (item) => item.subtitulo || "",
  },
  {
    key: "departamentos",
    label: "DEPARTAMENTOS",
    icon: Building2,
    route: (item) =>
      `/panel/catalogos/departamentos?id=${item.id}&nombre=${encodeURIComponent(
        item.titulo,
      )}`,
    hint: () => "",
  },
  {
    key: "puestos",
    label: "PUESTOS",
    icon: BriefcaseBusiness,
    route: (item) =>
      `/panel/catalogos/puestos?id=${item.id}&nombre=${encodeURIComponent(
        item.titulo,
      )}`,
    hint: () => "",
  },
  {
    key: "contratos",
    label: "CONTRATOS",
    icon: FileText,
    route: (item) => `/panel/contratos/${item.id}`,
    hint: (item) => item.subtitulo || "",
  },
  {
    key: "permisos",
    label: "PERMISOS",
    icon: CalendarClock,
    route: (item) => `/panel/permisos?id=${item.id}`,
    hint: (item) => item.subtitulo || "",
  },
  {
    key: "actas",
    label: "ACTAS ADMINISTRATIVAS",
    icon: ClipboardList,
    route: () => `/panel/actas-administrativas`,
    hint: (item) => item.subtitulo || "",
  },
  {
    key: "finiquitos",
    label: "FINIQUITOS",
    icon: ReceiptText,
    route: () => `/panel/finiquitos-y-liquidaciones`,
    hint: (item) => item.subtitulo || "",
  },
  {
    key: "asistencia_hoy",
    label: "ASISTENCIA",
    icon: ClipboardCheck,
    route: (item) =>
      `/panel/registro-asistencia?empleado=${encodeURIComponent(item.titulo)}${
        item.fecha_registro ? `&fecha=${item.fecha_registro}` : ""
      }`,
    hint: (item) => item.subtitulo || "",
  },
  {
    key: "movimientos_hoy",
    label: "ENTRADAS Y SALIDAS",
    icon: LogIn,
    route: (item) =>
      `/panel/registro-de-entradas-y-salidas?empleado=${encodeURIComponent(
        item.titulo,
      )}${item.fecha_movimiento ? `&fecha=${item.fecha_movimiento}` : ""}`,
    hint: (item) => item.subtitulo || "",
  },
  {
    key: "estados_civiles",
    label: "ESTADOS CIVILES",
    icon: HeartHandshake,
    route: (item) =>
      `/panel/catalogos/estado-civil?id=${item.id}&nombre=${encodeURIComponent(
        item.titulo,
      )}`,
    hint: () => "",
  },
  {
    key: "areas_check",
    label: "ÁREAS DE CHECK",
    icon: MapPin,
    route: (item) =>
      `/panel/catalogos/areas-check?id=${item.id}&nombre=${encodeURIComponent(
        item.titulo,
      )}`,
    hint: () => "",
  },
  {
    key: "unidades_negocio",
    label: "UNIDADES DE NEGOCIO",
    icon: Store,
    route: (item) =>
      `/panel/catalogos/unidades-de-negocio?id=${
        item.id
      }&nombre=${encodeURIComponent(item.titulo)}`,
    hint: () => "",
  },
  {
    key: "dias_festivos",
    label: "DÍAS FESTIVOS",
    icon: CalendarDays,
    route: () => `/panel/festivos`,
    hint: (item) => item.subtitulo || "",
  },
  {
    key: "tipos_permiso",
    label: "TIPOS DE REGISTRO",
    icon: BookOpen,
    route: (item) =>
      `/panel/catalogos/tipos-registro?filter=${encodeURIComponent(
        item.titulo,
      )}`,
    hint: (item) => item.subtitulo || "",
  },
  {
    key: "aguinaldos",
    label: "AGUINALDOS",
    icon: Gift,
    route: (item) =>
      `/panel/aguinaldos?nombre=${encodeURIComponent(item.titulo)}`,
    hint: (item) => item.subtitulo || "",
  },
  {
    key: "usuarios_accesos",
    label: "USUARIOS CON ACCESO",
    icon: ShieldCheck,
    route: (item) =>
      `/panel/usuarios-con-acceso?nombre=${encodeURIComponent(item.titulo)}`,
    hint: (item) => item.subtitulo || "",
  },
];

function hasResults(data, navItems) {
  return (
    (data && GROUPS.some((g) => (data[g.key] || []).length > 0)) ||
    navItems.length > 0
  );
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isNative, setIsNative] = useState(false);
  const debounceRef = useRef(null);
  const router = useRouter();
  const confirmarSalida = useConfirmarSalida();
  const { dataUser } = useAuth();

  useEffect(() => {
    if (isNativeClient()) {
      setIsNative(true);
    }
  }, []);

  const { activos: activosModulo, opciones: opcionesModulo } = useModulosActivos();
  // Rol efectivo: "User" → "Recruiter", igual que en NavMain
  const effectiveRole =
    dataUser?.tipo_usuario === "User" ? "Recruiter" : dataUser?.tipo_usuario;

  // Filtrado de nav items — client-side, instantáneo
  const navResults = useMemo(() => {
    if (!query || query.length < 2 || !effectiveRole) return [];
    const q = query.toLowerCase();
    return ALL_NAV_ITEMS.filter(
      (item) =>
        item.rol === effectiveRole &&
        rutaPermitida(item.url, activosModulo, opcionesModulo) && // (03/12/2026) módulos por empresa
        (!isNative || item.url !== "/panel/mi-suscripcion") &&
        (item.title.toLowerCase().includes(q) ||
          item.section.toLowerCase().includes(q) ||
          (item.palabras ?? "").includes(q)),
    ).slice(0, 6);
  }, [query, effectiveRole, isNative, activosModulo, opcionesModulo]);

  // Abrir/cerrar con Cmd+K / Ctrl+K
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    const customHandler = () => setOpen(true);
    window.addEventListener("keydown", handler);
    window.addEventListener("open-command-palette", customHandler);
    return () => {
      window.removeEventListener("keydown", handler);
      window.removeEventListener("open-command-palette", customHandler);
    };
  }, []);

  // Reset al cerrar
  useEffect(() => {
    if (!open) {
      setQuery("");
      setData(null);
    }
  }, [open]);

  // Búsqueda API con debounce
  const search = useCallback(async (q) => {
    if (q.length < 2) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data: result } = await axiosInstance.get(
        `/checador/busqueda-global?q=${encodeURIComponent(q)}`,
      );
      setData(result);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleQueryChange = (val) => {
    setQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val), 220);
  };

  const handleSelect = (route) => {
    setOpen(false);
    confirmarSalida(({ reemplazar }) => (reemplazar ? router.replace(route) : router.push(route)), { navega: true });
  };

  if (!open) return null;

  const showEmpty =
    query.length >= 2 && !loading && data && !hasResults(data, navResults);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh]"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      {/* Backdrop - pointer-events-none para que los toques pasen al div padre */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm pointer-events-none" />

      {/* Palette */}
      <div
        className="relative w-full max-w-[600px] mx-4 animate-in fade-in slide-in-from-top-4 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <Command
          className="bg-card border border-border rounded-xl shadow-2xl overflow-hidden"
          shouldFilter={false}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
        >
          {/* Input */}
          <div className="flex items-center gap-2 px-4 border-b border-border">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <Command.Input
              autoFocus
              value={query}
              onValueChange={handleQueryChange}
              placeholder="Buscar páginas, empleados, contratos..."
              className="flex-1 py-3.5 text-sm bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
            />
            {loading && (
              <Loader2 className="w-4 h-4 text-muted-foreground animate-spin shrink-0" />
            )}
            <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-[10px] text-muted-foreground">
              esc
            </kbd>
          </div>

          <Command.List className="max-h-[400px] overflow-y-auto p-2">
            {/* Estado vacío */}
            {query.length < 2 && (
              <div className="py-10 text-center text-xs text-muted-foreground">
                Escribe al menos 2 caracteres para buscar
              </div>
            )}

            {/* Sin resultados */}
            {showEmpty && (
              <Command.Empty className="py-10 text-center text-xs text-muted-foreground">
                Sin resultados para &laquo;{query}&raquo;
              </Command.Empty>
            )}

            {/* ── Grupo PÁGINAS (client-side, instantáneo) ── */}
            {navResults.length > 0 && (
              <Command.Group
                heading={
                  <span className="px-2 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    PÁGINAS
                  </span>
                }
                className="mb-1"
              >
                {navResults.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Command.Item
                      key={`nav-${item.url}`}
                      value={`nav-${item.url}`}
                      onSelect={() => handleSelect(item.url)}
                      className="flex items-center gap-3 px-2 py-2 rounded-lg cursor-pointer text-foreground
                                 data-[selected=true]:bg-blue-100 data-[selected=true]:text-blue-900
                                 hover:bg-accent/10 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold truncate">
                          {item.title}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {item.section}
                        </p>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    </Command.Item>
                  );
                })}
              </Command.Group>
            )}

            {/* ── Grupos de resultados de API ── */}
            {query.length >= 2 &&
              !loading &&
              data &&
              GROUPS.map((group) => {
                const items = data[group.key] || [];
                if (items.length === 0) return null;
                const Icon = group.icon;
                return (
                  <Command.Group
                    key={group.key}
                    heading={
                      <span className="px-2 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                        {group.label}
                      </span>
                    }
                    className="mb-1"
                  >
                    {items.map((item) => (
                      <Command.Item
                        key={`${group.key}-${item.id}`}
                        value={`${group.key}-${item.id}`}
                        onSelect={() => handleSelect(group.route(item))}
                        className="flex items-center gap-3 px-2 py-2 rounded-lg cursor-pointer text-foreground
                                   data-[selected=true]:bg-blue-100 data-[selected=true]:text-blue-900
                                   hover:bg-accent/10 transition-colors"
                      >
                        <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold truncate">
                            {item.titulo}
                          </p>
                          {item.subtitulo && (
                            <p className="text-[10px] text-muted-foreground truncate">
                              {item.subtitulo}
                            </p>
                          )}
                        </div>
                        {group.hint(item) && (
                          <span className="text-[10px] text-muted-foreground shrink-0">
                            {group.hint(item)}
                          </span>
                        )}
                        <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                      </Command.Item>
                    ))}
                  </Command.Group>
                );
              })}
          </Command.List>

          {/* Footer */}
          <div className="flex items-center gap-4 px-4 py-2 border-t border-border bg-muted/30">
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-[10px]">
                ↑↓
              </kbd>
              navegar
            </span>
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-[10px]">
                ↵
              </kbd>
              abrir
            </span>
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border font-mono text-[10px]">
                esc
              </kbd>
              cerrar
            </span>
          </div>
        </Command>
      </div>
    </div>
  );
}
