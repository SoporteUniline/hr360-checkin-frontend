// Backend SIMULADO de Empleados (29/11/2026) para scripts/verify-empleado-adamia.mjs, con datos de DEMOSTRACIÓN (nunca
// reales). Responde lo que pide la ficha (alta, edición y detalle): catálogos de la empresa (puestos, unidades de
// negocio, departamentos, estados civiles, turnos), validar duplicados, el POST / PUT multipart de /checador/empleados y
// lo que piden sus pestañas. Guarda en `registro` cada POST / PUT y cada alta en un catálogo para revisarlos.
// leerMultipart(): convierte el cuerpo multipart en [{ name, value }] (los archivos, { name, filename }).

export const ZONA = "America/Mexico_City";
export const EMPRESA = { id_empresa: 7, nombre: "Comercializadora Demo", nombre_empresa: "Comercializadora Demo", zona_horaria: ZONA, estado: "Activo" };
export const RH = {
  id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Usuario", apellido_paterno: "Demo", correo: "rh@demo.mx", id_empresa: 7,
  empresas: [7], empresas_detalle: [EMPRESA], zona_horaria: ZONA,
};
const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const horarios = (entrada, salida) => DIAS.map((dia, i) => (i < 5
  ? { dia, entrada, salida_comida: "14:00", regreso_comida: "15:00", salida }
  : { dia, entrada: "", salida_comida: "", regreso_comida: "", salida: "" }));

/** Persona completa (para editar): como la regresa GET /checador/empleados/:id (números en texto, banderas 0/1). */
export const PERSONA_UNO = {
  id_empleado: 15, id_empresa: 7, nombre_empresa: "Comercializadora Demo", nombre: "Persona", apellido_paterno: "Uno", apellido_materno: "Demo",
  correo: "uno@demo.mx", correo_notificaciones: "", telefono: "5512345678", curp: "UNDP900502MDFRRR09", rfc: "UNDP900502AB1", nss: "12345678901",
  sexo: "Femenino", estado_civil: "Soltera", direccion: "Calle Demo 1, Col. Centro", fecha_nacimiento: "1990-05-02T00:00:00.000Z",
  estado: "Activo", nip: "1234", puesto: "Cajera", sucursal: "Sucursal Centro", departamento: "Ventas", fecha_ingreso: "2024-01-15T00:00:00.000Z",
  periodo_pago: "Quincenal", forma_pago: "Fijo", forma_calculo: "$", sueldo: "6000.00", porcentaje: null, medio_pago: "Transferencia", monto_transferencia: null,
  hrs_por_dia: "8.00", hrs_de_comida: "1.00", checar_gps: 0, solicitar_gps: 0, enviar_asistencia_automatica: 0, autoriza_horas_extra: 1,
  metodo_chequeo: "ambos", cierre_turno: "Automático", cc_vacaciones: "", cc_permisos: "", id_jefe_inmediato: 16, id_autoriza_vacaciones: null, id_autoriza_permisos: null,
  horarios: horarios("09:00", "18:00"), cuenta_bancaria: { banco: "BBVA", numero_cuenta: "012345678901234567", tipo_cuenta: "CLABE" },
  descriptor_facial: [0.1, 0.2, 0.3], campos_personalizados: null, foto_perfil: null,
};
/** Persona con datos fiscales incompletos y sin rostro (para los avisos del detalle). */
export const PERSONA_DOS = {
  ...PERSONA_UNO, id_empleado: 16, nombre: "Persona", apellido_paterno: "Dos", apellido_materno: "Demo", correo: "dos@demo.mx", curp: "", rfc: "", nss: "",
  puesto: "Almacenista", departamento: "Almacén", nip: "5678", descriptor_facial: [], id_jefe_inmediato: null, cuenta_bancaria: {},
};
export const PUESTOS = ["Almacenista", "Cajera", "Chofer", "Contadora", "Gerente", "Recepcionista", "Supervisor", "Vendedor", "Vigilante"];
export const SUCURSALES = ["Sucursal Centro", "Sucursal Norte"];
export const DEPARTAMENTOS = ["Almacén", "Ventas"];
export const ESTADOS_CIVILES = ["Casada", "Soltera", "Unión libre"];
export const TURNOS = [{ id_turno: 3, nombre: "Matutino", activo: 1, id_empresa: 7 }];

