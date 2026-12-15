"use client";
import { demoCompartida } from "@/lib/demo-compartida.mjs";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Search } from "lucide-react";
import AdamiaAI from "@/components/ia/AdamiaAI";
import BotonRelojChecador from "@/components/Clock/BotonRelojChecador";
import CampanaAvisos from "@/components/avisos/CampanaAvisos";
import BotonAyuda from "@/components/ayuda/BotonAyuda";

export function SiteHeader({ children }) {
  const openPalette = () =>
    window.dispatchEvent(new CustomEvent("open-command-palette"));

  return (
    <header className="group-has-data-[collapsible=icon]/sidebar-wrapper:h-[calc(3rem+env(safe-area-inset-top))] flex h-[calc(3rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        {demoCompartida ? children : <>
        <button
          onClick={openPalette}
          className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border bg-muted/50 hover:bg-muted text-muted-foreground text-xs transition-colors"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Buscar...</span>
          <kbd className="px-1.5 py-0.5 rounded bg-background border border-border font-mono text-[10px] hidden sm:inline">
            ⌘K
          </kbd>
        </button>
        {/* Avisos (campana), Reloj checador y Adamia AI: solo RH y dueño (los componentes no se muestran a empleados;
            el jefe ve su campana en la app del empleado). */}
        {/* (27/11/2026) «?»: la guía de esta pantalla del Centro de ayuda (para todos). */}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <BotonAyuda />
          <CampanaAvisos />
          <BotonRelojChecador />
          <AdamiaAI />
        </div>
        </>}
      </div>
    </header>
  );
}
