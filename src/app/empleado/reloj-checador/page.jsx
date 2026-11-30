"use client";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import RelojChecador from "@/components/RelojChecador";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { demoCompartida } from "@/lib/demo-compartida.mjs";

export default function EmpleadoInicioPage() {
  const { dataUser, isLoggedIn } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState("idle");

  // Modo diagnóstico: cuánto tarda en validarse el usuario antes de mostrar el reloj.
  useEffect(() => {
    globalThis.__adamiaDiag?.marca("pagina_reloj");
  }, []);

  useEffect(() => {
    if (!isLoggedIn || !dataUser) return;

    if (dataUser.tipo_usuario !== "Empleado") {
      setStatus("forbidden");
      return;
    }

    if (dataUser.esEmpleado) {
      globalThis.__adamiaDiag?.marca("usuario_listo");
      setStatus("ok");
    } else {
      setStatus("error");
    }
  }, [dataUser, isLoggedIn]);

  if (status === "idle" || !isLoggedIn || !dataUser) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-blue-600 mr-4"></div>
        <p className="text-lg font-medium">Cargando usuario...</p>
      </div>
    );
  }

  if (status === "forbidden") {
    return (
      <>
        <Navbar />
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-4 text-center">
          <img src="/assets/logo.png" alt="Adamia Logo" className="w-40 mb-6" />
          <h1 className="text-3xl font-bold mb-4">
            Hola {dataUser?.nombre}, no tienes acceso a este módulo.
          </h1>
          <button
            onClick={() => router.push("/dashboard")}
            className="cursor-pointer px-6 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow"
          >
            Ir al Panel
          </button>
        </div>
      </>
    );
  }

  if (status === "error") {
    return (
      <div className="flex flex-col items-center justify-center h-screen text-center">
        <h1 className="text-2xl font-semibold mb-2">Error de información</h1>
        <p className="text-gray-600 mb-4">
          No se encontró la empresa o el empleado asociado a tu cuenta.
        </p>
        <button
          onClick={() => router.push("/")}
          className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 shadow"
        >
          Volver al inicio
        </button>
      </div>
    );
  }

  if (status === "ok") {
    return (
      <>
        {/* En celular solo el reloj: la vuelta al inicio queda en el menú de la franja. */}
        {!demoCompartida && <div className="hidden md:block"><Navbar /></div>}
        <div className="md:pt-14">
          <Link href="/empleado/panel/inicio" className="hidden md:flex min-h-12 items-center bg-white px-5 font-semibold text-blue-700">← Volver a mi inicio</Link>
          {demoCompartida && <p className="p-3 text-sm">Código ficticio {dataUser.identidad === "jefe" ? "9101" : "9103"}</p>}
          <RelojChecador
            idEmpresa={dataUser.id_empresa}
            modoEmpleado={true}
            idEmpleado={dataUser.id_empleado}
          />
        </div>
      </>
    );
  }

  return null;
}
