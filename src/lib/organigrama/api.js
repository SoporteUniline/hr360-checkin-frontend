// Organigrama (OT-005 · R1, 18/12/2026) — API real (/checador/organigrama, permiso del módulo Empleados).
// La empresa la valida el servidor contra la sesión; ?empresa= solo elige entre las del usuario.
import axios from "@/lib/axios";

const BASE = "/checador/organigrama";
export const rutaOrganigrama = (empresa) => (empresa ? `${BASE}?empresa=${encodeURIComponent(empresa)}` : null);
export const obtener = (url) => axios.get(url).then((r) => r.data);
export const efectos = (empresa, empleado, jefe) =>
  axios.get(`${BASE}/efectos`, { params: { empresa, empleado, jefe: jefe ?? "" } }).then((r) => r.data);
export const cambiarJefe = (empleado, jefe) => axios.put(`${BASE}/jefe/${encodeURIComponent(empleado)}`, { id_jefe: jefe }).then((r) => r.data);
export const guardarDiseno = (empresa, diseno) => axios.put(`${BASE}/diseno`, { id_empresa: empresa, diseno }).then((r) => r.data.diseno);
