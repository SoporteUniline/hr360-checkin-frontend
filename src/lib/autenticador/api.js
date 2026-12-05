// Autenticador obligatorio del Super Admin (14/01/2027): llamadas al backend (/api/auth/autenticador, ver
// services/autenticadorAdmin.js del backend). Las del login van SIN sesión (solo con el reto de 5 minutos); las de
// Sistema › Seguridad van con la sesión (instancia de @/lib/axios, que pone el token).
import axiosBase from "axios";
import axios from "@/lib/axios";

const BACKEND = () => process.env.NEXT_PUBLIC_RUTA_BACKEND;
const publico = (ruta, cuerpo) => axiosBase.post(`${BACKEND()}/auth/autenticador${ruta}`, cuerpo).then((r) => r.data);

/** → { otpauth, clave, emisor, cuenta } */
export const configurarAutenticador = (reto) => publico("/configurar", { reto });
/** → { token, tipo_usuario, esEmpleado, codigos_respaldo } */
export const activarAutenticador = (reto, codigo) => publico("/activar", { reto, codigo });
/** → { token, tipo_usuario, esEmpleado, codigos_restantes } */
export const verificarAutenticador = (reto, { codigo, codigoRespaldo } = {}) =>
  publico("/verificar", codigoRespaldo ? { reto, codigo_respaldo: codigoRespaldo } : { reto, codigo });

/** → { disponible, activo, activado_en, codigos_restantes, bloqueado, segundos_bloqueo } */
export const estadoAutenticador = () => axios.get("/auth/autenticador").then((r) => r.data);
/** → { codigos_respaldo } */
export const regenerarCodigos = (codigo) => axios.post("/auth/autenticador/codigos", { codigo }).then((r) => r.data);
/** → { otpauth, clave, cambio } */
export const iniciarCambioCelular = (codigo) => axios.post("/auth/autenticador/cambiar/iniciar", { codigo }).then((r) => r.data);
export const confirmarCambioCelular = (cambio, codigo) => axios.post("/auth/autenticador/cambiar/confirmar", { cambio, codigo }).then((r) => r.data);

/** Descarga el .txt con los códigos (en el navegador). */
export function descargarTexto(nombre, texto) {
  const url = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
