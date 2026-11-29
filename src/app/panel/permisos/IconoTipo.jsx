// Ícono del tipo de permiso en la lista y en el detalle (28/11/2026, estilo ADAMIA): el tipo va como TEXTO con su ícono,
// sin colores de estado (el color se queda para la etiqueta de Pendiente / Aprobado / Rechazado).
//   por horas → el de llega tarde, sale antes o sale y regresa (los mismos del formulario); vacaciones → palmera;
//   lo demás → calendario.
import { CalendarDays, TreePalm } from "lucide-react";
import { ICONO_TIPO_HORAS } from "@/components/asistencia/iconosAsistencia";

export default function IconoTipo({ permiso, className = "size-[18px]" }) {
  const Icono = permiso?.modalidad === "horas"
    ? ICONO_TIPO_HORAS[permiso.tipo_horas]?.icono ?? CalendarDays
    : /vacacion/i.test(String(permiso?.tipo_permiso_nombre ?? "")) || Number(permiso?.descuenta_vacaciones) === 1 ? TreePalm : CalendarDays;
  return <Icono aria-hidden="true" className={`shrink-0 text-texto-apagado ${className}`} strokeWidth={2} />;
}
