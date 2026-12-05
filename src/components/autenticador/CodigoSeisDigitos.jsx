"use client";
// Los 6 dígitos del autenticador (input-otp, el mismo de la recuperación de contraseña): cuadros separados de 44×52 como
// en la maqueta, solo números, «one-time-code» para que el teléfono lo sugiera, y bordes rojos cuando el código falló.
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export default function CodigoSeisDigitos({ id, valor, onCambio, onCompleto, error = false, deshabilitado = false, etiqueta = "Código de 6 dígitos", autoFocus = true }) {
  return (
    <div className="flex justify-center">
      <InputOTP
        id={id}
        maxLength={6}
        value={valor}
        onChange={onCambio}
        onComplete={onCompleto}
        pattern={REGEXP_ONLY_DIGITS}
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus={autoFocus}
        disabled={deshabilitado}
        aria-label={etiqueta}
        aria-invalid={error || undefined}
        data-codigo-autenticador=""
      >
        <InputOTPGroup className="gap-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <InputOTPSlot
              key={i}
              index={i}
              data-error={error ? "" : undefined}
              className={`h-[52px] w-11 rounded-[10px] border-[1.5px] text-[22px] font-bold text-slate-900 shadow-none first:rounded-[10px] first:border-l-[1.5px] last:rounded-[10px] ${
                error ? "border-red-600" : valor.length > i ? "border-[#2563eb]" : "border-slate-200"
              }`}
            />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </div>
  );
}
