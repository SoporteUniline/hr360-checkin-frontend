import * as React from "react"

import { cn } from "@/lib/utils"
import { useVarianteControl } from "./variante-control"

// (29/11/2026) Sin "use client" a propósito: todos los que lo usan ya son componentes de cliente. Con la directiva, el
// módulo se vuelve su propia frontera de cliente y Next dejaba DOS <link rel="canonical"> al ir del inicio a /login, al
// blog y a un artículo (lo detectó scripts/verify-landing.mjs).

function Textarea({
  className,
  ...props
}) {
  const variante = useVarianteControl();
  return (
    <textarea
      data-slot="textarea"
      data-control="campo"
      data-variante={variante}
      className={cn(
        "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 flex field-sizing-content min-h-16 w-full rounded-md border bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      {...props} />
  );
}

export { Textarea }
