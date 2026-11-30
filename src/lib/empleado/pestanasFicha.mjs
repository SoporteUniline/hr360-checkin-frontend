// Pestañas del formulario del empleado (29/11/2026, estilo ADAMIA; el dueño pidió que el alta y la edición SIGAN EN
// PESTAÑAS). Reglas puras, sin React, para probarlas en node (scripts/test-pestanas-ficha.mjs):
//   - qué campo vive en qué pestaña (la misma agrupación que ya usaba la ficha al guardar con errores);
//   - cuántos errores tiene cada pestaña (el indicador rojo de la pestaña);
//   - a qué pestaña saltar al guardar con errores: la PRIMERA con error en el orden de las pestañas (antes se iba a la
//     del primer error en el orden del esquema, que podía ser la tercera aunque la primera también tuviera errores).
// Los campos personalizados con error (campos_personalizados.<id>) van a la pestaña donde se pintan (su «pestana»).

/** Orden de las pestañas en pantalla. «documentos» solo aparece con un empleado guardado o con campos para ella. */
export const PESTANAS_FICHA = [
  { clave: "personal", texto: "Personal" },
  { clave: "trabajo", texto: "Trabajo" },
  { clave: "checador", texto: "Checador y acceso" },
  { clave: "pago", texto: "Pago" },
  { clave: "documentos", texto: "Documentos" },
];

/** Campo del formulario → pestaña, en el orden en que se pintan (lo que no está aquí no se asigna a ninguna). */
export const CAMPOS_POR_PESTANA = {
  personal: ["nombre", "apellido_paterno", "apellido_materno", "fecha_nacimiento", "telefono", "correo", "correo_notificaciones", "curp", "rfc", "nss", "sexo", "estado_civil", "direccion"],
  trabajo: ["id_empresa", "sucursal", "puesto", "departamento", "fecha_ingreso", "id_jefe_inmediato", "id_autoriza_vacaciones", "id_autoriza_permisos", "cc_vacaciones", "cc_permisos",
    "hrs_por_dia", "hrs_de_comida", "horarios", "tipo_horario", "id_turno", "autoriza_horas_extra"],
  checador: ["metodo_chequeo", "cierre_turno", "new_pass", "confirm_pass", "nip", "checar_gps", "enviar_asistencia_automatica", "areasAsignadas", "descriptor_facial"],
  pago: ["periodo_pago", "forma_pago", "forma_calculo", "sueldo", "porcentaje", "medio_pago", "monto_transferencia", "banco", "otro_banco", "numero_cuenta", "tipo_cuenta"],
};

/** La pestaña donde se pinta un campo personalizado según su «pestana» guardada (personales, laborales, nomina…). */
export const PESTANA_DE_CAMPO_PERSONALIZADO = {
  personales: "personal", emergencia: "personal", laborales: "trabajo", jornada: "trabajo", reconocimiento: "checador",
  nomina: "pago", cuentas: "pago", documentos: "documentos",
};

/** Pestaña de un campo del formulario (o null). */
export function pestanaDeCampo(campo) {
  for (const [pestana, lista] of Object.entries(CAMPOS_POR_PESTANA)) if (lista.includes(campo)) return pestana;
  return null;
}

/**
 * Errores de react-hook-form ({ campo: error }) → { pestaña: cuántos }. Un arreglo con errores (horarios) cuenta 1.
 * campos_personalizados: { id: error } → cada id cuenta en la pestaña de ese campo.
 */
export function erroresPorPestana(errores = {}, campos = []) {
  const cuenta = {};
  const sumar = (p) => { if (p) cuenta[p] = (cuenta[p] ?? 0) + 1; };
  for (const [campo, error] of Object.entries(errores ?? {})) {
    if (!error) continue;
    if (campo === "campos_personalizados" && typeof error === "object" && !error.message) {
      for (const id of Object.keys(error)) {
        const c = campos.find((x) => String(x.id) === String(id));
        sumar(PESTANA_DE_CAMPO_PERSONALIZADO[c?.pestana || "laborales"] ?? "trabajo");
      }
      continue;
    }
    sumar(pestanaDeCampo(campo));
  }
  return cuenta;
}

/** La primera pestaña (en el orden de la pantalla) que tiene errores, o null. */
export function primeraPestanaConError(errores = {}, campos = []) {
  const cuenta = erroresPorPestana(errores, campos);
  return PESTANAS_FICHA.find((p) => cuenta[p.clave])?.clave ?? null;
}

/** El primer campo con error de esa pestaña, en el orden en que se pinta (para llevarle el foco). */
export function primerCampoConError(errores = {}, pestana) {
  const lista = CAMPOS_POR_PESTANA[pestana] ?? [];
  return lista.find((c) => errores?.[c]) ?? null;
}

/** ?pestana= de la URL → una pestaña válida (o la primera). */
export const pestanaValida = (clave) => (PESTANAS_FICHA.some((p) => p.clave === clave) ? clave : "personal");
