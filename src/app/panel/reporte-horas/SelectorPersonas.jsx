"use client";

// Ventana para elegir a varias personas del reporte (la de siempre, movida de page.jsx el 29/11/2026 y con el estilo
// ADAMIA: sin peso 800 ni sombras de color). Busca por nombre, empresa o unidad; si no se elige a nadie, el reporte
// toma a todas las del filtro. La selección se aplica con «Aplicar selección» (mientras tanto el reporte no cambia).
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { claseControl } from "@/components/formulario";
import { ordenarEmpleados } from "@/lib/ordenEmpleados.mjs";

/**
 * Props: abierta, alCambiar(abierta), empleados (los del filtro: { id_empleado, nombre_empleado, nombre_empresa,
 * unidad_negocio }), seleccion (ids elegidos), alAplicar(ids).
 */
export default function SelectorPersonas({ abierta, alCambiar, empleados, seleccion, alAplicar }) {
  const [buscar, setBuscar] = useState("");
  const [temporal, setTemporal] = useState(seleccion);
  const [antes, setAntes] = useState(abierta);
  // Al abrir: empieza con la selección actual y el buscador vacío.
  if (abierta !== antes) {
    setAntes(abierta);
    if (abierta) {
      setTemporal(seleccion);
      setBuscar("");
    }
  }

  const resultados = useMemo(() => {
    const q = buscar.trim().toLowerCase();
    const ordenados = ordenarEmpleados(empleados, (e) => e.nombre_empleado); // A→Z
    if (!q) return ordenados;
    return ordenados.filter((e) => {
      const nombre = String(e.nombre_empleado || "").toLowerCase();
      const empresa = String(e.nombre_empresa || "").toLowerCase();
      const unidad = String(e.unidad_negocio || "").toLowerCase();
      return nombre.includes(q) || empresa.includes(q) || unidad.includes(q);
    });
  }, [empleados, buscar]);

  const alternar = (id) => {
    const sid = String(id);
    setTemporal((prev) => (prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid]));
  };

  return (
    <Dialog open={abierta} onOpenChange={alCambiar}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="border-b border-borde px-6 pb-4 pt-5">
          <DialogTitle className="font-titulo text-[20px] font-bold text-navy">Elegir personas</DialogTitle>
          <DialogDescription className="text-[15px] text-texto-apagado">
            Busca por nombre, empresa o unidad y marca a las personas. Si no eliges a nadie, se toman todas las del filtro.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 p-6">
          <label className="relative block">
            <span className="sr-only">Buscar persona</span>
            <Search aria-hidden="true" className="pointer-events-none absolute left-0 top-1/2 size-[18px] -translate-y-1/2 text-texto-secundario" />
            <input type="search" value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Nombre, empresa o unidad…"
              data-variante="linea" className={claseControl(null, "pl-7", "linea")} />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[15px] text-texto-apagado" data-chico>{temporal.length} elegidas de {resultados.length} resultados</span>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setTemporal(resultados.map((e) => String(e.id_empleado)))} disabled={!resultados.length}>
                Elegir todas
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setTemporal([])} disabled={!temporal.length}>
                Limpiar
              </Button>
            </div>
          </div>

          <div className="max-h-[380px] overflow-auto rounded-[14px] border border-borde">
            {!resultados.length ? (
              <p className="m-0 p-4 text-texto-apagado">No hay resultados.</p>
            ) : (
              <ul className="m-0 list-none divide-y divide-[#EEF0F5] p-0">
                {resultados.map((e) => {
                  const id = String(e.id_empleado);
                  return (
                    <li key={`dlg-${id}`}>
                      <label className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2.5 hover:bg-suave">
                        <input type="checkbox" className="size-5 shrink-0 accent-[#2563EB]" checked={temporal.includes(id)} onChange={() => alternar(id)}
                          aria-label={`Seleccionar ${e.nombre_empleado}`} />
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate font-semibold text-texto">{e.nombre_empleado}</span>
                          <span data-chico className="truncate text-[15px] text-texto-apagado">{e.unidad_negocio || e.nombre_empresa}</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <DialogFooter className="flex justify-end gap-2 border-t border-borde px-6 py-4">
          <Button type="button" variant="outline" onClick={() => alCambiar(false)}>Cancelar</Button>
          <Button type="button" onClick={() => { alAplicar(temporal); alCambiar(false); }}>Aplicar selección</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
