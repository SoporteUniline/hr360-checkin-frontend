"use client";

import { useEffect, useState } from "react";
import { Lock, CreditCard } from "lucide-react";
import { isNativeClient } from "@/lib/native-app";
import { useAuth } from "@/context/AuthContext";

export default function SubscriptionRequiredView() {
  const [isNative, setIsNative] = useState(false);
  // (18/01/2027, cobranza) El dueño puede pagar desde «Reactiva ADAMIA»: al volver a entrar ve solo esa pantalla.
  const { dataUser, logout } = useAuth();
  const dueno = dataUser?.tipo_usuario === "Recruiter" && !dataUser?.esAcceso && !dataUser?.esEmpleado;

  useEffect(() => {
    if (isNativeClient()) {
      setIsNative(true);
    }
  }, []);

  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50/50 p-10 text-center">
      <div className="mb-4 rounded-full bg-amber-100 p-4">
        <Lock className="size-10 text-amber-600" />
      </div>
      <h2 className="mb-2 text-2xl font-bold text-gray-900">
        {isNative ? "Acceso restringido" : "Suscripción Requerida"}
      </h2>
      <p className="mb-8 max-w-sm text-gray-500">
        {isNative
          ? "Tu organización no cuenta con acceso activo en este momento. Comunícate con el administrador de tu empresa para habilitar el servicio."
          : "Lo sentimos, tu empresa no cuenta con un contrato activo en este momento. Para acceder a las funciones del panel, por favor contacta a administración para renovar tu plan."}
      </p>
      {!isNative && dueno ? (
        <button type="button" onClick={() => logout("/login?next=%2Freactivar")} data-pagar-reactivar
          className="adamia-web-only mb-3 flex cursor-pointer items-center gap-2 rounded-lg bg-brand px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-700">
          <CreditCard className="size-4" />
          Pagar y reactivar
        </button>
      ) : null}
      {!isNative && (
        <a
          href={`https://wa.me/523171288029?text=${encodeURIComponent(
            "Hola, me gustaría renovar mi plan en ADAMIA",
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="adamia-web-only cursor-pointer flex items-center gap-2 rounded-lg bg-brand px-6 py-3 font-semibold text-white hover:bg-blue-700 transition-colors"
        >
          <CreditCard className="size-4" />
          Renovar ahora
        </a>
      )}
    </div>
  );
}
