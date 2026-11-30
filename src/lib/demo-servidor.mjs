import { demoBasePath } from "./demo-base-path.mjs";
import { decodeJwt } from "jose";
import { demoCookie, venceDemo } from "./demo-compartida.mjs";

const backend = "http://127.0.0.1:4100/api";
export const privado = { "Cache-Control": "private, no-store" };

export function solicitudDemo(ruta, { token, cuerpo, tipo, metodo = "GET", timeout = 15000 } = {}) {
  return fetch(`${backend}/${ruta}`, {
    method: metodo,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(tipo ? { "Content-Type": tipo } : {}),
    },
    body: cuerpo,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(timeout),
  });
}

export function datosVisita(valor) {
  try {
    const [token, venceEn] = valor.split("|");
    const datos = decodeJwt(token);
    const vence = venceDemo(venceEn, datos.exp);
    if (!vence || datos.demo !== true || !["Recruiter", "Empleado"].includes(datos.tipo_usuario) || !datos.id_empresa || typeof datos.visitaId !== "string" ||
        datos.iss !== "adamia-demo" || datos.aud !== "adamia-demo-panel") return null;
    if (datos.tipo_usuario === "Empleado" &&
      (datos.esEmpleado !== true || !["jefe", "empleado"].includes(datos.identidad) ||
        !datos.id_empleado || datos.id_empleado !== datos.id_usuario)) return null;
    return { token, vence, datos };
  } catch {
    return null;
  }
}

export function cookieVisita(respuesta, request, valor, expires) {
  respuesta.cookies.set(demoCookie, valor, {
    httpOnly: true, sameSite: "strict", secure: request.nextUrl.protocol === "https:",
    path: demoBasePath || "/", expires: new Date(expires),
  });
  return respuesta;
}

export function mismoOrigen(request) {
  const origen = request.headers.get("origin");
  const host = request.headers.get("host");
  return Boolean(origen && host && origen === `${request.nextUrl.protocol}//${host}`);
}