/** La fecha de dentro de `n` días en la Ciudad de México («AAAA-MM-DD»). */
export const enDias = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date(Date.now() + n * 86400000));

/** [{ name, value }] de un cuerpo multipart/form-data (los archivos: { name, filename }). */
export function leerMultipart(buffer, tipo) {
  const limite = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(tipo ?? "");
  if (!buffer || !limite) return [];
  const texto = buffer.toString("latin1");
  const sep = `--${limite[1] || limite[2]}`;
  return texto.split(sep).slice(1, -1).map((parte) => {
    const [cabeza, ...cuerpo] = parte.replace(/^\r\n/, "").split("\r\n\r\n");
    const name = /name="([^"]*)"/.exec(cabeza)?.[1];
    const filename = /filename="([^"]*)"/.exec(cabeza)?.[1];
    const valor = Buffer.from(cuerpo.join("\r\n\r\n").replace(/\r\n$/, ""), "latin1").toString("utf8");
    return filename != null ? { name, filename } : { name, value: valor };
  });
}

/** Un objeto { campo: valor } del multipart (para compararlo entero). */
export const comoObjeto = (partes) => Object.fromEntries(partes.map((p) => [p.name, p.filename != null ? `[archivo ${p.filename}]` : p.value]));

/**
 * El backend simulado. → { manejar, registro, personas }. `manejar` es el de scripts/capturas-ayuda/comun.mjs (contexto()).
 * opciones.creados: id que regresa el POST (por omisión 99).
 */
