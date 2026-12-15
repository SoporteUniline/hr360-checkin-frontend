"use client";

// Salario mínimo para un contrato (28/11/2026, estilo ADAMIA): la tabla es la del servidor (GET
// /calculos-lft/publico/salarios-minimos, la misma de finiquitos y nómina) y la zona, la de la configuración de la nómina
// de la empresa (si no se puede leer, la general). Lo usan el formulario y el detalle del contrato.
// → { anio, monto, zona } o null (src/lib/contratos/condicionesContrato.mjs, minimoDelAnio).
import useSWR from "swr";
import axios from "@/lib/axios";
import Cookies from "js-cookie";
import { calculosLftApi } from "@/lib/calculosLftApi";
import { minimoDelAnio } from "@/lib/contratos/condicionesContrato.mjs";

const conToken = () => ({ headers: { Authorization: `Bearer ${Cookies.get("token")}` } });

export default function useSalarioMinimo(idEmpresa, fecha) {
  const tabla = useSWR("salarios-minimos", () => calculosLftApi.salariosMinimos(), { revalidateOnFocus: false });
  const zona = useSWR(idEmpresa ? ["zona-salario-minimo", String(idEmpresa)] : null,
    () => axios.get(`/checador/nomina/fiscal/configuracion?empresa=${idEmpresa}`, conToken())
      .then((r) => r.data?.configuracion?.zona_salario_minimo || "general").catch(() => "general"),
    { revalidateOnFocus: false, shouldRetryOnError: false });
  return minimoDelAnio(tabla.data?.data, fecha, zona.data || "general");
}
