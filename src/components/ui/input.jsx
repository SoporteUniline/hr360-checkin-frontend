import * as React from "react"

import { cn } from "@/lib/utils"
import { useVarianteControl } from "./variante-control"

// (29/11/2026) Sin "use client" a propósito: todos los que lo usan ya son componentes de cliente. Con la directiva, el
// módulo se vuelve su propia frontera de cliente y Next dejaba DOS <link rel="canonical"> al ir del inicio a /login, al
// blog y a un artículo (lo detectó scripts/verify-landing.mjs).

// data-control="campo": marca estable para el sistema de diseño (globals.css, [data-formulario-grande]); no se usa
// data-slot porque FormControl lo reemplaza por «form-control». Textarea y SelectTrigger llevan la misma marca.
// (29/11/2026) data-variante="linea" dentro de <VarianteControl.Provider value="linea"> (la ficha del empleado).
function Input({
  className,
  type,
  ...props
}) {
  const variante = useVarianteControl();
  return (
    <input
      type={type}
      data-slot="input"
      data-control="campo"
      data-variante={variante}
      className={cn(
        "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input flex h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
        "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
        className
      )}
      {...props} />
  );
}

export { Input }
