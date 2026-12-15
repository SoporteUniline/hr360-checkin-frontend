import { demoCompartida } from "./demo-compartida.mjs";
import Cookies from "js-cookie-original";
import { demoBasePath, nombreCookieSesion } from "./demo-base-path.mjs";

const atributos = { path: demoBasePath };
const nombre = (clave) => clave === "token" ? nombreCookieSesion : clave;

const cookiesDemo = {
  get(clave) {
    if (demoCompartida) return clave === "token" && typeof window !== "undefined" ? "demo-local" : undefined;
    return Cookies.get(nombre(clave));
  },
  set(clave, valor, opciones) {
    if (demoCompartida) return;
    return Cookies.set(nombre(clave), valor, { ...opciones, ...atributos });
  },
  remove(clave, opciones) {
    if (demoCompartida) return;
    return Cookies.remove(nombre(clave), { ...opciones, ...atributos });
  },
};

export default cookiesDemo;
