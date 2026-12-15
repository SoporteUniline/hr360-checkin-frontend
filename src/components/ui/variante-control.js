"use client";

import { createContext, useContext } from "react";

// (29/11/2026, estilo ADAMIA en la ficha del empleado) Variante de los campos de shadcn (Input, Textarea, SelectTrigger)
// dentro de un formulario viejo que todavía los usa. Con <VarianteControl.Provider value="linea"> los campos de adentro
// llevan data-variante="linea" y globals.css los dibuja «en línea» (solo una línea abajo; azul al enfocar, rojo con
// error), igual que CampoFormulario variante="linea". Sin proveedor no cambia nada (el resto del panel sigue igual).
export const VarianteControl = createContext(null);
/** "linea" dentro de un proveedor con esa variante; undefined fuera (no se agrega el atributo). */
export const useVarianteControl = () => useContext(VarianteControl) ?? undefined;