export function backendEmpleados({ idNuevo = 99 } = {}) {
  const personas = new Map([[15, structuredClone(PERSONA_UNO)], [16, structuredClone(PERSONA_DOS)]]);
  const catalogos = { puestos: [...PUESTOS], sucursales: [...SUCURSALES], departamentos: [...DEPARTAMENTOS], estados: [...ESTADOS_CIVILES] };
  const registro = { posts: [], puts: [], altasCatalogo: [], turnos: [], contactos: [] };
  const lista = () => [...personas.values()].map(({ horarios: _h, descriptor_facial: _d, ...p }) => ({ ...p, tiene_rostro: Boolean(_d?.length) }));

  async function manejar({ ruta, metodo, url, cuerpo, json, route }) {
    const r = ruta.replace(/^\/checador/, "");
    const req = route.request();
    if (/^\/users\/\d+$/.test(ruta)) return json(RH);
    // (19/12/2026) Préstamos de la persona (aviso al dar de baja): Persona Dos (16) debe $750.00 del P-5.
    if (r === "/nomina/prestamos") return json({ ok: true, prestamos: url.searchParams.get("empleado") === "16" ? [{ id: 5, id_empresa: 7, id_empleado: 16, estado: "vigente", monto: 1000, abono: 250, saldo: 750 }] : [] });
    // Catálogos de la empresa (los mismos de Catálogos).
    if (r === "/puestos") {
      if (metodo === "POST") { catalogos.puestos.push(cuerpo.nombre); registro.altasCatalogo.push({ tipo: "puesto", ...cuerpo }); return json({ id_puesto: 50, nombre_puesto: cuerpo.nombre, nombre: cuerpo.nombre }, 201); }
      return json({ puestos: catalogos.puestos.map((n, i) => ({ id_puesto: i + 1, nombre_puesto: n, id_empresa: 7 })), total: catalogos.puestos.length });
    }
    if (r === "/sucursales") {
      if (metodo === "POST") { catalogos.sucursales.push(cuerpo.nombre); registro.altasCatalogo.push({ tipo: "sucursal", ...cuerpo }); return json({ id_sucursal: 50, nombre: cuerpo.nombre }, 201); }
      return json({ sucursales: catalogos.sucursales.map((n, i) => ({ id_sucursal: i + 1, nombre: n, id_empresa: 7 })) });
    }
    if (r === "/departamentos") {
      if (metodo === "POST") { catalogos.departamentos.push(cuerpo.nombre); registro.altasCatalogo.push({ tipo: "departamento", ...cuerpo }); return json({ id_departamento: 50, nombre: cuerpo.nombre }, 201); }
      return json({ departamentos: catalogos.departamentos.map((n, i) => ({ id_departamento: i + 1, nombre: n })) });
    }
    if (r === "/estados-civiles") {
      if (metodo === "POST") { catalogos.estados.push(cuerpo.nombre); registro.altasCatalogo.push({ tipo: "estado_civil", ...cuerpo }); return json({ id: 50, nombre: cuerpo.nombre }, 201); }
      return json({ estados_civiles: catalogos.estados.map((n, i) => ({ id: i + 1, nombre: n })) });
    }
    if (r === "/turnos") return json({ turnos: TURNOS });
    if (r === "/turnos/3") return json({ id_turno: 3, nombre: "Matutino", dias: DIAS.slice(0, 5).map((dia) => ({ dia, entrada: "08:00:00", salida_comida: "13:00:00", regreso_comida: "14:00:00", salida: "17:00:00" })) });
    if (/^\/turnos\/\d+\/asignar$/.test(r)) { registro.turnos.push({ asignar: r, ...cuerpo }); return json({ ok: true }); }
    if (r === "/empleados/validar") return json({ existeCorreo: false, existeCurp: false, existeRfc: false, existeNss: false, existeNip: false });
    if (r === "/empleados" && metodo === "POST") {
      const partes = leerMultipart(req.postDataBuffer(), req.headers()["content-type"]);
      registro.posts.push(partes);
      const datos = comoObjeto(partes);
      personas.set(idNuevo, { ...datos, id_empleado: idNuevo, id_empresa: Number(datos.id_empresa), estado: "Activo", horarios: JSON.parse(datos.horarios || "[]"), descriptor_facial: [], cuenta_bancaria: { banco: datos.banco, numero_cuenta: datos.numero_cuenta, tipo_cuenta: datos.tipo_cuenta } });
      return json({ id: idNuevo }, 201);
    }
    if (r === "/empleados" || r.startsWith("/empleados?")) {
      const d = lista();
      return json({ data: d, total: d.length, page: 1, totalPages: 1, estadisticas: { total_empleados: d.length, empleados_activos: d.length, empleados_nuevos_mes: 0, total_departamentos: 2 } });
    }
    const m = /^\/empleados\/(\d+)$/.exec(r);
    if (m) {
      const id = Number(m[1]);
      if (metodo === "PUT") {
        const partes = leerMultipart(req.postDataBuffer(), req.headers()["content-type"]);
        registro.puts.push(partes);
        const datos = comoObjeto(partes);
        personas.set(id, { ...personas.get(id), ...datos, horarios: JSON.parse(datos.horarios || "[]") });
        return json({ ok: true });
      }
      return personas.has(id) ? json(personas.get(id)) : json({ error: "No existe" }, 404);
    }
    if (/^\/empleados\/\d+\/turno$/.test(r)) { if (metodo === "DELETE") { registro.turnos.push({ quitar: r }); return json({ ok: true }); } return json({}, 404); }
    if (/^\/empleados\/\d+\/contactos-emergencia/.test(r)) {
      if (metodo === "POST") { registro.contactos.push(cuerpo); return json({ id: 1 }, 201); }
      return json({ data: [{ id_contacto: 1, nombre: "Contacto Demo", parentesco: "Hermana", telefono: "5511112222", es_principal: 1 }], total: 1 });
    }
    if (/^\/empleados\/area_check\/\d+\/areas$/.test(r)) return json([]);
    if (r === "/area_check2") return json({ data: [] });
    // Persona Dos: sueldo de un contrato que vence en 20 días (aviso del detalle); los demás, sueldo de la ficha.
    if (r === "/contratos/salario/16") return json({ origen: "contrato", id_contrato: 41, folio: "CT-2026-0041", salario: 6000, periodicidad: "Quincenal" });
    if (/^\/contratos\/salario\/\d+$/.test(r)) return json({ origen: "ficha", salario: 6000, periodicidad: "Quincenal", id_contrato: null });
    if (r === "/contratos/41/detalle") return json({ contrato: { id: 41, folio: "CT-2026-0041", id_empleado: 16, estatus: "activo", fecha_fin: enDias(20) } });
    if (/^\/nomina\/empleados\/\d+\/conceptos$/.test(r)) return json({ ok: true, conceptos: [] });
    if (r.startsWith("/campos-personalizados")) return json([]);
    void url;
    return undefined;
  }
  return { manejar, registro, personas, catalogos };
}
