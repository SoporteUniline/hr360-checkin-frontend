"use client";

import { demoCompartida } from "@/lib/demo-compartida.mjs";
import { AuthProvider } from "@/context/AuthContext";
import { CommandPalette } from "@/components/CommandPalette";
import FaceApiPreloader from "@/components/FaceApiPreloader";
import DiagnosticoReloj from "@/components/DiagnosticoReloj";
import { useNativeBackButton } from "@/hooks/Capacitor/useNativeBackButton";
import RetireOfflineWorker from '@/components/RetireOfflineWorker';
import { CambiosPendientesProvider } from '@/components/cambios/CambiosPendientes';
import { demoBasePath } from '@/lib/demo-base-path.mjs';
import OfertaPasskey from '@/components/seguridad/OfertaPasskey';
import CanonicalUnico from '@/components/seo/CanonicalUnico';
import RegistroCapturas from '@/components/cambios/RegistroCapturas';
import AvisoCargaFallida from '@/components/carga/AvisoCargaFallida';

export function ClientProviders({ children }) {
  useNativeBackButton();

  if (demoCompartida) return <CambiosPendientesProvider>{children}<RegistroCapturas /><AvisoCargaFallida /></CambiosPendientesProvider>;

  return (
    <AuthProvider>
      <CanonicalUnico />
      {/* Antes de la precarga facial para medirla desde el inicio. */}
      {!demoBasePath && <DiagnosticoReloj />}
      {!demoBasePath && <RetireOfflineWorker />}
      <FaceApiPreloader />
      {/* Guardia común de «cambios sin guardar»: cubre el panel, el menú lateral y el buscador. */}
      <CambiosPendientesProvider>
        {children}
        {/* (16/12/2026, INC descargas cortadas) Lo escrito, en memoria y por encima de cualquier pantalla que se caiga
            (app/panel/error.jsx no recarga con cambios), y el aviso de una descarga de código que falló. */}
        <RegistroCapturas />
        <AvisoCargaFallida />
        <CommandPalette />
        {/* «¿Activar Face ID para entrar más rápido?» justo después de entrar con contraseña. */}
        <OfertaPasskey />
      </CambiosPendientesProvider>
    </AuthProvider>
  );
}
