// Acceso al API real de Reclutamiento. Usa la instancia de axios del proyecto, que pone la sesión.
// La empresa la valida el servidor contra la sesión; ?empresa= solo elige entre las del usuario.
import axios from "@/lib/axios";

export const RUTA_PANEL = "/reclutamiento/panel";
const conEmpresa = (ruta, empresa) => (empresa ? `${ruta}?empresa=${encodeURIComponent(empresa)}` : ruta);

export const rutaResumen = (empresa) => (empresa ? conEmpresa(`${RUTA_PANEL}/resumen`, empresa) : null);
export const rutaPostulacion = (id) => (/^\d+$/.test(String(id ?? "")) ? `${RUTA_PANEL}/postulaciones/${id}` : null);
export const obtener = (url) => axios.get(url).then((r) => r.data);

const vacante = (id) => `${RUTA_PANEL}/vacantes/${encodeURIComponent(id)}`;
const postulacion = (id) => `${RUTA_PANEL}/postulaciones/${encodeURIComponent(id)}`;

export const crearVacante = (empresa, cuerpo) => axios.post(conEmpresa(`${RUTA_PANEL}/vacantes`, empresa), cuerpo).then((r) => r.data.vacante);
export const actualizarVacante = (id, cuerpo) => axios.put(vacante(id), cuerpo).then((r) => r.data.vacante);
export const cambiarEstadoVacante = (id, accion) => axios.post(`${vacante(id)}/estado`, { accion }).then((r) => r.data.vacante);
export const duplicarVacante = (id) => axios.post(`${vacante(id)}/duplicar`).then((r) => r.data.vacante);
// (OT-004 · F2) Cuestionario único de la vacante y escalas guardadas de la empresa.
export const rutaCuestionario = (id) => (/^\d+$/.test(String(id ?? "")) ? `${vacante(id)}/cuestionario` : null);
export const guardarCuestionario = (id, preguntas) => axios.put(`${vacante(id)}/cuestionario`, { preguntas }).then((r) => r.data);
export const juntarPreguntas = (id, ids, separar = false) =>
  axios.post(`${vacante(id)}/cuestionario/juntar`, { ids, ...(separar ? { separar: true } : {}) }).then((r) => r.data);
export const rutaEscalas = (empresa) => (empresa ? conEmpresa(`${RUTA_PANEL}/escalas`, empresa) : null);
export const crearEscala = (empresa, cuerpo) => axios.post(conEmpresa(`${RUTA_PANEL}/escalas`, empresa), cuerpo).then((r) => r.data.escala);
export const crearModalidad = (empresa, cuerpo) => axios.post(conEmpresa(`${RUTA_PANEL}/modalidades`, empresa), cuerpo).then((r) => r.data.modalidad);
// (03/12/2026) Renombrar y eliminar modalidades propias. Eliminar: 409 { vacantes } si una vacante vigente la usa.
const modalidad = (id) => `${RUTA_PANEL}/modalidades/${encodeURIComponent(id)}`;
export const actualizarModalidad = (id, cuerpo) => axios.put(modalidad(id), cuerpo).then((r) => r.data.modalidad);
export const eliminarModalidad = (id) => axios.delete(modalidad(id)).then((r) => r.data);
// cuerpo: { etapa, motivo?, sugerencia? } (aCuerpoEtapa). Acepta también solo la etapa (texto).
export const cambiarEtapa = (id, cuerpo) =>
  axios.put(`${postulacion(id)}/etapa`, typeof cuerpo === "string" ? { etapa: cuerpo } : cuerpo).then((r) => r.data.postulacion);
export const guardarPreparacion = (id, cuerpo) => axios.put(`${postulacion(id)}/preparacion`, cuerpo).then((r) => r.data.postulacion);
export const agregarNota = (id, texto) => axios.post(`${postulacion(id)}/notas`, { texto }).then((r) => r.data.postulacion);
// (R1, 17/12/2026) CV servido por el panel con la sesión (la URL de S3 nunca llega al navegador).
export const obtenerCv = (id) => axios.get(`${postulacion(id)}/cv`, { adapter: "xhr", responseType: "blob", timeout: 0 }).then((r) => r.data);
// (F1 · OT-003) Mover varias de etapa: { movidos, omitidos: [{ id, razon, mensaje }] }.
export const moverVarias = (ids, etapa, motivo) =>
  axios.post(`${RUTA_PANEL}/postulaciones/etapa-varias`, { ids, etapa, ...(motivo ? { motivo } : {}) }).then((r) => r.data);
export const contratar = (id, cuerpo) => axios.post(`${postulacion(id)}/contratar`, cuerpo).then((r) => r.data);

// Candidato de WhatsApp: meter al proceso una entrevista que aceptó el aviso y avisarle por WhatsApp.
export const iniciarProcesoWhatsapp = (idEntrevista) =>
  axios.post(`${RUTA_PANEL}/whatsapp/${encodeURIComponent(idEntrevista)}/proceso`).then((r) => r.data.postulacion);
const conversacionWa = (id) => `/reclutamiento/whatsapp/conversaciones/${encodeURIComponent(id)}`;
export const iniciarProcesoChat = (idConversacion) => axios.post(`${conversacionWa(idConversacion)}/proceso`).then((r) => r.data.proceso);
export const avisarPorWhatsapp = (idConversacion, cuerpo) => axios.post(`${conversacionWa(idConversacion)}/aviso-proceso`, cuerpo).then((r) => r.data);
// (OT-004 · F2c) Respuestas del cuestionario del candidato: { preguntas, respuestas }. PUT corrige (con motivo), anota o
// califica: { id_respuesta?, valor?, motivo?, calificacion? } y devuelve la lista nueva.
export const rutaRespuestas = (id) => (/^\d+$/.test(String(id ?? "")) ? `${postulacion(id)}/respuestas` : null);
export const guardarRespuesta = (id, idPregunta, cuerpo) =>
  axios.put(`${postulacion(id)}/respuestas/${encodeURIComponent(idPregunta)}`, cuerpo).then((r) => r.data);
