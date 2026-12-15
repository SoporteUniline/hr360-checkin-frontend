"use client";
// Super Admin › Sistema › Seguridad y autenticador. (14/01/2027) Arriba, su autenticador obligatorio (SeccionAutenticador,
// solo para tipo_usuario «Admin»); debajo, la misma pantalla de dispositivos, Face ID y sesiones de /panel/seguridad
// (SeguridadDispositivos, sin cambios). /panel/seguridad no cambia.
import { ShieldCheck } from "lucide-react";
import EncabezadoPagina from "@/components/tabla/EncabezadoPagina";
import SeguridadDispositivos from "@/components/seguridad/SeguridadDispositivos";
import SeccionAutenticador from "@/components/autenticador/SeccionAutenticador";
import { useAuth } from "@/context/AuthContext";

export default function PaginaSeguridadAdmin() {
  const { dataUser } = useAuth();
  const esSuperAdmin = dataUser?.tipo_usuario === "Admin";
  return (
    <div className="p-1">
      <SeguridadDispositivos
        encabezado={
          <>
            <EncabezadoPagina icono={ShieldCheck} titulo={esSuperAdmin ? "Seguridad y autenticador" : "Seguridad: dispositivos y Face ID"}
              subtitulo={esSuperAdmin ? "Sistema › Seguridad · tu autenticador, tus dispositivos y dónde está abierta tu cuenta" : "Entra sin contraseña y revisa dónde está abierta tu cuenta"} />
            {esSuperAdmin ? <SeccionAutenticador cuenta={dataUser?.correo ?? ""} /> : null}
          </>
        }
      />
    </div>
  );
}
